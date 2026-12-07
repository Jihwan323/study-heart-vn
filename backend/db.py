"""SQLite persistence layer for Study Romance VN."""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
import uuid

from backend.age_gate import calculate_age, hash_pin, is_adult_dob
from backend.demo_packs import BUILTIN_PACKS


DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "study_romance.db"


def _utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def get_connection(db_path: Path | str = DEFAULT_DB_PATH) -> sqlite3.Connection:
    path = Path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def init_db(db_path: Path | str = DEFAULT_DB_PATH) -> None:
    conn = get_connection(db_path)
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
                honorific TEXT NOT NULL DEFAULT '선배',
                dob TEXT NOT NULL,
                is_adult INTEGER NOT NULL DEFAULT 0,
                pin_hash TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_packs (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                subject TEXT NOT NULL,
                target_mode TEXT NOT NULL CHECK (target_mode IN ('youth', 'adult')),
                source_type TEXT NOT NULL DEFAULT 'custom',
                is_builtin INTEGER NOT NULL DEFAULT 0,
                concepts_json TEXT NOT NULL,
                questions_json TEXT NOT NULL,
                created_by TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS game_states (
                profile_id TEXT NOT NULL,
                mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
                pack_id TEXT NOT NULL,
                day INTEGER NOT NULL DEFAULT 1,
                phase TEXT NOT NULL DEFAULT 'morning',
                stats_json TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (profile_id, mode)
            );

            CREATE TABLE IF NOT EXISTS save_slots (
                id TEXT PRIMARY KEY,
                profile_id TEXT NOT NULL,
                mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
                slot_name TEXT NOT NULL,
                pack_id TEXT NOT NULL,
                day INTEGER NOT NULL,
                phase TEXT NOT NULL,
                state_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS srs_mistakes (
                id TEXT PRIMARY KEY,
                profile_id TEXT NOT NULL,
                mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
                pack_id TEXT NOT NULL,
                question_id TEXT NOT NULL,
                question_json TEXT NOT NULL,
                wrong_count INTEGER NOT NULL DEFAULT 1,
                resolved INTEGER NOT NULL DEFAULT 0,
                last_wrong_at TEXT NOT NULL,
                resolved_at TEXT,
                UNIQUE (profile_id, mode, pack_id, question_id)
            );

            CREATE TABLE IF NOT EXISTS cg_unlocks (
                profile_id TEXT NOT NULL,
                mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
                cg_id TEXT NOT NULL,
                character_id TEXT,
                unlocked_at TEXT NOT NULL,
                PRIMARY KEY (profile_id, mode, cg_id)
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )

        # Seed built-in study packs idempotently
        now = _utc_now()
        for pack in BUILTIN_PACKS:
            existing = conn.execute(
                "SELECT id FROM study_packs WHERE id = ?", (pack["id"],)
            ).fetchone()
            concepts_str = json.dumps(pack["concepts"], ensure_ascii=False)
            questions_str = json.dumps(pack["questions"], ensure_ascii=False)
            if existing is None:
                conn.execute(
                    """
                    INSERT INTO study_packs
                    (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, 1, ?, ?, NULL, ?, ?)
                    """,
                    (
                        pack["id"],
                        pack["title"],
                        pack["subject"],
                        pack["target_mode"],
                        pack["source_type"],
                        concepts_str,
                        questions_str,
                        now,
                        now,
                    ),
                )
            else:
                conn.execute(
                    """
                    UPDATE study_packs
                    SET title = ?, subject = ?, target_mode = ?, concepts_json = ?, questions_json = ?, updated_at = ?
                    WHERE id = ? AND is_builtin = 1
                    """,
                    (
                        pack["title"],
                        pack["subject"],
                        pack["target_mode"],
                        concepts_str,
                        questions_str,
                        now,
                        pack["id"],
                    ),
                )

        # Seed default settings if absent
        default_settings = {
            "gemini_api_key": "",
            "gemini_model": "gemini-2.5-flash",
            "use_gemini": "false",
        }
        for k, v in default_settings.items():
            conn.execute(
                """
                INSERT OR IGNORE INTO settings (key, value, updated_at)
                VALUES (?, ?, ?)
                """,
                (k, v, now),
            )

        conn.commit()
    finally:
        conn.close()


def _row_to_profile(row: sqlite3.Row | None, include_pin_hash: bool = False) -> dict | None:
    if row is None:
        return None
    is_adult = is_adult_dob(row["dob"])
    data = {
        "id": row["id"],
        "name": row["name"],
        "gender": row["gender"],
        "honorific": row["honorific"],
        "dob": row["dob"],
        "age": calculate_age(row["dob"]),
        "is_adult": is_adult,
        "has_pin": bool(row["pin_hash"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }
    if include_pin_hash:
        data["pin_hash"] = row["pin_hash"]
    return data


def list_profiles(db_path: Path | str = DEFAULT_DB_PATH) -> list[dict]:
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            "SELECT * FROM profiles ORDER BY created_at ASC"
        ).fetchall()
        return [_row_to_profile(r) for r in rows]
    finally:
        conn.close()


def get_profile(
    profile_id: str,
    *,
    include_pin_hash: bool = False,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict | None:
    conn = get_connection(db_path)
    try:
        row = conn.execute(
            "SELECT * FROM profiles WHERE id = ?", (profile_id,)
        ).fetchone()
        return _row_to_profile(row, include_pin_hash=include_pin_hash)
    finally:
        conn.close()


def create_profile(
    *,
    name: str,
    gender: str,
    dob: str,
    honorific: str = "선배",
    pin: str | None = None,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    clean_name = (name or "").strip()
    if not clean_name:
        raise ValueError("이름을 입력해주세요.")
    if len(clean_name) > 30:
        raise ValueError("이름은 30자 이하로 입력해주세요.")

    clean_gender = (gender or "").strip().lower()
    if clean_gender not in ("male", "female"):
        raise ValueError("성별은 male 또는 female이어야 합니다.")

    clean_honorific = (honorific or "선배").strip() or "선배"
    adult_flag = is_adult_dob(dob)

    pin_hash = None
    if pin and str(pin).strip():
        if not adult_flag:
            raise ValueError("PIN 잠금은 성인 프로필에만 설정할 수 있습니다.")
        pin_hash = hash_pin(str(pin))

    profile_id = f"prof_{uuid.uuid4().hex[:10]}"
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO profiles (id, name, gender, honorific, dob, is_adult, pin_hash, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                profile_id,
                clean_name,
                clean_gender,
                clean_honorific,
                dob.strip(),
                1 if adult_flag else 0,
                pin_hash,
                now,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_profile(profile_id, db_path=db_path)


def delete_profile(profile_id: str, db_path: Path | str = DEFAULT_DB_PATH) -> bool:
    conn = get_connection(db_path)
    try:
        cur = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
        if cur.rowcount == 0:
            conn.commit()
            return False
        conn.execute("DELETE FROM game_states WHERE profile_id = ?", (profile_id,))
        conn.execute("DELETE FROM save_slots WHERE profile_id = ?", (profile_id,))
        conn.execute("DELETE FROM srs_mistakes WHERE profile_id = ?", (profile_id,))
        conn.execute("DELETE FROM cg_unlocks WHERE profile_id = ?", (profile_id,))
        conn.commit()
        return True
    finally:
        conn.close()


def _row_to_pack(row: sqlite3.Row | None) -> dict | None:
    if row is None:
        return None
    concepts = json.loads(row["concepts_json"])
    for c in concepts:
        if isinstance(c, dict):
            if "keywords" not in c:
                c["keywords"] = []
            if "key_point" not in c:
                c["key_point"] = ", ".join(c["keywords"]) if c["keywords"] else c.get("title", "")
    questions = json.loads(row["questions_json"])
    for q in questions:
        if isinstance(q, dict):
            opts = q.get("choices") if q.get("choices") is not None else q.get("options", [])
            q["choices"] = list(opts)
            q["options"] = list(opts)
            if "tags" not in q or q["tags"] is None:
                q["tags"] = []
    total_days = max(
        [7]
        + [int(c.get("day") or 0) for c in concepts if isinstance(c, dict)]
        + [int(q.get("day") or 0) for q in questions if isinstance(q, dict)]
    )
    return {
        "id": row["id"],
        "title": row["title"],
        "subject": row["subject"],
        "target_mode": row["target_mode"],
        "source_type": row["source_type"],
        "is_builtin": bool(row["is_builtin"]),
        "total_days": total_days,
        "concepts": concepts,
        "questions": questions,
        "concept_count": len(concepts),
        "question_count": len(questions),
        "created_by": row["created_by"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_packs(
    *,
    mode: str | None = None,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> list[dict]:
    conn = get_connection(db_path)
    try:
        if mode in ("youth", "adult"):
            rows = conn.execute(
                "SELECT * FROM study_packs WHERE target_mode = ? ORDER BY is_builtin DESC, created_at DESC",
                (mode,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM study_packs ORDER BY is_builtin DESC, created_at DESC"
            ).fetchall()
        return [_row_to_pack(r) for r in rows]
    finally:
        conn.close()


def get_pack(pack_id: str, db_path: Path | str = DEFAULT_DB_PATH) -> dict | None:
    conn = get_connection(db_path)
    try:
        row = conn.execute(
            "SELECT * FROM study_packs WHERE id = ?", (pack_id,)
        ).fetchone()
        return _row_to_pack(row)
    finally:
        conn.close()


def create_pack(
    *,
    title: str,
    subject: str,
    target_mode: str,
    concepts: list[dict],
    questions: list[dict],
    source_type: str = "custom",
    created_by: str | None = None,
    pack_id: str | None = None,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    clean_title = (title or "").strip() or "새 스터디 팩"
    clean_subject = (subject or "").strip() or "일반 학습"
    mode = (target_mode or "youth").strip().lower()
    if mode not in ("youth", "adult"):
        raise ValueError("target_mode는 youth 또는 adult여야 합니다.")

    pid = pack_id or f"pack_{uuid.uuid4().hex[:10]}"
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO study_packs
            (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
            """,
            (
                pid,
                clean_title,
                clean_subject,
                mode,
                source_type,
                json.dumps(concepts, ensure_ascii=False),
                json.dumps(questions, ensure_ascii=False),
                created_by,
                now,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_pack(pid, db_path=db_path)


def update_pack(
    pack_id: str,
    updates: dict,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict | None:
    existing = get_pack(pack_id, db_path=db_path)
    if existing is None:
        return None
    title = (updates.get("title") if "title" in updates else existing["title"]) or existing["title"]
    subject = (updates.get("subject") if "subject" in updates else existing["subject"]) or existing["subject"]
    concepts = updates.get("concepts", existing["concepts"])
    questions = updates.get("questions", existing["questions"])
    target_mode = updates.get("target_mode", existing["target_mode"])
    if target_mode not in ("youth", "adult"):
        raise ValueError("target_mode는 youth 또는 adult여야 합니다.")

    now = _utc_now()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            UPDATE study_packs
            SET title = ?, subject = ?, target_mode = ?, concepts_json = ?, questions_json = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                str(title).strip(),
                str(subject).strip(),
                target_mode,
                json.dumps(concepts, ensure_ascii=False),
                json.dumps(questions, ensure_ascii=False),
                now,
                pack_id,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_pack(pack_id, db_path=db_path)


def delete_pack(pack_id: str, db_path: Path | str = DEFAULT_DB_PATH) -> bool:
    existing = get_pack(pack_id, db_path=db_path)
    if existing is None:
        return False
    if existing["is_builtin"]:
        raise PermissionError("기본 내장 스터디 팩은 삭제할 수 없습니다.")
    conn = get_connection(db_path)
    try:
        cur = conn.execute("DELETE FROM study_packs WHERE id = ?", (pack_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def _default_pack_id_for_mode(mode: str) -> str:
    return "demo_adult_pack" if mode == "adult" else "demo_youth_pack"


def get_game_state(
    profile_id: str,
    mode: str,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    conn = get_connection(db_path)
    try:
        row = conn.execute(
            "SELECT * FROM game_states WHERE profile_id = ? AND mode = ?",
            (profile_id, mode),
        ).fetchone()
        if row is None:
            return {
                "profile_id": profile_id,
                "mode": mode,
                "pack_id": _default_pack_id_for_mode(mode),
                "day": 1,
                "phase": "morning",
                "stats": {
                    "affinity": {},
                    "mastered_concepts": [],
                    "answered_questions": {},
                    "correct_count": 0,
                    "total_answered": 0,
                    "combo": 0,
                    "max_combo": 0,
                    "completed_dates": [],
                    "completed_nights": [],
                    "ending": None,
                },
                "updated_at": None,
            }
        return {
            "profile_id": row["profile_id"],
            "mode": row["mode"],
            "pack_id": row["pack_id"],
            "day": row["day"],
            "phase": row["phase"],
            "stats": json.loads(row["stats_json"]),
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def save_game_state(
    *,
    profile_id: str,
    mode: str,
    pack_id: str,
    day: int,
    phase: str,
    stats: dict,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO game_states (profile_id, mode, pack_id, day, phase, stats_json, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(profile_id, mode) DO UPDATE SET
                pack_id = excluded.pack_id,
                day = excluded.day,
                phase = excluded.phase,
                stats_json = excluded.stats_json,
                updated_at = excluded.updated_at
            """,
            (
                profile_id,
                mode,
                pack_id,
                int(day),
                str(phase),
                json.dumps(stats or {}, ensure_ascii=False),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_game_state(profile_id, mode, db_path=db_path)


def list_save_slots(
    profile_id: str,
    mode: str,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> list[dict]:
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            """
            SELECT * FROM save_slots
            WHERE profile_id = ? AND mode = ?
            ORDER BY created_at DESC
            """,
            (profile_id, mode),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "profile_id": r["profile_id"],
                "mode": r["mode"],
                "slot_name": r["slot_name"],
                "pack_id": r["pack_id"],
                "day": r["day"],
                "phase": r["phase"],
                "state": json.loads(r["state_json"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def create_save_slot(
    *,
    profile_id: str,
    mode: str,
    slot_name: str,
    pack_id: str,
    day: int,
    phase: str,
    state: dict,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    sid = f"save_{uuid.uuid4().hex[:10]}"
    now = _utc_now()
    clean_slot = (slot_name or "").strip() or f"D-{max(0, 8 - int(day))} 세이브"
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO save_slots (id, profile_id, mode, slot_name, pack_id, day, phase, state_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sid,
                profile_id,
                mode,
                clean_slot,
                pack_id,
                int(day),
                str(phase),
                json.dumps(state or {}, ensure_ascii=False),
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM save_slots WHERE id = ?", (sid,)).fetchone()
        return {
            "id": row["id"],
            "profile_id": row["profile_id"],
            "mode": row["mode"],
            "slot_name": row["slot_name"],
            "pack_id": row["pack_id"],
            "day": row["day"],
            "phase": row["phase"],
            "state": json.loads(row["state_json"]),
            "created_at": row["created_at"],
        }
    finally:
        conn.close()


def get_save_slot(save_id: str, db_path: Path | str = DEFAULT_DB_PATH) -> dict | None:
    conn = get_connection(db_path)
    try:
        row = conn.execute("SELECT * FROM save_slots WHERE id = ?", (save_id,)).fetchone()
        if row is None:
            return None
        return {
            "id": row["id"],
            "profile_id": row["profile_id"],
            "mode": row["mode"],
            "slot_name": row["slot_name"],
            "pack_id": row["pack_id"],
            "day": row["day"],
            "phase": row["phase"],
            "state": json.loads(row["state_json"]),
            "created_at": row["created_at"],
        }
    finally:
        conn.close()


def delete_save_slot(save_id: str, db_path: Path | str = DEFAULT_DB_PATH) -> bool:
    conn = get_connection(db_path)
    try:
        cur = conn.execute("DELETE FROM save_slots WHERE id = ?", (save_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def list_srs_mistakes(
    profile_id: str,
    mode: str,
    *,
    include_resolved: bool = False,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> list[dict]:
    conn = get_connection(db_path)
    try:
        if include_resolved:
            rows = conn.execute(
                """
                SELECT * FROM srs_mistakes
                WHERE profile_id = ? AND mode = ?
                ORDER BY resolved ASC, last_wrong_at DESC
                """,
                (profile_id, mode),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM srs_mistakes
                WHERE profile_id = ? AND mode = ? AND resolved = 0
                ORDER BY last_wrong_at DESC
                """,
                (profile_id, mode),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "profile_id": r["profile_id"],
                "mode": r["mode"],
                "pack_id": r["pack_id"],
                "question_id": r["question_id"],
                "question": json.loads(r["question_json"]),
                "wrong_count": r["wrong_count"],
                "resolved": bool(r["resolved"]),
                "last_wrong_at": r["last_wrong_at"],
                "resolved_at": r["resolved_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def record_srs_mistake(
    *,
    profile_id: str,
    mode: str,
    pack_id: str,
    question: dict,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    qid = str(question.get("id") or f"q_{uuid.uuid4().hex[:8]}")
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        existing = conn.execute(
            """
            SELECT id, wrong_count FROM srs_mistakes
            WHERE profile_id = ? AND mode = ? AND pack_id = ? AND question_id = ?
            """,
            (profile_id, mode, pack_id, qid),
        ).fetchone()
        q_json = json.dumps(question, ensure_ascii=False)
        if existing is None:
            mid = f"srs_{uuid.uuid4().hex[:10]}"
            conn.execute(
                """
                INSERT INTO srs_mistakes
                (id, profile_id, mode, pack_id, question_id, question_json, wrong_count, resolved, last_wrong_at, resolved_at)
                VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, NULL)
                """,
                (mid, profile_id, mode, pack_id, qid, q_json, now),
            )
        else:
            mid = existing["id"]
            conn.execute(
                """
                UPDATE srs_mistakes
                SET question_json = ?, wrong_count = wrong_count + 1, resolved = 0, last_wrong_at = ?, resolved_at = NULL
                WHERE id = ?
                """,
                (q_json, now, mid),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM srs_mistakes WHERE id = ?", (mid,)).fetchone()
        return {
            "id": row["id"],
            "profile_id": row["profile_id"],
            "mode": row["mode"],
            "pack_id": row["pack_id"],
            "question_id": row["question_id"],
            "question": json.loads(row["question_json"]),
            "wrong_count": row["wrong_count"],
            "resolved": bool(row["resolved"]),
            "last_wrong_at": row["last_wrong_at"],
            "resolved_at": row["resolved_at"],
        }
    finally:
        conn.close()


def resolve_srs_mistake(
    *,
    profile_id: str,
    mode: str,
    mistake_id: str | None = None,
    question_id: str | None = None,
    pack_id: str | None = None,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict | None:
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        row = None
        if mistake_id:
            row = conn.execute(
                "SELECT * FROM srs_mistakes WHERE id = ? AND profile_id = ? AND mode = ?",
                (mistake_id, profile_id, mode),
            ).fetchone()
        elif question_id:
            if pack_id:
                row = conn.execute(
                    """
                    SELECT * FROM srs_mistakes
                    WHERE profile_id = ? AND mode = ? AND pack_id = ? AND question_id = ?
                    """,
                    (profile_id, mode, pack_id, question_id),
                ).fetchone()
            else:
                row = conn.execute(
                    """
                    SELECT * FROM srs_mistakes
                    WHERE profile_id = ? AND mode = ? AND question_id = ?
                    ORDER BY last_wrong_at DESC LIMIT 1
                    """,
                    (profile_id, mode, question_id),
                ).fetchone()
        if row is None:
            return None

        conn.execute(
            "UPDATE srs_mistakes SET resolved = 1, resolved_at = ? WHERE id = ?",
            (now, row["id"]),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM srs_mistakes WHERE id = ?", (row["id"],)
        ).fetchone()
        return {
            "id": updated["id"],
            "profile_id": updated["profile_id"],
            "mode": updated["mode"],
            "pack_id": updated["pack_id"],
            "question_id": updated["question_id"],
            "question": json.loads(updated["question_json"]),
            "wrong_count": updated["wrong_count"],
            "resolved": bool(updated["resolved"]),
            "last_wrong_at": updated["last_wrong_at"],
            "resolved_at": updated["resolved_at"],
        }
    finally:
        conn.close()


def list_cg_unlocks(
    profile_id: str,
    mode: str,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> list[dict]:
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            """
            SELECT * FROM cg_unlocks
            WHERE profile_id = ? AND mode = ?
            ORDER BY unlocked_at ASC
            """,
            (profile_id, mode),
        ).fetchall()
        return [
            {
                "profile_id": r["profile_id"],
                "mode": r["mode"],
                "cg_id": r["cg_id"],
                "character_id": r["character_id"],
                "unlocked_at": r["unlocked_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def unlock_cg(
    *,
    profile_id: str,
    mode: str,
    cg_id: str,
    character_id: str | None = None,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    clean_cg = (cg_id or "").strip()
    if not clean_cg:
        raise ValueError("cg_id가 필요합니다.")
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT OR IGNORE INTO cg_unlocks (profile_id, mode, cg_id, character_id, unlocked_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (profile_id, mode, clean_cg, character_id, now),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM cg_unlocks WHERE profile_id = ? AND mode = ? AND cg_id = ?",
            (profile_id, mode, clean_cg),
        ).fetchone()
        return {
            "profile_id": row["profile_id"],
            "mode": row["mode"],
            "cg_id": row["cg_id"],
            "character_id": row["character_id"],
            "unlocked_at": row["unlocked_at"],
        }
    finally:
        conn.close()


def get_settings(
    *,
    mask_secrets: bool = True,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    conn = get_connection(db_path)
    try:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        raw = {r["key"]: r["value"] for r in rows}
    finally:
        conn.close()

    api_key = raw.get("gemini_api_key", "")
    result = {
        "gemini_model": raw.get("gemini_model", "gemini-2.5-flash"),
        "use_gemini": raw.get("use_gemini", "false").lower() == "true",
        "has_gemini_key": bool(api_key),
    }
    if mask_secrets:
        if api_key:
            tail = api_key[-4:] if len(api_key) >= 4 else "****"
            result["gemini_api_key"] = f"****{tail}"
        else:
            result["gemini_api_key"] = ""
    else:
        result["gemini_api_key"] = api_key
    return result


def update_settings(
    updates: dict,
    db_path: Path | str = DEFAULT_DB_PATH,
) -> dict:
    now = _utc_now()
    conn = get_connection(db_path)
    try:
        if "gemini_api_key" in updates and updates["gemini_api_key"] is not None:
            val = str(updates["gemini_api_key"]).strip()
            # Ignore masked placeholder if frontend sends back ****xxxx unchanged
            if not val.startswith("****"):
                conn.execute(
                    """
                    INSERT INTO settings (key, value, updated_at) VALUES ('gemini_api_key', ?, ?)
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
                    """,
                    (val, now),
                )
        if "gemini_model" in updates and updates["gemini_model"]:
            conn.execute(
                """
                INSERT INTO settings (key, value, updated_at) VALUES ('gemini_model', ?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
                """,
                (str(updates["gemini_model"]).strip(), now),
            )
        if "use_gemini" in updates:
            flag = "true" if bool(updates["use_gemini"]) else "false"
            conn.execute(
                """
                INSERT INTO settings (key, value, updated_at) VALUES ('use_gemini', ?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
                """,
                (flag, now),
            )
        conn.commit()
    finally:
        conn.close()
    return get_settings(mask_secrets=True, db_path=db_path)
