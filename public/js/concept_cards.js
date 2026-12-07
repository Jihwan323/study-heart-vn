/**
 * concept_cards.js
 * 4-Step Detailed Micro-Lesson Workshop Renderer (v13):
 *   Step 1/4 · 핵심 원리 & 비교 (TL;DR + 3~4 structured bullet tiles + Comparison table)
 *   Step 2/4 · 심화 해설 & 실전 예문 (Deep-dive explanation notes + up to 3 examples w/ Normal & 0.65× TTS)
 *   Step 3/4 · 암기 치트키 & 함정 (Mnemonic cheatkey + Exam/field pitfall + Keyword pills)
 *   Step 4/4 · ⚡ 실전 2문항 이해 확인 (2-stage quick checks + persisted XP & streak flame)
 */

import { audio } from './audio.js';
import {
  buildPackGlossaryIndex,
  renderTappableJapaneseHtml,
  attachJapanesePopover,
  closeJapanesePopover,
} from './jp_glossary.js';

const STORAGE_XP_KEY = 'sr_vn_xp';
const STORAGE_STREAK_KEY = 'sr_vn_concept_streak';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function readIntStorage(key, fallback = 0) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = Number.parseInt(localStorage.getItem(key) || '', 10);
    return Number.isFinite(raw) && raw >= 0 ? raw : fallback;
  } catch {
    return fallback;
  }
}

function writeIntStorage(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, String(Math.max(0, Math.floor(Number(val) || 0))));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function clampText(text, maxLen = 110) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1).trimEnd()}…`;
}

function splitBulletParts(raw) {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const match = text.match(/^([^:：—–-]{2,28})\s*[:：—–]\s*(.+)$/);
  if (match) {
    return {
      lead: match[1].trim(),
      body: match[2].trim(),
      text,
    };
  }
  const dashMatch = text.match(/^([^-\n]{2,26})\s+-\s+(.+)$/);
  if (dashMatch) {
    return {
      lead: dashMatch[1].trim(),
      body: dashMatch[2].trim(),
      text,
    };
  }
  return { lead: '', body: text, text };
}

function parseExampleItem(item) {
  if (!item) return null;
  if (typeof item === 'object') {
    const expr = String(item.expr ?? item.text ?? item.title ?? '').trim();
    const meaning = String(item.meaning ?? item.desc ?? item.translation ?? '').trim();
    if (!expr && !meaning) return null;
    return { expr: expr || meaning, meaning: expr ? meaning : '' };
  }
  const raw = String(item).replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  const arrowMatch = raw.match(/^(.+?)\s*(?:→|=>|=|：|:|\s-\s)\s*(.+)$/);
  if (arrowMatch) {
    return { expr: arrowMatch[1].trim(), meaning: arrowMatch[2].trim() };
  }
  return { expr: raw, meaning: '' };
}

function parseComparisonRow(row) {
  if (!row || typeof row !== 'object') return null;
  const left = String(row.left ?? row.a ?? '').trim();
  const right = String(row.right ?? row.b ?? '').trim();
  const note = String(row.note ?? row.diff ?? row.desc ?? '').trim();
  if (!left && !right && !note) return null;
  return { left, right, note };
}

function splitSentences(text) {
  const cleaned = String(text ?? '').replace(/\r/g, '').trim();
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/\n+|(?<=[.!?。])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  if (rawParts.length >= 3) return rawParts;

  const expanded = [];
  for (const part of rawParts.length ? rawParts : [cleaned]) {
    if (part.length > 68) {
      const sub = part
        .split(/\s*[;·•|]\s*|,\s+(?=[가-힣A-Za-z0-9\u3040-\u30FF\u4E00-\u9FFF]{3,})/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 4);
      if (sub.length > 1) {
        expanded.push(...sub);
        continue;
      }
    }
    expanded.push(part);
  }
  return expanded;
}

function extractInlineExamples(summary, keywords, title, tldr) {
  const found = [];
  const seen = new Set();
  const pushEx = (expr, meaning) => {
    const e = String(expr || '').trim();
    const m = String(meaning || '').trim();
    if (!e || seen.has(e)) return;
    seen.add(e);
    found.push({ expr: e, meaning: m });
  };

  const text = String(summary || '');
  const exMarkers = text.match(/(?:예시|예|ex|e\.g\.|例)\s*[:：]\s*([^.\n]+)/gi) || [];
  for (const m of exMarkers) {
    const body = m.replace(/^(?:예시|예|ex|e\.g\.|例)\s*[:：]\s*/i, '').trim();
    const parsed = parseExampleItem(body);
    if (parsed) pushEx(parsed.expr, parsed.meaning);
    if (found.length >= 3) return found;
  }

  const quotePairs = text.match(/[「"']([^」"']{2,44})[」"']\s*(?:\(([^)]{2,44})\))?/g) || [];
  for (const qp of quotePairs) {
    const m = qp.match(/[「"']([^」"']+)[」"']\s*(?:\(([^)]+)\))?/);
    if (m && m[1]) {
      pushEx(m[1].trim(), (m[2] || '').trim());
    }
    if (found.length >= 3) return found;
  }

  if (found.length === 0) {
    if (keywords.length >= 2) {
      pushEx(
        `${keywords[0]} ↔ ${keywords[1]}`,
        `${title}에서 핵심으로 연결해 구분해야 하는 포인트`
      );
    } else {
      pushEx(title, clampText(tldr || text || `${title} 핵심 적용 사례`, 76));
    }
  }
  return found.slice(0, 3);
}

/**
 * Normalizes any concept object (rich structured pack OR plain summary upload)
 * into the 4-step detailed workshop schema.
 */
export function parseConceptStructure(concept) {
  const c = concept && typeof concept === 'object' ? concept : {};
  const title = String(c.title || '핵심 개념').trim();
  const subject = String(c.subject || '').trim();
  const summary = String(c.summary || c.content || '').trim();
  const keyPoint = String(c.key_point || c.keyPoint || '').trim();
  const keywords = Array.isArray(c.keywords)
    ? c.keywords.map((k) => String(k).trim()).filter(Boolean)
    : [];

  const sentences = splitSentences(summary);

  // Step 1: TL;DR + 3~4 structured bullets + Comparison table
  const rawTldr = String(c.tldr || '').trim();
  const tldr =
    rawTldr ||
    (keyPoint && keyPoint.length <= 104 ? keyPoint : '') ||
    (sentences[0] ? clampText(sentences[0], 104) : '') ||
    `${title}의 핵심 원리를 한눈에 정리합니다.`;

  const rawBullets = Array.isArray(c.bullets)
    ? c.bullets.map(splitBulletParts).filter(Boolean)
    : [];

  const bullets = [...rawBullets];
  if (bullets.length === 0) {
    const candidates = sentences.length > 1 ? sentences : [];
    for (const s of candidates) {
      if (bullets.length >= 4) break;
      const normS = s.replace(/\s+/g, ' ').trim();
      if (normS === tldr && candidates.length >= 3) continue;
      const parsed = splitBulletParts(normS);
      if (parsed && !bullets.some((b) => b.text === parsed.text)) {
        bullets.push(parsed);
      }
    }
    if (keyPoint && bullets.length < 3) {
      const kp = splitBulletParts(`핵심 포인트: ${keyPoint}`);
      if (kp && !bullets.some((b) => b.body === keyPoint)) {
        bullets.push(kp);
      }
    }
    if (keywords.length > 0 && bullets.length < 3) {
      const kwBullet = splitBulletParts(`핵심 키워드: ${keywords.slice(0, 4).join(' · ')}`);
      if (kwBullet) bullets.push(kwBullet);
    }
    if (bullets.length === 0) {
      bullets.push(
        splitBulletParts(`정의: ${clampText(summary || tldr, 96)}`),
        splitBulletParts(`적용: 문제 선지에서 ${title}의 조건과 맥락을 확인하세요.`)
      );
    }
  }
  const finalBullets = bullets.slice(0, 4);

  let comparison = Array.isArray(c.comparison)
    ? c.comparison.map(parseComparisonRow).filter(Boolean).slice(0, 3)
    : [];
  if (comparison.length === 0) {
    const kwA = keywords[0] || finalBullets[0]?.lead || title;
    const kwB = keywords[1] || finalBullets[1]?.lead || '혼동·예외 포인트';
    comparison = [
      {
        left: kwA,
        right: kwB,
        note: finalBullets[0]?.body || tldr,
      },
    ];
    if (finalBullets[1]) {
      comparison.push({
        left: '정확한 적용',
        right: '대표 함정',
        note: clampText(finalBullets[1].body, 88),
      });
    }
  }

  // Step 2: Deep notes + Examples (up to 3)
  let deepNotes = Array.isArray(c.deep_notes)
    ? c.deep_notes.map((n) => String(n || '').trim()).filter(Boolean).slice(0, 3)
    : [];
  if (deepNotes.length === 0) {
    if (summary) deepNotes.push(summary);
    if (finalBullets[1]?.text && !summary.includes(finalBullets[1].body)) {
      deepNotes.push(`실전 포인트: ${finalBullets[1].text}`);
    }
    if (deepNotes.length === 0) {
      deepNotes.push(`${title}의 작동 원리와 예외 조건을 함께 묶어 정리하면 실전 적용 속도가 크게 올라갑니다.`);
    }
  }

  let examples = [];
  if (Array.isArray(c.examples) && c.examples.length > 0) {
    examples = c.examples.map(parseExampleItem).filter(Boolean).slice(0, 3);
  } else if (c.example) {
    examples = String(c.example)
      .split(/\n+|\s*\/\s*|\s*;\s*/)
      .map(parseExampleItem)
      .filter(Boolean)
      .slice(0, 3);
  }
  if (examples.length === 0) {
    examples = extractInlineExamples(summary, keywords, title, tldr);
  }

  // Step 3: Mnemonic + Pitfall
  const mnemonic =
    String(c.mnemonic || '').trim() ||
    (keywords.length >= 2
      ? `연상 치트키: 「${keywords.slice(0, 3).join(' → ')}」 순서로 꼬리를 물고 떠올리세요.`
      : `연상 치트키: 「${title}」의 핵심 단서 1개와 예문을 한 세트로 입으로 소리 내어 기억하세요.`);

  const pitfall =
    String(c.pitfall || '').trim() ||
    (keywords.length >= 1
      ? `시험 단골 함정: 「${keywords[0]}」의 예외 조건이나 반대 표현을 살짝 바꿔 출제하는 선지를 주의하세요.`
      : `시험 단골 함정: 유사한 개념과 적용 범위를 뒤섞어 내는 함정 선지를 끝까지 확인하세요.`);

  // Step 4: Dual quick checks (1/2 & 2/2)
  const buildCheck = (rawQc, defaultQ, candidateBody, wrongFallback) => {
    if (rawQc && typeof rawQc === 'object' && String(rawQc.q || '').trim() && String(rawQc.a || '').trim() && String(rawQc.wrong || '').trim()) {
      return {
        q: String(rawQc.q).trim(),
        a: String(rawQc.a).trim(),
        wrong: String(rawQc.wrong).trim(),
      };
    }
    const ans = clampText(candidateBody || tldr || `${title}의 핵심 원리를 정확히 적용한다.`, 84);
    const wrong = ans === wrongFallback ? '핵심 조건과 반대 방향으로 무조건 처리한다.' : wrongFallback;
    return { q: defaultQ, a: ans, wrong };
  };

  const quickCheck1 = buildCheck(
    c.quick_check,
    `「${title}」의 핵심으로 가장 알맞은 것은?`,
    (keyPoint && keyPoint.length >= 6 ? keyPoint : '') || finalBullets[0]?.body || tldr,
    keywords[0]
      ? `「${keywords[0]}」와 무관하므로 문맥·조건을 구분하지 않고 항상 동일하게 처리한다.`
      : '세부 조건이나 예외를 따지지 않고 모든 경우에 무조건 동일하게 적용된다.'
  );

  const quickCheck2 = buildCheck(
    c.quick_check_2,
    `「${title}」 실전 구분 체크: 다음 중 옳은 설명은?`,
    finalBullets[1]?.body || comparison[0]?.note || deepNotes[0],
    '유사 개념과 예외 규정을 구별할 필요 없이 언제나 같은 형태만 사용한다.'
  );

  return {
    id: String(c.id || ''),
    day: Number(c.day || 0),
    title,
    subject,
    tldr,
    bullets: finalBullets,
    comparison,
    deep_notes: deepNotes,
    examples: examples.slice(0, 3),
    mnemonic,
    pitfall,
    quick_check: quickCheck1,
    quick_check_2: quickCheck2,
    keywords,
  };
}

function isEnglishContext(theme, text) {
  const t = String(theme || '').toLowerCase();
  if (t.includes('english') || t.includes('toeic') || t.includes('영어')) {
    return /[A-Za-z]{2,}/.test(String(text || ''));
  }
  return !audio.hasJapanese(text) && /\b[A-Za-z]{3,}(?:\s+[A-Za-z'’-]{2,})+\b/.test(String(text || ''));
}

function extractEnglishSegment(text) {
  const raw = String(text || '');
  const matches = raw.match(/[A-Za-z0-9'’.,!?-]+(?:\s+[A-Za-z0-9'’.,!?-]+)*/g) || [];
  const meaningful = matches.filter((m) => /[A-Za-z]{2,}/.test(m));
  return meaningful.join(' ').slice(0, 180) || raw.slice(0, 180);
}

function speakConceptPhrase(text, rate = 0.92, theme = 'general') {
  if (!text) return false;
  if (audio.hasJapanese(text)) {
    return audio.speakJapanese(text, rate);
  }
  if (isEnglishContext(theme, text)) {
    const phrase = extractEnglishSegment(text);
    if (typeof audio.speakEnglish === 'function') {
      return audio.speakEnglish(phrase, rate);
    }
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = 'en-US';
      utter.rate = Math.max(0.5, Math.min(1.4, Number(rate) || 0.92));
      const vol = typeof audio.getVolume === 'function' ? audio.getVolume() : 0.45;
      const muted = typeof audio.isMuted === 'function' ? audio.isMuted() : false;
      utter.volume = Math.max(0.25, muted ? 0.45 : vol);
      const voices = typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : [];
      const enVoice = voices.find((v) => String(v.lang || '').toLowerCase().startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Mounts an interactive 4-Step Detailed Workshop Concept Card into `hostEl`.
 * Returns `{ cleanup, handleKey, goToStep, getState }`.
 */
export function mountMicroConceptCard(hostEl, options = {}) {
  if (!hostEl) {
    return { cleanup: () => {}, handleKey: () => false, goToStep: () => {}, getState: () => ({}) };
  }

  const {
    concept = {},
    theme = 'general',
    mode = 'youth',
    charName = '파트너',
    isInStory = true,
    onComplete,
    onXpGain,
  } = options;

  const parsed = parseConceptStructure(concept);
  const conceptGlossary = buildPackGlossaryIndex({ concepts: [concept] });
  const isJpConcept = String(theme || '').startsWith('japanese');
  const formatConceptHtml = (text) =>
    renderTappableJapaneseHtml(text, conceptGlossary, { isJapanese: isJpConcept });
  const detachPopover = attachJapanesePopover(hostEl, {
    getPack: () => ({ concepts: [concept] }),
  });

  let activeStep = 0; // 0: 원리·비교, 1: 심화·예문, 2: 암기·함정, 3: 2문항 체크
  let checkStage = 0; // 0 -> quick_check (1/2), 1 -> quick_check_2 (2/2)
  let stageResults = [null, null]; // null | { chosenIdx, passed }
  let allChecksResolved = false;
  let allPassedCount = 0;
  let destroyed = false;

  const buildShuffledOptions = (qcItem) =>
    Math.random() < 0.5
      ? [
          { label: qcItem.a, correct: true },
          { label: qcItem.wrong, correct: false },
        ]
      : [
          { label: qcItem.wrong, correct: false },
          { label: qcItem.a, correct: true },
        ];

  const checkPools = [
    { item: parsed.quick_check, options: buildShuffledOptions(parsed.quick_check) },
    { item: parsed.quick_check_2, options: buildShuffledOptions(parsed.quick_check_2) },
  ];

  const TOTAL_STEPS = 4;
  const STEP_LABELS = [
    { idx: 0, pill: '1 원리·비교', title: 'Step 1/4 · 핵심 원리 & 구조 비교' },
    { idx: 1, pill: '2 심화·예문', title: 'Step 2/4 · 심화 해설 & 실전 예문' },
    { idx: 2, pill: '3 치트·함정', title: 'Step 3/4 · 암기 치트키 & 함정 박살' },
    { idx: 3, pill: '4 실전 체크', title: 'Step 4/4 · ⚡ 실전 2문항 이해 확인' },
  ];

  function getXpRankLabel(xp) {
    const val = Number(xp) || 0;
    if (val < 50) return 'Lv.1 입문';
    if (val < 150) return 'Lv.2 집중';
    if (val < 300) return 'Lv.3 에이스';
    return 'Lv.4 마스터';
  }

  function getStats() {
    return {
      xp: readIntStorage(STORAGE_XP_KEY, 0),
      streak: readIntStorage(STORAGE_STREAK_KEY, 0),
    };
  }

  function completeCard() {
    if (destroyed) return;
    audio.stopSpeech();
    if (typeof onComplete === 'function') {
      onComplete({
        conceptId: parsed.id,
        passed: allPassedCount >= 1,
        passedCount: allPassedCount,
        resolved: allChecksResolved,
        ...getStats(),
      });
    }
  }

  function renderStepBody() {
    if (activeStep === 0) {
      return `
        <div class="mc-step-pane" data-step="0">
          <div class="mc-tldr-banner">
            <span class="mc-tldr-tag">TL;DR</span>
            <span class="mc-tldr-text">${formatConceptHtml(parsed.tldr)}</span>
          </div>
          <div class="mc-bullet-list">
            ${parsed.bullets
              .map(
                (b, i) => `
                <div class="mc-bullet-tile">
                  <span class="mc-bullet-num">${i + 1}</span>
                  <div class="mc-bullet-copy">
                    ${b.lead ? `<strong class="mc-bullet-lead">${formatConceptHtml(b.lead)}</strong> ` : ''}
                    <span>${formatConceptHtml(b.body)}</span>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
          ${
            parsed.comparison.length > 0
              ? `<div class="mc-compare-wrap">
                   <div class="mc-subhead">🔍 핵심 구분 포인트</div>
                   <div class="mc-compare-table">
                     ${parsed.comparison
                       .map(
                         (row) => `
                       <div class="mc-compare-row">
                         <div class="mc-compare-pair">
                           <span class="mc-compare-left">${formatConceptHtml(row.left)}</span>
                           <span class="mc-compare-vs">vs</span>
                           <span class="mc-compare-right">${formatConceptHtml(row.right)}</span>
                         </div>
                         ${row.note ? `<div class="mc-compare-note">${formatConceptHtml(row.note)}</div>` : ''}
                       </div>
                     `
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }
        </div>
      `;
    }

    if (activeStep === 1) {
      return `
        <div class="mc-step-pane" data-step="1">
          <div class="mc-deep-wrap">
            <div class="mc-subhead">📘 심화 해설</div>
            <div class="mc-deep-list">
              ${parsed.deep_notes
                .map(
                  (note) => `
                  <div class="mc-deep-box">${formatConceptHtml(note)}</div>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="mc-subhead" style="margin-top:2px;">💬 실전 예문 (${parsed.examples.length}선)</div>
          <div class="mc-examples-list">
            ${parsed.examples
              .map((ex, i) => {
                const comboText = `${ex.expr} ${ex.meaning}`.trim();
                const speakTarget = audio.hasJapanese(ex.expr)
                  ? ex.expr
                  : audio.hasJapanese(comboText)
                    ? comboText
                    : ex.expr;
                const hasTts = audio.hasJapanese(comboText) || isEnglishContext(theme, comboText);
                return `
                  <div class="mc-example-card">
                    <div class="mc-example-main">
                      <div class="mc-example-expr">${formatConceptHtml(ex.expr)}</div>
                      ${ex.meaning ? `<div class="mc-example-meaning">${formatConceptHtml(ex.meaning)}</div>` : ''}
                    </div>
                    ${
                      hasTts
                        ? `<div class="mc-example-tts">
                             <button type="button" class="mc-tts-btn" data-tts-idx="${i}" data-tts-rate="0.92" data-tts-text="${esc(speakTarget)}">🔊 보통</button>
                             <button type="button" class="mc-tts-btn is-slow" data-tts-idx="${i}" data-tts-rate="0.65" data-tts-text="${esc(speakTarget)}">🐢 0.65×</button>
                           </div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    if (activeStep === 2) {
      return `
        <div class="mc-step-pane" data-step="2">
          <div class="mc-callouts-grid is-stack-rich">
            <div class="mc-callout is-mnemonic">
              <div class="mc-callout-head">💡 연상 암기 치트키</div>
              <div class="mc-callout-body">${formatConceptHtml(parsed.mnemonic)}</div>
            </div>
            <div class="mc-callout is-pitfall">
              <div class="mc-callout-head">⚠️ 시험·실전 단골 함정</div>
              <div class="mc-callout-body">${formatConceptHtml(parsed.pitfall)}</div>
            </div>
          </div>
          ${
            parsed.keywords.length > 0
              ? `<div class="mc-kw-strip">
                   <span class="mc-kw-label">핵심 태그</span>
                   <div class="mc-kw-pills">
                     ${parsed.keywords
                       .slice(0, 6)
                       .map((k) => `<span class="mc-kw-pill">${formatConceptHtml(k)}</span>`)
                       .join('')}
                   </div>
                 </div>`
              : ''
          }
        </div>
      `;
    }

    // Step 3 (Step 4/4): Dual Quick Checks
    const stats = getStats();
    const curPool = checkPools[checkStage];
    const curRes = stageResults[checkStage];
    const qc = curPool.item;
    const isResolvedCur = Boolean(curRes);

    return `
      <div class="mc-step-pane" data-step="3">
        <div class="mc-check-box">
          <div class="mc-check-toprow">
            <span class="mc-check-kicker">⚡ ${esc(charName)}의 즉석 체크 (${checkStage + 1} / 2)</span>
            <div class="mc-check-dots">
              <span class="mc-check-dot ${stageResults[0]?.passed === true ? 'is-pass' : stageResults[0] ? 'is-fail' : checkStage === 0 ? 'is-cur' : ''}">1</span>
              <span class="mc-check-dot ${stageResults[1]?.passed === true ? 'is-pass' : stageResults[1] ? 'is-fail' : checkStage === 1 ? 'is-cur' : ''}">2</span>
            </div>
          </div>
          <p class="mc-check-question">${formatConceptHtml(qc.q)}</p>
          <div class="mc-check-options">
            ${curPool.options
              .map((opt, idx) => {
                let stateCls = '';
                if (isResolvedCur) {
                  if (opt.correct) stateCls = 'is-correct';
                  else if (idx === curRes.chosenIdx) stateCls = 'is-wrong';
                }
                return `
                  <button type="button" class="mc-check-opt ${stateCls}" data-check-idx="${idx}" ${isResolvedCur ? 'disabled' : ''}>
                    <span class="mc-check-key">${idx + 1}</span>
                    <span class="mc-check-label">${formatConceptHtml(opt.label)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          ${
            isResolvedCur
              ? `<div class="mc-check-feedback ${curRes.passed ? 'is-pass' : 'is-fail'}">
                   ${
                     curRes.passed
                       ? `<strong>정답! +10 XP · 🔥 ${stats.streak}연속 체크!</strong>`
                       : `<strong>아쉽지만 정답은 「${esc(qc.a)}」</strong>`
                   }
                   ${
                     checkStage === 0 && !allChecksResolved
                       ? `<div style="margin-top:8px;">
                            <button type="button" class="btn btn-sm btn-primary" id="mc-next-check-q">2번 응용 체크 계속 →</button>
                          </div>`
                       : ''
                   }
                 </div>`
              : `<div class="mc-check-hint">1 또는 2 키로 빠르게 선택하세요 (2문항 연속 확인)</div>`
          }
        </div>
      </div>
    `;
  }

  function render() {
    if (destroyed) return;
    closeJapanesePopover();
    const stats = getStats();
    const stepMeta = STEP_LABELS[activeStep];

    hostEl.innerHTML = `
      <div class="vn-concept-card mc-card ${mode === 'adult' ? 'is-adult' : 'is-youth'}" data-mc-step="${activeStep}">
        <div class="mc-header">
          <div class="mc-header-meta">
            <span class="badge badge-accent">DEEP LESSON</span>
            <span class="mc-day-label">${parsed.day ? `DAY ${parsed.day} · ` : ''}${esc(stepMeta.title)}</span>
          </div>
          <div class="mc-streak-pill ${allChecksResolved && allPassedCount > 0 ? 'is-pop' : ''}" title="누적 개념 체크 스트릭 및 XP">
            <span class="mc-flame">🔥</span>
            <span class="mc-streak-val">${stats.streak}연속</span>
            <span class="mc-xp-sep">·</span>
            <span class="mc-xp-val">${stats.xp} XP</span>
            <span class="mc-xp-rank">${esc(getXpRankLabel(stats.xp))}</span>
          </div>
        </div>

        <h3 class="mc-title">${esc(parsed.title)}</h3>

        <div class="mc-pills" role="tablist" aria-label="개념 학습 4단계">
          ${STEP_LABELS.map(
            (s) => `
            <button type="button" role="tab" aria-selected="${activeStep === s.idx ? 'true' : 'false'}"
              class="mc-pill ${activeStep === s.idx ? 'is-active' : ''} ${activeStep > s.idx ? 'is-done' : ''}"
              data-pill-step="${s.idx}">
              ${esc(s.pill)}
            </button>
          `
          ).join('')}
        </div>

        <div class="mc-progress-bar" aria-hidden="true">
          <div class="mc-progress-fill" style="width:${Math.round(((activeStep + 1) / TOTAL_STEPS) * 100)}%"></div>
        </div>

        ${renderStepBody()}

        <div class="mc-footer">
          <button type="button" class="btn btn-sm btn-ghost mc-prev-btn" id="mc-prev-btn" ${activeStep === 0 ? 'disabled' : ''}>
            ← 이전
          </button>
          <div class="mc-footer-right">
            ${
              activeStep < TOTAL_STEPS - 1
                ? `<button type="button" class="btn btn-primary mc-next-btn" id="mc-next-step">다음 (${activeStep + 2}/${TOTAL_STEPS}) →</button>`
                : allChecksResolved
                  ? `<button type="button" class="btn btn-primary mc-complete-btn" id="vn-concept-next">학습 완료 · 다음으로 →</button>`
                  : `<span class="mc-await-note">${isInStory ? '2문항 체크 완료 시 다음으로' : '2문항을 선택해 완료'}</span>`
            }
          </div>
        </div>
      </div>
    `;

    hostEl.scrollTop = 0;
    const stepPaneEl = hostEl.querySelector('.mc-step-pane');
    if (stepPaneEl) stepPaneEl.scrollTop = 0;

    // Bind step pills
    hostEl.querySelectorAll('[data-pill-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextIdx = Number(btn.dataset.pillStep);
        if (Number.isFinite(nextIdx) && nextIdx >= 0 && nextIdx < TOTAL_STEPS && nextIdx !== activeStep) {
          audio.stopSpeech();
          audio.playSfx('click');
          activeStep = nextIdx;
          render();
        }
      });
    });

    // Bind Prev / Next step
    hostEl.querySelector('#mc-prev-btn')?.addEventListener('click', () => {
      if (activeStep > 0) {
        audio.stopSpeech();
        audio.playSfx('click');
        activeStep -= 1;
        render();
      }
    });

    hostEl.querySelector('#mc-next-step')?.addEventListener('click', () => {
      if (activeStep < TOTAL_STEPS - 1) {
        audio.stopSpeech();
        audio.playSfx('click');
        activeStep += 1;
        render();
      }
    });

    // Bind TTS buttons
    hostEl.querySelectorAll('.mc-tts-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.ttsText || '';
        const rate = Number.parseFloat(btn.dataset.ttsRate || '0.92') || 0.92;
        speakConceptPhrase(text, rate, theme);
      });
    });

    // Bind Step 4 check choices
    hostEl.querySelectorAll('[data-check-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (stageResults[checkStage]) return;
        const idx = Number(btn.dataset.checkIdx);
        const curPool = checkPools[checkStage];
        const picked = curPool?.options?.[idx];
        if (!picked) return;

        const passed = Boolean(picked.correct);
        stageResults[checkStage] = { chosenIdx: idx, passed };
        if (passed) {
          allPassedCount += 1;
          audio.playSfx('correct');
          const nextXp = readIntStorage(STORAGE_XP_KEY, 0) + 10;
          const nextStreak = readIntStorage(STORAGE_STREAK_KEY, 0) + 1;
          writeIntStorage(STORAGE_XP_KEY, nextXp);
          writeIntStorage(STORAGE_STREAK_KEY, nextStreak);
          if (typeof onXpGain === 'function') {
            onXpGain({ xp: 10, streak: nextStreak, totalXp: nextXp, passed: true, stage: checkStage });
          }
        } else {
          audio.playSfx('wrong');
          writeIntStorage(STORAGE_STREAK_KEY, 0);
          const curXp = readIntStorage(STORAGE_XP_KEY, 0);
          if (typeof onXpGain === 'function') {
            onXpGain({ xp: 0, streak: 0, totalXp: curXp, passed: false, stage: checkStage });
          }
        }

        if (stageResults[0] && stageResults[1]) {
          allChecksResolved = true;
        }
        render();
      });
    });

    hostEl.querySelector('#mc-next-check-q')?.addEventListener('click', () => {
      audio.playSfx('click');
      checkStage = 1;
      render();
    });

    hostEl.querySelector('#vn-concept-next')?.addEventListener('click', () => {
      completeCard();
    });
  }

  render();

  return {
    cleanup() {
      destroyed = true;
      detachPopover();
      audio.stopSpeech();
    },
    goToStep(idx) {
      if (destroyed) return;
      const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, Number(idx) || 0));
      activeStep = clamped;
      render();
    },
    getState() {
      return {
        activeStep,
        checkStage,
        checkResolved: allChecksResolved,
        checkPassed: allPassedCount >= 1,
        passedCount: allPassedCount,
        ...getStats(),
      };
    },
    handleKey(key) {
      if (destroyed) return false;
      if (key === 'ArrowLeft') {
        if (activeStep > 0) {
          audio.stopSpeech();
          audio.playSfx('click');
          activeStep -= 1;
          render();
          return true;
        }
        return false;
      }
      if (key === 'ArrowRight') {
        if (activeStep < TOTAL_STEPS - 1) {
          audio.stopSpeech();
          audio.playSfx('click');
          activeStep += 1;
          render();
          return true;
        }
        return false;
      }
      if (activeStep === TOTAL_STEPS - 1 && !stageResults[checkStage]) {
        if (key === '1' || key === '2') {
          const btn = hostEl.querySelector(`[data-check-idx="${Number(key) - 1}"]`);
          if (btn) {
            btn.click();
            return true;
          }
        }
      }
      if (key === ' ' || key === 'Enter') {
        if (activeStep < TOTAL_STEPS - 1) {
          audio.stopSpeech();
          audio.playSfx('click');
          activeStep += 1;
          render();
          return true;
        }
        if (activeStep === TOTAL_STEPS - 1 && checkStage === 0 && stageResults[0] && !stageResults[1]) {
          audio.playSfx('click');
          checkStage = 1;
          render();
          return true;
        }
        if (activeStep === TOTAL_STEPS - 1 && allChecksResolved) {
          completeCard();
          return true;
        }
      }
      return false;
    },
  };
}
