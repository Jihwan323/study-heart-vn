/**
 * achievements.js
 * 16 Study & Romance Achievements for STUDY // HEART v15 Archive.
 * Evaluates player mastery across chapters, combos, concept notes,
 * Special Scenarios, minigames, event CGs, partner affinity, and bookmarks.
 */

export const ACHIEVEMENT_DEFS = [
  {
    id: 'ach_first_step',
    icon: '🌱',
    category: '스토리',
    title: '첫 페이지의 설렘',
    desc: '첫 학습 챕터를 진행해 Day 2 이상 또는 3개 이상 개념을 학습했다.',
    check: ({ day, studiedCount }) => day >= 2 || studiedCount >= 3,
  },
  {
    id: 'ach_combo_5',
    icon: '⚡',
    category: '퀴즈',
    title: '5연속 하트 비트',
    desc: '퀴즈 최고 5연속 정답 콤보를 달성했다.',
    check: ({ bestCombo }) => bestCombo >= 5,
  },
  {
    id: 'ach_combo_10',
    icon: '🔥',
    category: '퀴즈',
    title: '멈추지 않는 10연속 FEVER',
    desc: '퀴즈 최고 10연속 정답으로 완벽한 흐름을 탔다.',
    check: ({ bestCombo }) => bestCombo >= 10,
  },
  {
    id: 'ach_concepts_5',
    icon: '📘',
    category: '학습',
    title: '핵심 노트 입문자',
    desc: '현재 과목의 핵심 개념 5개 이상을 완독했다.',
    check: ({ studiedCount }) => studiedCount >= 5,
  },
  {
    id: 'ach_concepts_20',
    icon: '📚',
    category: '학습',
    title: '집중 아카이브 마스터',
    desc: '현재 과목의 핵심 개념 20개 이상을 내 것으로 만들었다.',
    check: ({ studiedCount }) => studiedCount >= 20,
  },
  {
    id: 'ach_concepts_all',
    icon: '🎓',
    category: '학습',
    title: '전 범위 완전 정복',
    desc: '현재 팩의 모든 핵심 개념(100%)을 학습 완료했다.',
    check: ({ studiedCount, totalConcepts }) => totalConcepts > 0 && studiedCount >= totalConcepts,
  },
  {
    id: 'ach_accuracy_80',
    icon: '🎯',
    category: '퀴즈',
    title: '날카로운 실전 감각',
    desc: '10문항 이상 풀이 후 정답률 80% 이상을 기록했다.',
    check: ({ totalAnswered, accuracyPct }) => totalAnswered >= 10 && accuracyPct >= 80,
  },
  {
    id: 'ach_scenario_1',
    icon: '🎬',
    category: '시나리오',
    title: '첫 번째 외전의 주인공',
    desc: '스페셜 시나리오 1편을 끝까지 감상했다.',
    check: ({ completedScenarios }) => completedScenarios >= 1,
  },
  {
    id: 'ach_scenario_6',
    icon: '🎭',
    category: '시나리오',
    title: '여섯 장르의 밤',
    desc: '스페셜 시나리오 6편 이상을 클리어했다.',
    check: ({ completedScenarios }) => completedScenarios >= 6,
  },
  {
    id: 'ach_scenario_12',
    icon: '🌟',
    category: '시나리오',
    title: '시네마 그랜드 콜렉터',
    desc: '12편의 모든 스페셜 시나리오를 완성했다.',
    check: ({ completedScenarios }) => completedScenarios >= 12,
  },
  {
    id: 'ach_cg_1',
    icon: '🖼️',
    category: '아카이브',
    title: '첫 번째 비밀 스틸컷',
    desc: '파트너와의 특별한 이벤트 CG 1장을 해금했다.',
    check: ({ unlockedCgCount }) => unlockedCgCount >= 1,
  },
  {
    id: 'ach_cg_5',
    icon: '💎',
    category: '아카이브',
    title: '모두의 마음을 훔친 주연',
    desc: '현재 모드의 모든 캐릭터 CG 5장을 수집했다.',
    check: ({ unlockedCgCount }) => unlockedCgCount >= 5,
  },
  {
    id: 'ach_affinity_lv3',
    icon: '💗',
    category: '로맨스',
    title: '비밀을 나누는 사이',
    desc: '어느 한 파트너와 호감도 50(Lv.3 이상)을 달성했다.',
    check: ({ maxAffinity }) => maxAffinity >= 50,
  },
  {
    id: 'ach_affinity_lv5',
    icon: '💍',
    category: '로맨스',
    title: '운명의 트루 파트너',
    desc: '파트너와 호감도 85(Lv.5 이상)까지 깊어졌다.',
    check: ({ maxAffinity }) => maxAffinity >= 85,
  },
  {
    id: 'ach_bookmark_1',
    icon: '🔖',
    category: '아카이브',
    title: '내 마음에 밑줄 긋기',
    desc: 'VN 대사창 또는 로그에서 인상 깊은 명대사를 1개 이상 저장했다.',
    check: ({ bookmarkCount }) => bookmarkCount >= 1,
  },
  {
    id: 'ach_full_clear',
    icon: '🏆',
    category: '엔딩',
    title: 'D-DAY 피날레 완주',
    desc: '최종 결전 시험과 스터디 로맨스 엔딩을 달성했다.',
    check: ({ hasEnding }) => hasEnding,
  },
  {
    id: 'ach_focus_1',
    icon: '🍅',
    category: '집중',
    title: '첫 집중 타이머 완주',
    desc: '포모도로 집중 스튜디오에서 첫 세션을 끝까지 완료했다.',
    check: ({ focusSessions }) => focusSessions >= 1,
  },
  {
    id: 'ach_focus_60',
    icon: '⏱️',
    category: '집중',
    title: '60분 딥포커스 달성',
    desc: '누적 집중 타이머 60분 이상을 채우며 몰입 루틴을 만들었다.',
    check: ({ focusMinutes }) => focusMinutes >= 60,
  },
  {
    id: 'ach_gift_1',
    icon: '🎁',
    category: '로맨스',
    title: '마음을 담은 첫 선물',
    desc: '선물 부티크에서 파트너에게 스터디 스타 선물을 전했다.',
    check: ({ totalGifts }) => totalGifts >= 1,
  },
  {
    id: 'ach_streak_3',
    icon: '🔥',
    category: '루틴',
    title: '3일 연속 스터디 출석',
    desc: '3일 이상 연속으로 학습 캘린더에 출석 도장을 찍었다.',
    check: ({ streakDays }) => streakDays >= 3,
  },
];

export function evaluateAchievements({
  gameState = {},
  unlockedCgs = [],
  pack = {},
  xpStats = null,
  bookmarks = [],
  focusStats = null,
  giftStats = null,
  streakStats = null,
} = {}) {
  const gs = gameState || {};
  const totalConcepts = Array.isArray(pack?.concepts) ? pack.concepts.length : 0;
  const studiedCount = Array.isArray(gs.studiedConceptIds) ? gs.studiedConceptIds.length : 0;
  const totalAnswered = Number(gs.totalAnswered || 0);
  const correctCount = Number(gs.correctCount || 0);
  const accuracyPct = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
  const bestCombo = Number(gs.bestCombo || 0);
  const day = Number(gs.day || 1);
  const completedScenarios = Array.isArray(gs.completedScenarios) ? gs.completedScenarios.length : 0;
  const unlockedCgCount = Array.isArray(unlockedCgs) ? unlockedCgs.length : 0;
  const affinityVals = Object.values(gs.affinities || {}).map((v) => Number(v || 0));
  const maxAffinity = affinityVals.length > 0 ? Math.max(...affinityVals) : 0;
  const bookmarkCount = Array.isArray(bookmarks) ? bookmarks.length : 0;
  const hasEnding = Boolean(gs.endingReached || gs.phase === 'ended');
  const focusSessions = Number(focusStats?.sessions || 0);
  const focusMinutes = Number(focusStats?.totalMinutes || 0);
  const totalGifts = Number(giftStats?.totalGifts || 0);
  const streakDays = Number(streakStats?.count || 0);

  const metrics = {
    day,
    studiedCount,
    totalConcepts,
    totalAnswered,
    correctCount,
    accuracyPct,
    bestCombo,
    completedScenarios,
    unlockedCgCount,
    maxAffinity,
    bookmarkCount,
    hasEnding,
    focusSessions,
    focusMinutes,
    totalGifts,
    streakDays,
    xp: Number(xpStats?.xp || 0),
  };

  const items = ACHIEVEMENT_DEFS.map((def) => ({
    ...def,
    unlocked: Boolean(def.check(metrics)),
  }));

  const unlockedCount = items.filter((a) => a.unlocked).length;
  const totalCount = items.length;
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return {
    items,
    unlockedCount,
    totalCount,
    pct,
    metrics,
  };
}
