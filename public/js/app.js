import { api } from './api.js';
import { audio } from './audio.js';
import { renderProfileGate } from './profile_gate.js';
import { renderStudioView, openSettingsModal } from './studio.js';
import { getAllCgsForRoute, getRoster, getRomanceables, getCharacterById, getThemedCharacterMeta, formatDialogueText } from './characters.js';
import { renderCalendarHub, getDailyStreak } from './calendar_hub.js';
import { runVnScene, getBookmarkedLines, removeBookmarkLine } from './stage.js';
import { openMessengerModal } from './messenger.js';
import { renderTransitionScreen } from './day_transition.js';
import { getJapaneseSpeechStyle } from './japanese_story.js';
import { getMilestoneScenarioForDay, buildSpecialScenarioScene } from './scenarios.js';
import { evaluateAchievements } from './achievements.js';
import { getFocusStats } from './pomodoro.js';
import { getGiftState } from './gifts.js';
import {
  buildPackGlossaryIndex,
  renderTappableJapaneseHtml,
  attachJapanesePopover,
  closeJapanesePopover,
} from './jp_glossary.js';
import {
  detectPackTheme,
  getPackTotalDays,
  formatDayCountdown,
  getEpisodePreview,
  buildMorningScene,
  buildDateScene,
  buildSrsReviewScene,
  buildWeakTopicScene,
  buildFinalExamScene,
  buildEndingScene,
  evaluateEnding,
} from './dialogue_engine.js';

const VIEWS = {
  gate: document.getElementById('view-gate'),
  title: document.getElementById('view-title'),
  hub: document.getElementById('view-hub'),
  vn: document.getElementById('view-vn'),
  studio: document.getElementById('view-studio'),
  gallery: document.getElementById('view-gallery'),
};

const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');
const appShell = document.getElementById('app');

const state = {
  profile: null,
  mode: 'youth',
  packs: [],
  pack: null,
  gameState: null,
  srsMistakes: [],
  unlockedCgs: [],
  activeView: 'gate',
  activeScenarioId: null,
  daySummary: { day: 1, conceptsCount: 0, correctCount: 0, totalAnswered: 0, bestCombo: 0 },
};

function resetDaySummary(day = 1) {
  state.daySummary = {
    day: Number(day || 1),
    conceptsCount: 0,
    correctCount: 0,
    totalAnswered: 0,
    bestCombo: 0,
  };
}

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function svgIcon(name, cls = 'icon') {
  const paths = {
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}

export function toast(message, variant = 'accent') {
  const el = document.createElement('div');
  el.className = `toast toast-${variant}`;
  el.textContent = message;
  toastRoot.appendChild(el);
  window.setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 180ms ease';
    window.setTimeout(() => el.remove(), 200);
  }, 3200);
}

function applyTheme(mode) {
  const safeMode = mode === 'adult' && state.profile?.is_adult ? 'adult' : 'youth';
  state.mode = safeMode;
  document.documentElement.setAttribute('data-theme', safeMode);
  document.body.setAttribute('data-theme', safeMode);
  appShell?.setAttribute('data-theme', safeMode);
  const themeMeta = document.getElementById('meta-theme-color');
  if (themeMeta) {
    themeMeta.setAttribute('content', safeMode === 'adult' ? '#1D1520' : '#FAF6EF');
  }
  audio.setMode(safeMode);
}

function showView(name) {
  state.activeView = name;
  Object.entries(VIEWS).forEach(([k, el]) => {
    if (el) el.classList.toggle('is-active', k === name);
  });
}

function createFreshGameState(packId, mode, gender) {
  const roster = getRoster(mode, gender);
  const romanceables = getRomanceables(mode, gender);
  const affinities = {};
  const bpm = {};
  roster.forEach((c) => {
    affinities[c.id] = 0;
    bpm[c.id] = c.baseBpm || (mode === 'adult' ? 78 : 68);
  });
  return {
    pack_id: packId,
    day: 1,
    phase: 'morning',
    affinities,
    bpm,
    studiedConceptIds: [],
    answeredQuestionIds: [],
    correctCount: 0,
    totalAnswered: 0,
    combo: 0,
    bestCombo: 0,
    selectedCharId: romanceables[0]?.id || null,
    completedScenarios: [],
    endingReached: null,
  };
}

function normalizeServerGameState(rawState, fallbackPackId, mode, gender) {
  const fresh = createFreshGameState(fallbackPackId, mode, gender);
  if (!rawState || typeof rawState !== 'object') return fresh;

  const stats = rawState.stats && typeof rawState.stats === 'object' ? rawState.stats : rawState;
  const romanceables = getRomanceables(mode, gender);
  const validIds = new Set(romanceables.map((r) => r.id));
  const rawSel = stats.selectedCharId ?? null;
  const selectedCharId = rawSel && validIds.has(rawSel) ? rawSel : romanceables[0]?.id || null;
  const affinities = {
    ...fresh.affinities,
    ...(stats.affinities || stats.affinity || {}),
  };
  const bpm = {
    ...fresh.bpm,
    ...(stats.bpm || {}),
  };

  return {
    pack_id: rawState.pack_id || stats.pack_id || fallbackPackId,
    day: Number(rawState.day || stats.day || 1),
    phase: rawState.phase || stats.phase || 'morning',
    affinities,
    bpm,
    studiedConceptIds: Array.isArray(stats.studiedConceptIds)
      ? stats.studiedConceptIds
      : Array.isArray(stats.mastered_concepts)
        ? stats.mastered_concepts
        : [],
    answeredQuestionIds: Array.isArray(stats.answeredQuestionIds)
      ? stats.answeredQuestionIds
      : stats.answered_questions && typeof stats.answered_questions === 'object'
        ? Object.keys(stats.answered_questions)
        : [],
    correctCount: Number(stats.correctCount ?? stats.correct_count ?? 0),
    totalAnswered: Number(stats.totalAnswered ?? stats.total_answered ?? 0),
    combo: Number(stats.combo ?? 0),
    bestCombo: Number(stats.bestCombo ?? stats.max_combo ?? 0),
    selectedCharId,
    completedScenarios: Array.isArray(stats.completedScenarios) ? stats.completedScenarios.map(String) : [],
    endingReached: stats.endingReached ?? stats.ending ?? null,
  };
}

function packSnapshotKey(profileId, mode, packId) {
  return `study_heart_pack_v4_${profileId}_${mode}_${packId}`;
}

function savePackSnapshot(profileId, mode, gs) {
  if (!profileId || !mode || !gs?.pack_id) return;
  try {
    localStorage.setItem(packSnapshotKey(profileId, mode, gs.pack_id), JSON.stringify(gs));
  } catch {
    // Ignore storage quota errors
  }
}

function loadPackSnapshot(profileId, mode, packId) {
  if (!profileId || !mode || !packId) return null;
  try {
    const raw = localStorage.getItem(packSnapshotKey(profileId, mode, packId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function persistGameState() {
  if (!state.profile || !state.gameState) return;
  savePackSnapshot(state.profile.id, state.mode, state.gameState);
  await api.saveState({
    profile_id: state.profile.id,
    mode: state.mode,
    pack_id: state.gameState.pack_id,
    day: state.gameState.day,
    phase: state.gameState.phase,
    state: state.gameState,
  });
}

function findMatchingPackForMode(packs, prevPack, prevTheme, targetMode) {
  if (!Array.isArray(packs) || packs.length === 0) return null;
  const suffix = targetMode === 'adult' ? '_adult_pack' : '_youth_pack';
  const prevId = String(prevPack?.id || '');
  if (prevId) {
    const swappedId = prevId.replace(/_(youth|adult)_pack$/, suffix);
    if (swappedId !== prevId) {
      const bySwap = packs.find((p) => String(p.id) === swappedId);
      if (bySwap) return bySwap;
    }
    const exactSame = packs.find((p) => String(p.id) === prevId);
    if (exactSame) return exactSame;
  }
  if (prevTheme && prevTheme !== 'general') {
    const byTheme = packs.find((p) => detectPackTheme(p) === prevTheme);
    if (byTheme) return byTheme;
  }
  return null;
}

async function loadModeContext(mode, switchOpts = null) {
  const safeMode = mode === 'adult' && state.profile?.is_adult ? 'adult' : 'youth';
  applyTheme(safeMode);

  const [packs, rawState, srsList, cgRows] = await Promise.all([
    api.getPacks(safeMode, state.profile.id),
    api.getState(state.profile.id, safeMode),
    api.getSrs(state.profile.id, safeMode),
    api.getCgs(state.profile.id, safeMode),
  ]);

  state.packs = packs;
  const fallbackPack = packs[0] || null;
  const matchedPack = switchOpts
    ? findMatchingPackForMode(packs, switchOpts.prevPack, switchOpts.prevTheme, safeMode)
    : null;

  if (matchedPack) {
    state.pack = matchedPack;
    if (rawState && String(rawState.pack_id) === String(matchedPack.id)) {
      state.gameState = normalizeServerGameState(rawState, matchedPack.id, safeMode, state.profile.gender);
    } else {
      const snap = loadPackSnapshot(state.profile.id, safeMode, matchedPack.id);
      state.gameState = snap
        ? normalizeServerGameState(snap, matchedPack.id, safeMode, state.profile.gender)
        : createFreshGameState(matchedPack.id, safeMode, state.profile.gender);
    }
    state.gameState.pack_id = matchedPack.id;
    await persistGameState();
  } else {
    const normalized = normalizeServerGameState(
      rawState,
      fallbackPack ? fallbackPack.id : (safeMode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack'),
      safeMode,
      state.profile.gender
    );

    state.gameState = normalized;
    state.pack = packs.find((p) => String(p.id) === String(normalized.pack_id)) || fallbackPack;
    if (state.pack) state.gameState.pack_id = state.pack.id;
  }

  state.srsMistakes = Array.isArray(srsList) ? srsList : [];
  state.unlockedCgs = (Array.isArray(cgRows) ? cgRows : [])
    .map((u) => (typeof u === 'string' ? u : u.cg_id))
    .filter(Boolean);
}

async function switchModePreservingTheme(targetMode) {
  if (targetMode === 'adult' && !state.profile?.is_adult) return;
  const prevPack = state.pack;
  const prevTheme = prevPack ? detectPackTheme(prevPack) : null;
  if (state.profile && state.gameState) {
    savePackSnapshot(state.profile.id, state.mode, state.gameState);
  }
  await loadModeContext(targetMode, { prevPack, prevTheme });
}

function renderTitleView() {
  const isAdultAllowed = Boolean(state.profile?.is_adult);
  const isAdultMode = isAdultAllowed && state.mode === 'adult';
  const artwork = isAdultMode ? 'assets/ui/title_adult.png' : 'assets/ui/title_youth.png';
  const totalDays = getPackTotalDays(state.pack);
  const titleLabel = isAdultMode ? 'MIDNIGHT HEART · 19+' : '봄날 스터디 노트';
  const subtitleLabel = isAdultMode
    ? '26~31세 어른들의 심야 스터디 로맨스'
    : `${totalDays}일간의 8시간 풀스토리 스터디 로맨스`;

  const day = state.gameState?.day || 1;
  const dLabel = formatDayCountdown(day, totalDays);
  const hasProgress = day > 1 || (state.gameState?.totalAnswered || 0) > 0;
  const startBtnText = hasProgress ? `이어하기 (${dLabel})` : `학습 시작하기 (${dLabel})`;
  const packs = Array.isArray(state.packs) ? state.packs : [];

  VIEWS.title.innerHTML = `
    <div class="title-screen">
      <div class="title-artwork">
        <img src="${artwork}" alt="${esc(titleLabel)} 타이틀 일러스트" />
        <div class="title-artwork-scrim"></div>
        <div class="title-artwork-caption">
          <span class="badge ${isAdultMode ? 'badge-gold' : 'badge-accent'}">${isAdultMode ? '19+ 심야 에디션' : 'ALL-AGES'}</span>
          <h2>${esc(titleLabel)}</h2>
          <p>${esc(subtitleLabel)}</p>
        </div>
      </div>

      <aside class="title-sidebar">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:14px;border-bottom:1px solid var(--border);">
          <div>
            <div style="font-size:11.5px;color:var(--ink-muted);">학습자 프로필</div>
            <div style="font-weight:700;font-size:16px;">${esc(state.profile.name)} · ${esc(state.profile.honorific || '선배')}</div>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" id="title-switch-profile">${svgIcon('user')} 전환</button>
        </div>

        ${isAdultAllowed ? `
          <div class="mode-switch-bar" role="group" aria-label="모드 전환" style="margin-top:0;">
            <button type="button" class="mode-switch-btn ${!isAdultMode ? 'is-active' : ''}" data-mode-pick="youth">봄날 스터디</button>
            <button type="button" class="mode-switch-btn ${isAdultMode ? 'is-active' : ''}" data-mode-pick="adult">MIDNIGHT 19+</button>
          </div>
        ` : ''}

        <div class="title-pack-box">
          <label class="field-label" for="title-pack-select" style="font-size:11.5px;">학습 팩 선택</label>
          <select id="title-pack-select" class="select" aria-label="학습 팩 선택">
            ${packs
              .map(
                (p) => `<option value="${esc(p.id)}" ${String(p.id) === String(state.pack?.id) ? 'selected' : ''}>${esc(p.title)}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="title-cta-group">
          <button type="button" class="title-menu-btn is-primary" id="btn-continue-game">
            <span>${svgIcon('play')} ${esc(startBtnText)}</span>
            <span>→</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-new-game" style="align-self:flex-start;">
            ${svgIcon('refresh')} 처음부터 다시 시작
          </button>
        </div>

        <nav class="title-quick-grid" aria-label="타이틀 보조 메뉴">
          <button type="button" class="title-quick-btn" id="btn-open-studio">
            ${svgIcon('book')} <span>스튜디오</span>
          </button>
          <button type="button" class="title-quick-btn" id="btn-open-gallery">
            ${svgIcon('image')} <span>CG (${state.unlockedCgs.length}/5)</span>
          </button>
          <button type="button" class="title-quick-btn" id="btn-open-saves">
            ${svgIcon('folder')} <span>세이브</span>
          </button>
          <button type="button" class="title-quick-btn" id="btn-open-settings">
            ${svgIcon('settings')} <span>설정</span>
          </button>
        </nav>
      </aside>
    </div>
  `;

  audio.playBgm(isAdultMode ? 'adult_lounge' : 'youth_morning');

  VIEWS.title.querySelector('#title-switch-profile').addEventListener('click', () => {
    audio.playSfx('click');
    enterProfileGate();
  });

  if (isAdultAllowed) {
    VIEWS.title.querySelectorAll('[data-mode-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextMode = btn.dataset.modePick;
        if (nextMode === state.mode) return;
        audio.playSfx('click');
        await switchModePreservingTheme(nextMode);
        renderTitleView();
      });
    });
  }

  VIEWS.title.querySelector('#title-pack-select')?.addEventListener('change', async (e) => {
    const target = state.packs.find((p) => String(p.id) === String(e.target.value));
    if (!target || String(target.id) === String(state.pack?.id)) return;
    audio.playSfx('click');
    savePackSnapshot(state.profile.id, state.mode, state.gameState);
    state.pack = target;
    const snap = loadPackSnapshot(state.profile.id, state.mode, target.id);
    state.gameState = snap
      ? normalizeServerGameState(snap, target.id, state.mode, state.profile.gender)
      : createFreshGameState(target.id, state.mode, state.profile.gender);
    await persistGameState();
    renderTitleView();
  });

  VIEWS.title.querySelector('#btn-continue-game').addEventListener('click', () => {
    audio.playSfx('click');
    enterHub();
  });

  VIEWS.title.querySelector('#btn-new-game').addEventListener('click', async () => {
    audio.playSfx('click');
    await startNewCycle();
  });

  VIEWS.title.querySelector('#btn-open-studio').addEventListener('click', () => {
    audio.playSfx('click');
    enterStudio('title');
  });

  VIEWS.title.querySelector('#btn-open-gallery').addEventListener('click', () => {
    audio.playSfx('click');
    enterGallery('title');
  });

  VIEWS.title.querySelector('#btn-open-saves').addEventListener('click', () => {
    audio.playSfx('click');
    openSaveLoadModal();
  });

  VIEWS.title.querySelector('#btn-open-settings').addEventListener('click', () => {
    audio.playSfx('click');
    openSettingsModal(modalRoot, { toast });
  });
}

async function resolveMistakeAndBonus(mistakeId, bonusCharId) {
  try {
    await api.resolveMistake({
      profile_id: state.profile.id,
      mode: state.mode,
      mistake_id: mistakeId,
    });
    state.srsMistakes = state.srsMistakes.filter((m) => String(m.id) !== String(mistakeId));
    if (bonusCharId && state.gameState) {
      state.gameState.affinities[bonusCharId] = Math.min(
        100,
        (state.gameState.affinities[bonusCharId] || 0) + 4
      );
    }
  } catch (err) {
    console.warn('resolveMistake failed:', err);
  }
}

async function startNewCycle() {
  const packId = state.pack?.id || (state.mode === 'adult' ? 'demo_adult_pack' : 'demo_youth_pack');
  state.gameState = createFreshGameState(packId, state.mode, state.profile.gender);
  await persistGameState();
  toast('해금 CG와 오답 노트를 유지한 채 새 회차(D-7)를 시작합니다.', 'success');
  enterHub();
}

function buildVnContext(returnTo = 'hub') {
  return {
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
    unlockedCgs: state.unlockedCgs,
    toast,
    onMinigameReward: async ({ charId, charName, affinityBonus = 2, bpmBonus = 3 } = {}) => {
      const gs = state.gameState;
      if (!gs || !charId) return;
      gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
      gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      await persistGameState();
      toast(`미니게임 클리어! ${charName || '파트너'} 호감도 +${affinityBonus} · BPM +${bpmBonus}`, 'success');
    },
    onFocusReward: async ({ charId, charName, minutes = 25, affinityBonus = 5, bpmBonus = 6, starBonus = 40 } = {}) => {
      const gs = state.gameState;
      if (gs && charId) {
        gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
        gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      }
      await persistGameState();
      toast(`🍅 ${minutes}분 집중 완료! ⭐ +${starBonus} · ${charName || '파트너'} 호감도 +${affinityBonus}`, 'success');
      if (state.activeView === 'hub') enterHub();
    },
    onGiftReward: async ({ charId, charName, giftName, affinityBonus = 4, bpmBonus = 5, isFavorite = false } = {}) => {
      const gs = state.gameState;
      if (gs && charId) {
        gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
        gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      }
      await persistGameState();
      toast(
        `${isFavorite ? '💖 취향 저격! ' : '🎁 '} ${charName || '파트너'}에게 「${giftName}」 전달 (호감도 +${affinityBonus})`,
        'success'
      );
      if (state.activeView === 'hub') {
        enterHub();
      }
    },
    audio,
    onRecordMistake: async (question, charId) => {
      try {
        const res = await api.recordMistake({
          profile_id: state.profile.id,
          mode: state.mode,
          pack_id: state.pack?.id,
          question_id: question?.id,
          question,
          char_id: charId,
        });
        if (res && !state.srsMistakes.some((m) => String(m.id) === String(res.id))) {
          state.srsMistakes.unshift(res);
        } else {
          state.srsMistakes = await api.getSrs(state.profile.id, state.mode);
        }
      } catch (err) {
        console.warn('recordMistake failed:', err);
      }
    },
    onResolveMistake: resolveMistakeAndBonus,
    onUnlockCg: async (cgId, charId) => {
      if (!cgId) return;
      if (!state.unlockedCgs.includes(cgId)) {
        state.unlockedCgs.push(cgId);
      }
      try {
        await api.unlockCg({
          profile_id: state.profile.id,
          mode: state.mode,
          cg_id: cgId,
          character_id: charId,
        });
      } catch (err) {
        console.warn('unlockCg failed:', err);
      }
    },
    onSaveQuick: async () => {
      try {
        const day = state.gameState?.day || 1;
        const dLabel = formatDayCountdown(day, getPackTotalDays(state.pack));
        await api.createSave({
          profile_id: state.profile.id,
          mode: state.mode,
          pack_id: state.gameState.pack_id,
          day,
          phase: state.gameState.phase,
          slot_name: `빠른 저장 (${dLabel})`,
          state: state.gameState,
        });
        audio.playSfx('unlock');
        toast('현재 진행 상태가 빠른 저장되었습니다.', 'success');
      } catch (err) {
        toast(err.message || '빠른 저장 실패', 'danger');
      }
    },
    onOpenSaves: () => openSaveLoadModal(),
    onOpenSettings: () => openSettingsModal(modalRoot, { toast }),
    onStartNewCycle: startNewCycle,
    onSceneComplete: async (result = {}) => {
      await handleSceneComplete(result, returnTo);
    },
  };
}

function getActivePartner() {
  const gender = state.profile?.gender === 'female' ? 'female' : 'male';
  const romanceables = getRomanceables(state.mode, gender);
  const selId = state.gameState?.selectedCharId;
  return (selId && getCharacterById(selId)) || romanceables[0] || null;
}

function startMorningScene() {
  showView('vn');
  const scene = buildMorningScene({
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
  });
  runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
}

function startDateScene(explicitCharId = null) {
  const gs = state.gameState;
  const charId = explicitCharId || gs?.selectedCharId || getActivePartner()?.id;
  if (gs && charId) gs.selectedCharId = charId;
  showView('vn');
  const scene = buildDateScene({
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
    charId,
  });
  runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
}

function startFinalExamScene() {
  showView('vn');
  const scene = buildFinalExamScene({
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
  });
  runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
}

function startSpecialScenario(scenarioId, { returnTo = 'hub', charId = null } = {}) {
  const gs = state.gameState;
  const resolvedCharId = charId || gs?.selectedCharId || getActivePartner()?.id;
  const char = (resolvedCharId && getCharacterById(resolvedCharId)) || getActivePartner();
  const gender = state.profile?.gender === 'female' ? 'female' : 'male';
  const romanceables = getRomanceables(state.mode, gender);
  const rivalPool = romanceables.filter((r) => r.id !== char?.id);
  const highestRival =
    [...rivalPool].sort((a, b) => (gs?.affinities?.[b.id] || 0) - (gs?.affinities?.[a.id] || 0))[0] || rivalPool[0] || null;

  state.activeScenarioId = scenarioId;
  showView('vn');
  const scene = buildSpecialScenarioScene(scenarioId, {
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: gs,
    char,
    charId: char?.id,
    rival: highestRival,
    theme: detectPackTheme(state.pack),
    hanboneo: getJapaneseSpeechStyle() === 'hanboneo',
  });
  runVnScene(VIEWS.vn, scene, buildVnContext(returnTo));
}

function startNightChat() {
  const totalDays = getPackTotalDays(state.pack);
  openMessengerModal(modalRoot, {
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
    onResolveMistake: resolveMistakeAndBonus,
    onNightComplete: async (result = {}) => {
      const gs = state.gameState;
      const prevDay = Math.max(1, Number(gs.day || 1));
      if (result.charId && result.affinityDelta) {
        gs.affinities[result.charId] = Math.max(
          0,
          Math.min(100, (gs.affinities[result.charId] || 0) + Number(result.affinityDelta || 0))
        );
      }
      if (result.charId && result.bpmDelta) {
        gs.bpm[result.charId] = Math.max(
          58,
          Math.min(165, (gs.bpm[result.charId] || 70) + Number(result.bpmDelta || 0))
        );
      }
      if (Array.isArray(result.resolvedMistakeIds) && result.resolvedMistakeIds.length) {
        const resolvedSet = new Set(result.resolvedMistakeIds.map(String));
        state.srsMistakes = state.srsMistakes.filter((m) => !resolvedSet.has(String(m.id)));
      }
      const nextDay = Math.min(totalDays + 1, prevDay + 1);
      gs.day = nextDay;
      gs.phase = nextDay > totalDays ? 'exam' : 'morning';
      await persistGameState();

      // Cinematic Day Transition Curtain instead of abrupt Hub dump
      showView('vn');
      const partner = getActivePartner();
      const nextPreview = getEpisodePreview(nextDay, state.mode, state.pack);
      const upcomingConcepts = (state.pack?.concepts || []).filter((c) => Number(c.day) === nextDay);
      const summarySnap = { ...(state.daySummary || {}) };
      resetDaySummary(nextDay);
      const bonusScenario = nextDay <= totalDays ? getMilestoneScenarioForDay(prevDay, gs.completedScenarios || []) : null;

      renderTransitionScreen(VIEWS.vn, {
        kind: 'day',
        mode: state.mode,
        profile: state.profile,
        pack: state.pack,
        partner,
        gameState: gs,
        prevDay,
        nextDay,
        totalDays,
        sessionStats: summarySnap,
        nextPreview,
        upcomingConcepts,
        bonusScenario,
        theme: detectPackTheme(state.pack),
        onContinue: () => {
          if (nextDay > totalDays) {
            startFinalExamScene();
          } else {
            startMorningScene();
          }
        },
        onPlayBonusScenario: (sc) => {
          if (sc?.id) startSpecialScenario(sc.id, { returnTo: 'hub' });
        },
        onGoHub: () => enterHub(),
      });
    },
  });
}

async function handleSceneComplete(result, returnTo) {
  const gs = state.gameState;
  const totalDays = getPackTotalDays(state.pack);

  if (result.affinityDelta) {
    Object.entries(result.affinityDelta).forEach(([cid, delta]) => {
      gs.affinities[cid] = Math.max(0, Math.min(100, (gs.affinities[cid] || 0) + Number(delta || 0)));
    });
  }
  if (result.bpmDelta) {
    Object.entries(result.bpmDelta).forEach(([cid, delta]) => {
      gs.bpm[cid] = Math.max(58, Math.min(165, (gs.bpm[cid] || 70) + Number(delta || 0)));
    });
  }
  if (Array.isArray(result.studiedConceptIds)) {
    const prevSet = new Set((gs.studiedConceptIds || []).map(String));
    let newlyAdded = 0;
    for (const cid of result.studiedConceptIds) {
      if (!prevSet.has(String(cid))) {
        prevSet.add(String(cid));
        newlyAdded += 1;
      }
    }
    gs.studiedConceptIds = Array.from(prevSet);
    if (!state.daySummary || state.daySummary.day !== gs.day) resetDaySummary(gs.day);
    state.daySummary.conceptsCount += newlyAdded || result.studiedConceptIds.length;
  }
  if (Array.isArray(result.answeredQuestionIds)) {
    const set = new Set([...(gs.answeredQuestionIds || []), ...result.answeredQuestionIds]);
    gs.answeredQuestionIds = Array.from(set);
  }
  if (typeof result.correctCount === 'number') {
    gs.correctCount = (gs.correctCount || 0) + result.correctCount;
    if (state.daySummary) state.daySummary.correctCount += result.correctCount;
  }
  if (typeof result.totalAnswered === 'number') {
    gs.totalAnswered = (gs.totalAnswered || 0) + result.totalAnswered;
    if (state.daySummary) state.daySummary.totalAnswered += result.totalAnswered;
  }
  if (typeof result.bestCombo === 'number') {
    gs.bestCombo = Math.max(gs.bestCombo || 0, result.bestCombo);
    if (state.daySummary) state.daySummary.bestCombo = Math.max(state.daySummary.bestCombo, result.bestCombo);
  }
  if (result.charId) {
    gs.selectedCharId = result.charId;
  }
  if (Array.isArray(result.unlockedCgs)) {
    for (const cgId of result.unlockedCgs) {
      if (cgId && !state.unlockedCgs.includes(cgId)) {
        state.unlockedCgs.push(cgId);
      }
    }
  }

  if (result.aborted) {
    await persistGameState();
    toast('장면을 중단하고 허브로 돌아왔습니다.', 'accent');
    if (returnTo === 'title') {
      showView('title');
      renderTitleView();
    } else {
      enterHub();
    }
    return;
  }

  const finishedPhase = result.phase || gs.phase;

  if (finishedPhase === 'review') {
    await persistGameState();
    toast('오답 집중 복습을 마쳤습니다!', 'success');
    enterHub();
    return;
  }

  if (finishedPhase === 'scenario') {
    const doneId = result.scenarioId || state.activeScenarioId;
    if (doneId) {
      if (!Array.isArray(gs.completedScenarios)) gs.completedScenarios = [];
      if (!gs.completedScenarios.map(String).includes(String(doneId))) {
        gs.completedScenarios.push(String(doneId));
      }
    }
    state.activeScenarioId = null;
    await persistGameState();
    toast('🎬 스페셜 시나리오를 클리어했습니다! 파트너 호감도가 상승했어요.', 'success');
    enterHub();
    return;
  }

  if (finishedPhase === 'morning') {
    gs.phase = 'date';
    await persistGameState();
    const curDay = Math.max(1, Number(gs.day || 1));
    const ep = getEpisodePreview(curDay, state.mode, state.pack);
    showView('vn');
    renderTransitionScreen(VIEWS.vn, {
      kind: 'phase',
      fromPhase: 'morning',
      toPhase: 'date',
      mode: state.mode,
      profile: state.profile,
      pack: state.pack,
      partner: getActivePartner(),
      gameState: gs,
      prevDay: curDay,
      nextDay: curDay,
      totalDays,
      sessionStats: {
        conceptsCount: result.studiedConceptIds?.length || 0,
        correctCount: result.correctCount || 0,
        totalAnswered: result.totalAnswered || 0,
        bestCombo: result.bestCombo || 0,
      },
      nextPreview: ep,
      theme: detectPackTheme(state.pack),
      onContinue: () => startDateScene(gs.selectedCharId),
      onGoHub: () => enterHub(),
    });
    return;
  }

  if (finishedPhase === 'date') {
    gs.phase = 'night';
    await persistGameState();
    const curDay = Math.max(1, Number(gs.day || 1));
    const ep = getEpisodePreview(curDay, state.mode, state.pack);
    showView('vn');
    renderTransitionScreen(VIEWS.vn, {
      kind: 'phase',
      fromPhase: 'date',
      toPhase: 'night',
      mode: state.mode,
      profile: state.profile,
      pack: state.pack,
      partner: getActivePartner(),
      gameState: gs,
      prevDay: curDay,
      nextDay: curDay,
      totalDays,
      sessionStats: {
        conceptsCount: result.studiedConceptIds?.length || 0,
        correctCount: result.correctCount || 0,
        totalAnswered: result.totalAnswered || 0,
        bestCombo: result.bestCombo || 0,
      },
      nextPreview: ep,
      theme: detectPackTheme(state.pack),
      onContinue: () => startNightChat(),
      onGoHub: () => enterHub(),
    });
    return;
  }

  if (finishedPhase === 'exam') {
    const evalCtx = {
      profile: state.profile,
      mode: state.mode,
      pack: state.pack,
      gameState: gs,
    };
    const evaluated = evaluateEnding(evalCtx, result);
    const resolved = result.endingType
      ? { endingType: result.endingType, endingCharId: result.endingCharId || gs.selectedCharId || evaluated.char?.id }
      : { endingType: evaluated.endingType, endingCharId: evaluated.char?.id };

    gs.phase = 'ending';
    gs.endingReached = resolved.endingType;
    if (resolved.endingCharId) gs.selectedCharId = resolved.endingCharId;
    await persistGameState();

    const endingScene = buildEndingScene(evalCtx, {
      ...result,
      endingType: resolved.endingType,
      endingCharId: resolved.endingCharId,
      passRatio: evaluated.passRatio,
    });
    runVnScene(VIEWS.vn, endingScene, buildVnContext('title'));
    return;
  }

  if (finishedPhase === 'ending') {
    gs.phase = 'ended';
    await persistGameState();
    toast(`${totalDays}일 스터디 로맨스 엔딩을 달성했습니다!`, 'success');
    if (returnTo === 'title') {
      showView('title');
      renderTitleView();
    } else {
      enterHub();
    }
    return;
  }

  await persistGameState();
  enterHub();
}

function enterHub() {
  showView('hub');
  audio.playBgm(state.mode === 'adult' ? 'adult_lounge' : 'youth_morning');

  renderCalendarHub(VIEWS.hub, {
    profile: state.profile,
    mode: state.mode,
    pack: state.pack,
    packs: state.packs,
    gameState: state.gameState,
    srsMistakes: state.srsMistakes,
    unlockedCgs: state.unlockedCgs,
    toast,
    onMinigameReward: async ({ charId, charName, affinityBonus = 2, bpmBonus = 3 } = {}) => {
      const gs = state.gameState;
      if (!gs || !charId) return;
      gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
      gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      await persistGameState();
      toast(`미니게임 클리어! ${charName || '파트너'} 호감도 +${affinityBonus} · BPM +${bpmBonus}`, 'success');
    },
    onFocusReward: async ({ charId, charName, minutes = 25, affinityBonus = 5, bpmBonus = 6, starBonus = 40 } = {}) => {
      const gs = state.gameState;
      if (gs && charId) {
        gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
        gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      }
      await persistGameState();
      toast(`🍅 ${minutes}분 집중 완료! ⭐ +${starBonus} · ${charName || '파트너'} 호감도 +${affinityBonus}`, 'success');
      if (state.activeView === 'hub') enterHub();
    },
    onGiftReward: async ({ charId, charName, giftName, affinityBonus = 4, bpmBonus = 5, isFavorite = false } = {}) => {
      const gs = state.gameState;
      if (gs && charId) {
        gs.affinities[charId] = Math.max(0, Math.min(100, (gs.affinities?.[charId] || 0) + Number(affinityBonus || 0)));
        gs.bpm[charId] = Math.max(58, Math.min(165, (gs.bpm?.[charId] || 70) + Number(bpmBonus || 0)));
      }
      await persistGameState();
      toast(
        `${isFavorite ? '💖 취향 저격! ' : '🎁 '} ${charName || '파트너'}에게 「${giftName}」 전달 (호감도 +${affinityBonus})`,
        'success'
      );
      if (state.activeView === 'hub') {
        enterHub();
      }
    },
    onSelectPack: async (packId) => {
      const target = state.packs.find((p) => String(p.id) === String(packId));
      if (!target || String(target.id) === String(state.pack?.id)) return;
      savePackSnapshot(state.profile.id, state.mode, state.gameState);
      state.pack = target;
      const snap = loadPackSnapshot(state.profile.id, state.mode, target.id);
      state.gameState = snap
        ? normalizeServerGameState(snap, target.id, state.mode, state.profile.gender)
        : createFreshGameState(target.id, state.mode, state.profile.gender);
      await persistGameState();
      toast(`"${target.title}" 팩으로 전환했습니다.`, 'success');
      enterHub();
    },
    onStudyConcept: async (conceptId) => {
      if (!conceptId || !state.gameState) return;
      const gs = state.gameState;
      if (!Array.isArray(gs.studiedConceptIds)) gs.studiedConceptIds = [];
      const cid = String(conceptId);
      if (gs.studiedConceptIds.map(String).includes(cid)) return;
      gs.studiedConceptIds.push(cid);
      await persistGameState();
    },
    onQuickQuizAnswer: async ({ question, passed } = {}) => {
      if (!state.gameState) return;
      const gs = state.gameState;
      gs.totalAnswered = (gs.totalAnswered || 0) + 1;
      if (passed) {
        gs.correctCount = (gs.correctCount || 0) + 1;
      } else if (question) {
        try {
          const res = await api.recordMistake({
            profile_id: state.profile.id,
            mode: state.mode,
            pack_id: state.pack?.id,
            question_id: question?.id,
            question,
            char_id: null,
          });
          if (res && !state.srsMistakes.some((m) => String(m.id) === String(res.id))) {
            state.srsMistakes.unshift(res);
          } else {
            state.srsMistakes = await api.getSrs(state.profile.id, state.mode);
          }
        } catch (err) {
          console.warn('quickQuiz recordMistake failed:', err);
        }
      }
      if (question?.id) {
        if (!Array.isArray(gs.answeredQuestionIds)) gs.answeredQuestionIds = [];
        const qid = String(question.id);
        if (!gs.answeredQuestionIds.map(String).includes(qid)) {
          gs.answeredQuestionIds.push(question.id);
        }
      }
      await persistGameState();
    },
    onRefreshHub: () => enterHub(),
    onSelectRoutePartner: async (charId) => {
      if (!charId || !state.gameState) return;
      state.gameState.selectedCharId = charId;
      await persistGameState();
      const ch = getCharacterById(charId);
      toast(`${ch?.name || '파트너'} 루트로 전환했습니다.`, 'success');
      enterHub();
    },
    onReplayDay: async (targetDay) => {
      if (!state.gameState) return;
      const td = getPackTotalDays(state.pack);
      state.gameState.day = Math.max(1, Math.min(td, Number(targetDay || 1)));
      state.gameState.phase = 'morning';
      resetDaySummary(state.gameState.day);
      await persistGameState();
      startMorningScene();
    },
    onStartMorning: () => startMorningScene(),
    onStartDate: (charId) => startDateScene(charId),
    onStartNight: () => startNightChat(),
    onStartScenario: (scenarioId, charId) => startSpecialScenario(scenarioId, { returnTo: 'hub', charId }),
    onStartSrsReview: (charId) => {
      showView('vn');
      const scene = buildSrsReviewScene({
        profile: state.profile,
        mode: state.mode,
        pack: state.pack,
        gameState: state.gameState,
        srsMistakes: state.srsMistakes,
        charId,
      });
      runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
    },
    onStartWeakTopicReview: (tag, charId) => {
      showView('vn');
      const scene = buildWeakTopicScene({
        profile: state.profile,
        mode: state.mode,
        pack: state.pack,
        gameState: state.gameState,
        tag,
        charId,
      });
      runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
    },
    onStartFinalExam: () => {
      showView('vn');
      const scene = buildFinalExamScene({
        profile: state.profile,
        mode: state.mode,
        pack: state.pack,
        gameState: state.gameState,
        srsMistakes: state.srsMistakes,
      });
      runVnScene(VIEWS.vn, scene, buildVnContext('hub'));
    },
    onStartNewCycle: startNewCycle,
    onOpenStudio: () => enterStudio('hub'),
    onOpenGallery: () => enterGallery('hub'),
    onOpenSaves: () => openSaveLoadModal(),
    onOpenSettings: () => openSettingsModal(modalRoot, { toast }),
    onSwitchMode: async (targetMode) => {
      // Hard check: minor profile can never switch to adult
      if (targetMode === 'adult' && !state.profile?.is_adult) return;
      await switchModePreservingTheme(targetMode);
      enterHub();
    },
    onSwitchProfile: () => enterProfileGate(),
  });
}

function enterStudio(returnTo = 'hub') {
  showView('studio');
  renderStudioView(VIEWS.studio, {
    profile: state.profile,
    mode: state.mode,
    selectedPackId: state.pack?.id,
    modalRoot,
    toast,
    onBack: () => {
      if (returnTo === 'title') {
        showView('title');
        renderTitleView();
      } else {
        enterHub();
      }
    },
    onPlayPack: async (pack) => {
      state.pack = pack;
      state.gameState = createFreshGameState(pack.id, state.mode, state.profile.gender);
      resetDaySummary(1);
      await persistGameState();
      toast(`"${pack.title}" 팩으로 ${getPackTotalDays(pack)}일 챌린지를 시작합니다.`, 'success');
      enterHub();
    },
    onPacksChanged: async () => {
      state.packs = await api.getPacks(state.mode, state.profile.id);
      if (state.pack) {
        const refreshed = state.packs.find((p) => String(p.id) === String(state.pack.id));
        if (refreshed) state.pack = refreshed;
      }
    },
  });
}

function enterGallery(returnTo = 'hub', initialTab = 'cg') {
  showView('gallery');
  let activeTab = ['cg', 'ach', 'bookmarks'].includes(initialTab) ? initialTab : 'cg';
  let detachArchiveJp = null;

  const renderArchive = () => {
    closeJapanesePopover();
    if (detachArchiveJp) {
      detachArchiveJp();
      detachArchiveJp = null;
    }

    const theme = detectPackTheme(state.pack);
    const cgs = getAllCgsForRoute(state.mode, state.profile.gender);
    const unlockedSet = new Set(state.unlockedCgs);
    const bookmarks = getBookmarkedLines();
    let xpStats = null;
    try {
      const rawXp = localStorage.getItem('sr_vn_xp');
      if (rawXp) xpStats = JSON.parse(rawXp);
    } catch {
      xpStats = null;
    }
    const achSummary = evaluateAchievements({
      gameState: state.gameState,
      unlockedCgs: state.unlockedCgs,
      pack: state.pack,
      xpStats,
      bookmarks,
      focusStats: getFocusStats(),
      giftStats: getGiftState(),
      streakStats: getDailyStreak(),
    });
    const packGlossary = buildPackGlossaryIndex(state.pack);
    const isJpTheme = String(theme || '').startsWith('japanese_');

    let bodyHtml = '';
    if (activeTab === 'cg') {
      bodyHtml = `
        <div class="gallery-grid">
          ${cgs
            .map((cg) => {
              const unlocked = unlockedSet.has(cg.cgId);
              const charObj = getCharacterById(cg.charId);
              const themedMeta = charObj ? getThemedCharacterMeta(charObj, theme, { profile: state.profile }) : null;
              const themedRoleTitle = themedMeta?.roleSubtitle || themedMeta?.subject || '스터디 파트너';
              return `
                <article class="cg-card" data-cg-id="${esc(cg.cgId)}" style="${unlocked ? 'cursor:pointer;' : ''}">
                  <div class="cg-thumb ${unlocked ? '' : 'is-locked'}">
                    <img src="${esc(cg.image)}" alt="${unlocked ? esc(cg.title) : '잠긴 CG'}" loading="lazy" />
                    ${
                      unlocked
                        ? ''
                        : `
                      <div class="cg-lock-overlay">
                        ${svgIcon('lock', 'icon-lg')}
                        <strong>미해금 CG</strong>
                        <span>${esc(cg.hint)}</span>
                      </div>
                    `
                    }
                  </div>
                  <div class="cg-card-body">
                    <h3 class="cg-card-title">${unlocked ? esc(cg.title) : `${esc(cg.charName)} · 비공개 기억`}</h3>
                    <div class="cg-card-meta">${esc(cg.charName)} (${esc(themedRoleTitle)})</div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (activeTab === 'ach') {
      bodyHtml = `
        <div class="ach-summary-banner">
          <div>
            <strong>학습·로맨스 업적 달성률 ${achSummary.unlockedCount}/${achSummary.totalCount} (${achSummary.pct}%)</strong>
            <div style="font-size:12.5px;color:var(--ink-muted);margin-top:2px;">최고 콤보 ${achSummary.metrics.bestCombo} · 스페셜 시나리오 ${achSummary.metrics.completedScenarios}/12 · 명대사 ${achSummary.metrics.bookmarkCount}건</div>
          </div>
          <div class="ach-progress-bar"><div class="ach-progress-fill" style="width:${achSummary.pct}%"></div></div>
        </div>
        <div class="ach-grid">
          ${achSummary.items
            .map(
              (a) => `
              <article class="ach-card ${a.unlocked ? 'is-unlocked' : 'is-locked'}">
                <div class="ach-icon">${a.unlocked ? esc(a.icon) : '🔒'}</div>
                <div class="ach-info">
                  <div class="ach-top">
                    <span class="badge ${a.unlocked ? 'badge-accent' : ''}">${esc(a.category)}</span>
                    ${a.unlocked ? '<span class="ach-done-tag">달성 ✓</span>' : '<span class="ach-lock-tag">미달성</span>'}
                  </div>
                  <h4 class="ach-title">${esc(a.title)}</h4>
                  <p class="ach-desc">${esc(a.desc)}</p>
                </div>
              </article>
            `
            )
            .join('')}
        </div>
      `;
    } else {
      bodyHtml =
        bookmarks.length === 0
          ? `<div class="ach-empty-card">
               <p style="margin:0 0 6px;font-weight:700;">아직 저장한 명대사가 없습니다.</p>
               <p style="margin:0;font-size:13px;color:var(--ink-muted);">스토리 대사창 오른쪽 위 <strong>☆ 저장</strong> 또는 <strong>LOG</strong> 창에서 기억하고 싶은 문장을 북마크해 보세요!</p>
             </div>`
          : `<div class="bookmark-list">
               ${bookmarks
                 .map((bm) => {
                   const canJa = audio.hasJapanese(bm.text);
                   const canEn = !canJa && audio.hasEnglishStudyPhrase?.(bm.text);
                   const renderedText = renderTappableJapaneseHtml(bm.text, packGlossary, {
                     isJapanese: isJpTheme || String(bm.theme || '').startsWith('japanese_'),
                   });
                   return `
                     <article class="bookmark-card">
                       <div class="bookmark-head">
                         <div class="bookmark-meta">
                           <strong>${esc(bm.speaker || '내레이션')}</strong>
                           ${bm.packTitle ? `<span class="badge">${esc(bm.packTitle)}</span>` : ''}
                         </div>
                         <div class="bookmark-actions">
                           ${canJa || canEn ? `<button type="button" class="btn btn-xs btn-ghost" data-bm-tts="${esc(bm.id)}" title="발음 듣기">🔊</button>` : ''}
                           <button type="button" class="btn btn-xs btn-ghost" data-bm-del="${esc(bm.id)}" title="삭제">삭제</button>
                         </div>
                       </div>
                       <p class="bookmark-text">${renderedText}</p>
                     </article>
                   `;
                 })
                 .join('')}
             </div>`;
    }

    VIEWS.gallery.innerHTML = `
      <div class="top-bar">
        <div class="top-bar-brand">
          <button type="button" class="btn btn-ghost btn-sm" id="gallery-back-btn">${svgIcon('back')} 돌아가기</button>
          <div>
            <h1 class="top-bar-title">추억 &amp; 성취 아카이브</h1>
            <div class="top-bar-sub">CG ${unlockedSet.size}/${cgs.length} · 업적 ${achSummary.unlockedCount}/${achSummary.totalCount} · 명대사 ${bookmarks.length}</div>
          </div>
        </div>
      </div>

      <div class="gallery-container">
        <div class="archive-tabs" role="tablist">
          <button type="button" class="btn btn-sm ${activeTab === 'cg' ? 'btn-primary' : 'btn-ghost'}" data-archive-tab="cg">📸 이벤트 CG (${unlockedSet.size}/${cgs.length})</button>
          <button type="button" class="btn btn-sm ${activeTab === 'ach' ? 'btn-primary' : 'btn-ghost'}" data-archive-tab="ach">🏆 업적 도감 (${achSummary.unlockedCount}/${achSummary.totalCount})</button>
          <button type="button" class="btn btn-sm ${activeTab === 'bookmarks' ? 'btn-primary' : 'btn-ghost'}" data-archive-tab="bookmarks">🔖 저장한 명대사 (${bookmarks.length})</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    detachArchiveJp = attachJapanesePopover(VIEWS.gallery, { getPack: () => state.pack });

    VIEWS.gallery.querySelector('#gallery-back-btn').addEventListener('click', () => {
      audio.playSfx('click');
      closeJapanesePopover();
      if (detachArchiveJp) {
        detachArchiveJp();
        detachArchiveJp = null;
      }
      if (returnTo === 'title') {
        showView('title');
        renderTitleView();
      } else {
        enterHub();
      }
    });

    VIEWS.gallery.querySelectorAll('[data-archive-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        activeTab = btn.dataset.archiveTab || 'cg';
        renderArchive();
      });
    });

    if (activeTab === 'cg') {
      cgs.forEach((cg) => {
        if (!unlockedSet.has(cg.cgId)) return;
        const card = VIEWS.gallery.querySelector(`[data-cg-id="${CSS.escape(cg.cgId)}"]`);
        card?.addEventListener('click', () => {
          audio.playSfx('click');
          const quoteText = formatDialogueText(cg.quote, state.profile);
          modalRoot.innerHTML = `
            <div class="modal-backdrop">
              <div class="modal-dialog modal-dialog-lg" role="dialog" aria-modal="true">
                <div class="modal-header">
                  <h3 class="modal-title">${esc(cg.title)} · ${esc(cg.charName)}</h3>
                  <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
                </div>
                <div class="modal-body" style="padding:0;background:#070506;">
                  <img src="${esc(cg.image)}" alt="${esc(cg.title)}" style="width:100%;max-height:68vh;object-fit:contain;margin:0 auto;" />
                  <div style="padding:18px 24px;color:#F3EAE0;border-top:1px solid rgba(216,181,124,0.2);">
                    <div style="font-family:var(--font-serif);font-size:17px;line-height:1.6;">${esc(quoteText)}</div>
                  </div>
                </div>
              </div>
            </div>
          `;
          modalRoot.querySelectorAll('[data-close-modal]').forEach((b) =>
            b.addEventListener('click', () => {
              modalRoot.innerHTML = '';
            })
          );
        });
      });
    } else if (activeTab === 'bookmarks') {
      VIEWS.gallery.querySelectorAll('[data-bm-tts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bm = bookmarks.find((x) => String(x.id) === String(btn.dataset.bmTts));
          if (!bm) return;
          if (audio.hasJapanese(bm.text)) audio.speakJapanese(bm.text, 0.92);
          else if (typeof audio.speakEnglish === 'function') audio.speakEnglish(bm.text, 0.94);
        });
      });
      VIEWS.gallery.querySelectorAll('[data-bm-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playSfx('click');
          removeBookmarkLine(btn.dataset.bmDel);
          toast('저장된 명대사를 삭제했습니다.', 'accent');
          renderArchive();
        });
      });
    }
  };

  renderArchive();
}

async function openSaveLoadModal() {
  const MAX_SLOTS = 6;

  async function renderModal() {
    let saves = [];
    try {
      saves = await api.getSaves(state.profile.id, state.mode);
    } catch (err) {
      toast(err.message || '세이브 목록 조회 실패', 'danger');
    }

    const curDay = state.gameState?.day || 1;
    const totalDays = getPackTotalDays(state.pack);
    const defaultLabel = `${formatDayCountdown(curDay, totalDays)} · ${state.pack?.title?.slice(0, 14) || '스터디'}`;

    // Map saves into 6 dedicated slots per (profile, mode)
    const slotMap = new Map();
    const unslotted = [];
    saves.forEach((s) => {
      const m = String(s.slot_name || '').match(/^\[슬롯\s*([1-6])\]/);
      if (m) {
        const idx = Number(m[1]);
        if (!slotMap.has(idx)) {
          slotMap.set(idx, s);
          return;
        }
      }
      unslotted.push(s);
    });
    for (let i = 1; i <= MAX_SLOTS; i += 1) {
      if (!slotMap.has(i) && unslotted.length > 0) {
        slotMap.set(i, unslotted.shift());
      }
    }

    const slotsHtml = Array.from({ length: MAX_SLOTS }, (_, i) => {
      const slotNum = i + 1;
      const s = slotMap.get(slotNum);
      if (!s) {
        return `
          <article class="save-slot" style="border-style:dashed;">
            <div>
              <div class="save-slot-head">
                <span>슬롯 ${slotNum}</span>
                <span>비어 있음</span>
              </div>
              <div class="save-slot-title" style="color:var(--ink-muted);">빈 저장 슬롯 #${slotNum}</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-save-slot="${slotNum}">${svgIcon('save')} 여기에 저장</button>
          </article>
        `;
      }
      const cleanName = String(s.slot_name || '').replace(/^\[슬롯\s*[1-6]\]\s*/, '');
      return `
        <article class="save-slot">
          <div>
            <div class="save-slot-head">
              <span>슬롯 ${slotNum} · ${formatDayCountdown(Number(s.day || 1), totalDays)} · ${esc(s.phase)}</span>
              <span>${esc((s.created_at || '').slice(0, 10))}</span>
            </div>
            <div class="save-slot-title">${esc(cleanName || `세이브 #${slotNum}`)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-load-save="${esc(s.id)}">불러오기</button>
            <button type="button" class="btn btn-secondary btn-sm" data-save-slot="${slotNum}" title="현재 상태로 덮어쓰기">덮어쓰기</button>
            <button type="button" class="btn btn-ghost btn-sm btn-danger" data-del-save="${esc(s.id)}" aria-label="삭제">${svgIcon('trash')}</button>
          </div>
        </article>
      `;
    }).join('');

    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="save-modal-title">
          <div class="modal-header">
            <h3 id="save-modal-title" class="modal-title">${svgIcon('folder')} 세이브 / 불러오기 (6슬롯)</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;gap:8px;align-items:center;">
              <input id="save-slot-name" class="input" value="${esc(defaultLabel)}" placeholder="슬롯에 저장할 메모 (선택)" />
            </div>

            <div class="save-grid">
              ${slotsHtml}
            </div>
          </div>
        </div>
      </div>
    `;

    modalRoot.querySelectorAll('[data-close-modal]').forEach((b) =>
      b.addEventListener('click', () => { modalRoot.innerHTML = ''; })
    );

    modalRoot.querySelectorAll('[data-save-slot]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slotNum = Number(btn.dataset.saveSlot);
        const labelVal = (modalRoot.querySelector('#save-slot-name')?.value || defaultLabel).trim();
        const existing = slotMap.get(slotNum);
        try {
          if (existing) {
            await api.deleteSave(existing.id, state.profile.id);
          }
          await api.createSave({
            profile_id: state.profile.id,
            mode: state.mode,
            pack_id: state.gameState.pack_id,
            day: state.gameState.day,
            phase: state.gameState.phase,
            slot_name: `[슬롯 ${slotNum}] ${labelVal}`,
            state: state.gameState,
          });
          audio.playSfx('unlock');
          toast(`슬롯 ${slotNum}에 저장되었습니다.`, 'success');
          await renderModal();
        } catch (err) {
          toast(err.message || '저장 실패', 'danger');
        }
      });
    });

    saves.forEach((s) => {
      const idEsc = CSS.escape(String(s.id));
      modalRoot.querySelector(`[data-load-save="${idEsc}"]`)?.addEventListener('click', async () => {
        audio.playSfx('click');
        state.gameState = normalizeServerGameState(s.state || s, s.pack_id, state.mode, state.profile.gender);
        state.pack = state.packs.find((p) => String(p.id) === String(state.gameState.pack_id)) || state.pack;
        await persistGameState();
        modalRoot.innerHTML = '';
        toast(`"${s.slot_name}"을(를) 불러왔습니다.`, 'success');
        enterHub();
      });

      modalRoot.querySelector(`[data-del-save="${idEsc}"]`)?.addEventListener('click', async () => {
        audio.playSfx('click');
        await api.deleteSave(s.id, state.profile.id);
        await renderModal();
      });
    });
  }

  await renderModal();
}

async function enterProfileGate() {
  state.profile = null;
  applyTheme('youth');
  audio.stopBgm();
  showView('gate');
  await renderProfileGate(VIEWS.gate, {
    modalRoot,
    toast,
    onSelectProfile: async (profile) => {
      state.profile = profile;
      await loadModeContext('youth');
      showView('title');
      renderTitleView();
    },
  });
}

async function bootstrap() {
  audio.init();
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalRoot && modalRoot.innerHTML.trim() !== '') {
      if (typeof modalRoot._onEscape === 'function') {
        modalRoot._onEscape();
      } else {
        audio.stopSpeech();
        modalRoot.innerHTML = '';
      }
    }
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  await enterProfileGate();
}

bootstrap();
