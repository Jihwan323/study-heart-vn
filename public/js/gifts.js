/**
 * gifts.js
 * Partner Gift Boutique & Study Star Currency System (v16).
 * Players earn Study Stars from concepts, quizzes, Special Scenarios, and Focus Pomodoro,
 * then gift thematic items to unlock special reactions and boost affinity & BPM.
 */

import { audio } from './audio.js';
import { formatDialogueText, getAffinityLevel, getAffinityTitle } from './characters.js';

export const STORAGE_GIFTS = 'sr_vn_gifts_v1';

export const GIFT_CATALOG = [
  {
    id: 'matcha_latte',
    icon: '🍵',
    name: '말차 크림 라떼',
    cost: 25,
    desc: '교토 산지 찻잎으로 내린 달콤쌉싸름한 스터디 응원 음료',
    favChars: ['youth_f1_seoyeon', 'adult_f5_soyeon', 'youth_m4_eunwoo'],
    favReaction: '“어, 나 말차 라떼 제일 좋아하는 거 어떻게 알았어? {name} 센스 정말 최고야!”',
    normalReaction: '“고마워, {name}! 달콤한 거 마시니까 집중력이 다시 살아나네.”',
  },
  {
    id: 'sakura_pen',
    icon: '🖋️',
    name: '벚꽃 만년필',
    cost: 40,
    desc: '필기감이 매끄러운 로즈골드 한정판 만년필',
    favChars: ['youth_f2_harin', 'adult_f3_chaeun', 'adult_m1_jaehyun'],
    favReaction: '“이 한정판 펜을 나한테? 오늘부터 {name} 노트 정리할 땐 무조건 이 펜만 쓸래.”',
    normalReaction: '“필기감이 정말 부드럽네. {name} 이름 이니셜처럼 소중히 간직할게!”',
  },
  {
    id: 'neon_highlighter',
    icon: '✨',
    name: '파스텔 형광펜 세트',
    cost: 25,
    desc: '오답과 핵심 키워드를 깔끔하게 정리하는 6색 세트',
    favChars: ['youth_f3_yuna', 'youth_m2_taeyang'],
    favReaction: '“와! 색감이 완전 내 취향이야! {name}, 오늘 노트 꾸미기 내기할래?”',
    normalReaction: '“딱 필요하던 색깔들이야! 중요 포인트마다 {name} 생각하며 표시할게.”',
  },
  {
    id: 'starlight_ticket',
    icon: '🎡',
    name: '야간 전망대 티켓 2매',
    cost: 70,
    desc: '시험 끝나고 둘이서만 야경을 보러 갈 수 있는 비밀 티켓',
    favChars: ['youth_f4_sia', 'adult_f4_irene', 'adult_m4_jungwon'],
    favReaction: '“둘이서만 가는 전망대라니… {name}, 이건 사실상 데이트 예약이지? 기대하고 있을게.”',
    normalReaction: '“정말? D-DAY 끝나자마자 나랑 가장 먼저 가자, 약속했어!”',
  },
  {
    id: 'kissaten_beans',
    icon: '☕',
    name: '시부야 로스팅 원두',
    cost: 35,
    desc: '은은한 다크 초콜릿 향이 감도는 핸드드립 블렌드 원두',
    favChars: ['youth_m1_dohyun', 'adult_f2_yujin', 'adult_m2_siwoo'],
    favReaction: '“원두 향부터 완벽하네. 이따 내 공간에서 {name}만을 위해 직접 내려줄게.”',
    normalReaction: '“향 정말 좋다! 다음 스터디 전에 따뜻한 커피 한 잔 같이 마시자.”',
  },
  {
    id: 'midnight_lp',
    icon: '💿',
    name: '심야 재즈 Lo-Fi 바이닐',
    cost: 60,
    desc: '빗소리 밤에 틀어두기 좋은 로맨틱 인스트루멘탈 LP',
    favChars: ['adult_f1_serin', 'adult_m3_minhyuk', 'youth_m5_hyunjin'],
    favReaction: '“이 앨범을 구해 오다니… {name}, 내 플레이리스트까지 다 꿰고 있는 거 아니지?”',
    normalReaction: '“분위기 정말 근사하다. 오늘 밤 복습할 때 배경음악으로 바로 틀어야겠어.”',
  },
  {
    id: 'leather_notebook',
    icon: '📓',
    name: '아카이브 가죽 노트',
    cost: 45,
    desc: '14일의 기록을 모두 담을 수 있는 고급 양장 노트',
    favChars: ['youth_f5_jiwoo', 'adult_m5_taehyun'],
    favReaction: '“오래 남는 기록을 챙겨주다니 역시 {name}답네. 첫 페이지에 오늘 날짜부터 적을게.”',
    normalReaction: '“묵직하고 멋지다! 끝까지 완주한 기념으로 잘 채워 나갈게.”',
  },
  {
    id: 'handwritten_bookmark',
    icon: '🔖',
    name: '별자리 손글씨 책갈피',
    cost: 30,
    desc: '짧은 응원 메시지와 밤하늘 일러스트가 담긴 메탈 책갈피',
    favChars: ['youth_m3_seojun', 'youth_f1_seoyeon', 'adult_f1_serin'],
    favReaction: '“책 펼칠 때마다 {name} 얼굴이 먼저 떠오르겠네… 진짜 감동이야.”',
    normalReaction: '“예쁘다! 지금 보는 개념서 제일 중요한 페이지에 딱 꽂아 둘게.”',
  },
];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function getGiftState() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_GIFTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          spentStars: Math.max(0, Number(parsed.spentStars || 0)),
          totalGifts: Math.max(0, Number(parsed.totalGifts || 0)),
          historyByChar: parsed.historyByChar && typeof parsed.historyByChar === 'object' ? parsed.historyByChar : {},
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { spentStars: 0, totalGifts: 0, historyByChar: {} };
}

function saveGiftState(next) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_GIFTS, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
}

export function computeStarBalance({ gameState = {}, xpStats = null, focusStats = null, giftState = null } = {}) {
  const gs = gameState || {};
  const gState = giftState || getGiftState();
  const studied = Array.isArray(gs.studiedConceptIds) ? gs.studiedConceptIds.length : 0;
  const answered = Number(gs.totalAnswered || 0);
  const scenarios = Array.isArray(gs.completedScenarios) ? gs.completedScenarios.length : 0;
  const focusSessions = Number(focusStats?.sessions || 0);
  const xpEarned = Math.floor(Number(xpStats?.xp || 0) / 5);
  const earned = 100 + studied * 5 + answered * 2 + scenarios * 25 + focusSessions * 20 + xpEarned;
  return Math.max(0, earned - Number(gState.spentStars || 0));
}

export function giveGiftToPartner({ giftId, char, profile = {}, balance = 0 } = {}) {
  const gift = GIFT_CATALOG.find((g) => g.id === giftId);
  if (!gift) return { ok: false, error: '선물을 찾을 수 없습니다.' };
  if (balance < gift.cost) return { ok: false, error: `스터디 스타가 부족합니다! (필요 ${gift.cost}⭐)` };

  const prev = getGiftState();
  const cId = char?.id || 'default';
  const charHistory = Array.isArray(prev.historyByChar[cId]) ? [...prev.historyByChar[cId]] : [];
  if (!charHistory.includes(gift.id)) charHistory.push(gift.id);

  const next = {
    spentStars: prev.spentStars + gift.cost,
    totalGifts: prev.totalGifts + 1,
    historyByChar: {
      ...prev.historyByChar,
      [cId]: charHistory,
    },
  };
  saveGiftState(next);

  const isFavorite = gift.favChars.includes(cId);
  const affinityBonus = isFavorite ? 8 : 4;
  const bpmBonus = isFavorite ? 10 : 5;
  const reaction = formatDialogueText(isFavorite ? gift.favReaction : gift.normalReaction, profile);

  return {
    ok: true,
    gift,
    isFavorite,
    affinityBonus,
    bpmBonus,
    reaction,
    giftState: next,
    remainingBalance: balance - gift.cost,
  };
}

export function openGiftModal(modalRoot, ctx = {}) {
  if (!modalRoot) return;
  const {
    partner = null,
    profile = {},
    gameState = {},
    mode = 'youth',
    xpStats = null,
    focusStats = null,
    onGiftReward,
    toast,
  } = ctx;

  if (!partner) {
    toast?.('선물할 파트너가 선택되지 않았습니다.', 'danger');
    return;
  }

  let lastReactionHtml = '';
  const close = () => {
    modalRoot._onEscape = null;
    modalRoot.innerHTML = '';
  };
  modalRoot._onEscape = close;

  const renderBody = () => {
    const giftState = getGiftState();
    const balance = computeStarBalance({ gameState, xpStats, focusStats, giftState });
    const aff = Number(gameState?.affinities?.[partner.id] || 0);
    const lv = getAffinityLevel(aff);
    const lvTitle = getAffinityTitle(aff, mode);
    const discovered = new Set(giftState.historyByChar?.[partner.id] || []);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="gift-backdrop">
        <div class="modal-dialog" id="gift-boutique-modal" role="dialog" aria-modal="true" aria-label="파트너 선물 부티크" style="width:min(700px,95vw);max-height:88vh;display:flex;flex-direction:column;">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">🎁 스터디 선물 부티크</h3>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">학습·타이머로 모은 스터디 스타로 파트너에게 마음을 전하세요</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="gift-star-pill" id="gift-star-balance">⭐ ${balance} 스타</span>
              <button type="button" class="btn btn-sm btn-ghost" id="gift-close">닫기</button>
            </div>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;overflow-y:auto;">
            <div class="gift-partner-bar">
              <div class="gift-partner-avatar">
                <img src="${esc(partner.sprite)}" alt="${esc(partner.name)}" onerror="this.style.opacity='0.2'">
              </div>
              <div style="flex:1;min-width:160px;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong>${esc(partner.name)}</strong>
                  <span class="badge badge-accent" id="gift-partner-lv">Lv.${lv} · ${esc(lvTitle)}</span>
                  <span style="font-size:12px;color:var(--ink-muted);" id="gift-partner-aff">호감도 ${aff}/100</span>
                </div>
                <div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">취향 저격 아이템을 선물하면 호감도 +8 · BPM +10 보너스!</div>
              </div>
            </div>

            ${lastReactionHtml}

            <div class="gift-grid">
              ${GIFT_CATALOG.map((g) => {
                const canAfford = balance >= g.cost;
                const knowsFav = discovered.has(g.id) && g.favChars.includes(partner.id);
                return `
                  <article class="gift-card ${canAfford ? '' : 'is-disabled'}">
                    <div class="gift-card-top">
                      <span class="gift-icon">${esc(g.icon)}</span>
                      <div style="flex:1;min-width:0;">
                        <h4 class="gift-name">${esc(g.name)}</h4>
                        <span class="badge ${knowsFav ? 'badge-gold' : ''}">${knowsFav ? '💖 취향 저격' : `⭐ ${g.cost} 스타`}</span>
                      </div>
                    </div>
                    <p class="gift-desc">${esc(g.desc)}</p>
                    <div class="gift-card-foot">
                      <span style="font-size:11.5px;color:var(--ink-muted);">${discovered.has(g.id) ? '전달 이력 있음 ✓' : '첫 선물 도전'}</span>
                      <button type="button" class="btn btn-sm ${canAfford ? 'btn-primary' : 'btn-ghost'}" data-give-gift="${esc(g.id)}" ${canAfford ? '' : 'disabled'}>
                        선물하기 (⭐${g.cost})
                      </button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    modalRoot.querySelector('#gift-close')?.addEventListener('click', () => {
      audio.playSfx('click');
      close();
    });
    modalRoot.querySelector('#gift-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'gift-backdrop') close();
    });
    modalRoot.querySelectorAll('[data-give-gift]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = giveGiftToPartner({
          giftId: btn.dataset.giveGift,
          char: partner,
          profile,
          balance,
        });
        if (!res.ok) {
          audio.playSfx('wrong');
          toast?.(res.error, 'danger');
          return;
        }
        audio.playSfx(res.isFavorite ? 'fever' : 'unlock');
        if (gameState.affinities) {
          gameState.affinities[partner.id] = Math.min(100, (gameState.affinities[partner.id] || 0) + res.affinityBonus);
        }
        if (gameState.bpm) {
          gameState.bpm[partner.id] = Math.min(165, (gameState.bpm[partner.id] || 70) + res.bpmBonus);
        }
        lastReactionHtml = `
          <div class="gift-reaction-box ${res.isFavorite ? 'is-favorite' : ''}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <strong>${res.isFavorite ? '💖 취향 저격 대성공!' : '🎁 선물 전달 완료!'} · ${esc(partner.name)}</strong>
              <span class="badge badge-gold">호감도 +${res.affinityBonus} · BPM +${res.bpmBonus}</span>
            </div>
            <p style="margin:0;font-size:13.5px;line-height:1.55;">${esc(res.reaction)}</p>
          </div>
        `;
        onGiftReward?.({
          charId: partner.id,
          charName: partner.name,
          giftName: res.gift.name,
          affinityBonus: res.affinityBonus,
          bpmBonus: res.bpmBonus,
          isFavorite: res.isFavorite,
        });
        renderBody();
      });
    });
  };

  renderBody();
}
