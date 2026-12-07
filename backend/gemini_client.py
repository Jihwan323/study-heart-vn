"""Gemini REST API client using standard library urllib.request (no extra SDK required)."""

from __future__ import annotations

import json
import urllib.error
import urllib.request


GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"


def build_study_pack_prompt(
    *,
    title: str,
    subject: str,
    target_mode: str,
    extracted_text: str,
) -> str:
    tone_note = (
        "고등학교 내신·수능 수준에 맞는 명확하고 친절한 학습 노트"
        if target_mode == "youth"
        else "대학 전공·자격증·실무 심화 수준에 맞는 정밀하고 깊이 있는 기출 노트"
    )
    return (
        f"당신은 한국어 학습 콘텐츠 설계 전문가입니다. 다음 자료를 바탕으로 {tone_note} 형태의 "
        f"7~14일 완성 스터디 팩 JSON을 생성하세요.\n\n"
        f"- 제목 힌트: {title}\n"
        f"- 과목 힌트: {subject}\n"
        f"- 타겟 모드: {target_mode}\n\n"
        "반드시 아래 JSON 스키마만 출력하세요:\n"
        "{\n"
        '  "title": "스터디 팩 제목",\n'
        '  "subject": "과목명",\n'
        '  "concepts": [\n'
        "    {\n"
        '      "id": "c1",\n'
        '      "day": 1,\n'
        '      "title": "핵심 개념 제목",\n'
        '      "subject": "세부 과목",\n'
        '      "summary": "2~4문장 핵심 요약",\n'
        '      "keywords": ["키워드1", "키워드2"],\n'
        '      "tldr": "한 줄 핵심 요약 (권장)",\n'
        '      "bullets": ["핵심 포인트 1", "핵심 포인트 2", "핵심 포인트 3"],\n'
        '      "examples": [{"expr": "예시 표현/공식", "meaning": "의미 및 해설"}],\n'
        '      "deep_notes": ["심화 원리 설명 1", "심화 원리 설명 2"],\n'
        '      "comparison": [{"left": "개념 A", "right": "개념 B", "note": "핵심 차이점"}],\n'
        '      "mnemonic": "기억법/암기 팁",\n'
        '      "pitfall": "자주 틀리는 함정/주의점",\n'
        '      "quick_check": {"q": "미니 확인 질문", "a": "정답", "wrong": "오답 선지"},\n'
        '      "quick_check_2": {"q": "실전 응용 질문", "a": "정답", "wrong": "오답 선지"}\n'
        "    }\n"
        "  ],\n"
        '  "questions": [\n'
        "    {\n"
        '      "id": "q1",\n'
        '      "day": 1,\n'
        '      "type": "mcq | ox | cloze",\n'
        '      "prompt": "문제 지문 (cloze인 경우 빈칸을 [ ___ ]로 표기)",\n'
        '      "choices": ["선택지1", "선택지2", "선택지3", "선택지4"],\n'
        '      "answer": "정답 텍스트 (ox는 O 또는 X)",\n'
        '      "accepted_answers": ["정답 텍스트"],\n'
        '      "explanation": "핵심 해설",\n'
        '      "difficulty": 1,\n'
        '      "concept_id": "c1"\n'
        "    }\n"
        "  ]\n"
        "}\n\n"
        "규칙:\n"
        "1) concepts는 4~14개, day는 1~14 사이에 고르게 배분하며 가능하면 tldr, bullets, examples, deep_notes, comparison, mnemonic, pitfall, quick_check, quick_check_2 필드를 풍부하게 포함.\n"
        "2) questions는 8~20개, mcq / ox / cloze 유형을 고르게 섞어 출제.\n"
        "3) mcq는 choices 4개, ox는 choices [\"O\", \"X\"], cloze는 choices 4개(정답 1+오답 3) 포함.\n"
        "4) 모든 텍스트는 자연스러운 한국어로 작성.\n\n"
        "=== 학습 원문 ===\n"
        f"{extracted_text[:18000]}"
    )


def generate_pack_with_gemini(
    *,
    api_key: str,
    model: str = "gemini-2.5-flash",
    title: str = "",
    subject: str = "",
    target_mode: str = "youth",
    extracted_text: str = "",
    images_b64: list[dict] | None = None,
    timeout: int = 40,
) -> dict:
    """Call Gemini REST API and return parsed dict. Raises RuntimeError on failure."""
    clean_key = (api_key or "").strip()
    if not clean_key:
        raise RuntimeError("Gemini API 키가 설정되지 않았습니다.")

    model_name = (model or "gemini-2.5-flash").strip()
    url = GEMINI_ENDPOINT.format(model=model_name, api_key=clean_key)

    parts: list[dict] = [
        {
            "text": build_study_pack_prompt(
                title=title or "새 스터디 팩",
                subject=subject or "일반 학습",
                target_mode=target_mode,
                extracted_text=extracted_text or "(첨부 이미지에서 학습 내용을 추출하세요)",
            )
        }
    ]
    for img in (images_b64 or [])[:5]:
        b64_data = img.get("data_b64") or ""
        mime = img.get("mime_type") or "image/jpeg"
        if b64_data:
            parts.append({"inline_data": {"mime_type": mime, "data": b64_data}})

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.4,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw_body = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        raise RuntimeError(f"Gemini HTTP {exc.code}: {detail}") from exc
    except Exception as exc:
        raise RuntimeError(f"Gemini 요청 실패: {exc}") from exc

    try:
        envelope = json.loads(raw_body)
        text_out = envelope["candidates"][0]["content"]["parts"][0]["text"]
        cleaned = text_out.strip()
        if cleaned.startswith("```"):
            lines = cleaned.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            cleaned = "\n".join(lines).strip()
        parsed = json.loads(cleaned)
        if not isinstance(parsed, dict):
            raise ValueError("JSON root must be object")
        return parsed
    except Exception as exc:
        raise RuntimeError(f"Gemini 응답 파싱 실패: {exc}") from exc
