"""Hybrid study material parser (PDF, DOCX, TXT/MD, Images) with deterministic offline engine."""

from __future__ import annotations

import base64
import io
import os
from pathlib import Path
import re
import uuid

from docx import Document
from PIL import Image
from pypdf import PdfReader
import pypdfium2 as pdfium

from backend.gemini_client import generate_pack_with_gemini


CIRCLED_MAP = {"①": 0, "②": 1, "③": 2, "④": 3, "⑤": 4}


def _strip_data_url_prefix(b64_str: str) -> tuple[str, str | None]:
    text = (b64_str or "").strip()
    if text.startswith("data:") and ";base64," in text:
        header, body = text.split(";base64,", 1)
        mime = header[5:] if len(header) > 5 else None
        return body, mime
    return text, None


def _decode_text_bytes(raw_bytes: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "cp949", "euc-kr"):
        try:
            return raw_bytes.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw_bytes.decode("utf-8", errors="replace")


def _resize_image_to_jpeg_b64(img: Image.Image, max_dim: int = 1600) -> str:
    rgb = img.convert("RGB")
    w, h = rgb.size
    if max(w, h) > max_dim:
        scale = max_dim / float(max(w, h))
        rgb = rgb.resize(
            (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
            Image.Resampling.LANCZOS,
        )
    buf = io.BytesIO()
    rgb.save(buf, format="JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def extract_pdf(raw_bytes: bytes) -> tuple[str, list[dict]]:
    """Extract text with pypdf; render pages via pypdfium2 when extracted text < 120 chars."""
    reader = PdfReader(io.BytesIO(raw_bytes))
    chunks = []
    for page in reader.pages:
        txt = page.extract_text() or ""
        if txt.strip():
            chunks.append(txt.strip())
    combined = "\n\n".join(chunks).strip()

    images_b64: list[dict] = []
    if len(combined) < 120:
        pdf_doc = pdfium.PdfDocument(raw_bytes)
        try:
            page_count = min(len(pdf_doc), 5)
            for idx in range(page_count):
                page = pdf_doc[idx]
                bitmap = page.render(scale=2.0)
                pil_img = bitmap.to_pil()
                images_b64.append(
                    {
                        "mime_type": "image/jpeg",
                        "data_b64": _resize_image_to_jpeg_b64(pil_img, max_dim=1600),
                    }
                )
        finally:
            pdf_doc.close()

    return combined, images_b64


def extract_docx(raw_bytes: bytes) -> str:
    doc = Document(io.BytesIO(raw_bytes))
    parts: list[str] = []
    for para in doc.paragraphs:
        if para.text and para.text.strip():
            parts.append(para.text.strip())
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return "\n".join(parts).strip()


def extract_image(raw_bytes: bytes) -> list[dict]:
    with Image.open(io.BytesIO(raw_bytes)) as im:
        b64 = _resize_image_to_jpeg_b64(im, max_dim=1600)
    return [{"mime_type": "image/jpeg", "data_b64": b64}]


def _clean_line(line: str) -> str:
    return re.sub(r"\s+", " ", line).strip()


def _extract_numbered_questions(text: str, subject: str) -> list[dict]:
    """Parse explicit numbered questions with choices & answers from study notes."""
    lines = [l.rstrip() for l in text.splitlines()]
    questions: list[dict] = []

    q_start_re = re.compile(r"^(?:Q|문제)?\s*(\d{1,3})\s*[.)]\s+(.+)$")
    choice_re = re.compile(r"^(?:([①②③④⑤])|(?:\(?(\d)\)|([A-Ea-e])[.)]))\s*(.+)$")
    ans_re = re.compile(r"^(?:정답|답|Answer)\s*[:：]\s*(.+)$", re.IGNORECASE)
    exp_re = re.compile(r"^(?:해설|풀이|설명|Explanation)\s*[:：]\s*(.+)$", re.IGNORECASE)

    current: dict | None = None

    def flush_current() -> None:
        nonlocal current
        if not current:
            return
        prompt = current["prompt"].strip()
        choices = current["choices"]
        raw_ans = (current.get("answer_raw") or "").strip()
        explanation = (current.get("explanation") or "").strip()

        if not prompt:
            current = None
            return

        q_type = "mcq"
        answer = ""

        if not choices and raw_ans.upper() in ("O", "X", "○", "×", "TRUE", "FALSE"):
            q_type = "ox"
            choices = ["O", "X"]
            answer = "O" if raw_ans.upper() in ("O", "○", "TRUE") else "X"
        elif choices:
            if raw_ans in CIRCLED_MAP and CIRCLED_MAP[raw_ans] < len(choices):
                answer = choices[CIRCLED_MAP[raw_ans]]
            elif raw_ans.isdigit() and 1 <= int(raw_ans) <= len(choices):
                answer = choices[int(raw_ans) - 1]
            elif len(raw_ans) == 1 and raw_ans.upper() in "ABCDE":
                idx = ord(raw_ans.upper()) - ord("A")
                if idx < len(choices):
                    answer = choices[idx]
            else:
                for ch in choices:
                    if raw_ans and (raw_ans == ch or raw_ans in ch):
                        answer = ch
                        break
            if not answer:
                answer = choices[0]
        elif raw_ans:
            q_type = "cloze"
            answer = raw_ans
        else:
            current = None
            return

        idx_num = len(questions) + 1
        day = ((idx_num - 1) % 7) + 1
        questions.append(
            {
                "id": f"p_q{idx_num:02d}",
                "day": day,
                "type": q_type,
                "prompt": prompt,
                "choices": choices if choices else [answer, "해당 없음", "기타 개념", "모두 아님"],
                "answer": answer,
                "accepted_answers": [answer],
                "explanation": explanation or f"{subject} 노트 핵심 문항입니다. 정답은 '{answer}'입니다.",
                "difficulty": 2 if q_type == "mcq" else 1,
                "concept_id": f"p_c{((day - 1) % 7) + 1}",
            }
        )
        current = None

    for raw_line in lines:
        line = _clean_line(raw_line)
        if not line:
            continue
        m_q = q_start_re.match(line)
        if m_q:
            # Check if this is actually an answer-less numbered heading vs question
            flush_current()
            current = {
                "prompt": m_q.group(2).strip(),
                "choices": [],
                "answer_raw": "",
                "explanation": "",
            }
            continue

        if current is not None:
            m_ans = ans_re.match(line)
            if m_ans:
                current["answer_raw"] = m_ans.group(1).strip()
                continue
            m_exp = exp_re.match(line)
            if m_exp:
                current["explanation"] = m_exp.group(1).strip()
                continue
            m_ch = choice_re.match(line)
            if m_ch:
                choice_text = m_ch.group(4).strip()
                # Handle inline multiple choices like "① A ② B"
                if any(sym in choice_text for sym in ("②", "③", "④")):
                    split_parts = re.split(r"\s*[①②③④⑤]\s*", line)
                    for sp in split_parts:
                        if sp.strip():
                            current["choices"].append(sp.strip())
                else:
                    current["choices"].append(choice_text)
                continue
            # Continuation of prompt before choices
            if not current["choices"] and not current["answer_raw"]:
                current["prompt"] += " " + line

    flush_current()
    return questions


def _extract_definitions_and_concepts(text: str, subject: str) -> tuple[list[dict], list[tuple[str, str]]]:
    """Extract key concepts and term-definition pairs from freeform notes."""
    raw_lines = [l.strip() for l in text.splitlines() if l.strip()]
    def_pairs: list[tuple[str, str]] = []
    sections: list[tuple[str, list[str]]] = []
    cur_heading = f"{subject} 핵심 정리"
    cur_body: list[str] = []

    def_re = re.compile(r"^(?:[-*•]\s*)?([가-힣A-Za-z0-9_ ()/·]{2,35})\s*(?::|：| - |—)\s*(.{8,})$")
    heading_re = re.compile(r"^(?:#{1,3}\s+|\[(.+?)\]|(\d+)\.\s+([^?？]{2,40}))$")

    for line in raw_lines:
        if line.startswith(("정답:", "정답：", "해설:", "해설：", "①", "②", "③", "④")):
            continue
        m_def = def_re.match(line)
        if m_def and not line.lower().startswith(("정답", "해설", "answer", "explanation")):
            term = m_def.group(1).strip(" -*•[]")
            desc = m_def.group(2).strip()
            if len(term) >= 2 and len(desc) >= 8:
                def_pairs.append((term, desc))
                cur_body.append(f"{term}: {desc}")
                continue

        if line.startswith("#") or (line.startswith("[") and line.endswith("]")):
            if cur_body:
                sections.append((cur_heading, cur_body))
                cur_body = []
            cur_heading = line.lstrip("#").strip(" []")
            continue

        # Also catch "용어란 ~이다" sentences
        m_kor = re.match(r"^([가-힣A-Za-z0-9_ ]{2,25})(?:이란|란|은|는)\s+(.{12,}[다임]\.?)$", line)
        if m_kor:
            term = m_kor.group(1).strip()
            desc = m_kor.group(2).strip()
            def_pairs.append((term, desc))

        cur_body.append(line)

    if cur_body:
        sections.append((cur_heading, cur_body))

    concepts: list[dict] = []
    # Build up to 8 concept cards
    for idx, (term, desc) in enumerate(def_pairs[:8], start=1):
        day = ((idx - 1) % 7) + 1
        concepts.append(
            {
                "id": f"p_c{idx}",
                "day": day,
                "title": term,
                "subject": subject,
                "summary": desc[:320],
                "keywords": [term, subject],
            }
        )

    if len(concepts) < 3:
        # Chunk paragraphs/sections into concept cards
        for s_title, body_lines in sections:
            if len(concepts) >= 8:
                break
            joined = " ".join(body_lines)
            # Split long sections into ~250 char chunks
            for pos in range(0, len(joined), 280):
                if len(concepts) >= 8:
                    break
                chunk = joined[pos : pos + 280].strip()
                if len(chunk) < 20:
                    continue
                idx = len(concepts) + 1
                day = ((idx - 1) % 7) + 1
                concepts.append(
                    {
                        "id": f"p_c{idx}",
                        "day": day,
                        "title": s_title if pos == 0 else f"{s_title} ({idx})",
                        "subject": subject,
                        "summary": chunk,
                        "keywords": [s_title, subject],
                    }
                )

    return concepts, def_pairs


def parse_offline_text(
    *,
    text: str,
    title: str,
    subject: str,
) -> dict:
    """Deterministically build a Study Pack from raw text."""
    clean_text = (text or "").strip()
    clean_subject = (subject or "").strip() or "사용자 노트"
    clean_title = (title or "").strip() or f"{clean_subject} 스터디 팩"

    concepts, def_pairs = _extract_definitions_and_concepts(clean_text, clean_subject)
    explicit_questions = _extract_numbered_questions(clean_text, clean_subject)

    questions: list[dict] = list(explicit_questions)

    # Auto-generate cloze, ox, and mcq questions from extracted definitions
    all_terms = [t for t, _ in def_pairs]
    for idx, (term, desc) in enumerate(def_pairs):
        if len(questions) >= 20:
            break
        q_num = len(questions) + 1
        day = ((q_num - 1) % 7) + 1
        concept_id = concepts[idx % len(concepts)]["id"] if concepts else "p_c1"

        mode_pick = idx % 3
        if mode_pick == 0:
            # Cloze
            distractors = [t for t in all_terms if t != term][:3]
            while len(distractors) < 3:
                distractors.append(f"관련 개념 {len(distractors) + 1}")
            choices = [term] + distractors
            questions.append(
                {
                    "id": f"p_q{q_num:02d}",
                    "day": day,
                    "type": "cloze",
                    "prompt": f"다음 설명에 해당하는 핵심 용어는 [ ___ ]이다.\n\"{desc[:140]}\"",
                    "choices": choices,
                    "answer": term,
                    "accepted_answers": [term],
                    "explanation": f"{term}: {desc[:180]}",
                    "difficulty": 1,
                    "concept_id": concept_id,
                }
            )
        elif mode_pick == 1:
            # OX
            questions.append(
                {
                    "id": f"p_q{q_num:02d}",
                    "day": day,
                    "type": "ox",
                    "prompt": f"'{term}'에 대한 설명으로 '{desc[:130]}'은(는) 옳은 진술이다.",
                    "choices": ["O", "X"],
                    "answer": "O",
                    "accepted_answers": ["O"],
                    "explanation": f"노트 원문에 근거한 핵심 개념입니다. ({term}: {desc[:140]})",
                    "difficulty": 1,
                    "concept_id": concept_id,
                }
            )
        else:
            # MCQ
            other_descs = [d[:80] for t, d in def_pairs if t != term][:3]
            while len(other_descs) < 3:
                other_descs.append(f"{clean_subject}과(와) 직접 관련이 없는 부가 설명 ({len(other_descs) + 1})")
            ans_text = desc[:80]
            choices = [ans_text] + other_descs
            questions.append(
                {
                    "id": f"p_q{q_num:02d}",
                    "day": day,
                    "type": "mcq",
                    "prompt": f"다음 중 '{term}'에 대한 설명으로 가장 옳은 것은?",
                    "choices": choices,
                    "answer": ans_text,
                    "accepted_answers": [ans_text],
                    "explanation": f"{term}: {desc[:180]}",
                    "difficulty": 2,
                    "concept_id": concept_id,
                }
            )

    # If text had sentences but no structured definitions or numbered questions, synthesize sentence quizzes
    if not questions and concepts:
        for idx, c in enumerate(concepts):
            q_num = len(questions) + 1
            day = c["day"]
            summary = c["summary"]
            questions.append(
                {
                    "id": f"p_q{q_num:02d}",
                    "day": day,
                    "type": "ox",
                    "prompt": f"핵심 요약 확인: \"{summary[:120]}\" 내용은 '{c['title']}'의 핵심 정리이다.",
                    "choices": ["O", "X"],
                    "answer": "O",
                    "accepted_answers": ["O"],
                    "explanation": summary[:180],
                    "difficulty": 1,
                    "concept_id": c["id"],
                }
            )

    if not concepts:
        concepts = [
            {
                "id": "p_c1",
                "day": 1,
                "title": clean_title,
                "subject": clean_subject,
                "summary": clean_text[:280] if clean_text else "업로드된 자료의 핵심 개념을 스튜디오에서 정리해보세요.",
                "keywords": [clean_subject],
            }
        ]
    if not questions:
        questions = [
            {
                "id": "p_q01",
                "day": 1,
                "type": "ox",
                "prompt": f"'{clean_title}' 학습 자료의 핵심 내용을 복습 완료했는가?",
                "choices": ["O", "X"],
                "answer": "O",
                "accepted_answers": ["O"],
                "explanation": "이미지/스캔 노트는 스튜디오 편집기에서 직접 문항을 추가하거나 Gemini API 연동으로 자동 추출할 수 있습니다.",
                "difficulty": 1,
                "concept_id": concepts[0]["id"],
            }
        ]

    return {
        "title": clean_title,
        "subject": clean_subject,
        "concepts": concepts,
        "questions": questions,
    }


def _normalize_pack_payload(raw_pack: dict, fallback_title: str, fallback_subject: str) -> dict:
    title = str(raw_pack.get("title") or fallback_title or "새 스터디 팩").strip()
    subject = str(raw_pack.get("subject") or fallback_subject or "일반 학습").strip()

    raw_concepts = raw_pack.get("concepts") or []
    concepts: list[dict] = []
    for idx, c in enumerate(raw_concepts, start=1):
        if not isinstance(c, dict):
            continue
        cid = str(c.get("id") or f"c_{idx}")
        day = int(c.get("day") or ((idx - 1) % 14) + 1)
        day = max(1, min(14, day))
        item: dict = {
            "id": cid,
            "day": day,
            "title": str(c.get("title") or f"개념 {idx}").strip(),
            "subject": str(c.get("subject") or subject).strip(),
            "summary": str(c.get("summary") or "").strip(),
            "keywords": [str(k).strip() for k in (c.get("keywords") or []) if str(k).strip()],
        }
        for str_key in ("tldr", "mnemonic", "pitfall", "key_point"):
            val = c.get(str_key)
            if isinstance(val, str) and val.strip():
                item[str_key] = val.strip()
        if isinstance(c.get("bullets"), list):
            bullets = [str(b).strip() for b in c["bullets"] if str(b).strip()]
            if bullets:
                item["bullets"] = bullets
        if isinstance(c.get("examples"), list):
            examples = []
            for ex in c["examples"]:
                if isinstance(ex, dict):
                    expr = str(ex.get("expr") or "").strip()
                    meaning = str(ex.get("meaning") or "").strip()
                    if expr or meaning:
                        examples.append({"expr": expr, "meaning": meaning})
                elif isinstance(ex, str) and ex.strip():
                    examples.append({"expr": ex.strip(), "meaning": ""})
            if examples:
                item["examples"] = examples
        if isinstance(c.get("quick_check"), dict):
            qc_raw = c["quick_check"]
            qc_q = str(qc_raw.get("q") or "").strip()
            qc_a = str(qc_raw.get("a") or "").strip()
            qc_wrong = str(qc_raw.get("wrong") or "").strip()
            if qc_q and qc_a:
                qc_obj = {"q": qc_q, "a": qc_a}
                if qc_wrong:
                    qc_obj["wrong"] = qc_wrong
                item["quick_check"] = qc_obj
        ex_single = c.get("example")
        if isinstance(ex_single, str) and ex_single.strip():
            item["example"] = ex_single.strip()
        elif isinstance(ex_single, dict) and ex_single:
            item["example"] = dict(ex_single)
        if isinstance(c.get("tags"), list):
            tags = [str(t).strip() for t in c["tags"] if str(t).strip()]
            if tags:
                item["tags"] = tags
        if isinstance(c.get("deep_notes"), list):
            deep_notes = [str(n).strip() for n in c["deep_notes"] if str(n).strip()]
            if deep_notes:
                item["deep_notes"] = deep_notes
        if isinstance(c.get("comparison"), list):
            cmp_rows = []
            for row in c["comparison"]:
                if isinstance(row, dict):
                    left = str(row.get("left") or "").strip()
                    right = str(row.get("right") or "").strip()
                    note = str(row.get("note") or "").strip()
                    if left or right or note:
                        cmp_rows.append({"left": left, "right": right, "note": note})
            if cmp_rows:
                item["comparison"] = cmp_rows
        if isinstance(c.get("quick_check_2"), dict):
            qc2_raw = c["quick_check_2"]
            qc2_q = str(qc2_raw.get("q") or "").strip()
            qc2_a = str(qc2_raw.get("a") or "").strip()
            qc2_wrong = str(qc2_raw.get("wrong") or "").strip()
            if qc2_q and qc2_a:
                qc2_obj = {"q": qc2_q, "a": qc2_a}
                if qc2_wrong:
                    qc2_obj["wrong"] = qc2_wrong
                item["quick_check_2"] = qc2_obj
        concepts.append(item)

    raw_questions = raw_pack.get("questions") or []
    questions: list[dict] = []
    for idx, q in enumerate(raw_questions, start=1):
        if not isinstance(q, dict):
            continue
        qtype = str(q.get("type") or "mcq").strip().lower()
        if qtype not in ("mcq", "ox", "cloze"):
            qtype = "mcq"
        choices = [str(ch) for ch in (q.get("choices") or []) if str(ch).strip()]
        if qtype == "ox":
            choices = ["O", "X"]
        answer = str(q.get("answer") or (choices[0] if choices else "")).strip()
        if not choices and answer:
            choices = [answer]
        day = int(q.get("day") or ((idx - 1) % 14) + 1)
        day = max(1, min(14, day))
        diff = int(q.get("difficulty") or 1)
        diff = max(1, min(3, diff))
        accepted = [str(a) for a in (q.get("accepted_answers") or ([answer] if answer else []))]
        questions.append(
            {
                "id": str(q.get("id") or f"q_{idx}_{uuid.uuid4().hex[:4]}"),
                "day": day,
                "type": qtype,
                "prompt": str(q.get("prompt") or "").strip(),
                "choices": choices,
                "answer": answer,
                "accepted_answers": accepted,
                "explanation": str(q.get("explanation") or "").strip(),
                "difficulty": diff,
                "concept_id": str(q.get("concept_id") or (concepts[0]["id"] if concepts else "c_1")),
                "tags": [str(t) for t in (q.get("tags") or []) if str(t).strip()],
            }
        )

    total_days = max(
        [7]
        + [int(c.get("day") or 0) for c in concepts]
        + [int(q.get("day") or 0) for q in questions]
    )
    return {
        "title": title,
        "subject": subject,
        "total_days": total_days,
        "concepts": concepts,
        "questions": questions,
    }


def parse_study_payload(
    payload: dict,
    *,
    gemini_api_key: str = "",
    gemini_model: str = "gemini-2.5-flash",
    use_gemini: bool = False,
) -> dict:
    """Parse JSON upload payload into normalized concepts & questions.

    Accepts:
        {filename, mime_type, content_b64, raw_text, title, subject, target_mode, use_gemini}
    """
    filename = str(payload.get("filename") or "").strip()
    mime_type = str(payload.get("mime_type") or "").strip().lower()
    content_b64 = str(payload.get("content_b64") or "").strip()
    raw_text = str(payload.get("raw_text") or "").strip()
    title = str(payload.get("title") or "").strip()
    subject = str(payload.get("subject") or "").strip() or "일반 학습"
    target_mode = str(payload.get("target_mode") or "youth").strip().lower()
    if target_mode not in ("youth", "adult"):
        raise ValueError("target_mode는 youth 또는 adult여야 합니다.")

    if not title and filename:
        title = Path(filename).stem

    extracted_text = raw_text
    images_b64: list[dict] = []
    source_type = "paste" if raw_text and not content_b64 else "upload"

    if content_b64:
        clean_b64, prefix_mime = _strip_data_url_prefix(content_b64)
        if prefix_mime and not mime_type:
            mime_type = prefix_mime.lower()
        try:
            raw_bytes = base64.b64decode(clean_b64, validate=False)
        except Exception as exc:
            raise ValueError(f"Base64 파일 디코딩에 실패했습니다: {exc}") from exc

        ext = Path(filename).suffix.lower() if filename else ""

        if ext == ".pdf" or "pdf" in mime_type:
            pdf_text, pdf_imgs = extract_pdf(raw_bytes)
            extracted_text = (extracted_text + "\n" + pdf_text).strip() if extracted_text else pdf_text
            images_b64.extend(pdf_imgs)
        elif ext == ".docx" or "wordprocessingml" in mime_type:
            docx_text = extract_docx(raw_bytes)
            extracted_text = (extracted_text + "\n" + docx_text).strip() if extracted_text else docx_text
        elif ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif") or mime_type.startswith("image/"):
            images_b64.extend(extract_image(raw_bytes))
        elif ext in (".txt", ".md", ".csv", ".text", "") or mime_type.startswith("text/"):
            txt = _decode_text_bytes(raw_bytes)
            extracted_text = (extracted_text + "\n" + txt).strip() if extracted_text else txt
        else:
            # Best effort text fallback
            txt = _decode_text_bytes(raw_bytes)
            extracted_text = (extracted_text + "\n" + txt).strip() if extracted_text else txt

    if not extracted_text and not images_b64:
        raise ValueError("분석할 텍스트 또는 파일 내용이 비어 있습니다.")

    wants_gemini = bool(payload.get("use_gemini", use_gemini))
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    effective_key = (gemini_api_key or env_key).strip()

    parser_used = "offline"
    fallback_reason = None
    pack_data = None

    if wants_gemini and effective_key:
        try:
            pack_data = generate_pack_with_gemini(
                api_key=effective_key,
                model=gemini_model or "gemini-2.5-flash",
                title=title,
                subject=subject,
                target_mode=target_mode,
                extracted_text=extracted_text,
                images_b64=images_b64,
            )
            parser_used = "gemini"
        except Exception as exc:
            fallback_reason = str(exc)
            pack_data = None

    if pack_data is None:
        pack_data = parse_offline_text(
            text=extracted_text,
            title=title or f"{subject} 스터디 팩",
            subject=subject,
        )
        if fallback_reason:
            parser_used = "offline_fallback"

    normalized = _normalize_pack_payload(pack_data, title or f"{subject} 스터디 팩", subject)
    normalized["target_mode"] = target_mode
    normalized["source_type"] = source_type
    normalized["parser_used"] = parser_used
    if fallback_reason:
        normalized["fallback_reason"] = fallback_reason
    return normalized
