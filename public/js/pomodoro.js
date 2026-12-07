/**
 * pomodoro.js
 * Focus Pomodoro Studio + Partner Cheering + Procedural Ambient Soundscapes (v16).
 */

import { audio } from './audio.js';
import { getCharacterVoice } from './character_voices.js';
import { formatDialogueText } from './characters.js';

export const STORAGE_FOCUS_STATS = 'sr_vn_focus_v1';

export const FOCUS_PRESETS = [
  { id: 'taste', label: '1분 맛보기', minutes: 1, starBonus: 20, affinityBonus: 3, bpmBonus: 4 },
  { id: 'sprint', label: '15분 스프린트', minutes: 15, starBonus: 25, affinityBonus: 4, bpmBonus: 5 },
  { id: 'pomo', label: '25분 포모도로', minutes: 25, starBonus: 40, affinityBonus: 5, bpmBonus: 6 },
  { id: 'deep', label: '50분 딥포커스', minutes: 50, starBonus: 65, affinityBonus: 8, bpmBonus: 8 },
];

export const AMBIENT_SOUNDSCAPES = [
  { id: 'off', icon: '🔇', label: '끄기' },
  { id: 'rain', icon: '🌧️', label: '빗소리' },
  { id: 'cafe', icon: '☕', label: '카페' },
  { id: 'night', icon: '🌙', label: '심야' },
];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function getFocusStats() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_FOCUS_STATS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          sessions: Math.max(0, Number(parsed.sessions || 0)),
          totalMinutes: Math.max(0, Number(parsed.totalMinutes || 0)),
          lastCompletedAt: parsed.lastCompletedAt || null,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { sessions: 0, totalMinutes: 0, lastCompletedAt: null };
}

export function recordFocusSession(minutes = 25) {
  const prev = getFocusStats();
  const mins = Math.max(1, Math.round(Number(minutes || 25)));
  const next = {
    sessions: prev.sessions + 1,
    totalMinutes: prev.totalMinutes + mins,
    lastCompletedAt: new Date().toISOString(),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_FOCUS_STATS, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function openPomodoroModal(modalRoot, ctx = {}) {
  if (!modalRoot) return;
  const { partner = null, profile = {}, gameState = {}, onFocusReward, toast } = ctx;
  const stats = getFocusStats();
  let activePreset = FOCUS_PRESETS[2]; // 25m default
  let remainingSec = activePreset.minutes * 60;
  let running = false;
  let completedThisOpen = false;
  let timerId = null;

  const actNum = Math.min(4, Math.max(1, Math.ceil((Number(gameState?.day || 1) * 4) / 14)));
  const voice = partner ? getCharacterVoice(partner, actNum, Number(gameState?.day || 1), { profile }) : null;
  const cheerQuote = formatDialogueText(
    voice?.transitionQuote || '“{name}, 딱 한 타임만 나랑 같이 집중해 보자! 끝나면 내가 칭찬해 줄게.”',
    profile
  );

  const stopTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    running = false;
  };

  const cleanup = () => {
    stopTimer();
    modalRoot._onEscape = null;
    modalRoot.innerHTML = '';
  };

  const RADIUS = 78;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const syncDisplay = () => {
    const clockEl = modalRoot.querySelector('#pomo-clock-text');
    const ringEl = modalRoot.querySelector('#pomo-ring-progress');
    const startBtn = modalRoot.querySelector('#pomo-btn-toggle');
    const totalSec = Math.max(1, activePreset.minutes * 60);
    const ratio = Math.max(0, Math.min(1, remainingSec / totalSec));
    if (clockEl) clockEl.textContent = formatClock(remainingSec);
    if (ringEl) {
      ringEl.style.strokeDasharray = `${CIRCUMFERENCE}`;
      ringEl.style.strokeDashoffset = `${CIRCUMFERENCE * (1 - ratio)}`;
    }
    if (startBtn) {
      startBtn.textContent = running ? '⏸ 일시정지' : remainingSec < totalSec ? '▶ 이어서 집중' : '▶ 집중 시작';
    }
  };

  const handleComplete = () => {
    stopTimer();
    completedThisOpen = true;
    remainingSec = 0;
    syncDisplay();
    audio.playSfx('unlock');
    const updatedStats = recordFocusSession(activePreset.minutes);
    const summaryEl = modalRoot.querySelector('#pomo-stats-summary');
    if (summaryEl) {
      summaryEl.textContent = `누적 ${updatedStats.sessions}세션 · ${updatedStats.totalMinutes}분 집중 완료`;
    }
    const statusBox = modalRoot.querySelector('#pomo-complete-banner');
    if (statusBox) {
      statusBox.style.display = 'flex';
      statusBox.innerHTML = `
        <span>🎉 <strong>${esc(activePreset.label)}</strong> 완료!</span>
        <span class="badge badge-gold">⭐ +${activePreset.starBonus} · 호감도 +${activePreset.affinityBonus} · BPM +${activePreset.bpmBonus}</span>
      `;
    }
    if (typeof onFocusReward === 'function') {
      onFocusReward({
        charId: partner?.id || null,
        charName: partner?.name || '파트너',
        minutes: activePreset.minutes,
        affinityBonus: activePreset.affinityBonus,
        bpmBonus: activePreset.bpmBonus,
        starBonus: activePreset.starBonus,
      });
    } else {
      toast?.(`🍅 ${activePreset.label} 집중 완료! ⭐ +${activePreset.starBonus}`, 'success');
    }
  };

  modalRoot._onEscape = cleanup;

  const ambientNow = typeof audio.getAmbientNoise === 'function' ? audio.getAmbientNoise() : 'off';

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="pomo-backdrop">
      <div class="modal-dialog" id="pomodoro-modal" role="dialog" aria-modal="true" aria-label="포모도로 집중 타이머" style="width:min(560px,95vw);">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">🍅 포모도로 집중 스튜디오</h3>
            <div id="pomo-stats-summary" style="font-size:12px;color:var(--ink-muted);margin-top:2px;">누적 ${stats.sessions}세션 · ${stats.totalMinutes}분 집중 완료</div>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" id="pomo-close">닫기</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          ${
            partner
              ? `<div class="pomo-partner-card">
                   <div class="pomo-partner-portrait">
                     <img src="${esc(partner.sprite)}" alt="${esc(partner.name)}" onerror="this.style.opacity='0.2'">
                   </div>
                   <div class="pomo-partner-copy">
                     <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                       <strong>${esc(partner.name)}</strong>
                       <span class="badge badge-accent">함께 집중 중</span>
                     </div>
                     <p class="pomo-cheer-quote">${esc(cheerQuote)}</p>
                   </div>
                 </div>`
              : ''
          }

          <div class="pomo-timer-stage">
            <svg class="pomo-ring-svg" viewBox="0 0 184 184" width="176" height="176" aria-hidden="true">
              <circle class="pomo-ring-track" cx="92" cy="92" r="${RADIUS}" />
              <circle class="pomo-ring-fill" id="pomo-ring-progress" cx="92" cy="92" r="${RADIUS}" />
            </svg>
            <div class="pomo-clock-overlay">
              <div class="pomo-clock-num" id="pomo-clock-text">${formatClock(remainingSec)}</div>
              <div class="pomo-clock-sub" id="pomo-preset-sub">${esc(activePreset.label)} · ⭐ +${activePreset.starBonus}</div>
            </div>
          </div>

          <div id="pomo-complete-banner" class="pomo-complete-banner" style="display:none;"></div>

          <div class="pomo-preset-row" role="group" aria-label="타이머 길이 선택">
            ${FOCUS_PRESETS.map(
              (p) => `<button type="button" class="btn btn-sm ${p.id === activePreset.id ? 'btn-primary' : 'btn-ghost'}" data-pomo-preset="${esc(p.id)}">${esc(p.label)}</button>`
            ).join('')}
          </div>

          <div class="pomo-controls-row">
            <button type="button" class="btn btn-primary" id="pomo-btn-toggle">▶ 집중 시작</button>
            <button type="button" class="btn btn-secondary" id="pomo-btn-reset">↺ 리셋</button>
          </div>

          <div class="pomo-ambient-box">
            <div class="pomo-ambient-label">🎧 백색소음 사운드스케이프</div>
            <div class="pomo-ambient-pills" role="group" aria-label="사운드스케이프 선택">
              ${AMBIENT_SOUNDSCAPES.map(
                (s) => `<button type="button" class="btn btn-sm ${s.id === ambientNow ? 'btn-primary' : 'btn-ghost'}" data-pomo-ambient="${esc(s.id)}">${esc(s.icon)} ${esc(s.label)}</button>`
              ).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#pomo-close')?.addEventListener('click', () => {
    audio.playSfx('click');
    cleanup();
  });
  modalRoot.querySelector('#pomo-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'pomo-backdrop') cleanup();
  });

  modalRoot.querySelectorAll('[data-pomo-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = FOCUS_PRESETS.find((p) => p.id === btn.dataset.pomoPreset);
      if (!found) return;
      audio.playSfx('click');
      stopTimer();
      completedThisOpen = false;
      activePreset = found;
      remainingSec = activePreset.minutes * 60;
      const subEl = modalRoot.querySelector('#pomo-preset-sub');
      if (subEl) subEl.textContent = `${activePreset.label} · ⭐ +${activePreset.starBonus}`;
      const statusBox = modalRoot.querySelector('#pomo-complete-banner');
      if (statusBox) statusBox.style.display = 'none';
      modalRoot.querySelectorAll('[data-pomo-preset]').forEach((b) => {
        b.className = `btn btn-sm ${b.dataset.pomoPreset === activePreset.id ? 'btn-primary' : 'btn-ghost'}`;
      });
      syncDisplay();
    });
  });

  modalRoot.querySelector('#pomo-btn-toggle')?.addEventListener('click', () => {
    audio.playSfx('click');
    if (running) {
      stopTimer();
      syncDisplay();
      return;
    }
    if (completedThisOpen || remainingSec <= 0) {
      remainingSec = activePreset.minutes * 60;
      completedThisOpen = false;
    }
    running = true;
    syncDisplay();
    timerId = setInterval(() => {
      remainingSec -= 1;
      if (remainingSec <= 0) {
        handleComplete();
      } else {
        syncDisplay();
      }
    }, 1000);
  });

  modalRoot.querySelector('#pomo-btn-reset')?.addEventListener('click', () => {
    audio.playSfx('click');
    stopTimer();
    completedThisOpen = false;
    remainingSec = activePreset.minutes * 60;
    const statusBox = modalRoot.querySelector('#pomo-complete-banner');
    if (statusBox) statusBox.style.display = 'none';
    syncDisplay();
  });

  modalRoot.querySelectorAll('[data-pomo-ambient]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.pomoAmbient || 'off';
      audio.init();
      const active = typeof audio.setAmbientNoise === 'function' ? audio.setAmbientNoise(kind) : 'off';
      audio.playSfx('click');
      modalRoot.querySelectorAll('[data-pomo-ambient]').forEach((b) => {
        b.className = `btn btn-sm ${b.dataset.pomoAmbient === active ? 'btn-primary' : 'btn-ghost'}`;
      });
    });
  });

  syncDisplay();
}
