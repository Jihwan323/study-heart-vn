/**
 * messenger.js
 * Mystic Messenger-style 1:1 Night Chat & SRS Secret Mistake Remediation:
 * - Animated typing indicator (...) & staggered message bubbles
 * - Player reply choices shaping affinity & BPM
 * - Embedded SRS Mistake Remediation quiz (mcq/ox/cloze) resolving via ctx.onResolveMistake
 * - Zeigarnik cliffhanger transitioning to next morning
 */

import { audio } from './audio.js';
import { buildNightChat, detectPackTheme, getPackTotalDays } from './dialogue_engine.js';
import {
  buildPackGlossaryIndex,
  renderTappableJapaneseHtml,
  attachJapanesePopover,
  closeJapanesePopover,
} from './jp_glossary.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function normalizeAnswer(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function isClozeCorrect(userVal, answer, acceptedAnswers = []) {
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

function shuffleArray(arr) {
  const copy = [...(Array.isArray(arr) ? arr : [])];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function openMessengerModal(containerEl, ctx = {}) {
  const chat = buildNightChat(ctx.gameState?.selectedCharId, ctx);
  const theme = detectPackTheme(ctx.pack);
  const char = chat.char;
  const mode = chat.mode;
  const packGlossaryIndex = buildPackGlossaryIndex(ctx.pack);
  const isJpTheme = theme === 'japanese_travel' || theme.startsWith('japanese_');
  const detachPopover = attachJapanesePopover(containerEl, { getPack: () => ctx.pack });

  audio.init();
  audio.setMode(mode);
  audio.playBgm(mode === 'adult' ? 'adult_lounge' : 'youth_night');

  let destroyed = false;
  let affinityDelta = 0;
  let bpmDelta = 0;
  const resolvedMistakeIds = [];

  const timers = [];
  function delay(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      timers.push(t);
    });
  }

  function closeModal() {
    destroyed = true;
    detachPopover();
    closeJapanesePopover();
    audio.stopSpeech();
    timers.forEach((t) => clearTimeout(t));
    containerEl.innerHTML = '';
  }

  containerEl.innerHTML = `
    <div class="modal-backdrop" id="msg-backdrop">
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="심야 비밀 메신저">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="width:42px;height:42px;border-radius:50%;overflow:hidden;border:1px solid var(--border-strong);background:var(--bg);flex-shrink:0;">
              <img src="${esc(char.sprite)}" alt="${esc(char.name)}" style="width:100%;height:100%;object-fit:cover;object-position:top center;">
            </div>
            <div>
              <h3 class="modal-title" style="font-size:16.5px;">${esc(char.name)} <span class="badge badge-accent" style="margin-left:6px;">심야 1:1 톡</span></h3>
              <div style="font-size:12px;color:var(--ink-muted);" id="msg-status">접속 중 · ${mode === 'adult' ? '19+ 비밀 채널' : '오늘의 복습 메시지'}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" id="msg-close-btn">나중에 보기</button>
        </div>

        <div class="msg-shell">
          <div class="msg-thread" id="msg-thread"></div>
          <div class="msg-choices" id="msg-choices"></div>
        </div>
      </div>
    </div>
  `;

  const threadEl = containerEl.querySelector('#msg-thread');
  const choicesEl = containerEl.querySelector('#msg-choices');
  const statusEl = containerEl.querySelector('#msg-status');

  containerEl.querySelector('#msg-close-btn').addEventListener('click', () => {
    audio.playSfx('click');
    closeModal();
  });

  function scrollBottom() {
    threadEl.scrollTop = threadEl.scrollHeight;
  }

  function appendBubble(side, text, metaLabel = '') {
    if (destroyed) return;
    const row = document.createElement('div');
    row.className = `msg-row ${side === 'me' ? 'is-me' : 'is-them'}`;
    const hasJp = audio.hasJapanese(text);
    const hasEn = !hasJp && (Boolean(audio.hasEnglishStudyPhrase?.(text)) || (theme === 'english_toeic' && /[A-Za-z]{3,}/.test(text || '')));
    const hasTts = hasJp || hasEn;
    row.innerHTML = `
      ${metaLabel ? `<span style="font-size:11px;color:var(--ink-muted);margin:0 4px 3px;">${esc(metaLabel)}</span>` : ''}
      <div class="msg-bubble">
        <span>${renderTappableJapaneseHtml(text, packGlossaryIndex, { isJapanese: isJpTheme })}</span>
        ${hasTts ? `<button type="button" class="msg-tts-btn" title="${hasJp ? '일본어 발음 듣기' : '영어 발음 듣기'}">🔊 듣기</button>` : ''}
      </div>
    `;
    if (hasTts) {
      row.querySelector('.msg-tts-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (hasJp) audio.speakJapanese(text, 0.92);
        else audio.speakEnglish?.(text, 0.94);
      });
    }
    threadEl.appendChild(row);
    scrollBottom();
    audio.playSfx('message');
  }

  async function sendPartnerTyping(text, waitMs = 750) {
    if (destroyed) return;
    statusEl.textContent = `${char.name}님이 입력 중...`;
    const typing = document.createElement('div');
    typing.className = 'msg-typing';
    typing.innerHTML = '<span></span><span></span><span></span>';
    threadEl.appendChild(typing);
    scrollBottom();

    await delay(waitMs);
    if (destroyed) return;
    typing.remove();
    statusEl.textContent = `온라인 · ${mode === 'adult' ? '19+ 비밀 채널' : '심야 스터디 톡'}`;
    appendBubble('them', text, char.name);
  }

  function renderReplyChoices() {
    if (destroyed) return;
    choicesEl.innerHTML = `
      <div style="font-size:12px;color:var(--ink-muted);font-weight:600;">답장 선택</div>
      ${chat.replyChoices
        .map(
          (ch, idx) => `
          <button type="button" class="btn btn-secondary" style="justify-content:flex-start;text-align:left;" data-reply-idx="${idx}">
            ${esc(ch.label)}
          </button>
        `
        )
        .join('')}
    `;

    choicesEl.querySelectorAll('[data-reply-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.replyIdx);
        const picked = chat.replyChoices[idx];
        choicesEl.innerHTML = '<div style="font-size:12.5px;color:var(--ink-muted);">메시지를 전송했습니다...</div>';
        appendBubble('me', picked.replyText, '나');
        affinityDelta += picked.affinityBonus || 3;
        bpmDelta += picked.bpmBonus || 4;

        await delay(350);
        await sendPartnerTyping(picked.partnerReaction, 750);
        await delay(350);
        await startMistakeStep();
      });
    });
  }

  async function startMistakeStep() {
    if (destroyed) return;
    await sendPartnerTyping(chat.mistakeIntro, 800);
    if (destroyed) return;

    const q = chat.remediationQuestion;
    if (!q) {
      await finishWithCliffhanger();
      return;
    }

    const qType = (q.type || 'mcq').toLowerCase();
    const isSrs = Boolean(chat.remediationMistakeId);

    let inputHtml = '';
    if (qType === 'ox') {
      const opts = q.options && q.options.length >= 2 ? q.options.slice(0, 2) : ['O', 'X'];
      inputHtml = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${opts.map((o) => `<button type="button" class="btn btn-secondary msg-q-opt" data-val="${esc(o)}">${esc(o)}</button>`).join('')}
        </div>
      `;
    } else if (qType === 'cloze') {
      const chips = Array.isArray(q.options) ? shuffleArray(q.options) : [];
      inputHtml = `
        <div class="vn-cloze-row">
          <input type="text" class="input" id="msg-cloze-in" placeholder="정답 단어를 입력하세요...">
          <button type="button" class="btn btn-primary" id="msg-cloze-ok">전송</button>
        </div>
        ${
          chips.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                 ${chips.map((c) => `<button type="button" class="btn btn-sm btn-secondary msg-q-opt" data-val="${esc(c)}">${esc(c)}</button>`).join('')}
               </div>`
            : ''
        }
      `;
    } else {
      const opts = Array.isArray(q.options) ? shuffleArray(q.options) : [];
      inputHtml = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${opts.map((o, i) => `<button type="button" class="btn btn-sm btn-secondary msg-q-opt" style="justify-content:flex-start;text-align:left;" data-val="${esc(o)}">${i + 1}. ${esc(o)}</button>`).join('')}
        </div>
      `;
    }

    const qText = `${q.prompt || ''} ${q.answer || ''}`;
    const hasJpMsg = audio.hasJapanese(qText);
    const hasEnMsg = !hasJpMsg && (Boolean(audio.hasEnglishStudyPhrase?.(qText)) || (theme === 'english_toeic' && /[A-Za-z]{3,}/.test(qText)));
    const hasTtsMsg = hasJpMsg || hasEnMsg;

    choicesEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <span class="badge ${isSrs ? 'badge-gold' : 'badge-accent'}">${isSrs ? 'SRS 비밀 오답 복습' : '심야 보너스 퀴즈'}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${hasTtsMsg ? '<button type="button" class="btn btn-sm btn-secondary tts-btn" id="msg-quiz-tts">🔊 발음 듣기</button>' : ''}
          <span style="font-size:11.5px;color:var(--ink-muted);">성공 시 호감도 보너스 +5</span>
        </div>
      </div>
      <div style="font-weight:700;font-size:13.5px;line-height:1.45;">${esc(q.prompt)}</div>
      ${inputHtml}
    `;

    choicesEl.querySelector('#msg-quiz-tts')?.addEventListener('click', () => {
      if (hasJpMsg) audio.speakJapanese(q.prompt, 0.92);
      else audio.speakEnglish?.(q.prompt, 0.94);
    });

    let answered = false;
    async function submitQuiz(val) {
      if (answered || destroyed) return;
      answered = true;
      audio.stopSpeech();

      const passed =
        qType === 'cloze'
          ? isClozeCorrect(val, q.answer, q.accepted_answers)
          : normalizeAnswer(val) === normalizeAnswer(q.answer);

      appendBubble('me', `정답은 "${val}"!`, '나');
      choicesEl.innerHTML = `
        <div class="vn-quiz-feedback" style="margin:0;">
          <strong style="color:${passed ? 'var(--success)' : 'var(--danger)'};">
            ${passed ? '오답 정복 성공! (+호감도 5)' : `아쉬워요! 정답: ${esc(q.answer)}`}
          </strong>
          <div style="margin-top:3px;">${esc(q.explanation || '')}</div>
        </div>
      `;

      if (passed) {
        audio.playSfx('correct');
        affinityDelta += 5;
        bpmDelta += 5;
        if (chat.remediationMistakeId) {
          resolvedMistakeIds.push(chat.remediationMistakeId);
          if (typeof ctx.onResolveMistake === 'function') {
            await ctx.onResolveMistake(chat.remediationMistakeId, char.id);
          }
        }
        await delay(350);
        await sendPartnerTyping(chat.mistakePass, 700);
      } else {
        audio.playSfx('wrong');
        await delay(350);
        await sendPartnerTyping(chat.mistakeFail, 700);
      }

      await finishWithCliffhanger();
    }

    choicesEl.querySelectorAll('.msg-q-opt').forEach((btn) => {
      btn.addEventListener('click', () => submitQuiz(btn.dataset.val));
    });

    const clozeIn = choicesEl.querySelector('#msg-cloze-in');
    const clozeOk = choicesEl.querySelector('#msg-cloze-ok');
    if (clozeIn && clozeOk) {
      clozeIn.focus();
      clozeOk.addEventListener('click', () => {
        if (clozeIn.value.trim()) submitQuiz(clozeIn.value);
      });
      clozeIn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && clozeIn.value.trim()) {
          e.preventDefault();
          submitQuiz(clozeIn.value);
        }
      });
    }
  }

  async function finishWithCliffhanger() {
    if (destroyed) return;
    await delay(350);
    await sendPartnerTyping(chat.cliffhanger, 850);
    if (destroyed) return;

    const totalDays = getPackTotalDays(ctx.pack);
    const nextDay = Math.min(totalDays + 1, Number(ctx.gameState?.day || 1) + 1);
    const nextLabel = nextDay > totalDays ? 'D-DAY 최종 결전으로 전환 →' : `하루 마무리 & Day ${nextDay} 전환 →`;

    choicesEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <span style="font-size:12.5px;color:var(--ink-muted);">오늘의 심야 톡 완료 · 호감도 +${affinityDelta}</span>
        <button type="button" class="btn btn-primary" id="msg-finish-day">${esc(nextLabel)}</button>
      </div>
    `;

    choicesEl.querySelector('#msg-finish-day').addEventListener('click', () => {
      audio.playSfx('click');
      closeModal();
      if (typeof ctx.onNightComplete === 'function') {
        ctx.onNightComplete({
          charId: char.id,
          affinityDelta,
          bpmDelta,
          resolvedMistakeIds,
        });
      }
    });
  }

  // Kick off the night chat flow
  (async () => {
    await sendPartnerTyping(chat.opener, 650);
    renderReplyChoices();
  })();
}
