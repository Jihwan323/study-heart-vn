/**
 * stage.js
 * Commercial-grade Visual Novel Stage Renderer:
 * - Smooth 2-layer BG crossfade & dual-sprite brighten/dim staging
 * - Emotion camera effects (neutral, happy, blush, tease, serious, fever + ECG pulse)
 * - Typewriter reveal + Space/Enter/1-4 hotkeys
 * - AUTO / SKIP / LOG / HIDE UI / SAVE / LOAD / AUDIO controls
 * - Upper-middle safe-zone concept cards & active recall quizzes (mcq/ox/cloze)
 * - <100ms instant feedback + explanation + 3-combo FEVER CG cut-in
 */

import { audio } from './audio.js';
import {
  getCharacterById,
  getAffinityLevel,
  getAffinityTitle,
  pickCharLine,
  formatDialogueText,
} from './characters.js';
import { detectPackTheme, evaluateEnding } from './dialogue_engine.js';
import { isJapaneseTheme, getJapaneseQuizReaction } from './japanese_story.js';
import { mountMinigame } from './minigames.js';
import { mountMicroConceptCard } from './concept_cards.js';
import {
  buildPackGlossaryIndex,
  renderTappableJapaneseHtml,
  attachJapanesePopover,
  closeJapanesePopover,
} from './jp_glossary.js';

let activeCleanup = null;

export const STORAGE_TEXT_SPEED = 'sr_vn_text_speed';
export const STORAGE_BOOKMARKS = 'sr_vn_bookmarks';

const SPEED_CONFIG = {
  slow: { step: 1, ms: 34, label: '느리게' },
  normal: { step: 2, ms: 20, label: '보통' },
  fast: { step: 4, ms: 12, label: '빠르게' },
  instant: { step: 9999, ms: 0, label: '즉시 표시' },
};

export function getTextSpeed() {
  try {
    if (typeof localStorage !== 'undefined') {
      const val = localStorage.getItem(STORAGE_TEXT_SPEED);
      if (val && SPEED_CONFIG[val]) return val;
    }
  } catch {
    // Ignore storage errors
  }
  return 'normal';
}

export function setTextSpeed(speed) {
  const normalized = SPEED_CONFIG[speed] ? speed : 'normal';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_TEXT_SPEED, normalized);
    }
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function getBookmarkedLines() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_BOOKMARKS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function saveBookmarkedLines(list) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify((list || []).slice(0, 60)));
    }
  } catch {
    // Ignore storage errors
  }
}

export function isLineBookmarked(speaker, text) {
  const sp = String(speaker || '내레이션').trim();
  const tx = String(text || '').trim();
  if (!tx) return false;
  return getBookmarkedLines().some((b) => b.speaker === sp && b.text === tx);
}

export function toggleBookmarkLine({ speaker = '내레이션', text = '', packTitle = '', theme = 'general' } = {}) {
  const sp = String(speaker || '내레이션').trim();
  const tx = String(text || '').trim();
  if (!tx) return { saved: false, list: getBookmarkedLines() };
  const list = getBookmarkedLines();
  const idx = list.findIndex((b) => b.speaker === sp && b.text === tx);
  if (idx >= 0) {
    list.splice(idx, 1);
    saveBookmarkedLines(list);
    return { saved: false, list };
  }
  const entry = {
    id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speaker: sp,
    text: tx,
    packTitle: String(packTitle || ''),
    theme: String(theme || 'general'),
    savedAt: new Date().toISOString(),
  };
  const next = [entry, ...list].slice(0, 60);
  saveBookmarkedLines(next);
  return { saved: true, list: next };
}

export function removeBookmarkLine(id) {
  const next = getBookmarkedLines().filter((b) => String(b.id) !== String(id));
  saveBookmarkedLines(next);
  return next;
}

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatDialogueHtml(rawText, packGlossaryIndex = null, forceJapanese = false) {
  return renderTappableJapaneseHtml(rawText, packGlossaryIndex, { isJapanese: forceJapanese });
}

export function normalizeAnswer(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function isClozeCorrect(userVal, answer, acceptedAnswers = []) {
  const u = normalizeAnswer(userVal);
  if (!u) return false;
  const variants = new Set(
    String(answer ?? '')
      .split(/[/,|]/)
      .map(normalizeAnswer)
      .filter(Boolean)
  );
  if (Array.isArray(acceptedAnswers)) {
    acceptedAnswers.forEach((a) => {
      const norm = normalizeAnswer(a);
      if (norm) variants.add(norm);
    });
  }
  return variants.has(u);
}

export function shuffleArray(arr) {
  const copy = [...(Array.isArray(arr) ? arr : [])];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showStageToast(msg, variant = 'accent') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${variant}`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

const ICONS = {
  ecg: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="2 12 6 12 9 4 13 20 16 12 22 12"/></svg>',
  play: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  fast: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="4 5 13 12 4 19 4 5"/><polygon points="13 5 22 12 13 19 13 5"/></svg>',
  log: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  eye: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  save: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>',
  load: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  vol: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
  mute: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
  exit: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
};

export function runVnScene(containerEl, sceneConfig, ctx = {}) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const steps = Array.isArray(sceneConfig?.steps) ? [...sceneConfig.steps] : [];

  // Scene telemetry & deltas
  const affinityDelta = {};
  const bpmDelta = {};
  const studiedConceptIds = [];
  const answeredQuestionIds = [];
  const unlockedCgs = [];
  const backlog = [];

  let stepIdx = 0;
  let correctCount = 0;
  let totalAnswered = 0;
  let sessionCombo = 0;
  let bestCombo = 0;
  let feverTriggeredThisScene = false;

  // Typewriter & playback state
  let isTyping = false;
  let fullLineText = '';
  let typeTimer = null;
  let autoMode = false;
  let autoTimer = null;
  let skipMode = false;
  let skipTimer = null;
  let uiHidden = false;
  let activeOverlayBlocking = false; // concept, quiz, choices, cg, modal
  let currentBg = sceneConfig?.bg || '';
  let bgLayerActive = 0;
  let finished = false;

  audio.init();
  audio.setMode(mode);
  if (sceneConfig?.bgm) {
    audio.playBgm(sceneConfig.bgm);
  }

  containerEl.innerHTML = `
    <div class="vn-shell">
      <div class="vn-stage ${mode === 'adult' ? 'has-letterbox' : ''}" id="vn-stage-root">
        <div class="vn-progress-track" aria-hidden="true"><div class="vn-progress-fill" id="vn-progress-fill"></div></div>
        <div class="vn-bg" id="vn-bg-wrap">
          <img class="vn-bg-layer is-visible" id="vn-bg-0" src="${esc(currentBg)}" alt="">
          <img class="vn-bg-layer" id="vn-bg-1" src="" alt="">
        </div>
        <div class="vn-bg-scrim"></div>
        <div class="vn-ambient-layer" id="vn-ambient-layer" aria-hidden="true"></div>
        <div class="vn-letterbox-top"></div>
        <div class="vn-letterbox-bottom"></div>

        <div class="vn-hud-top">
          <div class="vn-hud-pill" style="min-width:0;max-width:min(380px,42vw);">
            ${ICONS.ecg}
            <span id="vn-hud-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(sceneConfig?.title || '스터디 비주얼 노벨')}</span>
            <span class="badge badge-accent" id="vn-hud-combo" style="display:none;flex-shrink:0;">0 COMBO</span>
          </div>
          <button type="button" class="vn-ctrl-btn vn-mobile-menu-toggle" id="vn-mobile-menu-toggle" aria-expanded="false">메뉴</button>
          <div class="vn-controls" id="vn-controls">
            <button type="button" class="vn-ctrl-btn" id="vn-btn-auto" title="자동 진행">${ICONS.play} AUTO</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-skip" title="빠른 넘기기">${ICONS.fast} SKIP</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-log" title="대사 기록">${ICONS.log} LOG</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-hide" title="UI 숨기기 (H)">${ICONS.eye} HIDE</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-save" title="빠른 저장">${ICONS.save} SAVE</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-load" title="불러오기">${ICONS.load} LOAD</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-audio" title="사운드 켜기/끄기">${audio.isMuted() ? ICONS.mute : ICONS.vol}</button>
            <button type="button" class="vn-ctrl-btn" id="vn-btn-exit" title="허브로 돌아가기">${ICONS.exit}</button>
          </div>
        </div>

        <div class="vn-sprites" id="vn-sprites"></div>
        <div class="vn-episode-banner" id="vn-episode-banner" style="display:none;"></div>
        <div class="vn-rankup-banner" id="vn-rankup-banner" style="display:none;"></div>
        <div class="vn-quiz-overlay" id="vn-overlay" style="display:none;"></div>
        <div class="vn-choice-overlay" id="vn-choice-overlay" style="display:none;"></div>

        <div class="vn-dialogue-wrap">
          <div class="vn-nameplate" id="vn-nameplate" style="display:none;"></div>
          <div class="vn-dialogue-box" id="vn-dialogue-box">
            <button type="button" class="vn-bookmark-btn" id="vn-dialogue-bookmark" title="이 대사를 명대사 북마크에 저장">☆ 저장</button>
            <p class="vn-dialogue-text" id="vn-dialogue-text"></p>
            <div class="vn-dialogue-tts-bar" id="vn-dialogue-tts-bar" style="display:none;">
              <button type="button" class="vn-dialogue-tts-btn" id="vn-dialogue-tts" title="대사 발음 듣기">🔊 발음 듣기</button>
              <button type="button" class="vn-dialogue-auto-tts-btn ${audio.isAutoSpeak() ? 'is-active' : ''}" id="vn-dialogue-auto-tts" title="대사 자동 발음 켜기/끄기">${audio.isAutoSpeak() ? '자동음성 ON' : '자동음성 OFF'}</button>
              <span class="vn-tap-hint" id="vn-tap-hint" style="display:none;">💡 단어 터치=뜻</span>
            </div>
            <div class="vn-dialogue-next" id="vn-dialogue-next">다음 ▾ <span class="hide-on-mobile">[Space]</span></div>
          </div>
        </div>

        <div class="vn-cg-overlay" id="vn-cg-overlay" style="display:none;"></div>
      </div>
    </div>
  `;

  const stageEl = containerEl.querySelector('#vn-stage-root');
  const bg0 = containerEl.querySelector('#vn-bg-0');
  const bg1 = containerEl.querySelector('#vn-bg-1');
  const spritesEl = containerEl.querySelector('#vn-sprites');
  const ambientEl = containerEl.querySelector('#vn-ambient-layer');
  const bannerEl = containerEl.querySelector('#vn-episode-banner');
  const rankupEl = containerEl.querySelector('#vn-rankup-banner');
  const controlsEl = containerEl.querySelector('#vn-controls');
  const btnMobileMenu = containerEl.querySelector('#vn-mobile-menu-toggle');
  const overlayEl = containerEl.querySelector('#vn-overlay');
  const choiceOverlayEl = containerEl.querySelector('#vn-choice-overlay');
  const nameplateEl = containerEl.querySelector('#vn-nameplate');
  const dialogueBoxEl = containerEl.querySelector('#vn-dialogue-box');
  const dialogueTextEl = containerEl.querySelector('#vn-dialogue-text');
  const dialogueTtsBar = containerEl.querySelector('#vn-dialogue-tts-bar');
  const dialogueTtsBtn = containerEl.querySelector('#vn-dialogue-tts');
  const dialogueAutoTtsBtn = containerEl.querySelector('#vn-dialogue-auto-tts');
  const bookmarkBtn = containerEl.querySelector('#vn-dialogue-bookmark');
  const tapHintEl = containerEl.querySelector('#vn-tap-hint');
  let currentSpeakerName = '내레이션';
  const packGlossaryIndex = buildPackGlossaryIndex(ctx.pack);
  const detachJpPopover = attachJapanesePopover(stageEl, { getPack: () => ctx.pack });
  const nextIndicatorEl = containerEl.querySelector('#vn-dialogue-next');
  const cgOverlayEl = containerEl.querySelector('#vn-cg-overlay');
  const comboBadgeEl = containerEl.querySelector('#vn-hud-combo');
  const progressFillEl = containerEl.querySelector('#vn-progress-fill');

  const btnAuto = containerEl.querySelector('#vn-btn-auto');
  const btnSkip = containerEl.querySelector('#vn-btn-skip');
  const btnLog = containerEl.querySelector('#vn-btn-log');
  const btnHide = containerEl.querySelector('#vn-btn-hide');
  const btnSave = containerEl.querySelector('#vn-btn-save');
  const btnLoad = containerEl.querySelector('#vn-btn-load');
  const btnAudio = containerEl.querySelector('#vn-btn-audio');
  const btnExit = containerEl.querySelector('#vn-btn-exit');

  let fxTimer = null;
  let bannerTimer1 = null;
  let bannerTimer2 = null;
  let rankupTimer = null;
  let activeMinigameCleanup = null;
  let activeConceptCleanup = null;

  function renderAmbientParticles(kind) {
    if (!ambientEl) return;
    ambientEl.innerHTML = '';
    const ambientType = kind || sceneConfig?.ambient || (mode === 'adult' ? 'bokeh' : 'petals');
    if (ambientType === 'rain') {
      for (let i = 0; i < 24; i += 1) {
        const drop = document.createElement('span');
        drop.className = 'vn-rain-drop';
        drop.style.left = `${(i * 4.3 + (i % 3) * 1.1) % 100}%`;
        drop.style.animationDelay = `${(i % 7) * 0.14}s`;
        drop.style.animationDuration = `${0.68 + (i % 4) * 0.12}s`;
        ambientEl.appendChild(drop);
      }
    } else if (ambientType === 'petals') {
      for (let i = 0; i < 12; i += 1) {
        const petal = document.createElement('span');
        petal.className = 'vn-petal';
        petal.style.left = `${(i * 8.5 + 3) % 98}%`;
        petal.style.animationDelay = `${(i % 6) * 0.65}s`;
        petal.style.animationDuration = `${5.4 + (i % 4) * 0.9}s`;
        ambientEl.appendChild(petal);
      }
    } else {
      for (let i = 0; i < 10; i += 1) {
        const orb = document.createElement('span');
        orb.className = 'vn-bokeh';
        orb.style.left = `${(i * 10.2 + 4) % 96}%`;
        orb.style.top = `${14 + ((i * 17) % 62)}%`;
        orb.style.animationDelay = `${(i % 5) * 0.7}s`;
        ambientEl.appendChild(orb);
      }
    }
  }
  renderAmbientParticles(sceneConfig?.ambient);

  function clearTimers() {
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
    if (skipTimer) {
      clearTimeout(skipTimer);
      skipTimer = null;
    }
    if (fxTimer) {
      clearTimeout(fxTimer);
      fxTimer = null;
    }
    if (bannerTimer1) {
      clearTimeout(bannerTimer1);
      bannerTimer1 = null;
    }
    if (bannerTimer2) {
      clearTimeout(bannerTimer2);
      bannerTimer2 = null;
    }
    if (rankupTimer) {
      clearTimeout(rankupTimer);
      rankupTimer = null;
    }
    if (activeMinigameCleanup) {
      activeMinigameCleanup();
      activeMinigameCleanup = null;
    }
    if (activeConceptCleanup) {
      activeConceptCleanup();
      activeConceptCleanup = null;
    }
  }

  function applyStageFx(fxInput) {
    if (fxTimer) {
      clearTimeout(fxTimer);
      fxTimer = null;
    }
    stageEl.classList.remove('vn-fx-shake', 'vn-fx-flash', 'vn-fx-danger', 'vn-fx-passion');
    if (!fxInput) return;
    const tokens = String(fxInput)
      .split(/[\s,]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!tokens.length) return;
    for (const t of tokens) {
      if (['shake', 'flash', 'danger', 'passion'].includes(t)) {
        if (skipMode && (t === 'flash' || t === 'shake')) continue;
        stageEl.classList.add(`vn-fx-${t}`);
      }
    }
    if (tokens.includes('shake') && !skipMode) {
      audio.playSfx('impact');
      audio.vibrate?.([25, 20, 25]);
    }
    if (tokens.includes('flash') && tokens.includes('danger') && !skipMode) {
      audio.playSfx('thunder');
      audio.vibrate?.([35]);
    }
    if (tokens.includes('shake') || tokens.includes('flash')) {
      fxTimer = setTimeout(() => {
        stageEl.classList.remove('vn-fx-shake', 'vn-fx-flash');
      }, 320);
    }
  }

  function hideEpisodeBannerImmediate() {
    if (bannerTimer1) {
      clearTimeout(bannerTimer1);
      bannerTimer1 = null;
    }
    if (bannerTimer2) {
      clearTimeout(bannerTimer2);
      bannerTimer2 = null;
    }
    if (bannerEl) {
      bannerEl.style.display = 'none';
      bannerEl.classList.remove('is-leaving');
    }
  }

  function showEpisodeBanner(banner) {
    if (!banner || !bannerEl) return;
    hideEpisodeBannerImmediate();
    bannerEl.classList.remove('is-leaving');
    bannerEl.style.display = 'block';
    bannerEl.innerHTML = `
      <div class="vn-episode-kicker">${esc(banner.kicker || 'EPISODE')}</div>
      <h2 class="vn-episode-title">${esc(banner.title || sceneConfig?.title || '')}</h2>
      ${banner.sub ? `<p class="vn-episode-sub">${esc(banner.sub)}</p>` : ''}
    `;
    bannerTimer1 = setTimeout(() => {
      bannerEl.classList.add('is-leaving');
    }, 2400);
    bannerTimer2 = setTimeout(() => {
      hideEpisodeBannerImmediate();
    }, 2750);
  }

  function showRankupBanner(char, newLv) {
    if (!rankupEl || !char) return;
    if (rankupTimer) clearTimeout(rankupTimer);
    const lvTitle = getAffinityTitle((newLv - 1) * 20, mode);
    const hasSecret = newLv === 2 || newLv === 4;
    audio.playSfx('unlock');
    audio.vibrate?.([25, 35, 45]);
    rankupEl.style.display = 'block';
    rankupEl.innerHTML = `
      <div class="vn-rankup-kicker">AFFINITY RANK UP · ${esc(char.name)}</div>
      <div class="vn-rankup-title">Lv.${newLv} · ${esc(lvTitle)}</div>
      ${hasSecret ? `<div class="vn-rankup-sub">새 비밀 프로필이 해금되었습니다!</div>` : ''}
    `;
    rankupTimer = setTimeout(() => {
      rankupEl.style.display = 'none';
    }, 2600);
  }

  function addAffinity(charId, amount) {
    if (!charId || !amount) return;
    const base = Number(ctx.gameState?.affinities?.[charId] || 0);
    const prevTotal = base + (affinityDelta[charId] || 0);
    const prevLv = getAffinityLevel(prevTotal);
    affinityDelta[charId] = (affinityDelta[charId] || 0) + amount;
    const nextLv = getAffinityLevel(base + affinityDelta[charId]);
    if (nextLv > prevLv) {
      const charObj = getCharacterById(charId);
      showRankupBanner(charObj, nextLv);
    }
  }

  function addBpm(charId, amount) {
    if (!charId || !amount) return;
    bpmDelta[charId] = (bpmDelta[charId] || 0) + amount;
  }

  function updateComboHud() {
    if (sessionCombo >= 2) {
      comboBadgeEl.style.display = 'inline-flex';
      comboBadgeEl.textContent = `${sessionCombo} COMBO${sessionCombo >= 3 ? ' · FEVER!' : ''}`;
    } else {
      comboBadgeEl.style.display = 'none';
    }
  }

  function setBackground(newBg) {
    if (!newBg || newBg === currentBg) return;
    currentBg = newBg;
    bgLayerActive = bgLayerActive === 0 ? 1 : 0;
    const incoming = bgLayerActive === 0 ? bg0 : bg1;
    const outgoing = bgLayerActive === 0 ? bg1 : bg0;
    incoming.src = newBg;
    incoming.classList.add('is-visible');
    outgoing.classList.remove('is-visible');
  }

  function setEmotion(emotion = 'neutral', fever = false) {
    stageEl.classList.remove(
      'emotion-neutral',
      'emotion-happy',
      'emotion-blush',
      'emotion-tease',
      'emotion-serious',
      'emotion-fever',
      'is-fever'
    );
    stageEl.classList.add(`emotion-${emotion || 'neutral'}`);
    if (fever || emotion === 'fever') {
      stageEl.classList.add('is-fever');
    }
  }

  function renderSprites(sprites, forceClear = false) {
    if (!sprites || sprites.length === 0) {
      if (forceClear || stepIdx === 0) {
        spritesEl.innerHTML = '';
        return;
      }
      // Keep mounted sprites softly dimmed during mid-scene narration instead of blinking them off/on
      spritesEl.querySelectorAll('.vn-sprite-slot').forEach((slot) => {
        slot.classList.remove('is-speaking');
        slot.classList.add('is-dimmed');
      });
      return;
    }

    const existing = new Map();
    spritesEl.querySelectorAll('.vn-sprite-slot[data-char]').forEach((el) => {
      existing.set(el.dataset.char, el);
    });
    const desiredIds = new Set(sprites.map((sp) => String(sp.id)));
    existing.forEach((el, id) => {
      if (!desiredIds.has(id)) el.remove();
    });

    sprites.forEach((sp, idx) => {
      const id = String(sp.id);
      let slot = existing.get(id);
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'vn-sprite-slot';
        slot.dataset.char = id;
        const img = document.createElement('img');
        img.dataset.rawSrc = sp.src || '';
        img.src = sp.src || '';
        img.alt = sp.name || '';
        img.onerror = function onImgErr() {
          this.style.opacity = '0.15';
        };
        slot.appendChild(img);
        spritesEl.appendChild(slot);
      } else {
        const img = slot.querySelector('img');
        if (img && sp.src && img.dataset.rawSrc !== sp.src) {
          img.dataset.rawSrc = sp.src;
          img.src = sp.src;
          img.alt = sp.name || '';
        }
        if (spritesEl.children[idx] !== slot) {
          spritesEl.insertBefore(slot, spritesEl.children[idx] || null);
        }
      }
      slot.classList.toggle('is-speaking', Boolean(sp.active));
      slot.classList.toggle('is-dimmed', !sp.active);
    });
  }

  function getTtsLang(text) {
    const raw = String(text || '');
    if (!raw) return null;
    if (audio.hasJapanese(raw)) return 'ja';
    const theme = detectPackTheme(ctx.pack);
    if (theme.startsWith('japanese_')) {
      return null;
    }
    const hasEnPhrase =
      typeof audio.hasEnglishStudyPhrase === 'function'
        ? audio.hasEnglishStudyPhrase(raw)
        : /\b[A-Za-z]{3,}(?:\s+[A-Za-z'’-]{2,})+\b/.test(raw);
    if (hasEnPhrase) return 'en';
    if (theme === 'english_toeic' && /[A-Za-z]{2,}/.test(raw)) {
      if (typeof audio.extractEnglish === 'function') {
        return audio.extractEnglish(raw) ? 'en' : null;
      }
      return 'en';
    }
    return null;
  }

  function speakBilingualText(text, rate = 0.92) {
    const lang = getTtsLang(text);
    if (lang === 'ja') {
      return audio.speakJapanese(text, rate);
    }
    if (lang === 'en') {
      if (typeof audio.speakEnglish === 'function') {
        return audio.speakEnglish(text, rate);
      }
      try {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
        const phrase = String(text || '')
          .replace(/[\uAC00-\uD7AF]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (!phrase) return false;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(phrase);
        utter.lang = 'en-US';
        utter.rate = Math.max(0.5, Math.min(1.4, Number(rate) || 0.92));
        window.speechSynthesis.speak(utter);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  function syncDialogueBookmarkBtn() {
    if (!bookmarkBtn) return;
    const saved = isLineBookmarked(currentSpeakerName, fullLineText);
    bookmarkBtn.textContent = saved ? '★ 저장됨' : '☆ 저장';
    bookmarkBtn.classList.toggle('is-saved', saved);
    bookmarkBtn.style.visibility = fullLineText ? 'visible' : 'hidden';
  }

  function setDialogue(speaker, text, instant = false) {
    closeJapanesePopover();
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
    currentSpeakerName = speaker || '내레이션';
    if (speaker && speaker !== '내레이션') {
      nameplateEl.style.display = 'inline-flex';
      nameplateEl.textContent = speaker;
    } else {
      nameplateEl.style.display = 'none';
    }

    fullLineText = text || '';
    if (fullLineText) {
      backlog.push({ speaker: speaker || '내레이션', text: fullLineText });
    }
    syncDialogueBookmarkBtn();
    const lineTtsLang = getTtsLang(fullLineText);
    if (dialogueTtsBar) {
      dialogueTtsBar.style.display = lineTtsLang ? 'inline-flex' : 'none';
    }
    if (dialogueTtsBtn && lineTtsLang) {
      dialogueTtsBtn.textContent = lineTtsLang === 'en' ? '🔊 영어 발음' : '🔊 발음 듣기';
    }
    if (tapHintEl) {
      tapHintEl.style.display = lineTtsLang === 'ja' ? 'inline-flex' : 'none';
    }
    if (!skipMode && lineTtsLang && audio.isAutoSpeak()) {
      speakBilingualText(fullLineText, lineTtsLang === 'en' ? 0.94 : 0.92);
    }

    const forceJpLine = isJapaneseTheme(detectPackTheme(ctx.pack));
    const speedCfg = SPEED_CONFIG[getTextSpeed()] || SPEED_CONFIG.normal;
    if (instant || skipMode || speedCfg.ms === 0) {
      dialogueTextEl.innerHTML = formatDialogueHtml(fullLineText, packGlossaryIndex, forceJpLine);
      isTyping = false;
      nextIndicatorEl.style.visibility = activeOverlayBlocking ? 'hidden' : 'visible';
      scheduleAutoOrSkip();
      return;
    }

    dialogueTextEl.textContent = '';
    isTyping = true;
    nextIndicatorEl.style.visibility = 'hidden';
    let pos = 0;
    typeTimer = setInterval(() => {
      pos += speedCfg.step;
      if (pos >= fullLineText.length) {
        dialogueTextEl.innerHTML = formatDialogueHtml(fullLineText, packGlossaryIndex, forceJpLine);
        clearInterval(typeTimer);
        typeTimer = null;
        isTyping = false;
        nextIndicatorEl.style.visibility = activeOverlayBlocking ? 'hidden' : 'visible';
        scheduleAutoOrSkip();
      } else {
        dialogueTextEl.textContent = fullLineText.slice(0, pos);
      }
    }, speedCfg.ms);
  }

  function finishTypingImmediately() {
    if (!isTyping) return false;
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
    dialogueTextEl.innerHTML = formatDialogueHtml(
      fullLineText,
      packGlossaryIndex,
      isJapaneseTheme(detectPackTheme(ctx.pack))
    );
    isTyping = false;
    nextIndicatorEl.style.visibility = activeOverlayBlocking ? 'hidden' : 'visible';
    scheduleAutoOrSkip();
    return true;
  }

  function scheduleAutoOrSkip() {
    if (autoTimer) clearTimeout(autoTimer);
    if (skipTimer) clearTimeout(skipTimer);
    if (activeOverlayBlocking || isTyping || finished) return;

    if (skipMode) {
      skipTimer = setTimeout(() => {
        advanceStep();
      }, 110);
    } else if (autoMode) {
      const waitMs = Math.min(3600, Math.max(1500, fullLineText.length * 48));
      autoTimer = setTimeout(() => {
        advanceStep();
      }, waitMs);
    }
  }

  function stopAutoAndSkip() {
    autoMode = false;
    skipMode = false;
    btnAuto.classList.remove('is-active');
    btnSkip.classList.remove('is-active');
    if (autoTimer) clearTimeout(autoTimer);
    if (skipTimer) clearTimeout(skipTimer);
  }

  function setOverlayActive(flag) {
    activeOverlayBlocking = Boolean(flag);
    stageEl?.classList.toggle('has-active-overlay', Boolean(flag));
  }

  function showCgCutIn({ cgId, charId, image, title, quote, speaker, onDone }) {
    setOverlayActive(true);
    stageEl?.classList.add('has-cg-overlay');
    stopAutoAndSkip();
    setEmotion('fever', true);
    audio.playSfx('fever');
    audio.playSfx('heartbeat');
    audio.vibrate?.([30, 40, 60]);

    if (cgId && !unlockedCgs.includes(cgId)) {
      unlockedCgs.push(cgId);
      if (typeof ctx.onUnlockCg === 'function') {
        ctx.onUnlockCg(cgId, charId);
      }
      showStageToast(`이벤트 CG 해금! 「${title}」`, 'success');
    }

    cgOverlayEl.style.display = 'flex';
    cgOverlayEl.innerHTML = `
      <img src="${esc(image)}" alt="${esc(title)}" onerror="this.style.opacity='0.2'">
      <div class="vn-cg-caption">
        <div>
          <span class="badge badge-gold" style="margin-bottom:8px;">FEVER EVENT CG</span>
          <h3 style="margin:0 0 6px;font-family:var(--font-serif);font-size:22px;">${esc(title)}</h3>
          <p style="margin:0;font-size:15px;opacity:0.92;">${esc(quote || '')}</p>
        </div>
        <button type="button" class="btn btn-primary" id="vn-cg-continue">계속하기 →</button>
      </div>
    `;

    const closeCg = () => {
      audio.playSfx('click');
      cgOverlayEl.style.display = 'none';
      cgOverlayEl.innerHTML = '';
      stageEl?.classList.remove('has-cg-overlay');
      setOverlayActive(false);
      setEmotion('blush', false);
      if (onDone) onDone();
    };
    cgOverlayEl.querySelector('#vn-cg-continue').addEventListener('click', closeCg);
  }

  function renderChoicesOverlay(choices, heading = '운명의 선택') {
    setOverlayActive(true);
    stopAutoAndSkip();
    overlayEl.style.display = 'none';
    overlayEl.innerHTML = '';

    choiceOverlayEl.style.display = 'flex';
    choiceOverlayEl.innerHTML = `
      <div class="vn-choice-heading">${esc(heading || '운명의 선택')}</div>
      <div class="vn-choice-card">
        ${choices
          .map(
            (c, i) => `
            <button type="button" class="vn-choice-btn" data-choice-idx="${i}">
              <span class="vn-choice-key">${i + 1}</span>
              <span class="vn-choice-label">${esc(c.label)}</span>
              ${c.tag ? `<span class="vn-choice-tag">${esc(c.tag)}</span>` : ''}
            </button>
          `
          )
          .join('')}
      </div>
    `;

    const pickChoice = (idx) => {
      const choice = choices[idx];
      if (!choice) return;
      audio.playSfx('click');
      if (choice.fx) applyStageFx(choice.fx);
      if (choice.affinityDelta) {
        for (const [cid, val] of Object.entries(choice.affinityDelta)) {
          addAffinity(cid, val);
        }
      }
      if (choice.bpmDelta) {
        for (const [cid, val] of Object.entries(choice.bpmDelta)) {
          addBpm(cid, val);
        }
      }
      if (Array.isArray(choice.nextSteps) && choice.nextSteps.length > 0) {
        steps.splice(stepIdx + 1, 0, ...choice.nextSteps);
      }
      choiceOverlayEl.style.display = 'none';
      choiceOverlayEl.innerHTML = '';
      choiceOverlayEl._handleKey = null;
      setOverlayActive(false);
      stepIdx += 1;
      renderCurrentStep();
    };

    choiceOverlayEl.querySelectorAll('[data-choice-idx]').forEach((btn) => {
      btn.addEventListener('click', () => pickChoice(Number(btn.dataset.choiceIdx)));
    });

    choiceOverlayEl._handleKey = (key) => {
      const idx = ['1', '2', '3', '4'].indexOf(key);
      if (idx >= 0 && idx < choices.length) {
        pickChoice(idx);
        return true;
      }
      return false;
    };
  }

  function renderConceptOverlay(step) {
    setOverlayActive(true);
    stopAutoAndSkip();
    choiceOverlayEl.style.display = 'none';
    choiceOverlayEl.innerHTML = '';
    if (activeConceptCleanup) {
      activeConceptCleanup();
      activeConceptCleanup = null;
    }
    audio.playSfx('page');
    const c = step.concept || {};
    if (c.id && !studiedConceptIds.includes(c.id)) {
      studiedConceptIds.push(c.id);
    }

    const theme = step.theme || detectPackTheme(ctx.pack);
    const charId = step.speakerId || sceneConfig?.charId || null;
    const charObj = charId ? getCharacterById(charId) : null;
    const charName = step.speaker || charObj?.name || '파트너';
    let bonusAwarded = false;

    overlayEl.style.display = 'flex';

    const cardCtrl = mountMicroConceptCard(overlayEl, {
      concept: c,
      theme,
      mode,
      charName,
      isInStory: true,
      onXpGain: (info = {}) => {
        if (info.passed && !bonusAwarded) {
          bonusAwarded = true;
          if (charId) {
            addAffinity(charId, 1);
            addBpm(charId, 2);
          }
          showStageToast(
            `개념 체크 완료! +${info.xp || 15} XP${charId ? ` · ${charName} 호감도 +1` : ''}`,
            'success'
          );
        }
      },
      onComplete: () => {
        if (activeConceptCleanup) {
          activeConceptCleanup();
          activeConceptCleanup = null;
        }
        audio.stopSpeech();
        audio.playSfx('click');
        overlayEl.style.display = 'none';
        overlayEl.innerHTML = '';
        overlayEl._handleKey = null;
        setOverlayActive(false);
        stepIdx += 1;
        renderCurrentStep();
      },
    });
    activeConceptCleanup = cardCtrl.cleanup;
    overlayEl._handleKey = cardCtrl.handleKey;
  }

  function renderQuizOverlay(step) {
    setOverlayActive(true);
    stopAutoAndSkip();
    const q = step.question;
    const char = step.char || (step.speakerId ? getCharacterById(step.speakerId) : null);
    const aff = (ctx.gameState?.affinities?.[char?.id] || 0) + (affinityDelta[char?.id] || 0);
    const qType = (q.type || 'mcq').toLowerCase();

    const examTag = step.isExamQuestion
      ? `<span class="badge badge-gold">D-DAY EXAM ${step.examIndex}/${step.examTotal}</span>`
      : `<span class="badge badge-accent">${qType.toUpperCase()} ACTIVE RECALL</span>`;

    let bodyHtml = '';
    if (qType === 'ox') {
      const opts = q.options && q.options.length >= 2 ? q.options.slice(0, 2) : ['O', 'X'];
      bodyHtml = `
        <div class="vn-quiz-options is-ox">
          ${opts
            .map(
              (opt, idx) => `
              <button type="button" class="vn-quiz-opt" data-opt-val="${esc(opt)}" data-hotkey="${idx + 1}">
                <span class="vn-quiz-opt-key">${idx === 0 ? 'O' : 'X'}</span>
                <span style="font-size:15px;">${esc(opt)}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
    } else if (qType === 'cloze') {
      const chips = Array.isArray(q.options) && q.options.length > 0 ? shuffleArray(q.options) : [];
      bodyHtml = `
        <div class="vn-cloze-row">
          <input type="text" class="input" id="vn-cloze-input" placeholder="빈칸에 들어갈 핵심 단어를 입력하세요..." autocomplete="off">
          <button type="button" class="btn btn-primary" id="vn-cloze-submit">확인</button>
        </div>
        ${
          chips.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
                 ${chips
                   .map(
                     (ch, idx) =>
                       `<button type="button" class="btn btn-sm btn-secondary vn-cloze-chip" data-chip="${esc(ch)}">${idx + 1}. ${esc(ch)}</button>`
                   )
                   .join('')}
               </div>`
            : ''
        }
      `;
    } else {
      const opts = Array.isArray(q.options) ? shuffleArray(q.options) : [];
      bodyHtml = `
        <div class="vn-quiz-options">
          ${opts
            .map(
              (opt, idx) => `
              <button type="button" class="vn-quiz-opt" data-opt-val="${esc(opt)}" data-hotkey="${idx + 1}">
                <span class="vn-quiz-opt-key">${idx + 1}</span>
                <span>${esc(opt)}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
    }

    const quizTtsText = `${q.prompt || ''}`;
    const quizTtsLang = getTtsLang(quizTtsText);

    overlayEl.style.display = 'block';
    overlayEl.innerHTML = `
      <div class="vn-quiz-card">
        <div class="vn-quiz-head">
          ${examTag}
          <span style="font-size:12px;color:var(--ink-muted);">난이도 ${'★'.repeat(Math.min(3, Math.max(1, q.difficulty || 1)))}</span>
        </div>
        <p class="vn-quiz-prompt">${esc(q.prompt)}</p>
        ${
          quizTtsLang
            ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:-2px 0 10px;">
                 <button type="button" class="btn btn-sm btn-secondary tts-btn" id="vn-quiz-tts">${quizTtsLang === 'en' ? '🔊 영어 발음' : '🔊 발음 듣기'}</button>
                 <button type="button" class="btn btn-sm btn-ghost tts-btn" id="vn-quiz-tts-slow">0.7× 천천히</button>
               </div>`
            : ''
        }
        ${bodyHtml}
        <div id="vn-quiz-result-area"></div>
      </div>
    `;

    overlayEl.querySelector('#vn-quiz-tts')?.addEventListener('click', () => {
      if (!speakBilingualText(quizTtsText, 0.94)) showStageToast('현재 브라우저는 음성 합성을 지원하지 않습니다.', 'danger');
    });
    overlayEl.querySelector('#vn-quiz-tts-slow')?.addEventListener('click', () => {
      if (!speakBilingualText(quizTtsText, 0.7)) showStageToast('현재 브라우저는 음성 합성을 지원하지 않습니다.', 'danger');
    });

    let resolved = false;
    const resultArea = overlayEl.querySelector('#vn-quiz-result-area');

    function handleAnswer(chosenVal, triggerBtn = null) {
      if (resolved) return;
      resolved = true;

      let passed = false;
      if (qType === 'cloze') {
        passed = isClozeCorrect(chosenVal, q.answer, q.accepted_answers);
      } else {
        passed = normalizeAnswer(chosenVal) === normalizeAnswer(q.answer);
      }

      totalAnswered += 1;
      if (q.id && !answeredQuestionIds.includes(q.id)) {
        answeredQuestionIds.push(q.id);
      }

      // <100ms immediate visual & audio feedback
      overlayEl.querySelectorAll('.vn-quiz-opt').forEach((btn) => {
        btn.disabled = true;
        const val = btn.dataset.optVal;
        if (normalizeAnswer(val) === normalizeAnswer(q.answer)) {
          btn.classList.add('is-correct');
        } else if (btn === triggerBtn && !passed) {
          btn.classList.add('is-wrong');
        }
      });

      const clozeInput = overlayEl.querySelector('#vn-cloze-input');
      const clozeSubmit = overlayEl.querySelector('#vn-cloze-submit');
      if (clozeInput) clozeInput.disabled = true;
      if (clozeSubmit) clozeSubmit.disabled = true;

      let triggeredFeverNow = false;
      if (passed) {
        correctCount += 1;
        sessionCombo += 1;
        if (sessionCombo > bestCombo) bestCombo = sessionCombo;
        audio.playSfx('correct');

        const affGain = step.affinityOnPass || 3;
        if (char) {
          addAffinity(char.id, affGain);
          addBpm(char.id, 4);
        }
        if (step.mistakeId && typeof ctx.onResolveMistake === 'function') {
          ctx.onResolveMistake(step.mistakeId, char?.id || null);
        }

        // Check 3-Combo FEVER!
        const isJpCtx = isJapaneseTheme(detectPackTheme(ctx.pack));
        if (step.allowFever && sessionCombo >= 3 && !feverTriggeredThisScene && char?.cgImage) {
          feverTriggeredThisScene = true;
          triggeredFeverNow = true;
          addAffinity(char.id, 6);
          addBpm(char.id, 12);
        } else if (char) {
          setEmotion('happy', false);
          const passLine = isJpCtx
            ? getJapaneseQuizReaction(true, mode, totalAnswered)
            : pickCharLine(char, aff, 'correctReact', totalAnswered, { profile: ctx.profile });
          setDialogue(char.name, passLine, true);
        }
      } else {
        sessionCombo = 0;
        audio.playSfx('wrong');
        if (char) {
          addBpm(char.id, 2);
          setEmotion('serious', false);
          const failLine = isJapaneseTheme(detectPackTheme(ctx.pack))
            ? getJapaneseQuizReaction(false, mode, totalAnswered)
            : pickCharLine(char, aff, 'wrongReact', totalAnswered, { profile: ctx.profile });
          setDialogue(char.name, failLine, true);
        }
        if (typeof ctx.onRecordMistake === 'function') {
          ctx.onRecordMistake(q, char?.id || null);
        }
      }

      updateComboHud();

      const answerTtsText = `${q.answer || ''}. ${q.explanation || ''}`;
      const answerTtsLang = getTtsLang(answerTtsText);

      resultArea.innerHTML = `
        <div class="vn-quiz-feedback">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;gap:8px;flex-wrap:wrap;">
            <strong style="color:${passed ? 'var(--success)' : 'var(--danger)'};">
              ${passed ? '정답입니다!' : `아쉽습니다! 정답: ${esc(q.answer)}`}
            </strong>
            ${passed && char ? `<span class="badge badge-accent">${esc(char.name)} 호감도 +${step.affinityOnPass || 3}</span>` : ''}
          </div>
          <div>${esc(q.explanation)}</div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;">
          ${
            answerTtsLang
              ? `<button type="button" class="btn btn-sm btn-secondary tts-btn" id="vn-quiz-answer-tts">${answerTtsLang === 'en' ? '🔊 정답 영어 발음' : '🔊 정답 발음 듣기'}</button>`
              : '<span></span>'
          }
          <button type="button" class="btn btn-primary" id="vn-quiz-next">
            ${triggeredFeverNow ? 'FEVER 이벤트 보기 →' : '다음으로 →'}
          </button>
        </div>
      `;

      resultArea.querySelector('#vn-quiz-answer-tts')?.addEventListener('click', () => {
        const speakTarget = getTtsLang(q.answer) ? q.answer : answerTtsText;
        if (!speakBilingualText(speakTarget, 0.88)) {
          showStageToast('현재 브라우저는 음성 합성을 지원하지 않습니다.', 'danger');
        }
      });

      const proceed = () => {
        audio.stopSpeech();
        audio.playSfx('click');
        overlayEl.style.display = 'none';
        overlayEl.innerHTML = '';
        overlayEl._handleKey = null;
        setOverlayActive(false);

        if (triggeredFeverNow && char?.cgImage) {
          const fLine =
            (char.feverLines && char.feverLines[0]) ||
            formatDialogueText(char.cgQuote, ctx.profile);
          showCgCutIn({
            cgId: char.cgId,
            charId: char.id,
            image: char.cgImage,
            title: `${char.name} — ${char.cgTitle}`,
            quote: formatDialogueText(fLine, ctx.profile),
            speaker: char.name,
            onDone: () => {
              stepIdx += 1;
              renderCurrentStep();
            },
          });
        } else {
          stepIdx += 1;
          renderCurrentStep();
        }
      };

      resultArea.querySelector('#vn-quiz-next').addEventListener('click', proceed);
      resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    overlayEl.querySelectorAll('.vn-quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(btn.dataset.optVal, btn));
    });

    const clozeInput = overlayEl.querySelector('#vn-cloze-input');
    const clozeSubmit = overlayEl.querySelector('#vn-cloze-submit');
    if (clozeInput && clozeSubmit) {
      clozeInput.focus();
      clozeSubmit.addEventListener('click', () => handleAnswer(clozeInput.value));
      clozeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (!resolved) {
            handleAnswer(clozeInput.value);
          } else {
            const nextBtn = overlayEl.querySelector('#vn-quiz-next');
            if (nextBtn) nextBtn.click();
          }
        }
      });
    }
    overlayEl.querySelectorAll('.vn-cloze-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (resolved) return;
        if (clozeInput) clozeInput.value = chip.dataset.chip;
        handleAnswer(chip.dataset.chip);
      });
    });

    // Attach quiz hotkey helper on overlayEl
    overlayEl._handleKey = (key) => {
      if (resolved) {
        if (key === ' ' || key === 'Enter') {
          const nextBtn = overlayEl.querySelector('#vn-quiz-next');
          if (nextBtn) nextBtn.click();
          return true;
        }
        return false;
      }
      if (qType === 'ox') {
        if (key === '1' || key.toLowerCase() === 'o') {
          overlayEl.querySelector('[data-hotkey="1"]')?.click();
          return true;
        }
        if (key === '2' || key.toLowerCase() === 'x') {
          overlayEl.querySelector('[data-hotkey="2"]')?.click();
          return true;
        }
      } else if (qType === 'mcq') {
        if (['1', '2', '3', '4'].includes(key)) {
          overlayEl.querySelector(`[data-hotkey="${key}"]`)?.click();
          return true;
        }
      }
      return false;
    };
  }

  function renderMinigameOverlay(step) {
    setOverlayActive(true);
    stopAutoAndSkip();
    choiceOverlayEl.style.display = 'none';
    choiceOverlayEl.innerHTML = '';
    if (activeMinigameCleanup) {
      activeMinigameCleanup();
      activeMinigameCleanup = null;
    }

    setDialogue(step.charName || '미니게임', step.introLine || '잠깐 호흡 맞추는 미니게임 타임이야!', true);
    overlayEl.style.display = 'block';

    const finishOverlay = (res = {}, skipped = false) => {
      if (activeMinigameCleanup) {
        activeMinigameCleanup();
        activeMinigameCleanup = null;
      }
      overlayEl._handleKey = null;
      overlayEl.style.display = 'none';
      overlayEl.innerHTML = '';
      setOverlayActive(false);

      if (!skipped) {
        if (step.speakerId && res.affinityBonus) addAffinity(step.speakerId, res.affinityBonus);
        if (step.speakerId && res.bpmBonus) addBpm(step.speakerId, res.bpmBonus);
        if (res.passed) {
          sessionCombo += 1;
          if (sessionCombo > bestCombo) bestCombo = sessionCombo;
          updateComboHud();
        }
        const reactionLine = res.passed ? step.passLine : step.failLine;
        if (reactionLine) {
          steps.splice(stepIdx + 1, 0, {
            type: 'line',
            bg: step.bg,
            speaker: step.charName || '파트너',
            speakerId: step.speakerId,
            emotion: res.passed ? 'happy' : 'blush',
            fx: res.passed ? 'passion' : undefined,
            sprites: step.sprites,
            text: reactionLine,
          });
        }
      }
      stepIdx += 1;
      renderCurrentStep();
    };

    const mg = mountMinigame(overlayEl, {
      kind: step.kind || 'memory',
      theme: step.theme || 'general',
      day: step.day || 1,
      pack: ctx.pack,
      mode,
      charName: step.charName || '파트너',
      isInStory: true,
      onComplete: (res) => finishOverlay(res, Boolean(res?.skipped)),
      onSkip: (res) => finishOverlay(res, true),
    });
    activeMinigameCleanup = mg.cleanup;
    overlayEl._handleKey = mg.handleKey;
  }

  function completeScene(aborted = false) {
    if (finished) return;
    finished = true;
    clearTimers();
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }

    const result = {
      aborted,
      phase: aborted ? 'aborted' : sceneConfig.phase,
      charId: sceneConfig.charId || null,
      affinityDelta,
      bpmDelta,
      studiedConceptIds,
      answeredQuestionIds,
      correctCount,
      totalAnswered,
      bestCombo,
      unlockedCgs,
    };

    if (sceneConfig.phase === 'exam' && !aborted) {
      const ev = evaluateEnding(ctx, {
        affinityDelta,
        questionsTotal: totalAnswered,
        questionsCorrect: correctCount,
      });
      result.endingType = ev.endingType;
      result.endingCharId = ev.char?.id || null;
      result.passRatio = ev.passRatio;
    }

    if (sceneConfig.phase === 'ending') {
      result.endingType = sceneConfig.meta?.endingType || 'normal';
      result.endingCharId = sceneConfig.meta?.endingCharId || null;
    }

    if (typeof ctx.onSceneComplete === 'function') {
      ctx.onSceneComplete(result);
    }
  }

  let endingReportShown = false;

  function showEndingReportOverlay() {
    endingReportShown = true;
    activeOverlayBlocking = true;
    stopAutoAndSkip();
    const m = sceneConfig.meta || {};
    const tierMap = {
      true: 'TRUE ENDING',
      jealousy: 'JEALOUSY ENDING',
      normal: 'NORMAL ENDING',
      retake: 'RETAKE ENDING',
    };
    const tierBadge = tierMap[m.endingType] || 'ENDING';
    const cgTotal = 5;
    const cgUnlocked = Array.isArray(ctx.unlockedCgs) ? ctx.unlockedCgs.length : 0;

    overlayEl.style.display = 'block';
    overlayEl.innerHTML = `
      <div class="vn-quiz-card" style="padding:22px 24px;">
        <div class="vn-quiz-head">
          <span class="badge badge-gold">${esc(tierBadge)}</span>
          <span class="badge badge-accent">${esc(m.endingCharName || '최종 결과')} · Lv.${m.topLevel || 1} (${m.topAffinity || 0}pt)</span>
        </div>
        <h3 style="margin:0 0 8px;font-family:var(--font-serif);font-size:21px;">
          ${esc(sceneConfig.title || '최종 학습 리포트 & 엔딩 에필로그')}
        </h3>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:var(--ink-muted);">
          ${esc(m.epilogueSummary || '7일간의 스터디 로맨스 챌린지를 완주했습니다.')}
        </p>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px;">
          <div style="padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface-2);">
            <div style="font-size:11.5px;color:var(--ink-muted);">D-DAY 시험</div>
            <strong style="font-size:18px;color:var(--accent);">${m.examPct ?? 0}%</strong>
          </div>
          <div style="padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface-2);">
            <div style="font-size:11.5px;color:var(--ink-muted);">누적 정답률</div>
            <strong style="font-size:18px;">${m.overallAccuracy ?? 0}%</strong>
            <span style="font-size:11px;color:var(--ink-muted);">(${m.correctCount ?? 0}/${m.totalAnswered ?? 0})</span>
          </div>
          <div style="padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface-2);">
            <div style="font-size:11.5px;color:var(--ink-muted);">최고 콤보 / 개념</div>
            <strong style="font-size:18px;">${m.bestCombo ?? 0} / ${m.studiedCount ?? 0}</strong>
          </div>
          <div style="padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface-2);">
            <div style="font-size:11.5px;color:var(--ink-muted);">수집 CG</div>
            <strong style="font-size:18px;color:var(--gold, var(--accent));">${cgUnlocked} / ${cgTotal}</strong>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="vn-ending-finish">타이틀 / 허브로 돌아가기</button>
          <button type="button" class="btn btn-primary" id="vn-ending-new-cycle">새 회차 시작 (해금 CG 유지) →</button>
        </div>
      </div>
    `;

    overlayEl.querySelector('#vn-ending-finish').addEventListener('click', () => {
      audio.playSfx('click');
      overlayEl.style.display = 'none';
      overlayEl.innerHTML = '';
      setOverlayActive(false);
      completeScene(false);
    });

    overlayEl.querySelector('#vn-ending-new-cycle').addEventListener('click', async () => {
      audio.playSfx('click');
      overlayEl.style.display = 'none';
      overlayEl.innerHTML = '';
      setOverlayActive(false);
      if (typeof ctx.onStartNewCycle === 'function') {
        finished = true;
        clearTimers();
        if (activeCleanup) {
          activeCleanup();
          activeCleanup = null;
        }
        await ctx.onStartNewCycle();
      } else {
        completeScene(false);
      }
    });
  }

  function renderCurrentStep() {
    if (progressFillEl && steps.length > 0) {
      const pct = Math.min(100, Math.round(((stepIdx + 1) / steps.length) * 100));
      progressFillEl.style.width = `${pct}%`;
    }
    if (stepIdx >= steps.length) {
      if (sceneConfig.phase === 'ending' && !endingReportShown) {
        showEndingReportOverlay();
        return;
      }
      completeScene(false);
      return;
    }

    const step = steps[stepIdx];
    audio.stopSpeech();
    if (
      stepIdx > 0 ||
      ['quiz', 'choice', 'concept', 'cg', 'minigame'].includes(step.type) ||
      (Array.isArray(step.choices) && step.choices.length > 0)
    ) {
      hideEpisodeBannerImmediate();
    }
    if (step.bg) setBackground(step.bg);
    if (step.bgm) audio.playBgm(step.bgm);
    if (step.sfx) audio.playSfx(step.sfx);
    if (step.sprites) {
      renderSprites(step.sprites, Boolean(step.clearSprites));
    } else {
      renderSprites(null);
    }
    setEmotion(step.emotion || 'neutral', step.emotion === 'fever');
    applyStageFx(step.fx || null);

    if (step.type === 'cg') {
      showCgCutIn({
        cgId: step.cgId,
        charId: step.charId,
        image: step.image,
        title: step.title,
        quote: step.quote,
        speaker: step.speaker,
        onDone: () => {
          stepIdx += 1;
          renderCurrentStep();
        },
      });
      return;
    }

    if (step.type === 'concept') {
      if (step.text) setDialogue(step.speaker || '개념 노트', step.text, true);
      renderConceptOverlay(step);
      return;
    }

    if (step.type === 'quiz') {
      const charObj = step.char || (step.speakerId ? getCharacterById(step.speakerId) : null);
      const qPromptSpeak =
        step.quizPromptLine ||
        (charObj
          ? `“${charObj.name}: 핵심 단서를 놓치지 마, 바로 이 문제야!”`
          : '핵심 단서를 확인하고 정답을 선택하세요.');
      setDialogue(step.charName || '시험', qPromptSpeak, true);
      renderQuizOverlay(step);
      return;
    }

    if (step.type === 'choice') {
      if (step.text) setDialogue(step.speaker || '내레이션', step.text, true);
      renderChoicesOverlay(step.choices || [], step.heading || '운명의 선택');
      return;
    }

    if (step.type === 'minigame') {
      renderMinigameOverlay(step);
      return;
    }

    // Default: 'line'
    if (Array.isArray(step.choices) && step.choices.length > 0) {
      setDialogue(step.speaker || '내레이션', step.text || '', true);
      renderChoicesOverlay(step.choices, step.heading || '운명의 선택');
      return;
    }

    overlayEl.style.display = 'none';
    overlayEl.innerHTML = '';
    choiceOverlayEl.style.display = 'none';
    choiceOverlayEl.innerHTML = '';
    setOverlayActive(false);
    setDialogue(step.speaker || '내레이션', step.text || '');
  }

  function advanceStep() {
    if (activeOverlayBlocking || finished) return;
    if (finishTypingImmediately()) return;
    audio.playSfx('click');
    stepIdx += 1;
    renderCurrentStep();
  }

  function openBacklogModal() {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    stopAutoAndSkip();
    const wasBlocked = activeOverlayBlocking;
    activeOverlayBlocking = true;
    const theme = detectPackTheme(ctx.pack);
    const forceJpLine = isJapaneseTheme(theme);
    const entries = backlog.slice(-40);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="vn-backlog-backdrop">
        <div class="modal-dialog modal-dialog-lg">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">대사 로그 (${entries.length})</h3>
              <div style="font-size:12px;color:var(--ink-muted);">🔊 발음 재생 · ☆ 명대사 저장 · 일본어 단어 터치 가능</div>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" id="vn-backlog-close">닫기</button>
          </div>
          <div class="modal-body">
            <div class="vn-backlog-list">
              ${
                entries.length === 0
                  ? '<p style="color:var(--ink-muted);">아직 기록된 대사가 없습니다.</p>'
                  : entries
                      .map((item, idx) => {
                        const ttsLang = getTtsLang(item.text);
                        const saved = isLineBookmarked(item.speaker, item.text);
                        return `
                        <div class="vn-backlog-item">
                          <div class="vn-backlog-head">
                            <div class="vn-backlog-speaker">${esc(item.speaker)}</div>
                            <div class="vn-backlog-actions">
                              ${ttsLang ? `<button type="button" class="btn btn-xs btn-ghost" data-bl-tts="${idx}" title="발음 듣기">🔊</button>` : ''}
                              <button type="button" class="btn btn-xs ${saved ? 'btn-primary' : 'btn-ghost'}" data-bl-bm="${idx}">${saved ? '★ 저장됨' : '☆ 저장'}</button>
                            </div>
                          </div>
                          <div class="vn-backlog-line">${formatDialogueHtml(item.text, packGlossaryIndex, forceJpLine)}</div>
                        </div>
                      `;
                      })
                      .join('')
              }
            </div>
          </div>
        </div>
      </div>
    `;

    const detachBacklogJp = attachJapanesePopover(modalRoot, { getPack: () => ctx.pack });
    const close = () => {
      closeJapanesePopover();
      detachBacklogJp();
      modalRoot.innerHTML = '';
      activeOverlayBlocking = wasBlocked;
    };
    modalRoot.querySelector('#vn-backlog-close').addEventListener('click', close);
    modalRoot.querySelector('#vn-backlog-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'vn-backlog-backdrop') close();
    });
    modalRoot.querySelectorAll('[data-bl-tts]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = entries[Number(btn.dataset.blTts)];
        if (entry) speakBilingualText(entry.text, 0.92);
      });
    });
    modalRoot.querySelectorAll('[data-bl-bm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = entries[Number(btn.dataset.blBm)];
        if (!entry) return;
        const res = toggleBookmarkLine({
          speaker: entry.speaker,
          text: entry.text,
          packTitle: ctx.pack?.title || '',
          theme,
        });
        btn.textContent = res.saved ? '★ 저장됨' : '☆ 저장';
        btn.className = `btn btn-xs ${res.saved ? 'btn-primary' : 'btn-ghost'}`;
        syncDialogueBookmarkBtn();
        showStageToast(res.saved ? '명대사 북마크에 저장했습니다!' : '북마크에서 제거했습니다.', 'accent');
      });
    });
  }

  // Event bindings
  let touchStartX = 0;
  let touchStartY = 0;
  let suppressNextTap = false;

  dialogueBoxEl.addEventListener(
    'touchstart',
    (e) => {
      const t = e.changedTouches?.[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    },
    { passive: true }
  );

  dialogueBoxEl.addEventListener(
    'touchend',
    (e) => {
      const t = e.changedTouches?.[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (dy < -48 && Math.abs(dx) < 55) {
        suppressNextTap = true;
        openBacklogModal();
      }
    },
    { passive: true }
  );

  dialogueTtsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!speakBilingualText(fullLineText, 0.92)) {
      showStageToast('현재 브라우저는 음성 합성을 지원하지 않습니다.', 'danger');
    }
  });

  dialogueAutoTtsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const enabled = audio.toggleAutoSpeak();
    dialogueAutoTtsBtn.classList.toggle('is-active', enabled);
    dialogueAutoTtsBtn.textContent = enabled ? '자동음성 ON' : '자동음성 OFF';
    if (enabled && getTtsLang(fullLineText)) {
      speakBilingualText(fullLineText, 0.92);
    } else if (!enabled) {
      audio.stopSpeech();
    }
    showStageToast(enabled ? '대사 자동 발음이 켜졌습니다.' : '대사 자동 발음이 꺼졌습니다.', 'accent');
  });

  bookmarkBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!fullLineText) return;
    const res = toggleBookmarkLine({
      speaker: currentSpeakerName,
      text: fullLineText,
      packTitle: ctx.pack?.title || '',
      theme: detectPackTheme(ctx.pack),
    });
    audio.playSfx(res.saved ? 'unlock' : 'click');
    syncDialogueBookmarkBtn();
    showStageToast(res.saved ? '★ 명대사 북마크에 저장했습니다!' : '북마크에서 제거했습니다.', 'accent');
  });

  dialogueBoxEl.addEventListener('click', (e) => {
    if (e.target?.closest?.('.jp-tap-token, .jp-duo-popover, .vn-bookmark-btn')) {
      return;
    }
    if (suppressNextTap) {
      suppressNextTap = false;
      return;
    }
    if (uiHidden) {
      uiHidden = false;
      stageEl.classList.remove('is-ui-hidden');
      return;
    }
    advanceStep();
  });

  // Whole-stage touch swipe gestures (up -> backlog, down -> toggle HUD visibility)
  let stageTouchX = 0;
  let stageTouchY = 0;
  const onStageTouchStart = (e) => {
    const t = e.changedTouches?.[0];
    if (!t) return;
    stageTouchX = t.clientX;
    stageTouchY = t.clientY;
  };
  const onStageTouchEnd = (e) => {
    if (activeOverlayBlocking || e.target.closest('#vn-overlay, #vn-choice-overlay, .vn-controls, .vn-dialogue-box')) {
      return;
    }
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - stageTouchX;
    const dy = t.clientY - stageTouchY;
    if (Math.abs(dy) > 65 && Math.abs(dy) > Math.abs(dx) * 1.4) {
      if (dy < 0) {
        openBacklogModal();
      } else {
        uiHidden = !uiHidden;
        stageEl.classList.toggle('is-ui-hidden', uiHidden);
      }
    }
  };
  stageEl.addEventListener('touchstart', onStageTouchStart, { passive: true });
  stageEl.addEventListener('touchend', onStageTouchEnd, { passive: true });

  if (btnMobileMenu && controlsEl) {
    btnMobileMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = controlsEl.classList.toggle('is-mobile-open');
      btnMobileMenu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    controlsEl.querySelectorAll('.vn-ctrl-btn').forEach((b) => {
      b.addEventListener('click', () => {
        controlsEl.classList.remove('is-mobile-open');
        btnMobileMenu.setAttribute('aria-expanded', 'false');
      });
    });
  }

  stageEl.addEventListener('click', (e) => {
    if (uiHidden && !e.target.closest('.vn-controls')) {
      uiHidden = false;
      stageEl.classList.remove('is-ui-hidden');
    }
  });

  btnAuto.addEventListener('click', (e) => {
    e.stopPropagation();
    autoMode = !autoMode;
    if (autoMode) {
      skipMode = false;
      btnSkip.classList.remove('is-active');
    }
    btnAuto.classList.toggle('is-active', autoMode);
    scheduleAutoOrSkip();
  });

  btnSkip.addEventListener('click', (e) => {
    e.stopPropagation();
    skipMode = !skipMode;
    if (skipMode) {
      autoMode = false;
      btnAuto.classList.remove('is-active');
    }
    btnSkip.classList.toggle('is-active', skipMode);
    scheduleAutoOrSkip();
  });

  btnLog.addEventListener('click', (e) => {
    e.stopPropagation();
    openBacklogModal();
  });

  btnHide.addEventListener('click', (e) => {
    e.stopPropagation();
    uiHidden = !uiHidden;
    stageEl.classList.toggle('is-ui-hidden', uiHidden);
  });

  btnSave.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof ctx.onSaveQuick === 'function') {
      ctx.onSaveQuick({ sceneId: sceneConfig.id, stepIdx, affinityDelta, bpmDelta });
    } else if (typeof ctx.onOpenSaves === 'function') {
      ctx.onOpenSaves();
    }
  });

  btnLoad.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof ctx.onOpenSaves === 'function') {
      ctx.onOpenSaves();
    }
  });

  btnAudio.addEventListener('click', (e) => {
    e.stopPropagation();
    const muted = audio.toggleMute();
    btnAudio.innerHTML = muted ? ICONS.mute : ICONS.vol;
  });

  btnExit.addEventListener('click', (e) => {
    e.stopPropagation();
    completeScene(true);
  });

  const onKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      return;
    }
    if (choiceOverlayEl.style.display !== 'none' && typeof choiceOverlayEl._handleKey === 'function') {
      if (choiceOverlayEl._handleKey(e.key)) {
        e.preventDefault();
        return;
      }
    }
    if (overlayEl.style.display !== 'none' && typeof overlayEl._handleKey === 'function') {
      if (overlayEl._handleKey(e.key)) {
        e.preventDefault();
        return;
      }
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (!activeOverlayBlocking) {
        e.preventDefault();
        advanceStep();
      }
    } else if (e.key.toLowerCase() === 'h') {
      uiHidden = !uiHidden;
      stageEl.classList.toggle('is-ui-hidden', uiHidden);
    }
  };

  window.addEventListener('keydown', onKeyDown);

  activeCleanup = () => {
    clearTimers();
    detachJpPopover();
    closeJapanesePopover();
    audio.stopSpeech();
    window.removeEventListener('keydown', onKeyDown);
    stageEl.removeEventListener('touchstart', onStageTouchStart);
    stageEl.removeEventListener('touchend', onStageTouchEnd);
  };

  if (sceneConfig?.episodeBanner) {
    showEpisodeBanner(sceneConfig.episodeBanner);
  }
  renderCurrentStep();
}
