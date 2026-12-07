/**
 * STUDY // HEART — Cloudflare Workers + D1 Backend
 * Pure ES Module Worker matching server.py / public/js/api.js REST contracts.
 */

const BUILTIN_PACKS = [];

const ADULT_AGE = 19;
const MIN_BIRTH_YEAR = 1900;
const PIN_ITERATIONS = 100000;
const CIRCLED_MAP = { '①': 0, '②': 1, '③': 2, '④': 3, '⑤': 4 };
const BUILTIN_PACKS_VERSION = 'v13';

function expandBuiltinPacksPayload(data) {
  const basePacks = Array.isArray(data?.base) ? data.base : [];
  const byId = new Map(basePacks.map((p) => [p.id, p]));
  const deriveRules = Array.isArray(data?.derive) ? data.derive : [];
  const derived = [];
  for (const [youthId, adultId, title, subject, ypfx, apfx] of deriveRules) {
    const yp = byId.get(youthId);
    if (!yp) continue;
    derived.push({
      id: adultId,
      title,
      subject,
      target_mode: 'adult',
      source_type: 'builtin',
      is_builtin: true,
      total_days: yp.total_days || 14,
      concepts: yp.concepts.map((c) => ({ ...c, id: apfx + c.id.slice(ypfx.length) })),
      questions: yp.questions.map((q) => ({
        ...q,
        id: apfx + q.id.slice(ypfx.length),
        concept_id: apfx + q.concept_id.slice(ypfx.length),
      })),
    });
  }
  return [...basePacks, ...derived];
}

async function loadBuiltinPacks(assets, requestUrl) {
  if (assets && typeof assets.fetch === 'function' && requestUrl) {
    try {
      const resp = await assets.fetch(new Request(new URL('/data/builtin_packs.json', requestUrl)));
      if (resp && resp.ok) {
        const data = await resp.json();
        const expanded = expandBuiltinPacksPayload(data);
        if (expanded.length > 0) return expanded;
      }
    } catch (_err) {
      // Fall back to bundled BUILTIN_PACKS below.
    }
  }
  return BUILTIN_PACKS;
}

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
    honorific TEXT NOT NULL DEFAULT '선배',
    dob TEXT NOT NULL,
    is_adult INTEGER NOT NULL DEFAULT 0,
    pin_hash TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS study_packs (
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
  )`,
  `CREATE TABLE IF NOT EXISTS game_states (
    profile_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
    pack_id TEXT NOT NULL,
    day INTEGER NOT NULL DEFAULT 1,
    phase TEXT NOT NULL DEFAULT 'morning',
    stats_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, mode)
  )`,
  `CREATE TABLE IF NOT EXISTS save_slots (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
    slot_name TEXT NOT NULL,
    pack_id TEXT NOT NULL,
    day INTEGER NOT NULL,
    phase TEXT NOT NULL,
    state_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS srs_mistakes (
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
  )`,
  `CREATE TABLE IF NOT EXISTS cg_unlocks (
    profile_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('youth', 'adult')),
    cg_id TEXT NOT NULL,
    character_id TEXT,
    unlocked_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, mode, cg_id)
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];

let schemaReady = false;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function utcNowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function shortId(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

function errorResponse(status, message) {
  return jsonResponse(status, { error: message, status });
}

async function readJsonBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) return {};
  if (text.length > 20 * 1024 * 1024) {
    throw new HttpError(400, '요청 본문이 너무 큽니다.');
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new HttpError(400, `JSON 파싱 실패: ${err.message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'JSON 본문은 객체여야 합니다.');
  }
  return parsed;
}

// ---------------------------------------------------------------------------
// Age Gate & Web Crypto PBKDF2 PIN Hashing
// ---------------------------------------------------------------------------

function kstTodayParts() {
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
  };
}

function parseDob(dobStr) {
  if (typeof dobStr !== 'string') {
    throw new HttpError(400, '생년월일은 YYYY-MM-DD 형식이어야 합니다.');
  }
  const cleaned = dobStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
  if (!match) {
    throw new HttpError(400, '생년월일은 YYYY-MM-DD 형식이어야 합니다.');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_BIRTH_YEAR || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new HttpError(400, '유효하지 않은 생년월일입니다.');
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    throw new HttpError(400, '유효하지 않은 생년월일입니다.');
  }
  return { year, month, day };
}

function calculateAge(dobStr) {
  const dob = parseDob(dobStr);
  const today = kstTodayParts();
  if (
    dob.year > today.year ||
    (dob.year === today.year &&
      (dob.month > today.month || (dob.month === today.month && dob.day > today.day)))
  ) {
    throw new HttpError(400, '생년월일은 미래 날짜일 수 없습니다.');
  }
  const hadBirthday =
    today.month > dob.month || (today.month === dob.month && today.day >= dob.day);
  return today.year - dob.year - (hadBirthday ? 0 : 1);
}

function isAdultDob(dobStr) {
  return calculateAge(dobStr) >= ADULT_AGE;
}

function assertModeAllowed(profile, requestedMode) {
  const mode = String(requestedMode || 'youth').trim().toLowerCase();
  if (mode !== 'youth' && mode !== 'adult') {
    throw new HttpError(400, `지원하지 않는 모드입니다: ${requestedMode}`);
  }
  if (mode === 'adult') {
    if (!profile) {
      throw new HttpError(403, '성인 모드는 프로필 선택이 필요합니다.');
    }
    const adultOk = Boolean(profile.is_adult) && (!profile.dob || isAdultDob(String(profile.dob)));
    if (!adultOk) {
      throw new HttpError(403, '만 19세 이상 성인 프로필만 19+ 성인 모드에 접근할 수 있습니다.');
    }
  }
  return mode;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2(pin, saltBytes, iterations) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

async function hashPin(pin) {
  if (typeof pin !== 'string') {
    throw new HttpError(400, 'PIN은 문자열이어야 합니다.');
  }
  const cleaned = pin.trim();
  if (cleaned.length < 4 || cleaned.length > 16) {
    throw new HttpError(400, 'PIN은 4자리 이상 16자리 이하로 입력해주세요.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const dk = await derivePbkdf2(cleaned, salt, PIN_ITERATIONS);
  return `pbkdf2_sha256$${PIN_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(dk)}`;
}

async function verifyPin(pin, storedHash) {
  if (!storedHash || typeof pin !== 'string') return false;
  const parts = String(storedHash).split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!Number.isInteger(iterations) || iterations <= 0 || !salt || !expected) {
    return false;
  }
  if (iterations > 100000) {
    // Cloudflare Workers Web Crypto limits PBKDF2 iterations to 100,000
    return false;
  }
  const candidate = await derivePbkdf2(pin.trim(), salt, iterations);
  return constantTimeEqual(candidate, expected);
}

// ---------------------------------------------------------------------------
// D1 Schema Lazy Initialization
// ---------------------------------------------------------------------------

async function ensureSchema(db, assets, requestUrl) {
  if (!db) {
    throw new HttpError(500, 'D1 DB 바인딩(env.DB)이 구성되지 않았습니다.');
  }
  if (schemaReady) return;
  for (const ddl of DDL_STATEMENTS) {
    await db.prepare(ddl).run();
  }
  const now = utcNowIso();
  const verRow = await db
    .prepare("SELECT value FROM settings WHERE key = 'builtin_packs_version'")
    .first();
  if (!verRow || verRow.value !== BUILTIN_PACKS_VERSION) {
    const packsToSeed = await loadBuiltinPacks(assets, requestUrl);
    if (!packsToSeed.length) {
      throw new Error('Failed to load /data/builtin_packs.json');
    }
    const upsertSql = `INSERT INTO study_packs
           (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, NULL, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             subject = excluded.subject,
             target_mode = excluded.target_mode,
             concepts_json = excluded.concepts_json,
             questions_json = excluded.questions_json,
             updated_at = excluded.updated_at
           WHERE study_packs.is_builtin = 1`;
    for (let i = 0; i < packsToSeed.length; i += 6) {
      const chunk = packsToSeed.slice(i, i + 6);
      const stmts = chunk.map((pack) =>
        db
          .prepare(upsertSql)
          .bind(
            pack.id,
            pack.title,
            pack.subject,
            pack.target_mode,
            pack.source_type || 'builtin',
            JSON.stringify(pack.concepts),
            JSON.stringify(pack.questions),
            now,
            now,
          ),
      );
      await db.batch(stmts);
    }
    await db
      .prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('builtin_packs_version', BUILTIN_PACKS_VERSION, now)
      .run();
  }
  const defaults = [
    ['gemini_api_key', ''],
    ['gemini_model', 'gemini-2.5-flash'],
    ['use_gemini', 'false'],
  ];
  for (const [k, v] of defaults) {
    await db
      .prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
      .bind(k, v, now)
      .run();
  }
  schemaReady = true;
}

// ---------------------------------------------------------------------------
// Row Mappers
// ---------------------------------------------------------------------------

function rowToProfile(row, includePinHash = false) {
  if (!row) return null;
  const adult = isAdultDob(row.dob);
  const out = {
    id: row.id,
    name: row.name,
    gender: row.gender,
    honorific: row.honorific,
    dob: row.dob,
    age: calculateAge(row.dob),
    is_adult: adult,
    has_pin: Boolean(row.pin_hash),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
  if (includePinHash) {
    out.pin_hash = row.pin_hash;
  }
  return out;
}

function rowToPack(row) {
  if (!row) return null;
  const concepts = JSON.parse(row.concepts_json || '[]').map((c) => {
    if (!c || typeof c !== 'object') return c;
    const keywords = Array.isArray(c.keywords) ? c.keywords : [];
    return {
      ...c,
      keywords,
      key_point: c.key_point || (keywords.length ? keywords.join(', ') : c.title || ''),
    };
  });
  const questions = JSON.parse(row.questions_json || '[]').map((q) => {
    if (!q || typeof q !== 'object') return q;
    const opts = Array.isArray(q.choices)
      ? q.choices
      : Array.isArray(q.options)
        ? q.options
        : [];
    return {
      ...q,
      choices: [...opts],
      options: [...opts],
      tags: Array.isArray(q.tags) ? q.tags : [],
    };
  });
  const totalDays = Math.max(
    7,
    ...concepts.map((c) => Number(c?.day || 0)),
    ...questions.map((q) => Number(q?.day || 0)),
  );
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    target_mode: row.target_mode,
    source_type: row.source_type,
    is_builtin: Boolean(row.is_builtin),
    total_days: totalDays,
    concepts,
    questions,
    concept_count: concepts.length,
    question_count: questions.length,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function getProfileById(db, profileId, includePinHash = false) {
  const row = await db
    .prepare('SELECT * FROM profiles WHERE id = ?')
    .bind(profileId)
    .first();
  return rowToProfile(row, includePinHash);
}

async function resolveProfileAndMode(db, profileId, requestedMode) {
  let profile = null;
  if (profileId) {
    profile = await getProfileById(db, profileId, false);
    if (!profile) {
      throw new HttpError(404, '프로필을 찾을 수 없습니다.');
    }
  }
  const mode = assertModeAllowed(profile, requestedMode || 'youth');
  return { profile, mode };
}

async function requireProfileAndMode(db, profileId, requestedMode) {
  if (!profileId) {
    throw new HttpError(400, 'profile_id가 필요합니다.');
  }
  const profile = await getProfileById(db, profileId, false);
  if (!profile) {
    throw new HttpError(404, '프로필을 찾을 수 없습니다.');
  }
  const mode = assertModeAllowed(profile, requestedMode || 'youth');
  return { profile, mode };
}

async function getSettingsMap(db, maskSecrets = true) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  const raw = {};
  for (const r of results || []) {
    raw[r.key] = r.value;
  }
  const apiKey = raw.gemini_api_key || '';
  const out = {
    gemini_model: raw.gemini_model || 'gemini-2.5-flash',
    use_gemini: String(raw.use_gemini || 'false').toLowerCase() === 'true',
    has_gemini_key: Boolean(apiKey),
  };
  if (maskSecrets) {
    if (apiKey) {
      const tail = apiKey.length >= 4 ? apiKey.slice(-4) : '****';
      out.gemini_api_key = `****${tail}`;
    } else {
      out.gemini_api_key = '';
    }
  } else {
    out.gemini_api_key = apiKey;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Offline JS Study Parser & Gemini 2.5 Flash Client
// ---------------------------------------------------------------------------

function stripDataUrlPrefix(b64Str) {
  const text = String(b64Str || '').trim();
  if (text.startsWith('data:') && text.includes(';base64,')) {
    const idx = text.indexOf(';base64,');
    return {
      b64: text.slice(idx + 8),
      mime: text.slice(5, idx).toLowerCase(),
    };
  }
  return { b64: text, mime: '' };
}

function decodeBase64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function decodeUtf8Bytes(bytes) {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function extractNumberedQuestions(text, subject) {
  const lines = String(text || '').split(/\r?\n/);
  const questions = [];
  const qStartRe = /^(?:Q|문제)?\s*(\d{1,3})\s*[.)]\s+(.+)$/;
  const choiceRe = /^(?:([①②③④⑤])|(?:\(?(\d)\)|([A-Ea-e])[.)]))\s*(.+)$/;
  const ansRe = /^(?:정답|답|Answer)\s*[:：]\s*(.+)$/i;
  const expRe = /^(?:해설|풀이|설명|Explanation)\s*[:：]\s*(.+)$/i;

  let current = null;

  function flushCurrent() {
    if (!current) return;
    const prompt = current.prompt.trim();
    let choices = current.choices;
    const rawAns = (current.answerRaw || '').trim();
    const explanation = (current.explanation || '').trim();
    if (!prompt) {
      current = null;
      return;
    }

    let qType = 'mcq';
    let answer = '';
    const upperAns = rawAns.toUpperCase();

    if (!choices.length && ['O', 'X', '○', '×', 'TRUE', 'FALSE'].includes(upperAns)) {
      qType = 'ox';
      choices = ['O', 'X'];
      answer = ['O', '○', 'TRUE'].includes(upperAns) ? 'O' : 'X';
    } else if (choices.length) {
      if (rawAns in CIRCLED_MAP && CIRCLED_MAP[rawAns] < choices.length) {
        answer = choices[CIRCLED_MAP[rawAns]];
      } else if (/^\d+$/.test(rawAns) && Number(rawAns) >= 1 && Number(rawAns) <= choices.length) {
        answer = choices[Number(rawAns) - 1];
      } else if (rawAns.length === 1 && /^[A-Ea-e]$/.test(rawAns)) {
        const idx = rawAns.toUpperCase().charCodeAt(0) - 65;
        if (idx < choices.length) answer = choices[idx];
      } else if (rawAns) {
        const found = choices.find((ch) => ch === rawAns || ch.includes(rawAns));
        if (found) answer = found;
      }
      if (!answer) answer = choices[0];
    } else if (rawAns) {
      qType = 'cloze';
      answer = rawAns;
    } else {
      current = null;
      return;
    }

    const idxNum = questions.length + 1;
    const day = ((idxNum - 1) % 7) + 1;
    questions.push({
      id: `p_q${String(idxNum).padStart(2, '0')}`,
      day,
      type: qType,
      prompt,
      choices: choices.length ? choices : [answer, '해당 없음', '기타 개념', '모두 아님'],
      answer,
      accepted_answers: [answer],
      explanation: explanation || `${subject} 노트 핵심 문항입니다. 정답은 '${answer}'입니다.`,
      difficulty: qType === 'mcq' ? 2 : 1,
      concept_id: `p_c${((day - 1) % 7) + 1}`,
      tags: [],
    });
    current = null;
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const mQ = qStartRe.exec(line);
    if (mQ) {
      flushCurrent();
      current = { prompt: mQ[2].trim(), choices: [], answerRaw: '', explanation: '' };
      continue;
    }
    if (current) {
      const mAns = ansRe.exec(line);
      if (mAns) {
        current.answerRaw = mAns[1].trim();
        continue;
      }
      const mExp = expRe.exec(line);
      if (mExp) {
        current.explanation = mExp[1].trim();
        continue;
      }
      const mCh = choiceRe.exec(line);
      if (mCh) {
        const choiceText = mCh[4].trim();
        if (/[②③④]/.test(choiceText)) {
          for (const sp of line.split(/\s*[①②③④⑤]\s*/)) {
            if (sp.trim()) current.choices.push(sp.trim());
          }
        } else {
          current.choices.push(choiceText);
        }
        continue;
      }
      if (!current.choices.length && !current.answerRaw) {
        current.prompt += ` ${line}`;
      }
    }
  }
  flushCurrent();
  return questions;
}

function parseOfflineText(text, title, subject) {
  const cleanText = String(text || '').trim();
  const cleanSubject = String(subject || '').trim() || '사용자 노트';
  const cleanTitle = String(title || '').trim() || `${cleanSubject} 스터디 팩`;

  const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const defPairs = [];
  const sections = [];
  let curHeading = `${cleanSubject} 핵심 정리`;
  let curBody = [];

  const defRe = /^(?:[-*•]\s*)?([가-힣A-Za-z0-9_ ()/·]{2,35})\s*(?::|：| - |—)\s*(.{8,})$/;
  const korDefRe = /^([가-힣A-Za-z0-9_ ]{2,25})(?:이란|란|은|는)\s+(.{12,}[다임]\.?)$/;

  for (const line of lines) {
    if (/^(정답|해설|①|②|③|④)/.test(line)) continue;
    const mDef = defRe.exec(line);
    if (mDef && !/^(정답|해설|answer|explanation)/i.test(line)) {
      const term = mDef[1].replace(/^[\s\-*•[\]]+|[\s\-*•[\]]+$/g, '');
      const desc = mDef[2].trim();
      if (term.length >= 2 && desc.length >= 8) {
        defPairs.push([term, desc]);
        curBody.push(`${term}: ${desc}`);
        continue;
      }
    }
    if (line.startsWith('#') || (line.startsWith('[') && line.endsWith(']'))) {
      if (curBody.length) {
        sections.push([curHeading, curBody]);
        curBody = [];
      }
      curHeading = line.replace(/^#+\s*/, '').replace(/^\[|\]$/g, '').trim();
      continue;
    }
    const mKor = korDefRe.exec(line);
    if (mKor) {
      defPairs.push([mKor[1].trim(), mKor[2].trim()]);
    }
    curBody.push(line);
  }
  if (curBody.length) sections.push([curHeading, curBody]);

  const concepts = [];
  for (let i = 0; i < Math.min(defPairs.length, 8); i += 1) {
    const [term, desc] = defPairs[i];
    concepts.push({
      id: `p_c${i + 1}`,
      day: (i % 7) + 1,
      title: term,
      subject: cleanSubject,
      summary: desc.slice(0, 320),
      keywords: [term, cleanSubject],
    });
  }

  if (concepts.length < 3) {
    for (const [sTitle, bodyLines] of sections) {
      if (concepts.length >= 8) break;
      const joined = bodyLines.join(' ');
      for (let pos = 0; pos < joined.length && concepts.length < 8; pos += 280) {
        const chunk = joined.slice(pos, pos + 280).trim();
        if (chunk.length < 20) continue;
        const idx = concepts.length + 1;
        concepts.push({
          id: `p_c${idx}`,
          day: ((idx - 1) % 7) + 1,
          title: pos === 0 ? sTitle : `${sTitle} (${idx})`,
          subject: cleanSubject,
          summary: chunk,
          keywords: [sTitle, cleanSubject],
        });
      }
    }
  }

  const questions = extractNumberedQuestions(cleanText, cleanSubject);
  const allTerms = defPairs.map(([t]) => t);

  for (let idx = 0; idx < defPairs.length && questions.length < 20; idx += 1) {
    const [term, desc] = defPairs[idx];
    const qNum = questions.length + 1;
    const day = ((qNum - 1) % 7) + 1;
    const conceptId = concepts.length ? concepts[idx % concepts.length].id : 'p_c1';
    const modePick = idx % 3;

    if (modePick === 0) {
      const distractors = allTerms.filter((t) => t !== term).slice(0, 3);
      while (distractors.length < 3) distractors.push(`관련 개념 ${distractors.length + 1}`);
      questions.push({
        id: `p_q${String(qNum).padStart(2, '0')}`,
        day,
        type: 'cloze',
        prompt: `다음 설명에 해당하는 핵심 용어는 [ ___ ]이다.\n"${desc.slice(0, 140)}"`,
        choices: [term, ...distractors],
        answer: term,
        accepted_answers: [term],
        explanation: `${term}: ${desc.slice(0, 180)}`,
        difficulty: 1,
        concept_id: conceptId,
        tags: [],
      });
    } else if (modePick === 1) {
      questions.push({
        id: `p_q${String(qNum).padStart(2, '0')}`,
        day,
        type: 'ox',
        prompt: `'${term}'에 대한 설명으로 '${desc.slice(0, 130)}'은(는) 옳은 진술이다.`,
        choices: ['O', 'X'],
        answer: 'O',
        accepted_answers: ['O'],
        explanation: `노트 원문에 근거한 핵심 개념입니다. (${term}: ${desc.slice(0, 140)})`,
        difficulty: 1,
        concept_id: conceptId,
        tags: [],
      });
    } else {
      const others = defPairs.filter(([t]) => t !== term).slice(0, 3).map(([, d]) => d.slice(0, 80));
      while (others.length < 3) {
        others.push(`${cleanSubject}과(와) 직접 관련이 없는 부가 설명 (${others.length + 1})`);
      }
      const ansText = desc.slice(0, 80);
      questions.push({
        id: `p_q${String(qNum).padStart(2, '0')}`,
        day,
        type: 'mcq',
        prompt: `다음 중 '${term}'에 대한 설명으로 가장 옳은 것은?`,
        choices: [ansText, ...others],
        answer: ansText,
        accepted_answers: [ansText],
        explanation: `${term}: ${desc.slice(0, 180)}`,
        difficulty: 2,
        concept_id: conceptId,
        tags: [],
      });
    }
  }

  if (!questions.length && concepts.length) {
    for (const c of concepts) {
      const qNum = questions.length + 1;
      questions.push({
        id: `p_q${String(qNum).padStart(2, '0')}`,
        day: c.day,
        type: 'ox',
        prompt: `핵심 요약 확인: "${c.summary.slice(0, 120)}" 내용은 '${c.title}'의 핵심 정리이다.`,
        choices: ['O', 'X'],
        answer: 'O',
        accepted_answers: ['O'],
        explanation: c.summary.slice(0, 180),
        difficulty: 1,
        concept_id: c.id,
        tags: [],
      });
    }
  }

  if (!concepts.length) {
    concepts.push({
      id: 'p_c1',
      day: 1,
      title: cleanTitle,
      subject: cleanSubject,
      summary: cleanText.slice(0, 280) || '업로드된 자료의 핵심 개념을 스튜디오에서 정리해보세요.',
      keywords: [cleanSubject],
    });
  }
  if (!questions.length) {
    questions.push({
      id: 'p_q01',
      day: 1,
      type: 'ox',
      prompt: `'${cleanTitle}' 학습 자료의 핵심 내용을 복습 완료했는가?`,
      choices: ['O', 'X'],
      answer: 'O',
      accepted_answers: ['O'],
      explanation: '스튜디오 편집기에서 문항을 자유롭게 추가할 수 있습니다.',
      difficulty: 1,
      concept_id: concepts[0].id,
      tags: [],
    });
  }

  return { title: cleanTitle, subject: cleanSubject, concepts, questions };
}

function normalizePackPayload(rawPack, fallbackTitle, fallbackSubject) {
  const title = String(rawPack?.title || fallbackTitle || '새 스터디 팩').trim();
  const subject = String(rawPack?.subject || fallbackSubject || '일반 학습').trim();

  const concepts = [];
  for (let i = 0; i < (rawPack?.concepts || []).length; i += 1) {
    const c = rawPack.concepts[i];
    if (!c || typeof c !== 'object') continue;
    const day = Math.max(1, Math.min(14, Number(c.day) || (i % 14) + 1));
    const item = {
      id: String(c.id || `c_${i + 1}`),
      day,
      title: String(c.title || `개념 ${i + 1}`).trim(),
      subject: String(c.subject || subject).trim(),
      summary: String(c.summary || '').trim(),
      keywords: Array.isArray(c.keywords)
        ? c.keywords.map((k) => String(k).trim()).filter(Boolean)
        : [],
    };
    for (const strKey of ['tldr', 'mnemonic', 'pitfall', 'key_point']) {
      if (typeof c[strKey] === 'string' && c[strKey].trim()) {
        item[strKey] = c[strKey].trim();
      }
    }
    if (Array.isArray(c.bullets)) {
      const bullets = c.bullets.map((b) => String(b).trim()).filter(Boolean);
      if (bullets.length) item.bullets = bullets;
    }
    if (Array.isArray(c.examples)) {
      const examples = [];
      for (const ex of c.examples) {
        if (ex && typeof ex === 'object' && !Array.isArray(ex)) {
          const expr = String(ex.expr || '').trim();
          const meaning = String(ex.meaning || '').trim();
          if (expr || meaning) examples.push({ expr, meaning });
        } else if (typeof ex === 'string' && ex.trim()) {
          examples.push({ expr: ex.trim(), meaning: '' });
        }
      }
      if (examples.length) item.examples = examples;
    }
    if (c.quick_check && typeof c.quick_check === 'object' && !Array.isArray(c.quick_check)) {
      const q = String(c.quick_check.q || '').trim();
      const a = String(c.quick_check.a || '').trim();
      const wrong = String(c.quick_check.wrong || '').trim();
      if (q && a) {
        item.quick_check = wrong ? { q, a, wrong } : { q, a };
      }
    }
    if (typeof c.example === 'string' && c.example.trim()) {
      item.example = c.example.trim();
    } else if (c.example && typeof c.example === 'object' && !Array.isArray(c.example)) {
      item.example = { ...c.example };
    }
    if (Array.isArray(c.tags)) {
      const tags = c.tags.map((t) => String(t).trim()).filter(Boolean);
      if (tags.length) item.tags = tags;
    }
    if (Array.isArray(c.deep_notes)) {
      const deepNotes = c.deep_notes.map((n) => String(n).trim()).filter(Boolean);
      if (deepNotes.length) item.deep_notes = deepNotes;
    }
    if (Array.isArray(c.comparison)) {
      const cmpRows = c.comparison
        .filter((r) => r && typeof r === 'object')
        .map((r) => ({
          left: String(r.left || '').trim(),
          right: String(r.right || '').trim(),
          note: String(r.note || '').trim(),
        }))
        .filter((r) => r.left || r.right || r.note);
      if (cmpRows.length) item.comparison = cmpRows;
    }
    if (c.quick_check_2 && typeof c.quick_check_2 === 'object' && !Array.isArray(c.quick_check_2)) {
      const q = String(c.quick_check_2.q || '').trim();
      const a = String(c.quick_check_2.a || '').trim();
      const wrong = String(c.quick_check_2.wrong || '').trim();
      if (q && a) {
        item.quick_check_2 = wrong ? { q, a, wrong } : { q, a };
      }
    }
    concepts.push(item);
  }

  const questions = [];
  for (let i = 0; i < (rawPack?.questions || []).length; i += 1) {
    const q = rawPack.questions[i];
    if (!q || typeof q !== 'object') continue;
    let qtype = String(q.type || 'mcq').trim().toLowerCase();
    if (!['mcq', 'ox', 'cloze'].includes(qtype)) qtype = 'mcq';
    let choices = (Array.isArray(q.choices) ? q.choices : Array.isArray(q.options) ? q.options : [])
      .map((ch) => String(ch).trim())
      .filter(Boolean);
    if (qtype === 'ox') choices = ['O', 'X'];
    const answer = String(q.answer || (choices[0] || '')).trim();
    if (!choices.length && answer) choices = [answer];
    const day = Math.max(1, Math.min(14, Number(q.day) || (i % 14) + 1));
    const difficulty = Math.max(1, Math.min(3, Number(q.difficulty) || 1));
    const accepted = Array.isArray(q.accepted_answers)
      ? q.accepted_answers.map(String)
      : answer
        ? [answer]
        : [];
    questions.push({
      id: String(q.id || `q_${i + 1}_${crypto.randomUUID().slice(0, 4)}`),
      day,
      type: qtype,
      prompt: String(q.prompt || '').trim(),
      choices,
      answer,
      accepted_answers: accepted,
      explanation: String(q.explanation || '').trim(),
      difficulty,
      concept_id: String(q.concept_id || (concepts[0]?.id || 'c_1')),
      tags: Array.isArray(q.tags) ? q.tags.map(String).filter(Boolean) : [],
    });
  }

  const totalDays = Math.max(
    7,
    ...concepts.map((c) => Number(c.day || 0)),
    ...questions.map((q) => Number(q.day || 0)),
  );
  return { title, subject, total_days: totalDays, concepts, questions };
}

async function generatePackWithGemini({
  apiKey,
  model = 'gemini-2.5-flash',
  title,
  subject,
  targetMode,
  extractedText,
  inlineDataPart,
}) {
  const tone =
    targetMode === 'youth'
      ? '고등학교 내신·수능 수준에 맞는 명확하고 친절한 학습 노트'
      : '대학 전공·자격증·실무 심화 수준에 맞는 정밀하고 깊이 있는 기출 노트';

  const promptText =
    `당신은 한국어 학습 콘텐츠 설계 전문가입니다. 다음 자료를 바탕으로 ${tone} 형태의 7~14일 완성 스터디 팩 JSON을 생성하세요.\n` +
    `- 제목 힌트: ${title || '새 스터디 팩'}\n` +
    `- 과목 힌트: ${subject || '일반 학습'}\n` +
    `- 타겟 모드: ${targetMode}\n\n` +
    `반드시 { "title": "...", "subject": "...", "concepts": [{ "id":"c1","day":1,"title":"...","subject":"...","summary":"...","keywords":["..."],"tldr":"한 줄 핵심 요약(권장)","bullets":["포인트1","포인트2"],"examples":[{"expr":"예시","meaning":"의미"}],"deep_notes":["심화 해설1","심화 해설2"],"comparison":[{"left":"비교A","right":"비교B","note":"차이점"}],"mnemonic":"암기 팁","pitfall":"주의할 함정","quick_check":{"q":"확인 질문","a":"정답","wrong":"오답"},"quick_check_2":{"q":"실전 질문","a":"정답","wrong":"오답"} }], "questions": [{ "id":"q1","day":1,"type":"mcq|ox|cloze","prompt":"...","choices":["..."],"answer":"...","accepted_answers":["..."],"explanation":"...","difficulty":1,"concept_id":"c1" }] } 형식의 JSON만 출력하세요.\n\n` +
    `=== 학습 원문 ===\n${String(extractedText || '(첨부 파일/이미지에서 학습 내용을 추출하세요)').slice(0, 18000)}`;

  const parts = [{ text: promptText }];
  if (inlineDataPart?.data) {
    parts.push({ inline_data: { mime_type: inlineDataPart.mime_type, data: inlineDataPart.data } });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const envelope = await res.json();
  let textOut = envelope?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  textOut = textOut.trim();
  if (textOut.startsWith('```')) {
    textOut = textOut.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const parsed = JSON.parse(textOut);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Gemini JSON root must be an object');
  }
  return parsed;
}

// ---------------------------------------------------------------------------
// Route Handlers
// ---------------------------------------------------------------------------

async function handleApiRequest(request, env, url) {
  const db = env.DB;
  await ensureSchema(db, env.ASSETS, request.url);

  const path = url.pathname;
  const method = request.method.toUpperCase();
  const qs = url.searchParams;

  // Health & Network Info
  if (method === 'GET' && path === '/api/health') {
    return jsonResponse(200, {
      status: 'ok',
      runtime: 'cloudflare-workers',
      assets_ready: true,
    });
  }

  if (method === 'GET' && path === '/api/network-info') {
    return jsonResponse(200, {
      local_url: url.origin,
      lan_urls: [url.origin],
      port: Number(url.port || (url.protocol === 'https:' ? 443 : 80)),
    });
  }

  // Profiles
  if (method === 'GET' && path === '/api/profiles') {
    const { results } = await db
      .prepare('SELECT * FROM profiles ORDER BY created_at ASC')
      .all();
    return jsonResponse(200, {
      profiles: (results || []).map((r) => rowToProfile(r, false)),
    });
  }

  if (method === 'POST' && path === '/api/profiles') {
    const body = await readJsonBody(request);
    const name = String(body.name || '').trim();
    if (!name) throw new HttpError(400, '이름을 입력해주세요.');
    if (name.length > 30) throw new HttpError(400, '이름은 30자 이하로 입력해주세요.');

    const gender = String(body.gender || '').trim().toLowerCase();
    if (gender !== 'male' && gender !== 'female') {
      throw new HttpError(400, '성별은 male 또는 female이어야 합니다.');
    }
    const honorific = String(body.honorific || '선배').trim() || '선배';
    const dob = String(body.dob || '').trim();
    const adult = isAdultDob(dob);

    let pinHash = null;
    if (body.pin && String(body.pin).trim()) {
      if (!adult) {
        throw new HttpError(400, 'PIN 잠금은 성인 프로필에만 설정할 수 있습니다.');
      }
      pinHash = await hashPin(String(body.pin));
    }

    const id = shortId('prof');
    const now = utcNowIso();
    await db
      .prepare(
        `INSERT INTO profiles (id, name, gender, honorific, dob, is_adult, pin_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, name, gender, honorific, dob, adult ? 1 : 0, pinHash, now, now)
      .run();

    const profile = await getProfileById(db, id, false);
    return jsonResponse(201, { profile });
  }

  if (method === 'POST' && path.startsWith('/api/profiles/') && path.endsWith('/verify-pin')) {
    const pid = decodeURIComponent(
      path.slice('/api/profiles/'.length, -'/verify-pin'.length),
    ).replace(/^\/+|\/+$/g, '');
    const body = await readJsonBody(request);
    const profile = await getProfileById(db, pid, true);
    if (!profile) throw new HttpError(404, '프로필을 찾을 수 없습니다.');
    if (!profile.pin_hash) {
      return jsonResponse(200, { valid: true, has_pin: false });
    }
    const valid = await verifyPin(String(body.pin || ''), profile.pin_hash);
    return jsonResponse(200, { valid, has_pin: true });
  }

  if (path.startsWith('/api/profiles/')) {
    const pid = decodeURIComponent(path.slice('/api/profiles/'.length)).replace(/^\/+|\/+$/g, '');
    if (!pid || pid.includes('/')) throw new HttpError(404, '잘못된 프로필 경로입니다.');

    if (method === 'GET') {
      const profile = await getProfileById(db, pid, false);
      if (!profile) throw new HttpError(404, '프로필을 찾을 수 없습니다.');
      return jsonResponse(200, { profile });
    }
    if (method === 'DELETE') {
      const res = await db.prepare('DELETE FROM profiles WHERE id = ?').bind(pid).run();
      if (!res?.meta?.changes) throw new HttpError(404, '프로필을 찾을 수 없습니다.');
      await db.prepare('DELETE FROM game_states WHERE profile_id = ?').bind(pid).run();
      await db.prepare('DELETE FROM save_slots WHERE profile_id = ?').bind(pid).run();
      await db.prepare('DELETE FROM srs_mistakes WHERE profile_id = ?').bind(pid).run();
      await db.prepare('DELETE FROM cg_unlocks WHERE profile_id = ?').bind(pid).run();
      return jsonResponse(200, { deleted: true });
    }
  }

  // Packs
  if (method === 'GET' && path === '/api/packs') {
    const mode = qs.get('mode');
    const profileId = qs.get('profile_id');
    let rows;
    if (mode) {
      const { mode: cleanMode } = await resolveProfileAndMode(db, profileId, mode);
      const res = await db
        .prepare('SELECT * FROM study_packs WHERE target_mode = ? ORDER BY is_builtin DESC, created_at DESC')
        .bind(cleanMode)
        .all();
      rows = res.results || [];
    } else if (profileId) {
      const profile = await getProfileById(db, profileId, false);
      if (!profile) throw new HttpError(404, '프로필을 찾을 수 없습니다.');
      if (profile.is_adult) {
        const res = await db
          .prepare('SELECT * FROM study_packs ORDER BY is_builtin DESC, created_at DESC')
          .all();
        rows = res.results || [];
      } else {
        const res = await db
          .prepare("SELECT * FROM study_packs WHERE target_mode = 'youth' ORDER BY is_builtin DESC, created_at DESC")
          .all();
        rows = res.results || [];
      }
    } else {
      const res = await db
        .prepare("SELECT * FROM study_packs WHERE target_mode = 'youth' ORDER BY is_builtin DESC, created_at DESC")
        .all();
      rows = res.results || [];
    }
    return jsonResponse(200, { packs: rows.map(rowToPack) });
  }

  if (method === 'POST' && path === '/api/packs/upload') {
    const body = await readJsonBody(request);
    const { profile, mode: cleanMode } = await resolveProfileAndMode(
      db,
      body.profile_id,
      body.target_mode || 'youth',
    );
    const filename = String(body.filename || '').trim();
    const { b64, mime: prefixMime } = stripDataUrlPrefix(body.content_b64 || '');
    const mimeType = String(body.mime_type || prefixMime || '').trim().toLowerCase();
    let rawText = String(body.raw_text || '').trim();
    const titleHint = String(body.title || '').trim() || (filename ? filename.replace(/\.[^.]+$/, '') : '');
    const subjectHint = String(body.subject || '').trim() || '일반 학습';

    const ext = filename.includes('.') ? `.${filename.split('.').pop().toLowerCase()}` : '';
    const isBinaryDoc =
      ext === '.pdf' ||
      ext === '.docx' ||
      mimeType.includes('pdf') ||
      mimeType.includes('wordprocessingml') ||
      mimeType.startsWith('image/') ||
      ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'].includes(ext);

    let inlineDataPart = null;
    if (b64) {
      if (ext === '.json' || mimeType === 'application/json') {
        const jsonText = decodeUtf8Bytes(decodeBase64ToBytes(b64));
        const imported = JSON.parse(jsonText);
        if (imported && Array.isArray(imported.concepts) && Array.isArray(imported.questions)) {
          const norm = normalizePackPayload(imported, titleHint, subjectHint);
          const id = shortId('pack');
          const now = utcNowIso();
          await db
            .prepare(
              `INSERT INTO study_packs
               (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
               VALUES (?, ?, ?, ?, 'upload', 0, ?, ?, ?, ?, ?)`,
            )
            .bind(
              id,
              norm.title,
              norm.subject,
              cleanMode,
              JSON.stringify(norm.concepts),
              JSON.stringify(norm.questions),
              profile?.id || null,
              now,
              now,
            )
            .run();
          const savedRow = await db.prepare('SELECT * FROM study_packs WHERE id = ?').bind(id).first();
          return jsonResponse(201, { pack: rowToPack(savedRow), parser_used: 'json_direct' });
        }
        rawText = rawText ? `${rawText}\n${jsonText}` : jsonText;
      } else if (isBinaryDoc) {
        const resolvedMime =
          mimeType ||
          (ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : 'image/jpeg');
        inlineDataPart = { mime_type: resolvedMime, data: b64 };
      } else {
        const decoded = decodeUtf8Bytes(decodeBase64ToBytes(b64));
        rawText = rawText ? `${rawText}\n${decoded}` : decoded;
      }
    }

    if (!rawText && !inlineDataPart) {
      throw new HttpError(400, '분석할 텍스트 또는 파일 내용이 비어 있습니다.');
    }

    const settings = await getSettingsMap(db, false);
    const effectiveKey = (settings.gemini_api_key || env.GEMINI_API_KEY || '').trim();
    const wantsGemini = Boolean(body.use_gemini ?? settings.use_gemini) || (Boolean(inlineDataPart) && !rawText);

    if (inlineDataPart && !rawText && !effectiveKey) {
      throw new HttpError(
        400,
        '클라우드 환경에서 PDF·DOCX·이미지 OCR을 분석하려면 설정에서 Gemini API 키를 먼저 등록해주세요. (텍스트/노트 붙여넣기/JSON 업로드는 키 없이도 즉시 동작합니다.)',
      );
    }

    let parserUsed = 'offline';
    let fallbackReason = null;
    let packData = null;

    if (wantsGemini && effectiveKey) {
      try {
        packData = await generatePackWithGemini({
          apiKey: effectiveKey,
          model: settings.gemini_model || 'gemini-2.5-flash',
          title: titleHint,
          subject: subjectHint,
          targetMode: cleanMode,
          extractedText: rawText,
          inlineDataPart,
        });
        parserUsed = 'gemini';
      } catch (err) {
        fallbackReason = err.message;
        if (!rawText) {
          throw new HttpError(502, `Gemini 파일 분석 실패: ${err.message}`);
        }
      }
    }

    if (!packData) {
      packData = parseOfflineText(rawText, titleHint || `${subjectHint} 스터디 팩`, subjectHint);
      if (fallbackReason) parserUsed = 'offline_fallback';
    }

    const norm = normalizePackPayload(packData, titleHint || `${subjectHint} 스터디 팩`, subjectHint);
    const id = shortId('pack');
    const now = utcNowIso();
    await db
      .prepare(
        `INSERT INTO study_packs
         (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        norm.title,
        norm.subject,
        cleanMode,
        rawText && !b64 ? 'paste' : 'upload',
        JSON.stringify(norm.concepts),
        JSON.stringify(norm.questions),
        profile?.id || null,
        now,
        now,
      )
      .run();

    const savedRow = await db.prepare('SELECT * FROM study_packs WHERE id = ?').bind(id).first();
    return jsonResponse(201, {
      pack: rowToPack(savedRow),
      parser_used: parserUsed,
      fallback_reason: fallbackReason,
    });
  }

  if (method === 'POST' && path === '/api/packs/import') {
    const body = await readJsonBody(request);
    const rawPack = body.pack && typeof body.pack === 'object' ? body.pack : body;
    const { profile, mode: cleanMode } = await resolveProfileAndMode(
      db,
      body.profile_id,
      body.target_mode || rawPack.target_mode || 'youth',
    );
    if (!Array.isArray(rawPack.concepts) || !Array.isArray(rawPack.questions)) {
      throw new HttpError(400, '가져올 JSON에는 concepts와 questions 배열이 포함되어야 합니다.');
    }
    const id = shortId('pack');
    const now = utcNowIso();
    await db
      .prepare(
        `INSERT INTO study_packs
         (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'import', 0, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        String(rawPack.title || '가져온 스터디 팩').trim(),
        String(rawPack.subject || '일반 학습').trim(),
        cleanMode,
        JSON.stringify(rawPack.concepts),
        JSON.stringify(rawPack.questions),
        profile?.id || null,
        now,
        now,
      )
      .run();
    const savedRow = await db.prepare('SELECT * FROM study_packs WHERE id = ?').bind(id).first();
    return jsonResponse(201, { pack: rowToPack(savedRow) });
  }

  if (path.startsWith('/api/packs/')) {
    const packId = decodeURIComponent(path.slice('/api/packs/'.length)).replace(/^\/+|\/+$/g, '');
    const existingRow = await db.prepare('SELECT * FROM study_packs WHERE id = ?').bind(packId).first();
    if (!existingRow) throw new HttpError(404, '스터디 팩을 찾을 수 없습니다.');
    const existing = rowToPack(existingRow);

    if (method === 'GET') {
      await resolveProfileAndMode(db, qs.get('profile_id'), existing.target_mode);
      return jsonResponse(200, { pack: existing });
    }
    if (method === 'PUT') {
      const body = await readJsonBody(request);
      const reqMode = body.target_mode || existing.target_mode;
      await resolveProfileAndMode(db, body.profile_id, existing.target_mode);
      await resolveProfileAndMode(db, body.profile_id, reqMode);

      const title = String(body.title ?? existing.title).trim() || existing.title;
      const subject = String(body.subject ?? existing.subject).trim() || existing.subject;
      const concepts = body.concepts ?? existing.concepts;
      const questions = body.questions ?? existing.questions;
      const now = utcNowIso();

      await db
        .prepare(
          `UPDATE study_packs
           SET title = ?, subject = ?, target_mode = ?, concepts_json = ?, questions_json = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          title,
          subject,
          reqMode,
          JSON.stringify(concepts),
          JSON.stringify(questions),
          now,
          packId,
        )
        .run();
      const updated = await db.prepare('SELECT * FROM study_packs WHERE id = ?').bind(packId).first();
      return jsonResponse(200, { pack: rowToPack(updated) });
    }
    if (method === 'DELETE') {
      await resolveProfileAndMode(db, qs.get('profile_id'), existing.target_mode);
      if (existing.is_builtin) {
        throw new HttpError(403, '기본 내장 스터디 팩은 삭제할 수 없습니다.');
      }
      await db.prepare('DELETE FROM study_packs WHERE id = ?').bind(packId).run();
      return jsonResponse(200, { deleted: true });
    }
  }

  // Game State
  if (path === '/api/state') {
    if (method === 'GET') {
      const { profile, mode } = await requireProfileAndMode(db, qs.get('profile_id'), qs.get('mode'));
      const row = await db
        .prepare('SELECT * FROM game_states WHERE profile_id = ? AND mode = ?')
        .bind(profile.id, mode)
        .first();
      if (!row) {
        return jsonResponse(200, {
          state: {
            profile_id: profile.id,
            mode,
            pack_id: mode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack',
            day: 1,
            phase: 'morning',
            stats: {
              affinity: {},
              mastered_concepts: [],
              answered_questions: {},
              correct_count: 0,
              total_answered: 0,
              combo: 0,
              max_combo: 0,
              completed_dates: [],
              completed_nights: [],
              ending: null,
            },
            updated_at: null,
          },
        });
      }
      return jsonResponse(200, {
        state: {
          profile_id: row.profile_id,
          mode: row.mode,
          pack_id: row.pack_id,
          day: row.day,
          phase: row.phase,
          stats: JSON.parse(row.stats_json || '{}'),
          updated_at: row.updated_at,
        },
      });
    }

    if (method === 'POST' || method === 'PUT') {
      const body = await readJsonBody(request);
      const { profile, mode } = await requireProfileAndMode(db, body.profile_id, body.mode);
      const nested = body.state && typeof body.state === 'object' ? body.state : null;
      const stats = nested || body.stats || {};
      const packId = String(
        body.pack_id ||
          nested?.pack_id ||
          (mode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack'),
      );
      const day = Number(body.day ?? nested?.day ?? 1);
      const phase = String(body.phase ?? nested?.phase ?? 'morning');
      const now = utcNowIso();

      await db
        .prepare(
          `INSERT INTO game_states (profile_id, mode, pack_id, day, phase, stats_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(profile_id, mode) DO UPDATE SET
             pack_id = excluded.pack_id,
             day = excluded.day,
             phase = excluded.phase,
             stats_json = excluded.stats_json,
             updated_at = excluded.updated_at`,
        )
        .bind(profile.id, mode, packId, day, phase, JSON.stringify(stats), now)
        .run();

      const saved = await db
        .prepare('SELECT * FROM game_states WHERE profile_id = ? AND mode = ?')
        .bind(profile.id, mode)
        .first();
      return jsonResponse(200, {
        state: {
          profile_id: saved.profile_id,
          mode: saved.mode,
          pack_id: saved.pack_id,
          day: saved.day,
          phase: saved.phase,
          stats: JSON.parse(saved.stats_json || '{}'),
          updated_at: saved.updated_at,
        },
      });
    }
  }

  // Save Slots
  if (path === '/api/saves') {
    if (method === 'GET') {
      const { profile, mode } = await requireProfileAndMode(db, qs.get('profile_id'), qs.get('mode'));
      const { results } = await db
        .prepare('SELECT * FROM save_slots WHERE profile_id = ? AND mode = ? ORDER BY created_at DESC')
        .bind(profile.id, mode)
        .all();
      return jsonResponse(200, {
        saves: (results || []).map((r) => ({
          id: r.id,
          profile_id: r.profile_id,
          mode: r.mode,
          slot_name: r.slot_name,
          pack_id: r.pack_id,
          day: r.day,
          phase: r.phase,
          state: JSON.parse(r.state_json || '{}'),
          created_at: r.created_at,
        })),
      });
    }
    if (method === 'POST') {
      const body = await readJsonBody(request);
      const { profile, mode } = await requireProfileAndMode(db, body.profile_id, body.mode);
      const stateObj = body.state && typeof body.state === 'object' ? body.state : {};
      const day = Number(body.day ?? stateObj.day ?? 1);
      const phase = String(body.phase ?? stateObj.phase ?? 'morning');
      const slotName = String(
        body.slot_name ||
          body.label ||
          (body.slot !== undefined && body.slot !== null ? `슬롯 ${body.slot}` : '') ||
          `Day ${day} 세이브`,
      ).trim();
      const packId = String(
        body.pack_id ||
          stateObj.pack_id ||
          (mode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack'),
      );
      const sid = shortId('save');
      const now = utcNowIso();

      await db
        .prepare(
          `INSERT INTO save_slots (id, profile_id, mode, slot_name, pack_id, day, phase, state_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(sid, profile.id, mode, slotName, packId, day, phase, JSON.stringify(stateObj), now)
        .run();
      const row = await db.prepare('SELECT * FROM save_slots WHERE id = ?').bind(sid).first();
      return jsonResponse(201, {
        save: {
          id: row.id,
          profile_id: row.profile_id,
          mode: row.mode,
          slot_name: row.slot_name,
          pack_id: row.pack_id,
          day: row.day,
          phase: row.phase,
          state: JSON.parse(row.state_json || '{}'),
          created_at: row.created_at,
        },
      });
    }
  }

  if (method === 'DELETE' && path.startsWith('/api/saves/')) {
    const saveId = decodeURIComponent(path.slice('/api/saves/'.length)).replace(/^\/+|\/+$/g, '');
    const existing = await db.prepare('SELECT * FROM save_slots WHERE id = ?').bind(saveId).first();
    if (!existing) throw new HttpError(404, '저장 슬롯을 찾을 수 없습니다.');
    await resolveProfileAndMode(db, qs.get('profile_id'), existing.mode);
    await db.prepare('DELETE FROM save_slots WHERE id = ?').bind(saveId).run();
    return jsonResponse(200, { deleted: true });
  }

  // SRS Mistakes
  if (method === 'GET' && path === '/api/srs') {
    const { profile, mode } = await requireProfileAndMode(db, qs.get('profile_id'), qs.get('mode'));
    const includeResolved = String(qs.get('include_resolved') || 'false').toLowerCase() === 'true';
    const sql = includeResolved
      ? 'SELECT * FROM srs_mistakes WHERE profile_id = ? AND mode = ? ORDER BY resolved ASC, last_wrong_at DESC'
      : 'SELECT * FROM srs_mistakes WHERE profile_id = ? AND mode = ? AND resolved = 0 ORDER BY last_wrong_at DESC';
    const { results } = await db.prepare(sql).bind(profile.id, mode).all();
    return jsonResponse(200, {
      mistakes: (results || []).map((r) => ({
        id: r.id,
        profile_id: r.profile_id,
        mode: r.mode,
        pack_id: r.pack_id,
        question_id: r.question_id,
        question: JSON.parse(r.question_json || '{}'),
        wrong_count: r.wrong_count,
        resolved: Boolean(r.resolved),
        last_wrong_at: r.last_wrong_at,
        resolved_at: r.resolved_at,
      })),
    });
  }

  if (method === 'POST' && path === '/api/srs/record') {
    const body = await readJsonBody(request);
    const { profile, mode } = await requireProfileAndMode(db, body.profile_id, body.mode);
    const packId = String(body.pack_id || (mode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack'));
    let question = body.question && typeof body.question === 'object' ? { ...body.question } : null;
    if (!question) {
      if (!body.question_id) throw new HttpError(400, 'question 또는 question_id가 필요합니다.');
      question = { id: String(body.question_id) };
    }
    if (body.question_id && !question.id) question.id = String(body.question_id);
    if (body.char_id && !question.char_id) question.char_id = String(body.char_id);

    const qid = String(question.id || shortId('q'));
    const now = utcNowIso();
    const existing = await db
      .prepare(
        'SELECT id FROM srs_mistakes WHERE profile_id = ? AND mode = ? AND pack_id = ? AND question_id = ?',
      )
      .bind(profile.id, mode, packId, qid)
      .first();

    let mid;
    if (!existing) {
      mid = shortId('srs');
      await db
        .prepare(
          `INSERT INTO srs_mistakes
           (id, profile_id, mode, pack_id, question_id, question_json, wrong_count, resolved, last_wrong_at, resolved_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, NULL)`,
        )
        .bind(mid, profile.id, mode, packId, qid, JSON.stringify(question), now)
        .run();
    } else {
      mid = existing.id;
      await db
        .prepare(
          `UPDATE srs_mistakes
           SET question_json = ?, wrong_count = wrong_count + 1, resolved = 0, last_wrong_at = ?, resolved_at = NULL
           WHERE id = ?`,
        )
        .bind(JSON.stringify(question), now, mid)
        .run();
    }

    const row = await db.prepare('SELECT * FROM srs_mistakes WHERE id = ?').bind(mid).first();
    return jsonResponse(200, {
      mistake: {
        id: row.id,
        profile_id: row.profile_id,
        mode: row.mode,
        pack_id: row.pack_id,
        question_id: row.question_id,
        question: JSON.parse(row.question_json || '{}'),
        wrong_count: row.wrong_count,
        resolved: Boolean(row.resolved),
        last_wrong_at: row.last_wrong_at,
        resolved_at: row.resolved_at,
      },
    });
  }

  if (method === 'POST' && path === '/api/srs/resolve') {
    const body = await readJsonBody(request);
    const { profile, mode } = await requireProfileAndMode(db, body.profile_id, body.mode);
    let target = null;
    if (body.mistake_id) {
      target = await db
        .prepare('SELECT * FROM srs_mistakes WHERE id = ? AND profile_id = ? AND mode = ?')
        .bind(body.mistake_id, profile.id, mode)
        .first();
    } else if (body.question_id) {
      if (body.pack_id) {
        target = await db
          .prepare(
            'SELECT * FROM srs_mistakes WHERE profile_id = ? AND mode = ? AND pack_id = ? AND question_id = ?',
          )
          .bind(profile.id, mode, body.pack_id, body.question_id)
          .first();
      } else {
        target = await db
          .prepare(
            'SELECT * FROM srs_mistakes WHERE profile_id = ? AND mode = ? AND question_id = ? ORDER BY last_wrong_at DESC LIMIT 1',
          )
          .bind(profile.id, mode, body.question_id)
          .first();
      }
    }
    if (!target) throw new HttpError(404, '해결할 오답 기록을 찾을 수 없습니다.');

    const now = utcNowIso();
    await db
      .prepare('UPDATE srs_mistakes SET resolved = 1, resolved_at = ? WHERE id = ?')
      .bind(now, target.id)
      .run();
    const updated = await db.prepare('SELECT * FROM srs_mistakes WHERE id = ?').bind(target.id).first();
    return jsonResponse(200, {
      mistake: {
        id: updated.id,
        profile_id: updated.profile_id,
        mode: updated.mode,
        pack_id: updated.pack_id,
        question_id: updated.question_id,
        question: JSON.parse(updated.question_json || '{}'),
        wrong_count: updated.wrong_count,
        resolved: Boolean(updated.resolved),
        last_wrong_at: updated.last_wrong_at,
        resolved_at: updated.resolved_at,
      },
    });
  }

  // CG Unlocks
  if (method === 'GET' && path === '/api/cg') {
    const { profile, mode } = await requireProfileAndMode(db, qs.get('profile_id'), qs.get('mode'));
    const { results } = await db
      .prepare('SELECT * FROM cg_unlocks WHERE profile_id = ? AND mode = ? ORDER BY unlocked_at ASC')
      .bind(profile.id, mode)
      .all();
    const unlocks = (results || []).map((r) => ({
      profile_id: r.profile_id,
      mode: r.mode,
      cg_id: r.cg_id,
      character_id: r.character_id,
      unlocked_at: r.unlocked_at,
    }));
    return jsonResponse(200, { unlocks, cgs: unlocks });
  }

  if (method === 'POST' && path === '/api/cg/unlock') {
    const body = await readJsonBody(request);
    const { profile, mode } = await requireProfileAndMode(db, body.profile_id, body.mode);
    const cgId = String(body.cg_id || '').trim();
    if (!cgId) throw new HttpError(400, 'cg_id가 필요합니다.');
    const charId = body.character_id || body.char_id || null;
    const now = utcNowIso();

    await db
      .prepare(
        `INSERT OR IGNORE INTO cg_unlocks (profile_id, mode, cg_id, character_id, unlocked_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(profile.id, mode, cgId, charId, now)
      .run();

    const row = await db
      .prepare('SELECT * FROM cg_unlocks WHERE profile_id = ? AND mode = ? AND cg_id = ?')
      .bind(profile.id, mode, cgId)
      .first();
    return jsonResponse(200, {
      unlock: {
        profile_id: row.profile_id,
        mode: row.mode,
        cg_id: row.cg_id,
        character_id: row.character_id,
        unlocked_at: row.unlocked_at,
      },
    });
  }

  // Settings (mask secret key on GET)
  if (path === '/api/settings') {
    if (method === 'GET') {
      const settings = await getSettingsMap(db, true);
      return jsonResponse(200, { settings });
    }
    if (method === 'POST' || method === 'PUT') {
      const body = await readJsonBody(request);
      const now = utcNowIso();
      if (body.gemini_api_key !== undefined && body.gemini_api_key !== null) {
        const val = String(body.gemini_api_key).trim();
        if (!val.startsWith('****')) {
          await db
            .prepare(
              `INSERT INTO settings (key, value, updated_at) VALUES ('gemini_api_key', ?, ?)
               ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
            )
            .bind(val, now)
            .run();
        }
      }
      if (body.gemini_model) {
        await db
          .prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES ('gemini_model', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          )
          .bind(String(body.gemini_model).trim(), now)
          .run();
      }
      if (body.use_gemini !== undefined) {
        await db
          .prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES ('use_gemini', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          )
          .bind(body.use_gemini ? 'true' : 'false', now)
          .run();
      }
      const settings = await getSettingsMap(db, true);
      return jsonResponse(200, { settings });
    }
  }

  // ComfyUI proxy status check
  if (method === 'GET' && path === '/api/comfyui/status') {
    const rawUrl = String(qs.get('url') || '').trim();
    let target;
    try {
      target = new URL(rawUrl);
    } catch {
      throw new HttpError(400, 'ComfyUI URL은 http:// 또는 https:// 형식이어야 합니다.');
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new HttpError(400, 'ComfyUI URL은 http:// 또는 https:// 형식이어야 합니다.');
    }
    const base = rawUrl.replace(/\/+$/, '');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const statsRes = await fetch(`${base}/system_stats`, { signal: ctrl.signal });
      if (!statsRes.ok) throw new Error(`HTTP ${statsRes.status}`);
      const statsJson = await statsRes.json();
      const devices = Array.isArray(statsJson?.devices) ? statsJson.devices : [];
      const gpuNames = devices.map((d) => String(d?.name || d?.type || 'GPU'));
      let checkpoints = [];
      try {
        const ckptRes = await fetch(`${base}/object_info/CheckpointLoaderSimple`, {
          signal: ctrl.signal,
        });
        if (ckptRes.ok) {
          const ckptJson = await ckptRes.json();
          const list = ckptJson?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0];
          if (Array.isArray(list)) checkpoints = list.map(String);
        }
      } catch {
        checkpoints = [];
      }
      return jsonResponse(200, {
        ok: true,
        gpu: gpuNames.length ? gpuNames.join(', ') : 'Connected',
        checkpoints,
        error: null,
      });
    } catch (err) {
      return jsonResponse(200, {
        ok: false,
        gpu: null,
        checkpoints: [],
        error: err?.message || '연결 실패',
      });
    } finally {
      clearTimeout(timer);
    }
  }

  // Asset upload not mutable on static-assets cloud worker
  if (method === 'POST' && path === '/api/assets/upload') {
    return errorResponse(
      501,
      '클라우드 배포 환경에서는 정적 에셋을 런타임에 교체할 수 없습니다. 로컬 서버(start_app.bat)에서 교체 후 재배포해주세요.',
    );
  }

  throw new HttpError(404, '요청한 API 엔드포인트를 찾을 수 없습니다.');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }
    try {
      return await handleApiRequest(request, env, url);
    } catch (err) {
      if (err instanceof HttpError) {
        return errorResponse(err.status, err.message);
      }
      return errorResponse(500, `서버 오류: ${err?.message || String(err)}`);
    }
  },
};
