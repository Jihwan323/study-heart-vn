-- Study & Romance VN — Cloudflare D1 Schema (matches backend/db.py)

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
