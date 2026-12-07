/**
 * day_transition.js
 * Cinematic Full-Screen Chapter & Day Transition Curtain (v13):
 * Replaces abrupt Hub bounce-backs between Morning -> Episode -> Night -> Day N+1
 * with an atmospheric summary & seamless 1-click continuation flow.
 */

import { audio } from './audio.js';
import { getAffinityLevel, getAffinityTitle, formatDialogueText } from './characters.js';
import { getCharacterVoice } from './character_voices.js';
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

function getActSummaryLabel(day, totalDays = 14) {
  const td = Math.max(7, Number(totalDays || 14));
  const d = Math.max(1, Number(day || 1));
  if (d > td) return 'FINAL ACT · D-DAY 최종 평가';
  if (td <= 7) {
    if (d <= 2) return 'ACT I · 첫 만남과 기초 다지기';
    if (d <= 4) return 'ACT II · 흔들리는 거리와 도약';
    if (d <= 6) return 'ACT III · 심화 돌파와 비밀 약속';
    return 'ACT IV · D-1 전야의 최종 점검';
  }
  if (d <= 3) return 'ACT I · 설레는 첫 출발과 입문';
  if (d <= 7) return 'ACT II · 도약과 두근거리는 호흡';
  if (d <= 11) return 'ACT III · 심화 공략과 결정적 유대';
  return 'ACT IV · 파이널 스퍼트 & 결전 전야';
}

/**
 * Renders either:
 *   kind: 'phase' -> Morning->Episode or Episode->Night seamless curtain
 *   kind: 'day'   -> Day N -> Day N+1 (or D-DAY) cinematic day roll curtain
 */
export function renderTransitionScreen(containerEl, opts = {}) {
  if (!containerEl) return;
  closeJapanesePopover();

  const {
    kind = 'day',
    mode = 'youth',
    profile = {},
    pack = {},
    partner = null,
    gameState = {},
    fromPhase = 'morning',
    toPhase = 'date',
    prevDay = 1,
    nextDay = 2,
    totalDays = 14,
    sessionStats = {},
    nextPreview = {},
    upcomingConcepts = [],
    bonusScenario = null,
    theme = 'general',
    onContinue,
    onGoHub,
    onPlayBonusScenario,
  } = opts;

  const isAdult = mode === 'adult';
  const packGlossary = buildPackGlossaryIndex(pack);
  const isJpPack = String(theme || '').startsWith('japanese');
  const fmtJp = (txt) => renderTappableJapaneseHtml(txt, packGlossary, { isJapanese: isJpPack });

  const totalConcepts = Math.max(1, (pack?.concepts || []).length);
  const studiedTotal = (gameState?.studiedConceptIds || []).length;
  const masteryRatio = Math.min(100, Math.round((studiedTotal / totalConcepts) * 100));

  const aff = Number(gameState?.affinities?.[partner?.id] || 0);
  const affLv = getAffinityLevel(aff);
  const affTitle = getAffinityTitle(aff, mode);
  const bpm = Number(gameState?.bpm?.[partner?.id] || partner?.baseBpm || (isAdult ? 80 : 70));

  const sAnswered = Number(sessionStats?.totalAnswered || 0);
  const sCorrect = Number(sessionStats?.correctCount || 0);
  const accPct = sAnswered > 0 ? Math.round((sCorrect / sAnswered) * 100) : 100;
  const conceptsDoneToday = Number(sessionStats?.conceptsCount || 0);
  const sBestCombo = Number(sessionStats?.bestCombo || gameState?.bestCombo || 0);

  const isDDayNext = kind === 'day' && nextDay > totalDays;
  const bgUrl = nextPreview?.bg || partner?.defaultBg || (isAdult ? 'assets/bg/adult_lounge_night.png' : 'assets/bg/youth_morning.png');

  const prevDLabel = `D-${Math.max(1, totalDays + 1 - prevDay)}`;
  const nextDLabel = isDDayNext ? 'D-DAY' : `D-${Math.max(1, totalDays + 1 - nextDay)}`;

  let badgeText = '';
  let eyebrowText = '';
  let headlineHtml = '';
  let sublineHtml = '';
  let primaryBtnLabel = '';
  let partnerWhisper = '';

  const pName = profile?.name || '나';
  const actNumForVoice = Math.min(4, Math.max(1, Math.ceil((Math.max(1, nextDay) * 4) / Math.max(7, totalDays))));
  const partnerVoice = partner ? getCharacterVoice(partner, actNumForVoice, nextDay, { profile, playerName: pName }) : null;

  if (kind === 'phase' && toPhase === 'date') {
    badgeText = `DAY ${prevDay} · PHASE 1 CLEAR`;
    eyebrowText = `${getActSummaryLabel(prevDay, totalDays)} · 오전 브리핑 완료`;
    headlineHtml = `<span>오전 개념 완료</span> <span class="dt-arrow">→</span> <strong>${esc(nextPreview?.epNum || `EP.${String(prevDay).padStart(2, '0')}`)}</strong>`;
    sublineHtml = fmtJp(nextPreview?.title || '본격 1:1 메인 스토리 에피소드가 곧 시작됩니다.');
    primaryBtnLabel = `▶ ${nextPreview?.epNum || '메인 스토리'} 바로 시작 →`;
    partnerWhisper = formatDialogueText(
      isJpPack
        ? `{name}, 워밍업은 완벽해! 이제 현장에서 진짜로 맞붙어 볼 시간(じかん)이야.`
        : `{name}, 오전 핵심 정리 덕분에 준비가 끝났어. 이제 오늘의 진짜 1:1 현장을 함께 돌파하자!`,
      profile
    );
  } else if (kind === 'phase' && toPhase === 'night') {
    badgeText = `DAY ${prevDay} · EPISODE CLEAR`;
    eyebrowText = `${getActSummaryLabel(prevDay, totalDays)} · 메인 에피소드 완주`;
    headlineHtml = `<span>메인 에피소드</span> <span class="dt-arrow">→</span> <strong>심야 톡 &amp; 복습</strong>`;
    sublineHtml = '오늘 흔들린 문제와 숨겨진 진심을 다정하게 정리할 밤 시간이 찾아왔습니다.';
    primaryBtnLabel = '🌙 심야 톡 & 오답 정리 열기 →';
    partnerWhisper = formatDialogueText(
      isJpPack
        ? `{name}, 방금 사건 정말 수고했어(おつかれ)! 집 돌아가는 길에 톡 한 번 꼭 확인해줘.`
        : `{name}, 오늘 현장 에피소드 호흡이 정말 좋았어. 밤이 깊기 전에 잠깐 톡으로 마무리하자.`,
      profile
    );
  } else if (isDDayNext) {
    badgeText = `CAMPAIGN READY · ${totalDays}일 완주`;
    eyebrowText = `${getActSummaryLabel(nextDay, totalDays)}`;
    headlineHtml = `<span class="dt-day-prev">DAY ${prevDay} (${prevDLabel})</span> <span class="dt-arrow">→</span> <strong class="dt-day-next">D-DAY 최종 결전</strong>`;
    sublineHtml = '지금까지 쌓아 온 모든 개념과 파트너와의 신뢰를 실전에서 증명할 운명의 날이 밝았습니다.';
    primaryBtnLabel = '🏆 D-DAY 최종 결전 지금 시작 →';
    partnerWhisper = formatDialogueText(
      `“{name}, 드디어 우리가 목표하던 날이야. 네 옆엔 내가 있으니 떨지 말고 그대로 증명해 보자!”`,
      profile
    );
  } else {
    badgeText = `DAY ${prevDay} COMPLETE · ${getActSummaryLabel(nextDay, totalDays)}`;
    eyebrowText = `밤이 지나고 새로운 아침이 밝았습니다`;
    headlineHtml = `<span class="dt-day-prev">DAY ${String(prevDay).padStart(2, '0')} (${prevDLabel})</span> <span class="dt-arrow">→</span> <strong class="dt-day-next">DAY ${String(nextDay).padStart(2, '0')} (${nextDLabel})</strong>`;
    sublineHtml = fmtJp(nextPreview?.hook || nextPreview?.title || '새로운 챕터의 이야기와 4가지 핵심 개념이 기다립니다.');
    primaryBtnLabel = `☀️ Day ${nextDay} 아침 스토리 바로 시작 →`;
    partnerWhisper = formatDialogueText(
      partnerVoice?.transitionQuote
        ? `${partnerVoice.transitionQuote} (내일: 「${nextPreview?.title || '다음 챕터'}」)`
        : nextPreview?.title
          ? `“{name}, 내일 일정은 「${nextPreview.title}」! 푹 자고 아침에 바로 이어서 가자.”`
          : `“{name}, 오늘 분량 완주 최고였어! 내일 챕터도 나랑 같이 뚫어보자.”`,
      profile
    );
  }

  audio.playSfx(kind === 'day' ? 'unlock' : 'page');

  containerEl.innerHTML = `
    <div class="dt-shell ${isAdult ? 'is-adult' : 'is-youth'}">
      <div class="dt-bg">
        <img src="${esc(bgUrl)}" alt="" onerror="this.style.opacity='0.2'">
        <div class="dt-bg-scrim"></div>
      </div>

      <section class="dt-stage" role="dialog" aria-label="챕터 전환 리캡">
        <div class="dt-top-ribbon">
          <span class="badge ${isAdult ? 'badge-gold' : 'badge-accent'}">${esc(badgeText)}</span>
          <span class="dt-eyebrow">${esc(eyebrowText)}</span>
        </div>

        <div class="dt-day-flip">
          <h2 class="dt-headline">${headlineHtml}</h2>
          <p class="dt-subline">${sublineHtml}</p>
        </div>

        <div class="dt-digest-grid">
          <div class="dt-metrics-card">
            <div class="dt-card-label">${kind === 'day' ? '오늘 하루 학습 리캡' : '방금 마친 챕터 리캡'}</div>
            <div class="dt-stat-row">
              <div class="dt-stat-pill">
                <span class="dt-stat-num">+${conceptsDoneToday}</span>
                <span class="dt-stat-cap">오늘 개념</span>
              </div>
              <div class="dt-stat-pill">
                <span class="dt-stat-num">${accPct}%</span>
                <span class="dt-stat-cap">정답률 (${sCorrect}/${sAnswered || 0})</span>
              </div>
              <div class="dt-stat-pill">
                <span class="dt-stat-num">${sBestCombo}연속</span>
                <span class="dt-stat-cap">최고 콤보</span>
              </div>
            </div>
            <div class="dt-mastery-row">
              <span>전체 캠페인 진도 (${studiedTotal}/${totalConcepts} 개념)</span>
              <strong>${masteryRatio}%</strong>
            </div>
            <div class="hub-meter-track">
              <div class="hub-meter-fill" style="width:${masteryRatio}%"></div>
            </div>
          </div>

          ${
            partner
              ? `<div class="dt-partner-card">
                   <div class="dt-partner-portrait">
                     <img src="${esc(partner.sprite)}" alt="${esc(partner.name)}" onerror="this.style.opacity='0.2'">
                   </div>
                   <div class="dt-partner-info">
                     <div class="dt-partner-head">
                       <strong>${esc(partner.name)}</strong>
                       <span class="badge badge-accent">Lv.${affLv} · ${esc(affTitle)}</span>
                     </div>
                     <div class="dt-partner-bpm">💓 ${bpm} BPM · 호감도 ${aff}/100</div>
                     <p class="dt-partner-whisper">${fmtJp(partnerWhisper)}</p>
                   </div>
                 </div>`
              : ''
          }
        </div>

        ${
          upcomingConcepts.length > 0
            ? `<div class="dt-next-card">
                 <div class="dt-next-head">
                   <span class="badge badge-gold">${esc(nextPreview?.epNum || (isDDayNext ? 'FINAL' : `EP.${String(nextDay).padStart(2, '0')}`))}</span>
                   <strong>${esc(nextPreview?.title || '다음 챕터 커리큘럼')}</strong>
                 </div>
                 <div class="dt-topic-chips">
                   ${upcomingConcepts
                     .slice(0, 4)
                     .map((c) => `<span class="dt-topic-chip">📘 ${esc(c.title)}</span>`)
                     .join('')}
                 </div>
               </div>`
            : ''
        }

        ${
          kind === 'day' && bonusScenario && !isDDayNext
            ? `<div class="dt-bonus-scenario-card">
                 <div class="dt-bonus-head">
                   <span class="badge badge-accent">${esc(bonusScenario.genreMeta?.icon || '🎬')} ${esc(bonusScenario.genreMeta?.label || '스페셜')} 마일스톤 해금!</span>
                   <strong>${esc(bonusScenario.title)}</strong>
                 </div>
                 <p class="dt-bonus-teaser">${esc(bonusScenario.teaser || bonusScenario.subtitle || '')}</p>
                 <button type="button" class="btn btn-sm btn-secondary" id="dt-btn-bonus-scenario">
                   🎬 ${esc(bonusScenario.title)} 바로 보기 →
                 </button>
               </div>`
            : ''
        }

        <div class="dt-actions">
          <button type="button" class="btn btn-primary btn-lg dt-primary-btn" id="dt-btn-continue">
            ${esc(primaryBtnLabel)}
          </button>
          <button type="button" class="btn btn-ghost dt-hub-btn" id="dt-btn-hub">
            허브(로드맵)로 이동
          </button>
        </div>
      </section>
    </div>
  `;

  const detach = attachJapanesePopover(containerEl, { getPack: () => pack });

  const cleanup = () => {
    closeJapanesePopover();
    detach();
  };

  containerEl.querySelector('#dt-btn-continue')?.addEventListener('click', () => {
    audio.playSfx('click');
    cleanup();
    if (typeof onContinue === 'function') onContinue();
  });

  containerEl.querySelector('#dt-btn-bonus-scenario')?.addEventListener('click', () => {
    audio.playSfx('unlock');
    cleanup();
    if (typeof onPlayBonusScenario === 'function') onPlayBonusScenario(bonusScenario);
  });

  containerEl.querySelector('#dt-btn-hub')?.addEventListener('click', () => {
    audio.playSfx('click');
    cleanup();
    if (typeof onGoHub === 'function') onGoHub();
  });
}
