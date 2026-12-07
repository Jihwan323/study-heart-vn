"""Modular 14-day (8-hour) deep curriculum extensions for built-in Study Packs."""

from __future__ import annotations

import copy


def c_entry(
    cid: str,
    day: int,
    title: str,
    subject: str,
    summary: str,
    keywords: list[str],
    *,
    tldr: str,
    bullets: list[str],
    examples: list[dict[str, str]],
    mnemonic: str,
    pitfall: str,
    quick_check: dict[str, str],
    deep_notes: list[str],
    comparison: list[dict[str, str]],
    quick_check_2: dict[str, str],
) -> dict:
    """Create a rich 4-step concept entry for Days 8-14."""
    return {
        "id": cid,
        "day": day,
        "title": title,
        "subject": subject,
        "summary": summary,
        "keywords": keywords,
        "tldr": tldr,
        "bullets": bullets,
        "examples": examples,
        "mnemonic": mnemonic,
        "pitfall": pitfall,
        "quick_check": quick_check,
        "deep_notes": deep_notes,
        "comparison": comparison,
        "quick_check_2": quick_check_2,
    }


def q_entry(
    qid: str,
    day: int,
    qtype: str,
    tags: list[str],
    prompt: str,
    choices: list[str],
    answer: str,
    explanation: str,
    difficulty: int,
    concept_id: str,
    accepted_answers: list[str] | None = None,
) -> dict:
    """Create a validated quiz question entry for Days 8-14."""
    if qtype == "ox":
        choices = ["O", "X"]
    assert answer in choices, f"{qid}: answer {answer!r} not in choices {choices!r}"
    item = {
        "id": qid,
        "day": day,
        "type": qtype,
        "tags": tags,
        "prompt": prompt,
        "choices": choices,
        "answer": answer,
        "explanation": explanation,
        "difficulty": difficulty,
        "concept_id": concept_id,
    }
    if accepted_answers:
        item["accepted_answers"] = accepted_answers
    return item


def build_default_enrichment(c: dict) -> dict:
    """Deterministic domain-faithful enrichment fallback for existing Days 1-7 concepts."""
    title = str(c.get("title") or "핵심 개념").strip()
    summary = str(c.get("summary") or "").strip()
    tldr = str(c.get("tldr") or "").strip()
    bullets = list(c.get("bullets") or [])
    examples = list(c.get("examples") or [])
    kws = [str(k).strip() for k in (c.get("keywords") or []) if str(k).strip()]
    kw1 = kws[0] if len(kws) > 0 else title
    kw2 = kws[1] if len(kws) > 1 else "핵심 조건"
    kw3 = kws[2] if len(kws) > 2 else "실전 적용"

    note1 = summary or f"「{title}」은(는) {tldr}의 원리를 정확히 이해하고 상황별 예외를 가려내는 것이 핵심입니다."
    note2 = (
        f"실제 시험이나 현장 회화에서는 「{kw1}」과(와) 「{kw2}」의 차이를 묻는 선택지가 자주 출제됩니다. "
        + (bullets[0] if bullets else f"{title}의 조건을 먼저 확인하세요.")
    )

    ex0 = examples[0] if examples else {"expr": kw1, "meaning": tldr or title}
    cmp_rows = [
        {
            "left": f"{kw1} (기본 원리)",
            "right": f"{kw2} (비교·예외)",
            "note": bullets[1] if len(bullets) > 1 else (tldr or f"{title} 적용 기준 구분"),
        },
        {
            "left": ex0.get("expr", kw1),
            "right": kw3,
            "note": str(c.get("pitfall") or "문맥과 조건·예외 여부를 반드시 함께 점검하세요."),
        },
    ]

    qc2_a = bullets[1] if len(bullets) > 1 else (bullets[0] if bullets else tldr)
    if len(qc2_a) > 76:
        qc2_a = qc2_a[:75].rstrip() + "…"
    qc2_wrong = f"{kw1}은(는) 상황·문맥이나 예외 조건과 무관하게 언제나 동일한 형태/결론만 사용한다."
    if qc2_a == qc2_wrong:
        qc2_wrong = "실전 적용 시 핵심 조건을 확인하지 않고 무조건 반대로 처리한다."

    return {
        "deep_notes": [note1, note2],
        "comparison": cmp_rows,
        "quick_check_2": {
            "q": f"「{title}」 심화 체크: 다음 중 실전 적용 설명으로 옳은 것은?",
            "a": qc2_a,
            "wrong": qc2_wrong,
        },
    }


def apply_pack_extension(
    pack: dict,
    *,
    enrichments: dict[str, dict] | None = None,
    extra_concepts: list[dict] | None = None,
    extra_questions: list[dict] | None = None,
    new_title: str | None = None,
    total_days: int = 14,
) -> dict:
    """Enrich Days 1-7 concepts with deep fields and append Days 8-14 curriculum."""
    enrich_map = enrichments or {}
    if new_title:
        pack["title"] = new_title
    pack["total_days"] = total_days

    for c in pack.get("concepts", []):
        cid = c.get("id", "")
        patch = copy.deepcopy(enrich_map.get(cid) or {})
        fallback = build_default_enrichment(c)
        c["deep_notes"] = patch.get("deep_notes") or fallback["deep_notes"]
        c["comparison"] = patch.get("comparison") or fallback["comparison"]
        if patch.get("extra_examples"):
            existing_exprs = {ex.get("expr") for ex in c.get("examples", []) if isinstance(ex, dict)}
            for ex in patch["extra_examples"]:
                if ex.get("expr") not in existing_exprs and len(c.get("examples", [])) < 3:
                    c.setdefault("examples", []).append(ex)
        c["quick_check_2"] = patch.get("quick_check_2") or fallback["quick_check_2"]

    if extra_concepts:
        existing_cids = {c["id"] for c in pack.get("concepts", [])}
        for c in extra_concepts:
            if c["id"] not in existing_cids:
                pack["concepts"].append(copy.deepcopy(c))
                existing_cids.add(c["id"])

    if extra_questions:
        existing_qids = {q["id"] for q in pack.get("questions", [])}
        for q in extra_questions:
            if q["id"] not in existing_qids:
                pack["questions"].append(copy.deepcopy(q))
                existing_qids.add(q["id"])

    return pack
