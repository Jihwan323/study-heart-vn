/**
 * calendar_hub.js
 * Persona-style D-7..D-Day Calendar Hub:
 * - Top bar controls (Studio, Gallery, Save/Load, Settings, Adult Mode Switch if is_adult, Switch Profile)
 * - D-Day countdown header, 3-phase stepper (오전 개념 -> 방과후/심야 공략 -> 심야 톡), Mastery %, SRS mistake badge
 * - 5 framed transparent portrait cards with Affinity Lv.1-5, BPM meter, subject tag, jealousy warning, CG unlocked mark
 */

import { audio } from './audio.js';
import {
  getRomanceables,
  getCharacterById,
  getAffinityLevel,
  getAffinityTitle,
  getThemedCharacterMeta,
  formatDialogueText,
} from './characters.js';
import { parseConceptStructure } from './concept_cards.js';
import {
  detectPackTheme,
  getPackTotalDays,
  formatDayCountdown,
  getActInfo,
  getEpisodePreview,
} from './dialogue_engine.js';
import { getJapaneseSpeechStyle, setJapaneseSpeechStyle } from './japanese_story.js';
import { MINIGAME_CATALOG, mountMinigame } from './minigames.js';
import { SCENARIO_GENRES, getSpecialScenarios } from './scenarios.js';
import { getFocusStats, openPomodoroModal } from './pomodoro.js';
import { getGiftState, computeStarBalance, openGiftModal } from './gifts.js';
import { normalizeAnswer, isClozeCorrect, shuffleArray } from './stage.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const ICONS = {
  book: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  image: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  folder: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  settings: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  user: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  ecg: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="2 12 6 12 9 4 13 20 16 12 22 12"/></svg>',
  spark: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  alert: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  play: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  moon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  chat: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  chart: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  lock: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
};

const KANA_GOJUON = [
  { row: 'あ행', cells: [
    { h: 'あ', k: 'ア', ko: '아', ro: 'a', tip: '입을 자연스럽게 열고 발음' },
    { h: 'い', k: 'イ', ko: '이', ro: 'i', tip: '가타카나 イ는 두 획으로 단정하게' },
    { h: 'う', k: 'ウ', ko: '우', ro: 'u', tip: '입술을 크게 내밀지 않고 가볍게 우' },
    { h: 'え', k: 'エ', ko: '에', ro: 'e', tip: '에와 이의 중간이 아닌 또렷한 [에]' },
    { h: 'お', k: 'オ', ko: '오', ro: 'o', tip: '입 모양을 둥글게 유지해 [오]' },
  ]},
  { row: 'か행', cells: [
    { h: 'か', k: 'カ', ko: '카', ro: 'ka', tip: '히라가나 か에서 우측 점이 빠지면 가타카나 カ' },
    { h: 'き', k: 'キ', ko: '키', ro: 'ki', tip: '인쇄체 き는 연결되지만 필기체는 아래 호가 분리됨' },
    { h: 'く', k: 'ク', ko: '쿠', ro: 'ku', tip: '입을 둥글게 말지 말고 가볍게 [쿠]' },
    { h: 'け', k: 'ケ', ko: '케', ro: 'ke', tip: '어두에서는 가벼운 [케], 어중에서는 [게]에 가깝게' },
    { h: 'こ', k: 'コ', ko: '코', ro: 'ko', tip: '가타카나 コ는 오른쪽 모서리가 닫힌 ㄷ 형태' },
  ]},
  { row: 'さ행', cells: [
    { h: 'さ', k: 'サ', ko: '사', ro: 'sa', tip: 'さ는 오른쪽, ち는 왼쪽 방향 굽음 주의' },
    { h: 'し', k: 'シ', ko: '시', ro: 'shi', tip: '시(si)가 아니라 [시(shi)]로 발음 · 가타카나 シ는 아래→위 쓸기' },
    { h: 'す', k: 'ス', ko: '스', ro: 'su', tip: '끝이 닫히는 작은 고리 · 가볍게 [스]' },
    { h: 'せ', k: 'セ', ko: '세', ro: 'se', tip: '가타카나 セ와 히라가나 せ 모양이 비슷함' },
    { h: 'そ', k: 'ソ', ko: '소', ro: 'so', tip: 'ソ(소)는 점 1개 위→아래, ン(응)은 아래→위' },
  ]},
  { row: 'た행', cells: [
    { h: 'た', k: 'タ', ko: '타', ro: 'ta', tip: '어두는 [타], 어중은 부드럽게 [다]' },
    { h: 'ち', k: 'チ', ko: '치', ro: 'chi', tip: '티(ti)가 아니라 [치(chi)]로 발음' },
    { h: 'つ', k: 'ツ', ko: '츠', ro: 'tsu', tip: '투(tu)가 아니라 [츠(tsu)] · 작은 っ는 앞 받침(촉음)' },
    { h: 'て', k: 'テ', ko: '테', ro: 'te', tip: '문장 연결 ～て형에서도 핵심으로 쓰이는 글자' },
    { h: 'と', k: 'ト', ko: '토', ro: 'to', tip: '조동사/인용 조사 と로 매우 자주 등장' },
  ]},
  { row: 'な행', cells: [
    { h: 'な', k: 'ナ', ko: '나', ro: 'na', tip: '비음 [나] · 가타카나 ナ는 십(+) 모양' },
    { h: 'に', k: 'ニ', ko: '니', ro: 'ni', tip: '장소/시간 조사 に · 가타카나 ニ는 한자 二와 동일' },
    { h: 'ぬ', k: 'ヌ', ko: '누', ro: 'nu', tip: '끝 고리가 있는 것이 ぬ(누), 없는 것이 め(메)' },
    { h: 'ね', k: 'ネ', ko: '네', ro: 'ne', tip: '고리 유무로 わ(와)·れ(레)·ね(네) 3종 구별' },
    { h: 'の', k: 'ノ', ko: '노', ro: 'no', tip: '소유 조사 の(~의)로 빈도 최상위' },
  ]},
  { row: 'は행', cells: [
    { h: 'は', k: 'ハ', ko: '하/와', ro: 'ha', tip: '주어 조사 は로 쓰일 때는 [와(wa)]로 발음!' },
    { h: 'ひ', k: 'ヒ', ko: '히', ro: 'hi', tip: '히라가나 ひ는 웃는 입 모양, 가타카나 ヒ는 匕 모양' },
    { h: 'ふ', k: 'フ', ko: '후', ro: 'fu', tip: '윗입술·아랫입술 사이로 바람을 불듯 가볍게 [후]' },
    { h: 'へ', k: 'ヘ', ko: '헤/에', ro: 'he', tip: '방향 조사 へ는 [에(e)]로 발음 · 히라/가타 모양 거의 동일' },
    { h: 'ほ', k: 'ホ', ko: '호', ro: 'ho', tip: '윗선이 한 줄 더 있으면 ほ(호), 뚫리면 ま(마)' },
  ]},
  { row: 'ま행', cells: [
    { h: 'ま', k: 'マ', ko: '마', ro: 'ma', tip: '가타카나 マ는 한 번 꺾고 점 찍기' },
    { h: 'み', k: 'ミ', ko: '미', ro: 'mi', tip: '숫자 2를 닮은 み · 가타카나 ミ는 3줄 평행선' },
    { h: 'む', k: 'ム', ko: '무', ro: 'mu', tip: '히라가나 む는 둥근 루프 후 오른쪽 점' },
    { h: 'め', k: 'メ', ko: '메', ro: 'me', tip: 'X자 모양 가타카나 メ(메) · ぬ(누)와 고리 차이' },
    { h: 'も', k: 'モ', ko: '모', ro: 'mo', tip: '조사 も(~도) · 毛(털 모)에서 유래' },
  ]},
  { row: 'や행', cells: [
    { h: 'や', k: 'ヤ', ko: '야', ro: 'ya', tip: '작은 ゃ는 きゃ(캬)처럼 요음(합성음) 표시' },
    null,
    { h: 'ゆ', k: 'ユ', ko: '유', ro: 'yu', tip: '작은 ゅ는 きゅ(큐)처럼 요음 표시' },
    null,
    { h: 'よ', k: 'ヨ', ko: '요', ro: 'yo', tip: '문장 끝 조사 よ(~거든/요)에 자주 쓰임' },
  ]},
  { row: 'ら행', cells: [
    { h: 'ら', k: 'ラ', ko: '라', ro: 'ra', tip: '일본어 r은 굴리지 않는 가벼운 ㄹ 발음' },
    { h: 'り', k: 'リ', ko: '리', ro: 'ri', tip: '가타카나 リ도 좌우 세로 2획으로 비슷함' },
    { h: 'る', k: 'ル', ko: '루', ro: 'ru', tip: '동사 사전형 끝글자로 자주 쓰이는 る(루)' },
    { h: 'れ', k: 'レ', ko: '레', ro: 're', tip: '끝이 밖으로 뻗으면 れ(레), 안으로 말리면 わ(와)' },
    { h: 'ろ', k: 'ロ', ko: '로', ro: 'ro', tip: 'る에서 끝 고리가 없으면 ろ(로) · 가타카나 ロ는 입 口' },
  ]},
  { row: 'わ·ん', cells: [
    { h: 'わ', k: 'ワ', ko: '와', ro: 'wa', tip: '끝이 안으로 감기면 わ(와)' },
    null,
    null,
    { h: 'を', k: 'ヲ', ko: '오', ro: 'wo/o', tip: '목적격 조사 전용 [오] · 일반 단어에는 쓰지 않음' },
    { h: 'ん', k: 'ン', ko: '응/받침', ro: 'n', tip: '단독 박자(모라) 받침 [ㄴ/ㅁ/ㅇ] · 단어 첫머리에 못 옴' },
  ]},
];

const KANA_DAKUTEN = [
  { row: 'が行', cells: [
    { h: 'が', k: 'ガ', ko: '가', ro: 'ga', tip: '주격 조사 が(~이/가)로 핵심 사용' },
    { h: 'ぎ', k: 'ギ', ko: '기', ro: 'gi', tip: 'か행 き에 탁점(゛)' },
    { h: 'ぐ', k: 'グ', ko: '구', ro: 'gu', tip: 'く에 탁점(゛) · 외래어 グ 많이 씀' },
    { h: 'げ', k: 'ゲ', ko: '게', ro: 'ge', tip: 'げんき(건강)의 첫 글자' },
    { h: 'ご', k: 'ゴ', ko: '고', ro: 'go', tip: 'ごはん(밥), ごめん(미안)에 쓰임' },
  ]},
  { row: 'ざ행', cells: [
    { h: 'ざ', k: 'ザ', ko: '자', ro: 'za', tip: '성대 울림 [자] (z음가)' },
    { h: 'じ', k: 'ジ', ko: '지', ro: 'ji', tip: 'し에 탁점 → [지(ji)] (가장 흔한 지)' },
    { h: 'ず', k: 'ズ', ko: '즈', ro: 'zu', tip: 'す에 탁점 → [즈(zu)]' },
    { h: 'ぜ', k: 'ゼ', ko: '제', ro: 'ze', tip: 'ぜんぶ(전부) 등에 쓰임' },
    { h: 'ぞ', k: 'ゾ', ko: '조', ro: 'zo', tip: 'かぞく(가족) 등에 쓰임' },
  ]},
  { row: 'だ행', cells: [
    { h: 'だ', k: 'ダ', ko: '다', ro: 'da', tip: '반말 단정 ～だ(이다)' },
    { h: 'ぢ', k: 'ヂ', ko: '지', ro: 'ji', tip: 'ち에 탁점 → 현대어 거의 じ를 쓰고 예외 단어만 사용' },
    { h: 'づ', k: 'ヅ', ko: '즈', ro: 'zu', tip: 'つ에 탁점 → 연탁/동일음 반복 시 사용' },
    { h: 'で', k: 'デ', ko: '데', ro: 'de', tip: '수단/장소 조사 で(~에서/~으로)' },
    { h: 'ど', k: 'ド', ko: '도', ro: 'do', tip: 'どうぞ(부디/어서) 등에 쓰임' },
  ]},
  { row: 'ば행', cells: [
    { h: 'ば', k: 'バ', ko: '바', ro: 'ba', tip: 'は행에 탁점(゛) → 파열음 b' },
    { h: 'び', k: 'ビ', ko: '비', ro: 'bi', tip: 'ビール(맥주) 등에 쓰이는 ビ' },
    { h: 'ぶ', k: 'ブ', ko: '부', ro: 'bu', tip: 'ぶかつ(동아리) 등에 쓰임' },
    { h: 'べ', k: 'ベ', ko: '베', ro: 'be', tip: 'べんきょう(공부)에 쓰임' },
    { h: 'ぼ', k: 'ボ', ko: '보', ro: 'bo', tip: 'ぼく(나) 등에 쓰임' },
  ]},
  { row: 'ぱ행', cells: [
    { h: 'ぱ', k: 'パ', ko: '파', ro: 'pa', tip: 'は행에 반탁점(゜) → 된 거센소리 p' },
    { h: 'ぴ', k: 'ピ', ko: '피', ro: 'pi', tip: 'えんぴつ(연필)에 쓰임' },
    { h: 'ぷ', k: 'プ', ko: '푸', ro: 'pu', tip: 'さんぷん(3분) 등 반탁음 발음' },
    { h: 'ぺ', k: 'ペ', ko: '페', ro: 'pe', tip: 'ページ(페이지), ペン(펜)에 쓰임' },
    { h: 'ぽ', k: 'ポ', ko: '포', ro: 'po', tip: 'さんぽ(산책)에 쓰임' },
  ]},
];

function getHubXpStats() {
  let xp = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      const parsed = Number.parseInt(localStorage.getItem('sr_vn_xp') || '0', 10);
      if (Number.isFinite(parsed) && parsed > 0) xp = parsed;
    }
  } catch {
    xp = 0;
  }
  const rank = xp < 50 ? 'Lv.1 입문' : xp < 150 ? 'Lv.2 집중' : xp < 300 ? 'Lv.3 에이스' : 'Lv.4 마스터';
  return { xp, rank };
}

function getLocalDayKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyStreak() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('sr_vn_daily_streak');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          count: Math.max(1, Number(parsed.count || 1)),
          best: Math.max(1, Number(parsed.best || 1)),
          lastDate: parsed.lastDate || getLocalDayKey(),
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { count: 1, best: 1, lastDate: getLocalDayKey() };
}

export function touchDailyStreak() {
  const today = getLocalDayKey();
  const yesterday = getLocalDayKey(new Date(Date.now() - 86400000));
  const cur = getDailyStreak();
  let next = cur;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('sr_vn_daily_streak');
      if (!raw) {
        next = { count: 1, best: 1, lastDate: today };
      } else if (cur.lastDate === today) {
        next = cur;
      } else if (cur.lastDate === yesterday) {
        const count = cur.count + 1;
        next = { count, best: Math.max(cur.best, count), lastDate: today };
      } else {
        next = { count: 1, best: cur.best, lastDate: today };
      }
      localStorage.setItem('sr_vn_daily_streak', JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

function resolveHubChipTheme(pack) {
  const hay = [
    pack?.id,
    pack?.title,
    pack?.subject,
    ...(Array.isArray(pack?.concepts) ? pack.concepts.slice(0, 2).map((c) => `${c.title || ''} ${c.subject || ''}`) : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (/japanese_travel|일본\s*여행|여행\s*회화|도톤보리|면세|체크인/.test(hay)) {
    return 'japanese_travel';
  }
  if (/economics_finance|경제.*금융|거시경제|자산운용|기준금리/.test(hay)) {
    return 'economics_finance';
  }
  return detectPackTheme(pack);
}

const HUB_SUBJECT_CHIPS = [
  { theme: 'japanese_n5', label: '🇯🇵 N5' },
  { theme: 'japanese_n4', label: '🇯🇵 N4' },
  { theme: 'japanese_n3', label: '🇯🇵 N3' },
  { theme: 'japanese_travel', label: '✈️ 일본여행' },
  { theme: 'korean_history', label: '🏛 한국사' },
  { theme: 'english_toeic', label: '🌍 TOEIC' },
  { theme: 'cs_ai', label: '🤖 CS·AI' },
  { theme: 'economics_finance', label: '💹 경제·금융' },
];

export function computeMastery(pack, gameState) {
  const conceptIds = new Set((pack?.concepts || []).map((c) => String(c.id)));
  const questionIds = new Set((pack?.questions || []).map((q) => String(q.id)));
  const totalConcepts = Math.max(1, conceptIds.size);
  const totalQuestions = Math.max(1, questionIds.size);
  const studied = (gameState?.studiedConceptIds || []).filter((id) =>
    conceptIds.has(String(id))
  ).length;
  const answered = (gameState?.answeredQuestionIds || []).filter((id) =>
    questionIds.has(String(id))
  ).length;
  const acc =
    gameState?.totalAnswered > 0
      ? gameState.correctCount / gameState.totalAnswered
      : 0;
  const conceptPart = (Math.min(totalConcepts, studied) / totalConcepts) * 40;
  const coveragePart = (Math.min(totalQuestions, answered) / totalQuestions) * 40;
  const accuracyPart = acc * 20 * Math.min(1, (gameState?.totalAnswered || 0) / 10);
  return Math.min(100, Math.round(conceptPart + coveragePart + accuracyPart));
}

export function renderCalendarHub(containerEl, ctx = {}) {
  const profile = ctx.profile || {};
  const isAdultAllowed = Boolean(profile.is_adult);
  const mode = isAdultAllowed && ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = profile.gender === 'female' ? 'female' : 'male';
  const pack = ctx.pack || { title: '기본 스터디 팩', concepts: [], questions: [] };
  const gs = ctx.gameState || { day: 1, phase: 'morning', affinities: {}, bpm: {} };
  const unlockedCgs = Array.isArray(ctx.unlockedCgs) ? ctx.unlockedCgs : [];
  const allUnresolvedMistakes = Array.isArray(ctx.srsMistakes)
    ? ctx.srsMistakes.filter((m) => !m.resolved)
    : [];
  const unresolvedMistakes = pack?.id
    ? allUnresolvedMistakes.filter((m) => !m.pack_id || String(m.pack_id) === String(pack.id))
    : allUnresolvedMistakes;
  const packTheme = resolveHubChipTheme(pack);
  const packHay = `${pack?.id || ''} ${pack?.title || ''} ${pack?.subject || ''}`;
  const isJapanesePack =
    packTheme === 'japanese_n5' ||
    packTheme === 'japanese_n4' ||
    packTheme === 'japanese_n3' ||
    packTheme === 'japanese_travel' ||
    /japanese_travel|일본.*여행|여권|면세/i.test(packHay) ||
    (pack?.concepts || []).some((c) => audio.hasJapanese(c.title || ''));
  const isEnglishPack =
    packTheme === 'english_toeic' ||
    (pack?.concepts || []).some((c) => audio.hasEnglishStudyPhrase(`${c.title || ''} ${c.tldr || ''}`));
  const jpStyle = getJapaneseSpeechStyle();

  const totalDays = getPackTotalDays(pack);
  const dDay = totalDays + 1;
  const day = Math.min(dDay, Math.max(1, Number(gs.day || 1)));
  const phase = gs.phase || 'morning';
  const isDDay = day >= dDay || phase === 'exam';
  const isEnded = phase === 'ended';
  const dLabel = formatDayCountdown(day, totalDays);
  const actInfo = getActInfo(day, totalDays);
  const masteryPct = computeMastery(pack, gs);
  const episodePreview = getEpisodePreview(day, mode, pack);

  const romanceables = getRomanceables(mode, gender);
  const activePartner =
    (gs.selectedCharId && getCharacterById(gs.selectedCharId)) ||
    romanceables[0];
  const topPartner = activePartner;
  const activeAff = Number(gs.affinities?.[activePartner?.id] || 0);
  const activeLv = getAffinityLevel(activeAff);
  const activeLvTitle = getAffinityTitle(activeAff, mode);
  const activeBpm = Number(gs.bpm?.[activePartner?.id] || activePartner?.baseBpm || (mode === 'adult' ? 78 : 68));
  const activeHasCg = Boolean(activePartner?.cgId && unlockedCgs.includes(activePartner.cgId));
  const activeMeta = getThemedCharacterMeta(activePartner, packTheme, { profile });

  const brandTitle = mode === 'adult' ? 'MIDNIGHT HEART · 19+' : '봄날 스터디 노트';
  const datePhaseLabel = mode === 'adult' ? '심야 에피소드' : '메인 에피소드';
  const packList = Array.isArray(ctx.packs) ? ctx.packs : [pack].filter(Boolean);

  const subjectChipItems = HUB_SUBJECT_CHIPS.map((chip) => {
    const match = packList.find((p) => resolveHubChipTheme(p) === chip.theme);
    if (!match) return null;
    const isActive =
      String(match.id) === String(pack?.id) || packTheme === chip.theme;
    return { ...chip, packId: match.id, isActive };
  }).filter(Boolean);

  const studiedSetForQuests = new Set((gs.studiedConceptIds || []).map(String));
  const packConceptsList = Array.isArray(pack?.concepts) ? pack.concepts : [];
  const dayConceptsForQuests = packConceptsList.filter((c) => Number(c.day || 0) === day);
  const questConceptPool = dayConceptsForQuests.length > 0 ? dayConceptsForQuests : packConceptsList;
  const studiedTotalCount = packConceptsList.filter((c) => studiedSetForQuests.has(String(c.id))).length;
  const xpStats = getHubXpStats();
  const focusStats = getFocusStats();
  const giftState = getGiftState();
  const starBalance = computeStarBalance({ gameState: gs, xpStats, focusStats, giftState });
  const dailyStreak = touchDailyStreak();
  const completedScenarioIds = Array.isArray(gs.completedScenarios) ? gs.completedScenarios.map(String) : [];
  const allScenariosList = getSpecialScenarios({ mode, completedIds: completedScenarioIds });
  const completedScenarioCount = allScenariosList.filter((s) => s.isCompleted).length;

  // Build 4-Act roadmap ranges
  const actDefs =
    totalDays <= 7
      ? [
          { actNum: 1, label: 'ACT I · 기초', days: [1, 2] },
          { actNum: 2, label: 'ACT II · 도약', days: [3, 4] },
          { actNum: 3, label: 'ACT III · 심화', days: [5, 6] },
          { actNum: 4, label: 'ACT IV · 전야', days: [7] },
        ]
      : [
          { actNum: 1, label: 'ACT I · 입문 (D1–3)', days: [1, 2, 3] },
          { actNum: 2, label: 'ACT II · 도약 (D4–7)', days: [4, 5, 6, 7] },
          { actNum: 3, label: 'ACT III · 심화 (D8–11)', days: [8, 9, 10, 11] },
          { actNum: 4, label: 'ACT IV · 파이널 (D12–14)', days: [12, 13, 14] },
        ];
  let selectedActNum = Math.min(4, Math.max(1, actInfo.actNum || 1));

  let primaryCtaHtml = '';
  if (isEnded) {
    primaryCtaHtml = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-lg" id="hub-cta-new-cycle">${ICONS.spark} 새 회차 시작 (해금 CG 유지)</button>
        <button type="button" class="btn btn-secondary" id="hub-cta-studio">${ICONS.book} 스터디 팩 변경</button>
      </div>
    `;
  } else if (isDDay) {
    primaryCtaHtml = `<button type="button" class="btn btn-primary btn-lg hub-hero-cta" id="hub-cta-exam">${ICONS.play} D-DAY 최종 결전 지금 시작 →</button>`;
  } else if (phase === 'morning') {
    primaryCtaHtml = `<button type="button" class="btn btn-primary btn-lg hub-hero-cta" id="hub-cta-morning">${ICONS.play} 스토리 이어하기 (Day ${day} · 오전 심화) →</button>`;
  } else if (phase === 'date') {
    primaryCtaHtml = `<button type="button" class="btn btn-primary btn-lg hub-hero-cta" id="hub-cta-date">${ICONS.play} 스토리 이어하기 (${esc(episodePreview.epNum)} · ${esc(activePartner?.name || '파트너')}) →</button>`;
  } else if (phase === 'night') {
    primaryCtaHtml = `<button type="button" class="btn btn-primary btn-lg hub-hero-cta" id="hub-cta-night">${ICONS.chat} 스토리 이어하기 (Day ${day} · 심야 톡) →</button>`;
  }

  const renderActCardsHtml = (actNum) => {
    const def = actDefs.find((a) => a.actNum === actNum) || actDefs[0];
    const cards = def.days
      .map((dNum) => {
        const epMeta = getEpisodePreview(dNum, mode, pack);
        const isDone = isDDay || isEnded || dNum < day;
        const isCurrent = !isDDay && !isEnded && dNum === day;
        const canOpen = isDone || isCurrent;
        const dayConcepts = packConceptsList.filter((c) => Number(c.day) === dNum);
        return `
          <button
            type="button"
            class="hub-day-tile ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}"
            data-roadmap-day="${dNum}"
            ${canOpen ? '' : 'disabled'}
            title="${canOpen ? `Day ${dNum} 챕터 시작/복습` : '이전 챕터 완료 후 해금'}"
          >
            <div class="hub-day-tile-top">
              <span class="hub-day-code">${esc(epMeta.epNum || `EP.${String(dNum).padStart(2, '0')}`)}</span>
              <span class="hub-day-state">${isDone ? '✓ 완료' : isCurrent ? '● 진행중' : `Day ${dNum}`}</span>
            </div>
            <strong class="hub-day-title">${esc(epMeta.title || `Day ${dNum}`)}</strong>
            <span class="hub-day-sub">${dayConcepts.length}개 심화 개념 · ${esc(epMeta.settingTag || '')}</span>
          </button>
        `;
      })
      .join('');
    const ddayTile =
      actNum === 4
        ? `<button type="button" class="hub-day-tile is-dday ${isDDay ? 'is-current' : isEnded ? 'is-done' : ''}" id="hub-roadmap-dday" ${isDDay || isEnded ? '' : 'disabled'}>
             <div class="hub-day-tile-top">
               <span class="hub-day-code">FINAL</span>
               <span class="hub-day-state">${isDDay ? '● 결전!' : isEnded ? '✓ 달성' : 'D-DAY'}</span>
             </div>
             <strong class="hub-day-title">${totalDays}일 최종 결전 평가</strong>
             <span class="hub-day-sub">전 범위 총정리 · 트루 엔딩</span>
           </button>`
        : '';
    return cards + ddayTile;
  };

  containerEl.innerHTML = `
    <header class="top-bar">
      <div class="top-bar-brand">
        <div>
          <h1 class="top-bar-title">${esc(brandTitle)}</h1>
          <div class="top-bar-sub">
            ${esc(profile.name || '학생')} (${esc(profile.honorific || '선배')}) · <strong>${esc(pack.title)}</strong>
          </div>
        </div>
      </div>

      <div class="top-bar-actions">
        ${
          packList.length > 1
            ? `<select id="hub-pack-select" class="select select-compact hide-on-mobile" aria-label="전체 학습 팩 선택" style="max-width:210px;">
                 ${packList.map((p) => `<option value="${esc(p.id)}" ${String(p.id) === String(pack?.id) ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}
               </select>`
            : ''
        }
        <button type="button" class="btn btn-sm hide-on-mobile" id="hub-btn-studio">${ICONS.book} 스튜디오</button>
        <button type="button" class="btn btn-sm hide-on-mobile" id="hub-btn-saves">${ICONS.folder} 세이브</button>
        <button type="button" class="btn btn-sm hide-on-mobile" id="hub-btn-settings">${ICONS.settings} 설정</button>
        ${
          isAdultAllowed
            ? `<button type="button" class="btn btn-sm ${mode === 'adult' ? 'btn-primary' : 'btn-secondary'}" id="hub-btn-mode">
                 ${ICONS.moon} ${mode === 'adult' ? '봄날 모드' : 'MIDNIGHT 19+'}
               </button>`
            : ''
        }
        <button type="button" class="btn btn-sm btn-ghost" id="hub-btn-profile">${ICONS.user} 프로필</button>
      </div>
    </header>

    <main class="hub-shell">
      ${
        subjectChipItems.length > 0
          ? `<nav class="hub-subject-chips" aria-label="과목 빠른 전환">
               <span class="hub-chips-label">과목 전환</span>
               <div class="hub-chips-scroll">
                 ${subjectChipItems
                   .map(
                     (ch) => `
                   <button
                     type="button"
                     class="hub-subject-chip ${ch.isActive ? 'is-active' : ''}"
                     data-subject-pack-id="${esc(ch.packId)}"
                     aria-pressed="${ch.isActive ? 'true' : 'false'}"
                   >${esc(ch.label)}</button>
                 `
                   )
                   .join('')}
               </div>
             </nav>`
          : ''
      }

      <section class="hub-hero-grid" aria-label="현재 챕터 및 고정 루트 파트너">
        <article class="hub-hero-chapter">
          <div class="hub-hero-bg">
            <img src="${esc(episodePreview.bg)}" alt="${esc(episodePreview.title)}" onerror="this.style.display='none'">
            <div class="hub-hero-scrim"></div>
          </div>

          <div class="hub-hero-content">
            <div class="hub-hero-toprow">
              <div class="hub-hero-badges">
                <span class="badge ${mode === 'adult' ? 'badge-gold' : 'badge-accent'}">${esc(actInfo.actTitle)}</span>
                <span class="badge">${isDDay ? 'D-DAY 최종 평가' : `DAY ${day} / ${totalDays} (${dLabel})`}</span>
              </div>
              <div class="hub-dday-pill">${esc(dLabel)}</div>
            </div>

            <div class="hub-stepper" aria-label="오늘의 진행 단계">
              <span class="hub-step ${!isDDay && phase === 'morning' ? 'is-active' : isDDay || phase !== 'morning' ? 'is-done' : ''}">1. 오전 심화</span>
              <span style="opacity:0.55;">→</span>
              <span class="hub-step ${!isDDay && phase === 'date' ? 'is-active' : isDDay || phase === 'night' || isEnded ? 'is-done' : ''}">2. ${esc(datePhaseLabel)}</span>
              <span style="opacity:0.55;">→</span>
              <span class="hub-step ${!isDDay && phase === 'night' ? 'is-active' : isDDay || isEnded ? 'is-done' : ''}">3. 심야 톡</span>
            </div>

            <div class="hub-hero-titleblock">
              <div class="hub-hero-epkicker">${esc(episodePreview.epNum || '')} · ${esc(episodePreview.settingTag || '')}</div>
              <h2 class="hub-hero-title">${esc(episodePreview.title)}</h2>
              <p class="hub-hero-hook">${esc(episodePreview.hook)}</p>
            </div>

            ${
              questConceptPool.length > 0 && !isDDay && !isEnded
                ? `<div class="hub-hero-topics">
                     ${questConceptPool
                       .slice(0, 4)
                       .map((c) => {
                         const done = studiedSetForQuests.has(String(c.id));
                         return `<span class="hub-topic-chip ${done ? 'is-done' : ''}">${done ? '✓ ' : '📘 '}${esc(c.title)}</span>`;
                       })
                       .join('')}
                   </div>`
                : ''
            }

            <div class="hub-hero-cta-row">
              ${primaryCtaHtml}
            </div>
          </div>
        </article>

        ${
          activePartner
            ? `<aside class="hub-hero-route" aria-label="고정 공략 루트 파트너">
                 <div class="hub-portrait">
                   <img src="${esc(activePartner.sprite)}" alt="${esc(activePartner.name)}" onerror="this.style.opacity='0.2'">
                 </div>
                 <div class="hub-route-body">
                   <div class="hub-route-head">
                     <div>
                       <span class="badge badge-gold" style="margin-bottom:4px;">고정 메인 루트</span>
                       <h3 class="hub-route-name">${esc(activePartner.name)}${mode === 'adult' ? ` <span style="font-size:12.5px;color:var(--ink-muted);">(${activePartner.age}세)</span>` : ''}</h3>
                     </div>
                     <span class="hub-route-bpm">${ICONS.ecg} ${activeBpm} BPM</span>
                   </div>

                   <div class="hub-char-badges">
                     <span class="badge badge-accent">Lv.${activeLv} · ${esc(activeLvTitle)}</span>
                     ${activeHasCg ? `<span class="badge badge-gold">${ICONS.spark} CG 해금</span>` : ''}
                     <span class="badge">${esc(activeMeta.subject || activePartner.subject)}</span>
                   </div>

                   <div style="font-size:12px;color:var(--ink-muted);">${esc(activeMeta.roleSubtitle || activePartner.title)}</div>
                   <p class="hub-route-tagline">${esc(activeMeta.tagline || activePartner.tagline)}</p>

                   <div style="display:flex;flex-direction:column;gap:4px;">
                     <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted);">
                       <span>트루 엔딩 호감도</span>
                       <strong>${activeAff} / 100</strong>
                     </div>
                     <div class="hub-meter-track">
                       <div class="hub-meter-fill" style="width:${Math.min(100, activeAff)}%;"></div>
                     </div>
                   </div>

                   <div class="hub-route-actions">
                     <button type="button" class="btn btn-sm btn-secondary" id="hub-open-route-picker">
                       🔄 파트너 변경 (${romanceables.length}명)
                     </button>
                     <button type="button" class="btn btn-sm btn-secondary" id="hub-open-gifts">
                       🎁 선물 (${starBalance}⭐)
                     </button>
                     <button type="button" class="btn btn-sm btn-secondary hub-route-dossier-btn" data-open-dossier="${esc(activePartner.id)}">
                       ${ICONS.lock} 비밀 프로필 보기
                     </button>
                   </div>
                 </div>
               </aside>`
            : ''
        }
      </section>

      <section class="hub-toolkit-bar" aria-label="학습 진도 및 도구 모음">
        <div class="hub-telemetry-strip">
          <div class="hub-telemetry-item">
            <span>숙련도</span>
            <div class="hub-meter-track" style="width:92px;"><div class="hub-meter-fill" style="width:${masteryPct}%;"></div></div>
            <strong style="color:var(--accent);">${masteryPct}%</strong>
          </div>
          <span class="hub-quest-pill ${studiedTotalCount >= packConceptsList.length ? 'is-done' : ''}">
            개념 ${studiedTotalCount}/${packConceptsList.length}
          </span>
          <span class="hub-xp-badge" title="누적 개념 체크 XP 랭크">
            ⚡ ${esc(xpStats.rank)} · ${xpStats.xp} XP
          </span>
          <span class="hub-streak-pill" title="연속 학습 출석일 (최고 ${dailyStreak.best}일)">
            🔥 ${dailyStreak.count}일 연속
          </span>
          <span class="hub-focus-pill" title="포모도로 누적 집중 시간">
            🍅 ${focusStats.totalMinutes}분
          </span>
          <span class="badge ${unresolvedMistakes.length > 0 ? 'badge-accent' : ''}" id="hub-srs-badge">
            오답 노트 ${unresolvedMistakes.length}건
          </span>
        </div>

        <div class="hub-tool-buttons">
          <button type="button" class="btn btn-sm btn-secondary" id="hub-quick-deck">
            ${ICONS.book} 개념 노트 (${packConceptsList.length})
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-quick-drill">
            ⚡ 스피드 퀴즈
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-quick-minigame">
            🎮 미니게임
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-quick-scenarios">
            🎬 시나리오 (${completedScenarioCount}/${allScenariosList.length})
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-quick-focus">
            🍅 집중 타이머
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-btn-analytics">
            ${ICONS.chart} 학습 분석
          </button>
          <button type="button" class="btn btn-sm btn-secondary" id="hub-btn-gallery">
            ${ICONS.image} 아카이브 (${unlockedCgs.length}/5)
          </button>
          ${
            isJapanesePack
              ? `<button type="button" class="btn btn-sm btn-secondary" id="hub-quick-kana">あ/ア 50음도</button>
                 <button type="button" class="btn btn-sm ${jpStyle === 'hanboneo' ? 'btn-primary' : 'btn-ghost'}" id="hub-toggle-hanboneo">
                   ${jpStyle === 'hanboneo' ? '한본어 ON' : '표준 말투'}
                 </button>`
              : isEnglishPack
                ? `<button type="button" class="btn btn-sm btn-secondary" id="hub-quick-en-tts">🔊 발음 체크</button>`
                : ''
          }
          ${
            unresolvedMistakes.length > 0 && !isEnded
              ? `<button type="button" class="btn btn-sm btn-primary" id="hub-btn-srs-review">${ICONS.spark} 오답 복습</button>`
              : ''
          }
        </div>
      </section>

      <section class="hub-act-roadmap" aria-label="${totalDays}일 스토리 챕터 로드맵">
        <div class="hub-act-head">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">스토리 챕터 로드맵 (${totalDays}일 풀코스 · 약 8시간)</h2>
            <span style="font-size:12px;color:var(--ink-muted);">정해진 순서대로 막힘없이 완주하세요 · 완료/진행 중 챕터를 누르면 바로 입장합니다</span>
          </div>
          <div class="hub-act-tabs" role="tablist" aria-label="액트별 보기">
            ${actDefs
              .map(
                (a) => `<button type="button" class="hub-act-tab ${a.actNum === selectedActNum ? 'is-active' : ''}" data-act-tab="${a.actNum}">${esc(a.label)}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="hub-act-cards" id="hub-act-cards">
          ${renderActCardsHtml(selectedActNum)}
        </div>
      </section>
    </main>

    <nav class="mobile-bottom-nav" aria-label="모바일 빠른 메뉴">
      <button type="button" class="mobile-nav-btn is-active" id="mob-nav-play">
        ${ICONS.play}
        <span>${isDDay ? 'D-DAY' : phase === 'morning' ? '오전심화' : phase === 'night' ? '심야톡' : '스토리'}</span>
      </button>
      <button type="button" class="mobile-nav-btn" id="mob-nav-studio">
        ${ICONS.book}
        <span>스튜디오</span>
      </button>
      <button type="button" class="mobile-nav-btn" id="mob-nav-analytics">
        ${ICONS.chart}
        <span>분석</span>
      </button>
      <button type="button" class="mobile-nav-btn" id="mob-nav-gallery">
        ${ICONS.image}
        <span>갤러리</span>
      </button>
      <button type="button" class="mobile-nav-btn" id="mob-nav-saves">
        ${ICONS.folder}
        <span>세이브</span>
      </button>
    </nav>
  `;

  function openRoutePickerModal() {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="route-picker-backdrop">
        <div class="modal-dialog modal-dialog-lg" role="dialog" aria-modal="true" aria-label="공략 루트 파트너 선택">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">고정 루트 파트너 선택 (${romanceables.length}명)</h3>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">선택한 파트너와 함께 전체 스토리 챕터와 오전 심화 수업을 끝까지 완주합니다.</div>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" id="route-picker-close">닫기</button>
          </div>
          <div class="modal-body">
            <div class="route-picker-grid">
              ${romanceables
                .map((c) => {
                  const aff = Number(gs.affinities?.[c.id] || 0);
                  const lv = getAffinityLevel(aff);
                  const lvTitle = getAffinityTitle(aff, mode);
                  const bpm = Number(gs.bpm?.[c.id] || c.baseBpm || (mode === 'adult' ? 78 : 68));
                  const hasCg = c.cgId && unlockedCgs.includes(c.cgId);
                  const isCurrentRoute = activePartner?.id === c.id;
                  const cMeta = getThemedCharacterMeta(c, packTheme, { profile });
                  return `
                    <article class="hub-char-card ${isCurrentRoute ? 'is-route-active' : ''}">
                      <div class="hub-portrait">
                        <img src="${esc(c.sprite)}" alt="${esc(c.name)}" onerror="this.style.opacity='0.2'">
                      </div>
                      <div class="hub-char-body">
                        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
                          <strong style="font-family:var(--font-serif);font-size:16.5px;">
                            ${esc(c.name)}${mode === 'adult' ? ` <span style="font-size:12px;color:var(--ink-muted);">(${c.age}세)</span>` : ''}
                          </strong>
                          <span style="font-size:11.5px;color:var(--accent);font-weight:700;">${ICONS.ecg} ${bpm} BPM</span>
                        </div>
                        <div class="hub-char-badges">
                          ${isCurrentRoute ? '<span class="badge badge-gold">현재 루트</span>' : ''}
                          <span class="badge badge-accent">Lv.${lv} · ${esc(lvTitle)}</span>
                          ${hasCg ? `<span class="badge badge-gold">${ICONS.spark} CG</span>` : ''}
                        </div>
                        <div style="font-size:12px;color:var(--ink-muted);">${esc(cMeta.roleSubtitle || c.title)}</div>
                        <p style="margin:2px 0 4px;font-size:12px;color:var(--ink-muted);line-height:1.4;flex:1;">${esc(cMeta.tagline || c.tagline)}</p>
                        <div style="display:flex;gap:6px;margin-top:4px;">
                          <button type="button" class="btn btn-sm ${isCurrentRoute ? 'btn-primary' : 'btn-secondary'}" style="flex:1;" data-pick-route="${esc(c.id)}">
                            ${isCurrentRoute ? '✓ 선택된 루트' : '이 파트너로 고정'}
                          </button>
                          <button type="button" class="btn btn-sm btn-ghost" data-picker-dossier="${esc(c.id)}" title="비밀 프로필">${ICONS.lock}</button>
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    const closePicker = () => {
      modalRoot.innerHTML = '';
    };
    modalRoot.querySelector('#route-picker-close')?.addEventListener('click', closePicker);
    modalRoot.querySelector('#route-picker-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'route-picker-backdrop') closePicker();
    });
    modalRoot.querySelectorAll('[data-pick-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        const pickedId = btn.dataset.pickRoute;
        closePicker();
        ctx.onSelectRoutePartner?.(pickedId);
      });
    });
    modalRoot.querySelectorAll('[data-picker-dossier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        openDossierModal(getCharacterById(btn.dataset.pickerDossier));
      });
    });
  }

  function openDossierModal(char) {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot || !char) return;
    const aff = Number(gs.affinities?.[char.id] || 0);
    const lv = getAffinityLevel(aff);
    const lvTitle = getAffinityTitle(aff, mode);
    const bpm = Number(gs.bpm?.[char.id] || char.baseBpm || 70);
    const hasCg = char.cgId && unlockedCgs.includes(char.cgId);
    const charMeta = getThemedCharacterMeta(char, packTheme);
    const wrongSubjectRe = /로펌|계약법|민법|항소심|계약서|계약|재무제표|법전|수임료|로스쿨|M&A|MBA/;
    const secrets = (Array.isArray(char.secrets) ? char.secrets : []).map((sec) => {
      if (packTheme === 'general') return sec;
      const combined = `${sec.title || ''} ${sec.text || ''}`;
      if (!wrongSubjectRe.test(combined)) return sec;
      return {
        ...sec,
        title: sec.unlockLv <= 2 ? '비공개 스터디 노트의 비밀' : '파트너의 숨겨진 결심',
        text:
          sec.unlockLv <= 2
            ? `개인 노트 첫 페이지에 {name}와(과) 처음 목표를 세운 날의 날짜와 응원의 글귀가 적혀 있다.`
            : `주변의 수많은 경쟁과 시선 속에서도 오직 {name}과(와) 함께 목표를 이루겠다는 결심을 품고 있다.`,
      };
    });

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="dossier-backdrop">
        <div class="modal-dialog dossier-modal" role="dialog" aria-modal="true" aria-label="${esc(char.name)} 비밀 프로필">
          <div class="modal-header">
            <h3 class="modal-title">${esc(char.name)} · 비밀 프로필 (Dossier)</h3>
            <button type="button" class="btn btn-sm btn-ghost" id="dossier-close">닫기</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">
              <img src="${esc(char.sprite)}" alt="${esc(char.name)}" style="width:78px;height:96px;object-fit:contain;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--bg);">
              <div style="flex:1;min-width:190px;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                  <span class="badge badge-accent">Lv.${lv} · ${esc(lvTitle)}</span>
                  <span class="badge">${ICONS.ecg} ${bpm} BPM</span>
                  <span class="badge">${esc(charMeta.subject || char.subject)}</span>
                </div>
                <strong style="font-family:var(--font-serif);font-size:18px;">${esc(char.name)}${mode === 'adult' ? ` (${char.age}세)` : ''}</strong>
                <div style="font-size:12.5px;color:var(--ink-muted);margin-top:2px;">${esc(charMeta.roleSubtitle || char.title)} · ${esc(charMeta.tagline || char.tagline)}</div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${secrets
                .map((sec) => {
                  const unlocked = lv >= (sec.unlockLv || 2);
                  const body = unlocked
                    ? formatDialogueText(sec.text, profile)
                    : `호감도 Lv.${sec.unlockLv} (${(sec.unlockLv - 1) * 20}pt) 달성 시 해금되는 비밀 기록입니다.`;
                  return `
                    <div class="dossier-secret-card ${unlocked ? '' : 'is-locked'}">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                        <strong>${unlocked ? esc(sec.title) : `비공개 비밀 #Lv.${sec.unlockLv}`}</strong>
                        <span class="badge ${unlocked ? 'badge-gold' : ''}">${unlocked ? '해금됨' : `Lv.${sec.unlockLv} 잠금`}</span>
                      </div>
                      <p style="margin:0;font-size:13.5px;line-height:1.5;color:${unlocked ? 'var(--ink)' : 'var(--ink-muted)'};">${esc(body)}</p>
                    </div>
                  `;
                })
                .join('')}
            </div>

            ${
              char.cgImage
                ? `<div class="dossier-cg-preview">
                     <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                       <strong style="font-size:13.5px;">전용 이벤트 CG · ${hasCg ? esc(char.cgTitle) : '미해금 일러스트'}</strong>
                       <span class="badge ${hasCg ? 'badge-gold' : ''}">${hasCg ? '수집 완료' : 'FEVER 3콤보로 해금'}</span>
                     </div>
                     ${
                       hasCg
                         ? `<img src="${esc(char.cgImage)}" alt="${esc(char.cgTitle)}" style="width:100%;max-height:220px;object-fit:cover;border-radius:var(--radius-sm);">
                            <div style="font-size:12.5px;color:var(--ink-muted);margin-top:6px;">${esc(formatDialogueText(char.cgQuote, profile))}</div>`
                         : `<div style="padding:18px;text-align:center;border-radius:var(--radius-sm);background:var(--bg);color:var(--ink-muted);font-size:12.5px;">${esc(char.cgHint)}</div>`
                     }
                   </div>`
                : ''
            }
            <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:4px;">
              <button type="button" class="btn btn-sm btn-primary" id="dossier-gift-btn">🎁 ${esc(char.name)}에게 선물하기</button>
            </div>
          </div>
        </div>
      </div>
    `;
    const close = () => {
      modalRoot.innerHTML = '';
    };
    modalRoot.querySelector('#dossier-close').addEventListener('click', close);
    modalRoot.querySelector('#dossier-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'dossier-backdrop') close();
    });
    modalRoot.querySelector('#dossier-gift-btn')?.addEventListener('click', () => {
      audio.playSfx('click');
      close();
      openGiftModal(modalRoot, {
        partner: char,
        profile,
        gameState: gs,
        mode,
        xpStats,
        focusStats,
        onGiftReward: ctx.onGiftReward,
        toast: ctx.toast,
      });
    });
  }

  function openAnalyticsModal() {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    const questions = Array.isArray(pack?.questions) ? pack.questions : [];
    const answeredSet = new Set((gs.answeredQuestionIds || []).map(String));
    const missedQIds = new Set(
      unresolvedMistakes.map((m) => String(m.question_id || m.question?.id || ''))
    );

    const tagBuckets = new Map();
    const fallbackTag = (pack.subject || '핵심').split(/[·,/]/)[0].trim() || '핵심';
    questions.forEach((q) => {
      const qTags = Array.isArray(q.tags) && q.tags.length > 0 ? q.tags : [fallbackTag];
      const qId = String(q.id || '');
      const isAnswered = answeredSet.has(qId);
      const isMissed = missedQIds.has(qId);
      qTags.forEach((rawTag) => {
        const tag = String(rawTag).trim().toLowerCase();
        if (!tag) return;
        if (!tagBuckets.has(tag)) {
          tagBuckets.set(tag, { tag, total: 0, answered: 0, missed: 0 });
        }
        const b = tagBuckets.get(tag);
        b.total += 1;
        if (isAnswered) b.answered += 1;
        if (isMissed) b.missed += 1;
      });
    });

    const tagRows = Array.from(tagBuckets.values()).map((b) => {
      const acc =
        b.answered > 0
          ? Math.max(0, Math.round(((b.answered - Math.min(b.answered, b.missed)) / b.answered) * 100))
          : b.missed > 0
            ? 25
            : masteryPct;
      return { ...b, acc };
    });
    tagRows.sort((a, b) => a.acc - b.acc || b.missed - a.missed);
    const weakest = tagRows[0] || { tag: fallbackTag, acc: masteryPct };

    const overallAcc = gs.totalAnswered > 0 ? Math.round((gs.correctCount / gs.totalAnswered) * 100) : masteryPct;
    const grade = masteryPct >= 85 ? 'S' : masteryPct >= 70 ? 'A' : masteryPct >= 50 ? 'B' : 'C';

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="analytics-backdrop">
        <div class="modal-dialog analytics-modal" role="dialog" aria-modal="true" aria-label="학습 분석 리포트">
          <div class="modal-header">
            <h3 class="modal-title">${ICONS.chart} 학습 분석 리포트</h3>
            <button type="button" class="btn btn-sm btn-ghost" id="analytics-close">닫기</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;gap:16px;padding:14px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--bg);flex-wrap:wrap;">
              <div class="analytics-grade-badge">${grade}</div>
              <div style="flex:1;min-width:180px;">
                <div style="font-size:12px;color:var(--ink-muted);">현재 숙련도 등급</div>
                <strong style="font-size:18px;font-family:var(--font-serif);">숙련도 ${masteryPct}% · 정답률 ${overallAcc}%</strong>
                <div style="font-size:12.5px;color:var(--ink-muted);margin-top:2px;">
                  누적 풀이 ${gs.correctCount || 0}/${gs.totalAnswered || 0}문항 · 최고 콤보 ${gs.bestCombo || 0} · 오답 노트 ${unresolvedMistakes.length}건
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:13px;font-weight:700;margin-bottom:8px;">태그별 정확도 분석</div>
              <div class="analytics-tag-list">
                ${
                  tagRows.length === 0
                    ? '<div style="font-size:13px;color:var(--ink-muted);">분석할 문항 태그 데이터가 없습니다.</div>'
                    : tagRows
                        .map(
                          (row) => `
                          <div class="analytics-tag-row">
                            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                              <strong>#${esc(row.tag)} <span style="font-weight:400;color:var(--ink-muted);">(${row.answered}/${row.total}문항${row.missed > 0 ? ` · 오답 ${row.missed}` : ''})</span></strong>
                              <strong style="color:var(--accent);">${row.acc}%</strong>
                            </div>
                            <div class="analytics-bar-track">
                              <div class="analytics-bar-fill" style="width:${row.acc}%;"></div>
                            </div>
                          </div>
                        `
                        )
                        .join('')
                }
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:var(--radius-sm);border:1px solid var(--accent-border);background:var(--accent-soft);flex-wrap:wrap;">
              <div>
                <div style="font-size:11.5px;color:var(--accent);font-weight:700;">추천 집중 보강</div>
                <strong style="font-size:14px;">#${esc(weakest.tag)} 단원 (정확도 ${weakest.acc}%)</strong>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="analytics-weak-cta">
                ${ICONS.spark} 취약 단원 집중 튜터링
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      modalRoot.innerHTML = '';
    };
    modalRoot.querySelector('#analytics-close').addEventListener('click', close);
    modalRoot.querySelector('#analytics-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'analytics-backdrop') close();
    });
    modalRoot.querySelector('#analytics-weak-cta').addEventListener('click', () => {
      audio.playSfx('click');
      close();
      if (typeof ctx.onStartWeakTopicReview === 'function') {
        ctx.onStartWeakTopicReview(weakest.tag, topPartner?.id);
      } else if (typeof ctx.onStartSrsReview === 'function') {
        ctx.onStartSrsReview(topPartner?.id);
      } else if (topPartner?.id) {
        ctx.onStartDate?.(topPartner.id);
      }
    });
  }

  function openStudyDeckModal(initialTab = 'flashcard') {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    const concepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
    const questions = Array.isArray(pack?.questions) ? pack.questions : [];
    const studiedSet = new Set((gs.studiedConceptIds || []).map(String));
    const availableDays = Array.from(
      new Set(concepts.map((c) => Number(c.day || 0)).filter((d) => d > 0))
    ).sort((a, b) => a - b);

    let filterDay = 'all';
    let deckView = initialTab; // 'flashcard' | 'list' | 'drill' | 'kana'
    if (deckView === 'kana' && !isJapanesePack) deckView = 'flashcard';
    let cardIdx = 0;
    let isFlipped = false;
    let didMutateState = false;

    // Interactive Kana Chart state
    let kanaSubTab = 'hiragana'; // 'hiragana' | 'katakana' | 'dakuten'
    let selectedKana = KANA_GOJUON[0].cells[0];

    // Quick Speed Drill state
    let drillSet = [];
    let drillIdx = 0;
    let drillCorrect = 0;
    let drillResolved = null; // { passed, chosen, shuffledOpts }
    let drillFinished = false;
    const flashCheckResults = new Map(); // conceptKey -> { chosenCorrect, passed }

    const hasStudyTts = (txt) => audio.hasJapanese(txt) || audio.hasEnglishStudyPhrase(txt);
    const speakStudyText = (txt, rate = 0.94) => {
      if (!txt) return false;
      if (audio.hasJapanese(txt)) return audio.speakJapanese(txt, rate);
      if (audio.hasEnglishStudyPhrase(txt)) return audio.speakEnglish(txt, rate);
      return false;
    };

    const getFiltered = () =>
      filterDay === 'all'
        ? concepts
        : concepts.filter((c) => Number(c.day || 0) === Number(filterDay));

    const buildDrillSet = () => {
      const pool =
        filterDay === 'all'
          ? questions
          : questions.filter((q) => Number(q.day || 0) === Number(filterDay));
      const effectivePool = pool.length > 0 ? pool : questions;
      drillSet = shuffleArray(effectivePool).slice(0, Math.min(5, effectivePool.length));
      drillIdx = 0;
      drillCorrect = 0;
      drillFinished = false;
      const firstQ = drillSet[0];
      drillResolved = firstQ
        ? { resolved: false, shuffledOpts: shuffleArray(firstQ.options || []) }
        : null;
    };

    if (deckView === 'drill') {
      buildDrillSet();
    }

    const close = () => {
      audio.stopSpeech();
      modalRoot._onEscape = null;
      modalRoot.innerHTML = '';
      if (didMutateState && typeof ctx.onRefreshHub === 'function') {
        ctx.onRefreshHub();
      }
    };
    modalRoot._onEscape = close;

    const markCurStudied = (concept) => {
      if (!concept?.id) return;
      const cid = String(concept.id);
      if (!studiedSet.has(cid)) {
        studiedSet.add(cid);
        didMutateState = true;
        ctx.onStudyConcept?.(cid);
      }
    };

    function renderDeckModal() {
      const items = getFiltered();
      if (cardIdx >= items.length) cardIdx = 0;
      const cur = items[cardIdx] || null;
      const kws = cur
        ? Array.isArray(cur.keywords) && cur.keywords.length
          ? cur.keywords
          : cur.key_point
            ? String(cur.key_point).split(/,\s*/)
            : []
        : [];
      const curText = cur ? `${cur.title || ''}. ${cur.tldr || cur.summary || ''}` : '';
      const curParsed = cur ? parseConceptStructure(cur) : null;
      const curExampleText = curParsed?.examples?.map((e) => e.expr).join('. ') || '';
      const curTtsText = hasStudyTts(curExampleText) ? `${cur?.title || ''}. ${curExampleText}` : curText;
      const curHasTts = cur ? hasStudyTts(curTtsText) : false;

      let bodySectionHtml = '';

      if (deckView === 'kana' && isJapanesePack) {
        const rows = kanaSubTab === 'dakuten' ? KANA_DAKUTEN : KANA_GOJUON;
        const displayKey = kanaSubTab === 'katakana' ? 'k' : 'h';
        const selMain = selectedKana ? selectedKana[displayKey] : 'あ';
        const selPair = selectedKana ? selectedKana[displayKey === 'k' ? 'h' : 'k'] : 'ア';
        bodySectionHtml = `
          <div class="kana-chart-wrap">
            <div class="deck-filter-bar" style="margin-bottom:10px;">
              <button type="button" class="deck-filter-chip ${kanaSubTab === 'hiragana' ? 'is-active' : ''}" data-kana-tab="hiragana">히라가나 (46자)</button>
              <button type="button" class="deck-filter-chip ${kanaSubTab === 'katakana' ? 'is-active' : ''}" data-kana-tab="katakana">가타카나 (46자)</button>
              <button type="button" class="deck-filter-chip ${kanaSubTab === 'dakuten' ? 'is-active' : ''}" data-kana-tab="dakuten">탁음·반탁음 (25자)</button>
            </div>

            ${
              selectedKana
                ? `<div class="kana-preview-bar">
                     <div class="kana-preview-glyph">${esc(selMain)}</div>
                     <div style="flex:1;min-width:170px;">
                       <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                         <strong style="font-size:16px;">[${esc(selectedKana.ko)}] · ${esc(selectedKana.ro)}</strong>
                         <span class="badge badge-gold">짝 글자: ${esc(selPair)}</span>
                       </div>
                       <div style="font-size:12.5px;color:var(--ink-muted);line-height:1.45;">${esc(selectedKana.tip)}</div>
                     </div>
                     <div style="display:flex;gap:6px;flex-wrap:wrap;">
                       <button type="button" class="btn btn-sm btn-primary tts-btn" id="kana-preview-tts">🔊 발음 듣기</button>
                       <button type="button" class="btn btn-sm btn-secondary tts-btn" id="kana-preview-tts-slow">0.7× 천천히</button>
                     </div>
                   </div>`
                : ''
            }

            <div class="kana-col-headers">
              <span>あ단</span><span>い단</span><span>う단</span><span>え단</span><span>お단</span>
            </div>

            <div class="kana-rows">
              ${rows
                .map(
                  (r, rIdx) => `
                  <div class="kana-row-block">
                    <div class="kana-row-label">${esc(r.row)}</div>
                    <div class="kana-grid">
                      ${r.cells
                        .map((cell, cIdx) => {
                          if (!cell) {
                            return '<div class="kana-tile is-empty" aria-hidden="true"></div>';
                          }
                          const glyph = cell[displayKey];
                          const isSel = selectedKana && selectedKana.h === cell.h && selectedKana.ro === cell.ro;
                          return `
                            <button type="button" class="kana-tile ${isSel ? 'is-selected' : ''}" data-kana-row="${rIdx}" data-kana-col="${cIdx}" aria-label="${esc(glyph)} (${esc(cell.ko)}) 발음 듣기">
                              <span class="kana-char">${esc(glyph)}</span>
                              <span class="kana-ko">${esc(cell.ko)}</span>
                              <span class="kana-ro">${esc(cell.ro)}</span>
                            </button>
                          `;
                        })
                        .join('')}
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      } else if (deckView === 'drill') {
        const curQ = drillSet[drillIdx] || null;
        if (drillSet.length === 0) {
          bodySectionHtml = '<p style="color:var(--ink-muted);">이 팩에 등록된 퀴즈 문항이 없습니다.</p>';
        } else if (drillFinished || !curQ) {
          const pct = Math.round((drillCorrect / drillSet.length) * 100);
          bodySectionHtml = `
            <div class="drill-summary">
              <div class="badge badge-gold" style="margin-bottom:8px;">스피드 퀴즈 완료</div>
              <h4 style="margin:0 0 6px;font-family:var(--font-serif);font-size:22px;">
                ${drillCorrect} / ${drillSet.length} 정답 (${pct}%)
              </h4>
              <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);line-height:1.5;">
                풀이 결과는 학습 숙련도와 오답 노트(틀린 문항)에 즉시 반영되었습니다.
              </p>
              <button type="button" class="btn btn-primary" id="drill-restart">⚡ 새 5문항 다시 풀기</button>
            </div>
          `;
        } else {
          const qType = String(curQ.type || 'mcq').toLowerCase();
          const hasQuizTts = hasStudyTts(`${curQ.prompt || ''} ${curQ.answer || ''}`);
          const opts = drillResolved?.shuffledOpts?.length ? drillResolved.shuffledOpts : (curQ.options || []);
          const resolved = Boolean(drillResolved?.resolved);

          let qBodyHtml = '';
          if (qType === 'ox') {
            const oxOpts = curQ.options && curQ.options.length >= 2 ? curQ.options.slice(0, 2) : ['O', 'X'];
            qBodyHtml = `
              <div class="drill-opt-list is-ox">
                ${oxOpts
                  .map((opt) => {
                    let cls = 'drill-opt-btn';
                    if (resolved) {
                      if (normalizeAnswer(opt) === normalizeAnswer(curQ.answer)) cls += ' is-correct';
                      else if (opt === drillResolved.chosen && !drillResolved.passed) cls += ' is-wrong';
                    }
                    return `<button type="button" class="${cls}" data-drill-opt="${esc(opt)}" ${resolved ? 'disabled' : ''}>${esc(opt)}</button>`;
                  })
                  .join('')}
              </div>
            `;
          } else if (qType === 'cloze') {
            qBodyHtml = `
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <input type="text" class="input" id="drill-cloze-input" style="flex:1;min-width:160px;" placeholder="정답 단어를 입력하거나 아래 칩을 선택하세요" value="${resolved ? esc(drillResolved.chosen || '') : ''}" ${resolved ? 'disabled' : ''} autocomplete="off">
                <button type="button" class="btn btn-primary btn-sm" id="drill-cloze-submit" ${resolved ? 'disabled' : ''}>확인</button>
              </div>
              ${
                opts.length > 0
                  ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                       ${opts
                         .map(
                           (ch) => `<button type="button" class="btn btn-sm btn-secondary" data-drill-chip="${esc(ch)}" ${resolved ? 'disabled' : ''}>${esc(ch)}</button>`
                         )
                         .join('')}
                     </div>`
                  : ''
              }
            `;
          } else {
            qBodyHtml = `
              <div class="drill-opt-list">
                ${opts
                  .map((opt, idx) => {
                    let cls = 'drill-opt-btn';
                    if (resolved) {
                      if (normalizeAnswer(opt) === normalizeAnswer(curQ.answer)) cls += ' is-correct';
                      else if (opt === drillResolved.chosen && !drillResolved.passed) cls += ' is-wrong';
                    }
                    return `<button type="button" class="${cls}" data-drill-opt="${esc(opt)}" ${resolved ? 'disabled' : ''}><span>${idx + 1}. ${esc(opt)}</span></button>`;
                  })
                  .join('')}
              </div>
            `;
          }

          bodySectionHtml = `
            <div class="drill-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <span class="badge badge-accent">${curQ.day ? `Day ${curQ.day}` : 'CORE'} · 문항 ${drillIdx + 1}/${drillSet.length}</span>
                <span class="badge">현재 정답 ${drillCorrect}개</span>
              </div>
              <h4 style="margin:0 0 10px;font-size:16px;line-height:1.5;">${esc(curQ.prompt)}</h4>
              ${
                hasQuizTts
                  ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
                       <button type="button" class="btn btn-sm btn-secondary tts-btn" id="drill-prompt-tts">🔊 발음 듣기</button>
                       <button type="button" class="btn btn-sm btn-ghost tts-btn" id="drill-prompt-tts-slow">0.7× 천천히</button>
                     </div>`
                  : ''
              }
              ${qBodyHtml}
              ${
                resolved
                  ? `<div class="drill-feedback">
                       <strong style="color:${drillResolved.passed ? 'var(--success)' : 'var(--danger)'};display:block;margin-bottom:4px;">
                         ${drillResolved.passed ? '정답입니다!' : `아쉽습니다! 정답: ${esc(curQ.answer)}`}
                       </strong>
                       <div style="font-size:13px;color:var(--ink-muted);line-height:1.55;">${esc(curQ.explanation || '')}</div>
                       <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;">
                         ${
                           hasQuizTts
                             ? `<button type="button" class="btn btn-sm btn-secondary tts-btn" id="drill-answer-tts">🔊 정답 발음 듣기</button>`
                             : '<span></span>'
                         }
                         <button type="button" class="btn btn-sm btn-primary" id="drill-next-btn">
                           ${drillIdx + 1 >= drillSet.length ? '결과 요약 보기 →' : '다음 문제 →'}
                         </button>
                       </div>
                     </div>`
                  : ''
              }
            </div>
          `;
        }
      } else if (items.length === 0) {
        bodySectionHtml = '<p style="color:var(--ink-muted);">표시할 개념 카드가 없습니다.</p>';
      } else if (deckView === 'flashcard' && cur && curParsed) {
        const cKey = String(cur.id || cardIdx);
        const qcState = flashCheckResults.get(cKey) || null;
        const qcOpts = (cardIdx % 2 === 0)
          ? [{ label: curParsed.quick_check.a, correct: true }, { label: curParsed.quick_check.wrong, correct: false }]
          : [{ label: curParsed.quick_check.wrong, correct: false }, { label: curParsed.quick_check.a, correct: true }];

        bodySectionHtml = `
          <div class="flashcard-stage">
            <div class="flashcard-box ${isFlipped ? 'is-flipped' : ''}" id="deck-card-flip" tabindex="0" role="button" aria-label="플래시카드 뒤집기">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-accent">${cur.day ? `Day ${cur.day}` : 'CORE'} · ${esc(cur.subject || pack.subject || '개념')}</span>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${studiedSet.has(String(cur.id)) ? '<span class="badge badge-gold">학습 완료</span>' : ''}
                  <span class="badge">${isFlipped ? '뒷면 · 핵심·예문·3초 체크' : '앞면 · 탭하여 구조화 노트 보기'}</span>
                </div>
              </div>
              <h4 style="margin:6px 0 0;font-family:var(--font-serif);font-size:18px;line-height:1.45;">
                ${esc(curParsed.title)}
              </h4>
              ${
                isFlipped
                  ? `<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
                       <div class="mc-tldr-banner">
                         <span class="mc-tldr-tag">TL;DR</span>
                         <span class="mc-tldr-text">${esc(curParsed.tldr)}</span>
                       </div>
                       ${
                         curParsed.bullets.length > 0
                           ? `<div class="mc-bullet-list">
                                ${curParsed.bullets
                                  .map(
                                    (b, bIdx) => `
                                    <div class="mc-bullet-tile">
                                      <span class="mc-bullet-num">${bIdx + 1}</span>
                                      <div class="mc-bullet-copy">
                                        ${b.lead ? `<strong class="mc-bullet-lead">${esc(b.lead)}</strong> ` : ''}
                                        <span>${esc(b.body)}</span>
                                      </div>
                                    </div>
                                  `
                                  )
                                  .join('')}
                              </div>`
                           : ''
                       }
                       ${
                         curParsed.examples.length > 0
                           ? `<div style="display:flex;flex-direction:column;gap:6px;">
                                ${curParsed.examples
                                  .map(
                                    (ex, exIdx) => `
                                    <div class="mc-example-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                                      <div style="min-width:0;flex:1;">
                                        <div class="mc-example-expr">${esc(ex.expr)}</div>
                                        ${ex.meaning ? `<div class="mc-example-meaning">${esc(ex.meaning)}</div>` : ''}
                                      </div>
                                      ${
                                        hasStudyTts(ex.expr)
                                          ? `<div style="display:flex;gap:4px;">
                                               <button type="button" class="btn btn-sm btn-secondary tts-btn" data-flash-ex-tts="${exIdx}">🔊</button>
                                               <button type="button" class="btn btn-sm btn-ghost tts-btn" data-flash-ex-slow="${exIdx}">0.7×</button>
                                             </div>`
                                          : ''
                                      }
                                    </div>
                                  `
                                  )
                                  .join('')}
                              </div>`
                           : ''
                       }
                       <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
                         <div class="mc-tip-box is-mnemonic">
                           <strong>💡 암기 치트키</strong>
                           <p style="margin:4px 0 0;">${esc(curParsed.mnemonic)}</p>
                         </div>
                         <div class="mc-tip-box is-pitfall">
                           <strong>⚠️ 시험 단골 함정</strong>
                           <p style="margin:4px 0 0;">${esc(curParsed.pitfall)}</p>
                         </div>
                       </div>
                       <div class="mc-check-box" data-stop-flip="1">
                         <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">⚡ 3초 미니 체크 · ${esc(curParsed.quick_check.q)}</div>
                         <div style="display:flex;flex-direction:column;gap:6px;">
                           ${qcOpts
                             .map((opt, optIdx) => {
                               let cls = 'btn btn-sm btn-secondary';
                               if (qcState) {
                                 if (opt.correct) cls = 'btn btn-sm btn-primary';
                                 else if (!qcState.passed) cls = 'btn btn-sm btn-ghost';
                               }
                               return `<button type="button" class="${cls}" style="text-align:left;justify-content:flex-start;white-space:normal;" data-flash-qc="${opt.correct ? '1' : '0'}" ${qcState ? 'disabled' : ''}>${optIdx + 1}. ${esc(opt.label)}</button>`;
                             })
                             .join('')}
                         </div>
                         ${
                           qcState
                             ? `<div style="margin-top:6px;font-size:12px;font-weight:700;color:${qcState.passed ? 'var(--success)' : 'var(--danger)'};">
                                  ${qcState.passed ? '정답! +15 XP · 스트릭 달성!' : `아쉽습니다! 정답: ${esc(curParsed.quick_check.a)}`}
                                </div>`
                             : ''
                         }
                       </div>
                     </div>`
                  : `<div style="margin-top:8px;">
                       <div class="mc-tldr-banner" style="margin-bottom:8px;">
                         <span class="mc-tldr-tag">TL;DR</span>
                         <span class="mc-tldr-text">${esc(curParsed.tldr)}</span>
                       </div>
                       <p style="margin:0;font-size:13px;color:var(--ink-muted);">카드를 클릭하거나 탭하면 핵심 포인트 · 실전 예문 · 암기 치트키 · 3초 체크를 확인할 수 있습니다.</p>
                     </div>`
              }
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${
                  curHasTts
                    ? `<button type="button" class="btn btn-sm btn-secondary tts-btn" id="deck-card-tts">${audio.hasJapanese(curTtsText) ? '🔊 발음 듣기' : '🔊 영어 발음'}</button>
                       <button type="button" class="btn btn-sm btn-ghost tts-btn" id="deck-card-tts-slow">0.7× 천천히</button>`
                    : ''
                }
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <button type="button" class="btn btn-sm btn-secondary" id="deck-prev">← 이전</button>
                <strong style="font-size:13px;">${cardIdx + 1} / ${items.length}</strong>
                <button type="button" class="btn btn-sm btn-primary" id="deck-next">다음 →</button>
              </div>
            </div>
          </div>
        `;
      } else {
        bodySectionHtml = `
          <div class="deck-note-list">
            ${items
              .map((item, idx) => {
                const parsed = parseConceptStructure(item);
                const exSpeak = parsed.examples.map((e) => e.expr).join('. ');
                const itemTtsSource = hasStudyTts(exSpeak) ? `${parsed.title}. ${exSpeak}` : `${parsed.title}. ${parsed.tldr}`;
                const itemHasTts = hasStudyTts(itemTtsSource);
                return `
                  <article class="deck-note-item">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span class="badge badge-accent">${item.day ? `Day ${item.day}` : `#${idx + 1}`}</span>
                        ${studiedSet.has(String(item.id)) ? '<span class="badge badge-gold">학습 완료</span>' : ''}
                      </div>
                      ${
                        itemHasTts
                          ? `<button type="button" class="btn btn-sm btn-ghost tts-btn" data-note-tts="${idx}">${audio.hasJapanese(itemTtsSource) ? '🔊 발음 듣기' : '🔊 영어 발음'}</button>`
                          : ''
                      }
                    </div>
                    <strong style="font-family:var(--font-serif);font-size:15.5px;display:block;margin-bottom:6px;">${esc(parsed.title)}</strong>
                    <div class="mc-tldr-banner" style="margin-bottom:8px;">
                      <span class="mc-tldr-tag">TL;DR</span>
                      <span class="mc-tldr-text">${esc(parsed.tldr)}</span>
                    </div>
                    ${
                      parsed.bullets.length > 0
                        ? `<ul style="margin:0 0 8px;padding-left:18px;font-size:13px;line-height:1.55;color:var(--ink);">
                             ${parsed.bullets
                               .map((b) => `<li>${b.lead ? `<strong>${esc(b.lead)}:</strong> ` : ''}${esc(b.body)}</li>`)
                               .join('')}
                           </ul>`
                        : ''
                    }
                    ${
                      parsed.deep_notes?.length > 0
                        ? `<div class="mc-deep-list" style="margin-bottom:8px;">
                             ${parsed.deep_notes.map((dn) => `<div class="mc-deep-box">${esc(dn)}</div>`).join('')}
                           </div>`
                        : ''
                    }
                    ${
                      parsed.comparison?.length > 0
                        ? `<div class="mc-compare-table" style="margin-bottom:8px;">
                             ${parsed.comparison
                               .map(
                                 (row) => `<div class="mc-compare-row"><div class="mc-compare-pair"><span class="mc-compare-left">${esc(row.left)}</span><span class="mc-compare-vs">vs</span><span class="mc-compare-right">${esc(row.right)}</span></div>${row.note ? `<div class="mc-compare-note">${esc(row.note)}</div>` : ''}</div>`
                               )
                               .join('')}
                           </div>`
                        : ''
                    }
                    ${
                      parsed.examples.length > 0
                        ? `<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;">
                             ${parsed.examples
                               .map(
                                 (ex, exIdx) => `
                                 <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:var(--radius-sm);background:var(--bg);font-size:12.5px;">
                                   <span><strong>${esc(ex.expr)}</strong>${ex.meaning ? ` — <span style="color:var(--ink-muted);">${esc(ex.meaning)}</span>` : ''}</span>
                                   ${
                                     hasStudyTts(ex.expr)
                                       ? `<button type="button" class="btn btn-sm btn-ghost tts-btn" data-note-ex-tts="${idx}:${exIdx}">🔊</button>`
                                       : ''
                                   }
                                 </div>
                               `
                               )
                               .join('')}
                           </div>`
                        : ''
                    }
                    <div style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--ink-muted);line-height:1.5;">
                      <div><strong>💡 치트키:</strong> ${esc(parsed.mnemonic)}</div>
                      <div><strong>⚠️ 함정:</strong> ${esc(parsed.pitfall)}</div>
                      <div><strong>⚡ 체크:</strong> ${esc(parsed.quick_check.q)} → <strong style="color:var(--accent);">${esc(parsed.quick_check.a)}</strong></div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `;
      }

      modalRoot.innerHTML = `
        <div class="modal-backdrop" id="deck-backdrop">
          <div class="modal-dialog study-deck-modal" role="dialog" aria-modal="true" aria-label="개념 노트 및 학습 도구">
            <div class="modal-header">
              <div>
                <h3 class="modal-title">${ICONS.book} 개념 노트 · 학습 도구</h3>
                <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">
                  ${esc(pack.title)} · 학습 완료 ${concepts.filter((c) => studiedSet.has(String(c.id))).length}/${concepts.length}개
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-ghost" id="deck-close">닫기</button>
            </div>
            <div class="modal-body">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm ${deckView === 'flashcard' ? 'btn-primary' : 'btn-secondary'}" id="deck-mode-flash">플래시카드</button>
                  <button type="button" class="btn btn-sm ${deckView === 'list' ? 'btn-primary' : 'btn-secondary'}" id="deck-mode-list">요약 노트</button>
                  <button type="button" class="btn btn-sm ${deckView === 'drill' ? 'btn-primary' : 'btn-secondary'}" id="deck-mode-drill">⚡ 스피드 퀴즈</button>
                  ${
                    isJapanesePack
                      ? `<button type="button" class="btn btn-sm ${deckView === 'kana' ? 'btn-primary' : 'btn-secondary'}" id="deck-mode-kana">あ/ア 50음도 표</button>`
                      : ''
                  }
                </div>
                <span style="font-size:12px;color:var(--ink-muted);">
                  ${deckView === 'kana' ? '글자를 탭하면 일본어 발음이 재생됩니다' : `${items.length}개 개념`}
                </span>
              </div>

              ${
                deckView !== 'kana' && availableDays.length > 0
                  ? `<div class="deck-filter-bar">
                       <button type="button" class="deck-filter-chip ${filterDay === 'all' ? 'is-active' : ''}" data-day-filter="all">전체</button>
                       ${availableDays
                         .map(
                           (d) =>
                             `<button type="button" class="deck-filter-chip ${String(filterDay) === String(d) ? 'is-active' : ''}" data-day-filter="${d}">Day ${d}</button>`
                         )
                         .join('')}
                     </div>`
                  : ''
              }

              ${bodySectionHtml}
            </div>
          </div>
        </div>
      `;

      modalRoot.querySelector('#deck-close')?.addEventListener('click', close);
      modalRoot.querySelector('#deck-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'deck-backdrop') close();
      });
      modalRoot.querySelector('#deck-mode-flash')?.addEventListener('click', () => {
        audio.stopSpeech();
        deckView = 'flashcard';
        isFlipped = false;
        renderDeckModal();
      });
      modalRoot.querySelector('#deck-mode-list')?.addEventListener('click', () => {
        audio.stopSpeech();
        deckView = 'list';
        renderDeckModal();
      });
      modalRoot.querySelector('#deck-mode-drill')?.addEventListener('click', () => {
        audio.stopSpeech();
        deckView = 'drill';
        if (drillSet.length === 0) buildDrillSet();
        renderDeckModal();
      });
      modalRoot.querySelector('#deck-mode-kana')?.addEventListener('click', () => {
        audio.stopSpeech();
        deckView = 'kana';
        renderDeckModal();
      });
      modalRoot.querySelectorAll('[data-day-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.stopSpeech();
          filterDay = btn.dataset.dayFilter;
          cardIdx = 0;
          isFlipped = false;
          if (deckView === 'drill') buildDrillSet();
          renderDeckModal();
        });
      });

      const flipCardEl = modalRoot.querySelector('#deck-card-flip');
      if (flipCardEl) {
        const doFlip = (e) => {
          if (e?.target?.closest('[data-stop-flip], button')) return;
          audio.playSfx('page');
          isFlipped = !isFlipped;
          if (isFlipped && cur) markCurStudied(cur);
          renderDeckModal();
        };
        flipCardEl.addEventListener('click', doFlip);
        flipCardEl.addEventListener('keydown', (e) => {
          if (e.target !== flipCardEl) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            doFlip(e);
          }
        });
      }

      modalRoot.querySelectorAll('[data-flash-ex-tts]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const ex = curParsed?.examples?.[Number(btn.dataset.flashExTts)];
          if (ex) speakStudyText(ex.expr, 0.94);
        });
      });
      modalRoot.querySelectorAll('[data-flash-ex-slow]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const ex = curParsed?.examples?.[Number(btn.dataset.flashExSlow)];
          if (ex) speakStudyText(ex.expr, 0.7);
        });
      });
      modalRoot.querySelectorAll('[data-flash-qc]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const cKey = String(cur?.id || cardIdx);
          if (flashCheckResults.has(cKey)) return;
          const passed = btn.dataset.flashQc === '1';
          flashCheckResults.set(cKey, { passed });
          if (passed) {
            audio.playSfx('correct');
            try {
              const prevXp = Number.parseInt(localStorage.getItem('sr_vn_xp') || '0', 10) || 0;
              const prevStreak = Number.parseInt(localStorage.getItem('sr_vn_concept_streak') || '0', 10) || 0;
              localStorage.setItem('sr_vn_xp', String(prevXp + 15));
              localStorage.setItem('sr_vn_concept_streak', String(prevStreak + 1));
            } catch {}
          } else {
            audio.playSfx('wrong');
            try {
              localStorage.setItem('sr_vn_concept_streak', '0');
            } catch {}
          }
          if (cur) markCurStudied(cur);
          renderDeckModal();
        });
      });

      modalRoot.querySelector('#deck-prev')?.addEventListener('click', () => {
        audio.stopSpeech();
        audio.playSfx('click');
        cardIdx = (cardIdx - 1 + items.length) % items.length;
        isFlipped = false;
        renderDeckModal();
      });
      modalRoot.querySelector('#deck-next')?.addEventListener('click', () => {
        audio.stopSpeech();
        audio.playSfx('click');
        cardIdx = (cardIdx + 1) % items.length;
        isFlipped = false;
        renderDeckModal();
      });
      modalRoot.querySelector('#deck-card-tts')?.addEventListener('click', () => {
        speakStudyText(curTtsText, 0.94);
      });
      modalRoot.querySelector('#deck-card-tts-slow')?.addEventListener('click', () => {
        speakStudyText(curTtsText, 0.7);
      });
      modalRoot.querySelectorAll('[data-note-tts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.noteTts);
          const item = items[idx];
          if (item) {
            const p = parseConceptStructure(item);
            const exText = p.examples.map((e) => e.expr).join('. ');
            const txt = hasStudyTts(exText) ? `${p.title}. ${exText}` : `${p.title}. ${p.tldr}`;
            speakStudyText(txt, 0.92);
          }
        });
      });
      modalRoot.querySelectorAll('[data-note-ex-tts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [iStr, eStr] = String(btn.dataset.noteExTts || '').split(':');
          const item = items[Number(iStr)];
          if (!item) return;
          const p = parseConceptStructure(item);
          const ex = p.examples[Number(eStr)];
          if (ex) speakStudyText(ex.expr, 0.92);
        });
      });

      // Interactive Kana Chart listeners
      modalRoot.querySelectorAll('[data-kana-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.stopSpeech();
          kanaSubTab = btn.dataset.kanaTab;
          const nextRows = kanaSubTab === 'dakuten' ? KANA_DAKUTEN : KANA_GOJUON;
          selectedKana = nextRows[0].cells[0];
          renderDeckModal();
        });
      });
      modalRoot.querySelector('#kana-preview-tts')?.addEventListener('click', () => {
        if (selectedKana) {
          const g = kanaSubTab === 'katakana' ? selectedKana.k : selectedKana.h;
          audio.speakJapanese(g, 0.9);
        }
      });
      modalRoot.querySelector('#kana-preview-tts-slow')?.addEventListener('click', () => {
        if (selectedKana) {
          const g = kanaSubTab === 'katakana' ? selectedKana.k : selectedKana.h;
          audio.speakJapanese(g, 0.68);
        }
      });
      modalRoot.querySelectorAll('[data-kana-row]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rIdx = Number(btn.dataset.kanaRow);
          const cIdx = Number(btn.dataset.kanaCol);
          const rows = kanaSubTab === 'dakuten' ? KANA_DAKUTEN : KANA_GOJUON;
          const cell = rows[rIdx]?.cells?.[cIdx];
          if (!cell) return;
          selectedKana = cell;
          const g = kanaSubTab === 'katakana' ? cell.k : cell.h;
          audio.speakJapanese(g, 0.88);
          renderDeckModal();
        });
      });

      // Speed Quiz Drill listeners
      const submitDrillAnswer = (chosenVal) => {
        const curQ = drillSet[drillIdx];
        if (!curQ || drillResolved?.resolved) return;
        const qType = String(curQ.type || 'mcq').toLowerCase();
        const passed =
          qType === 'cloze'
            ? isClozeCorrect(chosenVal, curQ.answer, curQ.accepted_answers)
            : normalizeAnswer(chosenVal) === normalizeAnswer(curQ.answer);
        if (passed) {
          drillCorrect += 1;
          audio.playSfx('correct');
        } else {
          audio.playSfx('wrong');
        }
        drillResolved = {
          ...(drillResolved || {}),
          resolved: true,
          passed,
          chosen: chosenVal,
        };
        didMutateState = true;
        ctx.onQuickQuizAnswer?.({ question: curQ, passed });
        renderDeckModal();
      };

      modalRoot.querySelector('#drill-prompt-tts')?.addEventListener('click', () => {
        const curQ = drillSet[drillIdx];
        if (curQ) speakStudyText(curQ.prompt || '', 0.94);
      });
      modalRoot.querySelector('#drill-prompt-tts-slow')?.addEventListener('click', () => {
        const curQ = drillSet[drillIdx];
        if (curQ) speakStudyText(curQ.prompt || '', 0.7);
      });
      modalRoot.querySelector('#drill-answer-tts')?.addEventListener('click', () => {
        const curQ = drillSet[drillIdx];
        if (curQ) {
          const t = hasStudyTts(curQ.answer) ? curQ.answer : `${curQ.answer || ''}. ${curQ.explanation || ''}`;
          speakStudyText(t, 0.88);
        }
      });
      modalRoot.querySelectorAll('[data-drill-opt]').forEach((btn) => {
        btn.addEventListener('click', () => submitDrillAnswer(btn.dataset.drillOpt));
      });
      const drillClozeInput = modalRoot.querySelector('#drill-cloze-input');
      modalRoot.querySelector('#drill-cloze-submit')?.addEventListener('click', () => {
        submitDrillAnswer(drillClozeInput?.value || '');
      });
      drillClozeInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitDrillAnswer(drillClozeInput.value);
        }
      });
      modalRoot.querySelectorAll('[data-drill-chip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (drillClozeInput) drillClozeInput.value = btn.dataset.drillChip;
          submitDrillAnswer(btn.dataset.drillChip);
        });
      });
      modalRoot.querySelector('#drill-next-btn')?.addEventListener('click', () => {
        audio.stopSpeech();
        audio.playSfx('click');
        if (drillIdx + 1 >= drillSet.length) {
          drillFinished = true;
        } else {
          drillIdx += 1;
          const nextQ = drillSet[drillIdx];
          drillResolved = { resolved: false, shuffledOpts: shuffleArray(nextQ?.options || []) };
        }
        renderDeckModal();
      });
      modalRoot.querySelector('#drill-restart')?.addEventListener('click', () => {
        audio.playSfx('click');
        buildDrillSet();
        renderDeckModal();
      });
    }

    renderDeckModal();
  }

  function openMinigameArcadeModal(initialKind = 'heartbeat') {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    let activeKind = initialKind;
    let activeMg = null;
    let didReward = false;

    const cleanupModal = () => {
      if (activeMg) {
        activeMg.cleanup();
        activeMg = null;
      }
      window.removeEventListener('keydown', onModalKey);
      modalRoot._onEscape = null;
      modalRoot.innerHTML = '';
      if (didReward && typeof ctx.onRefreshHub === 'function') {
        ctx.onRefreshHub();
      }
    };

    const onModalKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (activeMg && typeof activeMg.handleKey === 'function' && activeMg.handleKey(e.key)) {
        e.preventDefault();
      }
    };

    modalRoot._onEscape = cleanupModal;
    window.addEventListener('keydown', onModalKey);

    const mountSelectedGame = () => {
      if (activeMg) {
        activeMg.cleanup();
        activeMg = null;
      }
      modalRoot.querySelectorAll('[data-mg-tab]').forEach((tab) => {
        const isCur = tab.dataset.mgTab === activeKind;
        tab.className = `btn btn-sm ${isCur ? 'btn-primary' : 'btn-ghost'}`;
      });
      const host = modalRoot.querySelector('#mg-arcade-host');
      if (!host) return;
      activeMg = mountMinigame(host, {
        kind: activeKind,
        theme: packTheme,
        day,
        pack,
        mode,
        charName: topPartner?.name || '파트너',
        isInStory: false,
        onComplete: async (res) => {
          if (!res?.skipped && res?.affinityBonus > 0) {
            didReward = true;
            await ctx.onMinigameReward?.({
              charId: topPartner?.id,
              charName: topPartner?.name || '파트너',
              affinityBonus: Math.min(4, Number(res.affinityBonus || 0)),
              bpmBonus: Math.min(5, Number(res.bpmBonus || 0)),
              kind: activeKind,
            });
          }
          // Re-render current game tab ready for replay inside Arcade
          mountSelectedGame();
        },
      });
    };

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="mg-arcade-backdrop">
        <div class="modal-dialog" id="minigame-arcade-modal" role="dialog" aria-modal="true" aria-label="스터디 로맨스 미니게임 아케이드" style="width:min(680px,95vw);">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">🎮 스터디 미니게임 아케이드</h3>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">클리어 시 ${esc(topPartner?.name || '최고 호감도 파트너')} 호감도·심박 보너스!</div>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" id="mg-arcade-close">닫기</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;">
            <div class="mg-tabs" role="tablist">
              ${MINIGAME_CATALOG.map(
                (m) => `<button type="button" class="btn btn-sm ${m.id === activeKind ? 'btn-primary' : 'btn-ghost'}" data-mg-tab="${esc(m.id)}">${esc(m.icon)} ${esc(m.title)}</button>`
              ).join('')}
            </div>
            <div id="mg-arcade-host"></div>
          </div>
        </div>
      </div>
    `;

    modalRoot.querySelector('#mg-arcade-close')?.addEventListener('click', () => {
      audio.playSfx('click');
      cleanupModal();
    });
    modalRoot.querySelector('#mg-arcade-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'mg-arcade-backdrop') cleanupModal();
    });
    modalRoot.querySelectorAll('[data-mg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        activeKind = btn.dataset.mgTab;
        mountSelectedGame();
      });
    });

    mountSelectedGame();
  }

  function openScenarioTheaterModal(initialGenre = 'all') {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    let activeGenre = initialGenre || 'all';
    let selectedPartnerId = activePartner?.id || romanceables[0]?.id || null;
    const close = () => {
      modalRoot._onEscape = null;
      modalRoot.innerHTML = '';
    };
    modalRoot._onEscape = close;

    const renderPartnerPicker = () => {
      modalRoot.querySelectorAll('[data-sc-partner]').forEach((btn) => {
        const isSel = btn.dataset.scPartner === selectedPartnerId;
        btn.classList.toggle('is-active', isSel);
        btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      });
    };

    const renderTheaterBody = () => {
      const scenarios = getSpecialScenarios({
        genre: activeGenre === 'all' ? undefined : activeGenre,
        mode,
        completedIds: completedScenarioIds,
      });

      const listEl = modalRoot.querySelector('#sc-theater-list');
      modalRoot.querySelectorAll('[data-sc-genre]').forEach((btn) => {
        const isOn = btn.dataset.scGenre === activeGenre;
        btn.className = `btn btn-sm ${isOn ? 'btn-primary' : 'btn-ghost'}`;
      });
      if (!listEl) return;

      const SCENARIO_MOOD_LABELS = {
        heartfelt: '♥ 설렘·감성',
        mystery: '🔍 긴장·추리',
        rival: '⚡ 승부·라이벌',
        comedy: '✨ 유쾌·코미디',
        travel: '✈️ 현장·트래블',
        epilogue: '🌅 여운·에필로그',
        warm: '☀️ 포근·위로',
        sweet: '💗 달콤·로맨스',
        dramatic: '🎭 드라마틱',
        cozy: '☕ 잔잔·힐링',
        thrilling: '🔥 두근·긴장',
        tense: '⚡ 긴장감',
        romantic: '💖 로맨틱',
      };

      listEl.innerHTML = scenarios
        .map(
          (sc) => `
          <article class="sc-theater-card ${sc.isCompleted ? 'is-completed' : ''}">
            <div class="sc-card-top">
              <span class="badge ${sc.genreMeta?.accent === 'gold' ? 'badge-gold' : 'badge-accent'}">${esc(sc.genreMeta?.icon || '🎬')} ${esc(sc.genreMeta?.label || sc.genre)}</span>
              <span class="sc-rec-day">Day ${sc.recommendedDay || 1} 추천</span>
              ${sc.isCompleted ? '<span class="badge badge-success sc-done-mark">완료 ✓</span>' : ''}
            </div>
            <h4 class="sc-card-title">${esc(sc.title)}</h4>
            <div class="sc-card-sub">${esc(sc.subtitle || '')}</div>
            <p class="sc-card-teaser">${esc(sc.teaser || '')}</p>
            <div class="sc-card-foot">
              <span class="sc-mood-tag">${esc(SCENARIO_MOOD_LABELS[sc.mood] || sc.genreMeta?.label || '스페셜')}</span>
              <button type="button" class="btn btn-sm btn-primary" data-play-scenario="${esc(sc.id)}">
                ${sc.isCompleted ? '다시 재생 ▶' : '시나리오 재생 ▶'}
              </button>
            </div>
          </article>
        `
        )
        .join('');

      listEl.querySelectorAll('[data-play-scenario]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const scId = btn.dataset.playScenario;
          if (!scId) return;
          audio.playSfx('click');
          close();
          ctx.onStartScenario?.(scId, selectedPartnerId);
        });
      });
    };

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="sc-theater-backdrop">
        <div class="modal-dialog" id="scenario-theater-modal" role="dialog" aria-modal="true" aria-label="스페셜 시나리오 극장" style="width:min(760px,95vw);max-height:88vh;display:flex;flex-direction:column;">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">🎬 스페셜 시나리오 극장 (${completedScenarioCount}/${allScenariosList.length})</h3>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">로맨스·미스터리·라이벌·코미디·트래블·에필로그 6장르 스페셜 에피소드 · 현재 과목 퀴즈 연동</div>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" id="sc-theater-close">닫기</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;overflow-y:auto;">
            <div class="sc-partner-picker" role="group" aria-label="시나리오 파트너 선택">
              <span class="sc-partner-picker-label">주연 파트너:</span>
              <div class="sc-partner-chips">
                ${romanceables
                  .map(
                    (ch) => `
                    <button type="button" class="sc-partner-chip ${ch.id === selectedPartnerId ? 'is-active' : ''}" data-sc-partner="${esc(ch.id)}" aria-pressed="${ch.id === selectedPartnerId ? 'true' : 'false'}">
                      <img src="${esc(ch.sprite)}" alt="" onerror="this.style.display='none'" />
                      <span>${esc(ch.name)}</span>
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
            <div class="sc-theater-tabs" role="tablist">
              <button type="button" class="btn btn-sm btn-primary" data-sc-genre="all">전체 (${allScenariosList.length})</button>
              ${SCENARIO_GENRES.map(
                (g) => `<button type="button" class="btn btn-sm btn-ghost" data-sc-genre="${esc(g.id)}">${esc(g.icon)} ${esc(g.label)}</button>`
              ).join('')}
            </div>
            <div class="sc-theater-grid" id="sc-theater-list"></div>
          </div>
        </div>
      </div>
    `;

    modalRoot.querySelector('#sc-theater-close')?.addEventListener('click', () => {
      audio.playSfx('click');
      close();
    });
    modalRoot.querySelector('#sc-theater-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'sc-theater-backdrop') close();
    });
    modalRoot.querySelectorAll('[data-sc-partner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        selectedPartnerId = btn.dataset.scPartner || selectedPartnerId;
        renderPartnerPicker();
      });
    });
    modalRoot.querySelectorAll('[data-sc-genre]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        activeGenre = btn.dataset.scGenre || 'all';
        renderTheaterBody();
      });
    });

    renderTheaterBody();
  }

  // Bind top bar controls & quick subject chips
  containerEl.querySelectorAll('[data-subject-pack-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.subjectPackId;
      if (!targetId || String(targetId) === String(pack?.id)) return;
      audio.playSfx('click');
      ctx.onSelectPack?.(targetId);
    });
  });
  containerEl.querySelector('#hub-pack-select')?.addEventListener('change', (e) => {
    audio.playSfx('click');
    ctx.onSelectPack?.(e.target.value);
  });
  containerEl.querySelector('#hub-btn-studio')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenStudio?.();
  });
  containerEl.querySelector('#hub-btn-deck')?.addEventListener('click', () => {
    audio.playSfx('click');
    openStudyDeckModal('flashcard');
  });
  containerEl.querySelector('#hub-quick-deck')?.addEventListener('click', () => {
    audio.playSfx('click');
    openStudyDeckModal('flashcard');
  });
  containerEl.querySelector('#hub-quick-drill')?.addEventListener('click', () => {
    audio.playSfx('click');
    openStudyDeckModal('drill');
  });
  containerEl.querySelector('#hub-quick-minigame')?.addEventListener('click', () => {
    audio.playSfx('click');
    openMinigameArcadeModal('heartbeat');
  });
  containerEl.querySelector('#hub-quick-scenarios')?.addEventListener('click', () => {
    audio.playSfx('click');
    openScenarioTheaterModal('all');
  });
  containerEl.querySelector('#hub-quick-focus')?.addEventListener('click', () => {
    audio.playSfx('click');
    openPomodoroModal(document.getElementById('modal-root'), {
      partner: activePartner,
      profile,
      gameState: gs,
      onFocusReward: ctx.onFocusReward,
      toast: ctx.toast,
    });
  });
  containerEl.querySelector('#hub-open-gifts')?.addEventListener('click', () => {
    audio.playSfx('click');
    openGiftModal(document.getElementById('modal-root'), {
      partner: activePartner,
      profile,
      gameState: gs,
      mode,
      xpStats,
      focusStats,
      onGiftReward: ctx.onGiftReward,
      toast: ctx.toast,
    });
  });
  containerEl.querySelector('#hub-quick-kana')?.addEventListener('click', () => {
    audio.playSfx('click');
    openStudyDeckModal('kana');
  });
  containerEl.querySelector('#hub-quick-en-tts')?.addEventListener('click', () => {
    audio.playSfx('click');
    const firstEn = (pack?.concepts || []).find((c) => audio.hasEnglishStudyPhrase(`${c.title || ''} ${c.tldr || ''}`));
    if (firstEn) {
      const p = parseConceptStructure(firstEn);
      const target = p.examples[0]?.expr || p.title;
      if (!audio.speakEnglish(target, 0.94)) {
        openStudyDeckModal('flashcard');
      } else {
        ctx.toast?.(`🔊 영어 발음 재생: ${target}`, 'accent');
      }
    } else {
      openStudyDeckModal('flashcard');
    }
  });
  containerEl.querySelector('#hub-toggle-hanboneo')?.addEventListener('click', () => {
    audio.playSfx('click');
    const nextStyle = getJapaneseSpeechStyle() === 'hanboneo' ? 'standard' : 'hanboneo';
    setJapaneseSpeechStyle(nextStyle);
    ctx.toast?.(
      nextStyle === 'hanboneo'
        ? '일본어 스토리 한본어 믹스가 켜졌습니다! (예: 오하요(おはよう))'
        : '일본어 스토리 표준 말투로 전환되었습니다.',
      'accent'
    );
    renderCalendarHub(containerEl, ctx);
  });
  containerEl.querySelector('#hub-btn-analytics')?.addEventListener('click', () => {
    audio.playSfx('click');
    openAnalyticsModal();
  });
  containerEl.querySelector('#hub-btn-gallery')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenGallery?.();
  });
  containerEl.querySelector('#hub-btn-saves')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenSaves?.();
  });
  containerEl.querySelector('#hub-btn-settings')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenSettings?.();
  });
  containerEl.querySelector('#hub-btn-profile')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onSwitchProfile?.();
  });
  if (isAdultAllowed) {
    containerEl.querySelector('#hub-btn-mode')?.addEventListener('click', () => {
      audio.playSfx('click');
      ctx.onSwitchMode?.(mode === 'adult' ? 'youth' : 'adult');
    });
  }

  // Bind primary phase CTAs, Route Picker & 4-Act Roadmap
  containerEl.querySelector('#hub-cta-morning')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onStartMorning?.();
  });
  containerEl.querySelector('#hub-cta-date')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onStartDate?.(activePartner?.id);
  });
  containerEl.querySelector('#hub-cta-night')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onStartNight?.();
  });
  containerEl.querySelector('#hub-cta-exam')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onStartFinalExam?.();
  });
  containerEl.querySelector('#hub-cta-studio')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenStudio?.();
  });
  containerEl.querySelector('#hub-cta-new-cycle')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onStartNewCycle?.();
  });
  containerEl.querySelector('#hub-open-route-picker')?.addEventListener('click', () => {
    audio.playSfx('click');
    openRoutePickerModal();
  });
  containerEl.querySelector('#hub-btn-srs-review')?.addEventListener('click', () => {
    audio.playSfx('click');
    const fn = ctx.onStartSrsReview || ctx.onStartMistakeDrill;
    if (typeof fn === 'function') {
      fn(topPartner?.id);
    } else {
      ctx.onStartNight?.();
    }
  });

  const bindRoadmapDayTiles = () => {
    containerEl.querySelectorAll('[data-roadmap-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetDay = Number(btn.dataset.roadmapDay);
        if (!Number.isFinite(targetDay)) return;
        audio.playSfx('click');
        if (targetDay === day && !isDDay && !isEnded) {
          if (phase === 'date') ctx.onStartDate?.(activePartner?.id);
          else if (phase === 'night') ctx.onStartNight?.();
          else ctx.onStartMorning?.();
        } else {
          ctx.onReplayDay?.(targetDay);
        }
      });
    });
    containerEl.querySelector('#hub-roadmap-dday')?.addEventListener('click', () => {
      audio.playSfx('click');
      ctx.onStartFinalExam?.();
    });
  };
  bindRoadmapDayTiles();

  containerEl.querySelectorAll('[data-act-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const nextAct = Number(tabBtn.dataset.actTab || 1);
      if (nextAct === selectedActNum) return;
      audio.playSfx('click');
      selectedActNum = nextAct;
      containerEl.querySelectorAll('[data-act-tab]').forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.actTab) === selectedActNum);
      });
      const cardsEl = containerEl.querySelector('#hub-act-cards');
      if (cardsEl) {
        cardsEl.innerHTML = renderActCardsHtml(selectedActNum);
        bindRoadmapDayTiles();
      }
    });
  });

  containerEl.querySelectorAll('[data-open-dossier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playSfx('click');
      openDossierModal(getCharacterById(btn.dataset.openDossier));
    });
  });

  // Mobile Bottom Nav bindings
  containerEl.querySelector('#mob-nav-play')?.addEventListener('click', () => {
    audio.playSfx('click');
    if (isDDay) ctx.onStartFinalExam?.();
    else if (phase === 'morning') ctx.onStartMorning?.();
    else if (phase === 'night') ctx.onStartNight?.();
    else if (topPartner?.id) ctx.onStartDate?.(topPartner.id);
  });
  containerEl.querySelector('#mob-nav-studio')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenStudio?.();
  });
  containerEl.querySelector('#mob-nav-analytics')?.addEventListener('click', () => {
    audio.playSfx('click');
    openAnalyticsModal();
  });
  containerEl.querySelector('#mob-nav-gallery')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenGallery?.();
  });
  containerEl.querySelector('#mob-nav-saves')?.addEventListener('click', () => {
    audio.playSfx('click');
    ctx.onOpenSaves?.();
  });
}
