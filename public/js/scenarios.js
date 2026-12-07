/**
 * scenarios.js
 * 6 Special Scenario Genres, 12 Standalone/Milestone Bonus Scenarios (2 per genre),
 * and runVnScene-compatible scene builder powered by character_voices.js and ctx.pack.concepts.
 */

import {
  BACKGROUNDS as DEFAULT_BACKGROUNDS,
  getRomanceables,
  getBestFriend,
  getCharacterById,
} from './characters.js';
import { getCharacterVoice, formatVoiceText } from './character_voices.js';

export const SCENARIO_GENRES = [
  {
    id: 'romance',
    label: '로맨스',
    icon: '♥',
    accent: '#C85A53',
    badge: 'HEARTBEAT',
  },
  {
    id: 'mystery',
    label: '미스터리',
    icon: '🔍',
    accent: '#5B5F97',
    badge: 'SECRET ARCHIVE',
  },
  {
    id: 'rival',
    label: '라이벌',
    icon: '⚡',
    accent: '#9B2335',
    badge: 'SHOWDOWN',
  },
  {
    id: 'comedy',
    label: '코미디',
    icon: '✦',
    accent: '#D69E2E',
    badge: 'SPARKLE COMEDY',
  },
  {
    id: 'travel',
    label: '트래블/현장',
    icon: '✈',
    accent: '#2B6CB0',
    badge: 'FIELD TRIP',
  },
  {
    id: 'epilogue',
    label: '에필로그',
    icon: '🌅',
    accent: '#8B5A2B',
    badge: 'AFTERGLOW',
  },
];

export const SPECIAL_SCENARIOS = [
  // 1. Romance (2)
  {
    id: 'rom_rainy_umbrella',
    genre: 'romance',
    title: '빗속의 공동 우산과 심야 복습',
    subtitle: '갑작스러운 소나기, 한 뼘 거리에서 맞춰가는 심장 박동',
    teaser: '하교·퇴근길 갑작스레 쏟아진 비. 작은 우산 하나 아래 어깨가 맞닿은 채, 오늘의 핵심 개념을 함께 복습한다.',
    recommendedDay: 3,
    milestoneDay: 3,
    mood: 'heartfelt',
    bgKey: 'cafe',
    minMode: 'all',
  },
  {
    id: 'rom_rooftop_starlight',
    genre: 'romance',
    title: '별빛 아래 교환한 비밀 노트',
    subtitle: '누구에게도 보여주지 않던 마지막 페이지의 고백',
    teaser: '인적 드문 루프탑·테라스에서 서로의 노트를 바꿔 읽던 중, 여백에 숨겨둔 진심이 들켜버린다.',
    recommendedDay: 10,
    milestoneDay: null,
    mood: 'intimate',
    bgKey: 'rooftop',
    minMode: 'all',
  },

  // 2. Mystery (2)
  {
    id: 'mys_locked_archive',
    genre: 'mystery',
    title: '잠긴 서고와 사라진 핵심 노트',
    subtitle: '핵심 개념 암호 세 개를 풀어야만 열리는 자정의 문',
    teaser: '중요한 요약집이 사라진 밤, 서고 안쪽 잠금장치를 해제할 단서는 오늘 학습한 개념들뿐이다.',
    recommendedDay: 6,
    milestoneDay: 6,
    mood: 'suspense',
    bgKey: 'library',
    minMode: 'all',
  },
  {
    id: 'mys_midnight_memo',
    genre: 'mystery',
    title: '익명의 쪽지와 어긋난 알리바이',
    subtitle: '의심과 신뢰 사이, 결정적 단서로 증명하는 진심',
    teaser: '책상 위에 놓인 의문의 메모 한 장. 파트너와의 신뢰가 흔들리는 순간, 정확한 논리로 진실을 가린다.',
    recommendedDay: 8,
    milestoneDay: null,
    mood: 'intrigue',
    bgKey: 'night',
    minMode: 'all',
  },

  // 3. Rival (2)
  {
    id: 'riv_midnight_bet',
    genre: 'rival',
    title: '1점 차 자존심 대결, 심야 퀴즈 배틀',
    subtitle: '라이벌의 도발을 뚫고 증명하는 우리 둘만의 완벽한 호흡',
    teaser: '최상위권을 다투는 라이벌이 던진 즉석 내기! 파트너와 눈빛을 맞춘 채 실전 개념으로 맞받아친다.',
    recommendedDay: 9,
    milestoneDay: 9,
    mood: 'tense',
    bgKey: 'exam',
    minMode: 'all',
  },
  {
    id: 'riv_jealousy_table',
    genre: 'rival',
    title: '교차하는 시선, 독점 선언의 밤',
    subtitle: '“오늘 이 옆자리는 처음부터 내 자리였어.”',
    teaser: '라이벌이 슬쩍 스터디 동참을 제안해 온 순간, 평소 차분하던 파트너의 눈빛이 매섭게 돌변한다.',
    recommendedDay: 5,
    milestoneDay: null,
    mood: 'jealousy',
    bgKey: 'lounge',
    minMode: 'all',
  },

  // 4. Comedy (2)
  {
    id: 'com_caffeine_chaos',
    genre: 'comedy',
    title: '에스프레소 3샷의 대혼란 스터디',
    subtitle: '텐션 과부하 속에서 터져 나온 엉뚱한 암기법 배틀',
    teaser: '졸음을 쫓으려 마신 진한 커피 덕분에 온갖 기상천외한 연상법과 웃음이 터져 나오는 유쾌한 특훈.',
    recommendedDay: 2,
    milestoneDay: null,
    mood: 'playful',
    bgKey: 'cafe',
    minMode: 'all',
  },
  {
    id: 'com_sleepy_whisper',
    genre: 'comedy',
    title: '졸음 참기 대작전과 흑역사 메모',
    subtitle: '꾸벅 조는 순간 적혀버린 엉뚱한 낙서의 정체는?',
    teaser: '피곤에 져서 잠깐 눈을 붙인 사이, 파트너가 장난스럽게 적어둔 메모 한 줄 때문에 스터디룸이 웃음바다가 된다.',
    recommendedDay: 7,
    milestoneDay: null,
    mood: 'lighthearted',
    bgKey: 'morning',
    minMode: 'all',
  },

  // 5. Travel (2)
  {
    id: 'trv_field_mission',
    genre: 'travel',
    title: '도심 야시장과 현장 실전 미션',
    subtitle: '교과서를 덮고 실제 거리에서 부딪히는 생생한 응용 테스트',
    teaser: '불빛 가득한 현장 속으로 나선 두 사람. 눈앞에 펼쳐진 실제 상황을 오늘의 핵심 개념으로 해결한다.',
    recommendedDay: 4,
    milestoneDay: null,
    mood: 'adventurous',
    bgKey: 'travel',
    minMode: 'all',
  },
  {
    id: 'trv_sunset_station',
    genre: 'travel',
    title: '노을 진 낯선 역, 막차 전 15분',
    subtitle: '돌아가는 열차를 기다리며 나누는 가장 솔직한 대화',
    teaser: '현장 답사를 마치고 도착한 노을빛 역 플랫폼. 다음 열차까지 남은 짧은 시간 동안 마지막 퀴즈와 진심을 나눈다.',
    recommendedDay: 11,
    milestoneDay: null,
    mood: 'breezy',
    bgKey: 'station',
    minMode: 'all',
  },

  // 6. Epilogue (2)
  {
    id: 'epi_dday_eve_vow',
    genre: 'epilogue',
    title: '결전 전야의 맹세, 내일을 여는 열쇠',
    subtitle: '폭풍 전야처럼 고요한 밤, 서로의 손에 쥐여주는 확신',
    teaser: '최종 시험을 눈앞에 둔 밤. 불안을 잠재우는 파트너의 목소리와 함께 마지막 핵심 개념을 최종 각인한다.',
    recommendedDay: 12,
    milestoneDay: 12,
    mood: 'climax',
    bgKey: 'terrace',
    minMode: 'all',
  },
  {
    id: 'epi_afterglow_morning',
    genre: 'epilogue',
    title: '시험 이후, 우리 둘의 첫 번째 아침',
    subtitle: '결과표를 내려놓고 진짜 이야기가 시작되는 햇살의 시간',
    teaser: '치열했던 시간들이 지나고 찾아온 여유로운 아침. 이제는 스터디 파트너가 아닌 특별한 이름으로 마주 선다.',
    recommendedDay: 14,
    milestoneDay: null,
    mood: 'warm',
    bgKey: 'sunlit',
    minMode: 'all',
  },
];

export function getSpecialScenarios(filter = {}) {
  const genre = filter?.genre || 'all';
  const mode = filter?.mode || 'all';
  const completedSet = new Set((filter?.completedIds || []).map(String));
  const excludeCompleted = Boolean(filter?.excludeCompleted);
  const maxDay = filter?.maxDay ? Number(filter.maxDay) : null;

  return SPECIAL_SCENARIOS.filter((sc) => {
    if (genre !== 'all' && sc.genre !== genre) return false;
    if (mode !== 'all' && sc.minMode !== 'all' && sc.minMode !== mode) return false;
    if (excludeCompleted && completedSet.has(sc.id)) return false;
    if (maxDay !== null && sc.recommendedDay > maxDay) return false;
    return true;
  }).map((sc) => ({
    ...sc,
    genreMeta: SCENARIO_GENRES.find((g) => g.id === sc.genre) || SCENARIO_GENRES[0],
    isCompleted: completedSet.has(sc.id),
  }));
}

export function getMilestoneScenarioForDay(day, completedIds = []) {
  const d = Number(day);
  if (![3, 6, 9, 12].includes(d)) return null;
  const completedSet = new Set((completedIds || []).map(String));
  const match = SPECIAL_SCENARIOS.find((sc) => sc.milestoneDay === d);
  if (!match || completedSet.has(match.id)) return null;
  return {
    ...match,
    genreMeta: SCENARIO_GENRES.find((g) => g.id === match.genre) || SCENARIO_GENRES[0],
    isCompleted: false,
  };
}

function inferThemeFromPack(pack) {
  const hay = [
    pack?.id,
    pack?.title,
    pack?.subject,
    ...(Array.isArray(pack?.concepts) ? pack.concepts.slice(0, 3).map((c) => `${c?.title || ''} ${c?.subject || ''}`) : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/japanese_travel|일본\s*여행|여행\s*회화|도톤보리|면세|체크인/.test(hay)) return 'japanese_travel';
  if (/japanese_n3|jlpt\s*n3|\bn3\b/.test(hay)) return 'japanese_n3';
  if (/japanese_n4|jlpt\s*n4|\bn4\b|보통형|사역수동|경어/.test(hay)) return 'japanese_n4';
  if (/japanese_n5|japanese_kana|jlpt\s*n5|\bn5\b|히라가나|가타카나|일본어/.test(hay)) return 'japanese_n5';
  if (/economics_finance|경제.*금융|거시경제|자산운용|기준금리|per.*pbr/.test(hay)) return 'economics_finance';
  if (/korean_history|한국사|고조선|삼국|고려|조선|근현대/.test(hay)) return 'korean_history';
  if (/english_toeic|toeic|토익|실전\s*영어|비즈니스\s*영어|영문법/.test(hay)) return 'english_toeic';
  if (/cs_ai|컴퓨터과학|파이썬|알고리즘|인공지능|\bllm\b|머신러닝/.test(hay)) return 'cs_ai';
  return 'general';
}

function makeSpriteEntry(char, position = 'center', active = true) {
  if (!char) return null;
  return {
    id: char.id,
    name: char.name,
    src: char.sprite,
    position,
    active,
  };
}

function resolveScenarioBg(scenario, mode, theme, BACKGROUNDS) {
  const bg = BACKGROUNDS || DEFAULT_BACKGROUNDS;
  const isAdult = mode === 'adult';
  const key = scenario.bgKey || 'cafe';

  if (theme && theme.startsWith('japanese')) {
    if (key === 'travel' || key === 'cafe') return bg.japan?.tokyoCafe || bg.japan?.ramenAlley || bg.youth?.cafe;
    if (key === 'station') return bg.japan?.shibuyaStation || bg.japan?.asakusaDusk || bg.youth?.rooftop;
    if (key === 'lounge' || key === 'terrace') return isAdult ? (bg.japan?.ginzaLounge || bg.adult?.terrace) : (bg.japan?.kyotoShrine || bg.youth?.rooftop);
    if (key === 'night') return isAdult ? (bg.japan?.aoyamaBar || bg.adult?.bar) : (bg.japan?.osakaNight || bg.youth?.night);
  }
  if (theme === 'korean_history') {
    if (key === 'travel' || key === 'rooftop') return bg.history?.gyeongbokgung || bg.events?.gyeongju || bg.youth?.rooftop;
    if (key === 'library') return bg.history?.museum || bg.history?.hanokStudy || bg.youth?.library;
    if (key === 'sunlit' || key === 'morning') return bg.history?.hanokStudy || bg.themes?.sunlitLibrary || bg.youth?.morning;
  }
  if (theme === 'cs_ai' && (key === 'library' || key === 'exam' || key === 'night')) {
    return bg.themes?.techLab || (isAdult ? bg.adult?.office : bg.youth?.library);
  }
  if (theme === 'english_toeic' && (key === 'travel' || key === 'station' || key === 'lounge')) {
    return bg.themes?.airportLounge || (isAdult ? bg.adult?.lounge : bg.youth?.cafe);
  }
  if (theme === 'economics_finance' && (key === 'exam' || key === 'terrace' || key === 'lounge')) {
    return bg.themes?.financeSkyline || bg.themes?.tradingHall || (isAdult ? bg.adult?.office : bg.youth?.library);
  }

  const map = {
    cafe: isAdult ? (bg.adult?.bar || bg.adult?.lounge) : (bg.youth?.cafe || bg.youth?.library),
    rooftop: isAdult ? (bg.adult?.terrace || bg.events?.penthouse) : (bg.youth?.rooftop || bg.events?.gyeongju),
    library: isAdult ? (bg.adult?.library || bg.adult?.office) : (bg.youth?.library || bg.themes?.sunlitLibrary),
    night: isAdult ? (bg.adult?.apartment || bg.events?.alley) : (bg.youth?.night || bg.events?.alley),
    exam: isAdult ? (bg.adult?.office || bg.adult?.lounge) : (bg.youth?.exam || bg.youth?.library),
    lounge: isAdult ? (bg.adult?.lounge || bg.adult?.bar) : (bg.youth?.cafe || bg.youth?.rooftop),
    morning: isAdult ? (bg.adult?.office || bg.adult?.morning) : (bg.youth?.morning || bg.youth?.cafe),
    travel: isAdult ? (bg.events?.gyeongju || bg.themes?.airportLounge) : (bg.events?.amusement || bg.events?.gyeongju),
    station: isAdult ? (bg.japan?.shibuyaStation || bg.adult?.terrace) : (bg.japan?.shibuyaStation || bg.youth?.rooftop),
    terrace: isAdult ? (bg.adult?.terrace || bg.events?.penthouse) : (bg.youth?.rooftop || bg.events?.gyeongju),
    sunlit: bg.themes?.sunlitLibrary || (isAdult ? bg.adult?.lounge : bg.youth?.morning),
  };

  return map[key] || (isAdult ? bg.adult?.lounge : bg.youth?.library) || '';
}

function getThemeStudySetting(theme, mode) {
  const isAdult = mode === 'adult';
  switch (theme) {
    case 'korean_history':
      return {
        prop: '연표 카드와 사료 요약 노트',
        flavorLine: '“사건의 이름만 외우지 말고, 배경이 된 시대 흐름과 왕·인물의 선택을 하나로 이어보자.”',
        nonJpSpot: '사료 원문 옆에 붉은 선으로 인과관계를 엮으니 흩어져 있던 시대 흐름이 단숨에 살아난다.',
      };
    case 'english_toeic':
      return {
        prop: '비즈니스 콜로케이션 노트와 실전 지문',
        flavorLine: '“문장 전체를 다 해석하려 들지 마. 주어·동사 뼈대와 패러프레이징 단서부터 짚어내자.”',
        nonJpSpot: '핵심 전치사와 동의어 패러프레이징 쌍을 나란히 짚어내자 막혔던 지문이 매끄럽게 열렸다.',
      };
    case 'cs_ai':
      return {
        prop: '시스템 아키텍처 화이트보드와 코드 트레이스',
        flavorLine: '“입출력 구조와 시간 복잡도를 먼저 그려두면, 어떤 예외 케이스가 들어와도 흔들리지 않아.”',
        nonJpSpot: '화이트보드 위에 자료 흐름과 상태 전이를 도식으로 그려내자 복잡한 로직이 한눈에 정리됐다.',
      };
    case 'economics_finance':
      return {
        prop: '거시 지표 차트와 밸류에이션 요약 시트',
        flavorLine: '“금리와 환율, 물가는 따로 움직이지 않아. 화살표 인과관계로 연결해서 시장을 읽어야 해.”',
        nonJpSpot: '금리 변화에서 자산 가격으로 이어지는 연쇄 고리를 표로 정리하자 답의 방향이 선명해졌다.',
      };
    default:
      if (String(theme).startsWith('japanese')) {
        return {
          prop: '일본어 문형 카드와 발음 메모',
          flavorLine: '“단어 뜻만 보지 말고 조사와 어미가 만드는 공기감까지 입으로 굴려보자.”',
          nonJpSpot: '일본어 문장을 소리 내어 나란히 따라 읽자 미묘한 어감의 차이가 자연스럽게 몸에 배었다.',
        };
      }
      return {
        prop: isAdult ? '실전 핵심 브리핑 노트' : '핵심 개념 압축 노트',
        flavorLine: '“문제가 길어질수록 출제자가 숨겨둔 핵심 정의 하나로 돌아가는 게 가장 빠른 길이지.”',
        nonJpSpot: '서로의 노트를 맞대고 핵심 키워드를 추려내자 복잡한 문제의 출제 의도가 또렷이 드러났다.',
      };
  }
}

function shortenConceptText(raw, maxLen = 74) {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function buildUniqueOptions(correct, candidates, fallbackPool = []) {
  const seen = new Set();
  const list = [];
  const push = (val) => {
    const s = String(val || '').trim();
    if (!s) return;
    const key = s.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    list.push(s);
  };
  push(correct);
  for (const c of candidates) {
    if (list.length >= 4) break;
    push(c);
  }
  for (const f of fallbackPool) {
    if (list.length >= 4) break;
    push(f);
  }
  return list;
}

function buildConceptQuizzes(pack, scenario, count = 3) {
  const rawConcepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
  const rawQuestions = Array.isArray(pack?.questions) ? pack.questions : [];
  const concepts = rawConcepts.map((c, idx) => ({
    id: c?.id || `c_${idx + 1}`,
    title: c?.title || `핵심 개념 ${idx + 1}`,
    summary: c?.summary || c?.content || '',
    tldr: c?.tldr || '',
    key_point: c?.key_point || c?.keyPoint || (Array.isArray(c?.keywords) ? c.keywords.join(', ') : ''),
    keywords: Array.isArray(c?.keywords) ? c.keywords.map(String).filter(Boolean) : [],
    mnemonic: c?.mnemonic || '',
    pitfall: c?.pitfall || '',
    quick_check: c?.quick_check && typeof c.quick_check === 'object' ? c.quick_check : null,
    quick_check_2: c?.quick_check_2 && typeof c.quick_check_2 === 'object' ? c.quick_check_2 : null,
  }));

  const quizzes = [];
  const usedPrompts = new Set();

  // First: harvest quick_check or construct concept-grounded MCQs directly from pack.concepts
  for (let i = 0; i < concepts.length && quizzes.length < count; i += 1) {
    const c = concepts[i];
    const others = concepts.filter((x) => x.id !== c.id);

    // Strategy A: Concept has quick_check ({ q, a, wrong })
    if (c.quick_check?.q && c.quick_check?.a && c.quick_check?.wrong && quizzes.length === 0) {
      const prompt = `[${c.title}] ${c.quick_check.q}`;
      if (!usedPrompts.has(prompt)) {
        usedPrompts.add(prompt);
        const isOx = ['O', 'X'].includes(String(c.quick_check.a).trim().toUpperCase())
          && ['O', 'X'].includes(String(c.quick_check.wrong).trim().toUpperCase());
        quizzes.push({
          id: `sc_${scenario.id}_q_${quizzes.length + 1}`,
          conceptId: c.id,
          type: isOx ? 'ox' : 'mcq',
          prompt,
          options: isOx ? ['O', 'X'] : [String(c.quick_check.a), String(c.quick_check.wrong)],
          answer: String(c.quick_check.a),
          explanation: c.tldr || shortenConceptText(c.summary, 110) || `「${c.title}」의 핵심 포인트를 다시 확인해 보세요.`,
          difficulty: 1,
        });
        continue;
      }
    }

    // Strategy B: Match summary/tldr/key_point -> Concept Title (requires >= 2 concepts for peer distractors)
    const clue = shortenConceptText(c.tldr || c.summary || c.key_point, 86);
    if (clue && others.length >= 1 && i % 2 === 0) {
      const distractorTitles = others.map((o) => o.title);
      const options = buildUniqueOptions(c.title, distractorTitles);
      if (options.length >= 2) {
        const prompt = `다음 핵심 설명이 가리키는 학습 개념은 무엇일까요?\n“${clue}”`;
        if (!usedPrompts.has(prompt)) {
          usedPrompts.add(prompt);
          quizzes.push({
            id: `sc_${scenario.id}_q_${quizzes.length + 1}`,
            conceptId: c.id,
            type: 'mcq',
            prompt,
            options,
            answer: c.title,
            explanation: c.key_point ? `핵심 포인트: ${c.key_point}` : shortenConceptText(c.summary, 110),
            difficulty: Math.min(3, 1 + quizzes.length),
          });
          continue;
        }
      }
    }

    // Strategy C: Match Concept Title -> Key Point / TLDR / Summary
    const targetDesc = shortenConceptText(c.key_point || c.tldr || c.summary, 74);
    if (targetDesc && others.length >= 1) {
      const distractorDescs = others
        .map((o) => shortenConceptText(o.key_point || o.tldr || o.summary, 74))
        .filter(Boolean);
      const options = buildUniqueOptions(targetDesc, distractorDescs);
      if (options.length >= 2) {
        const prompt = `「${c.title}」의 핵심 요지로 가장 알맞은 것은 무엇일까요?`;
        if (!usedPrompts.has(prompt)) {
          usedPrompts.add(prompt);
          quizzes.push({
            id: `sc_${scenario.id}_q_${quizzes.length + 1}`,
            conceptId: c.id,
            type: 'mcq',
            prompt,
            options,
            answer: targetDesc,
            explanation: shortenConceptText(c.summary || c.tldr || c.key_point, 110),
            difficulty: Math.min(3, 1 + quizzes.length),
          });
          continue;
        }
      }
    }

    // Strategy D: Concept quick_check_2 if available
    if (c.quick_check_2?.q && c.quick_check_2?.a && c.quick_check_2?.wrong) {
      const prompt = `[${c.title}] ${c.quick_check_2.q}`;
      if (!usedPrompts.has(prompt)) {
        usedPrompts.add(prompt);
        quizzes.push({
          id: `sc_${scenario.id}_q_${quizzes.length + 1}`,
          conceptId: c.id,
          type: 'mcq',
          prompt,
          options: [String(c.quick_check_2.a), String(c.quick_check_2.wrong)],
          answer: String(c.quick_check_2.a),
          explanation: shortenConceptText(c.summary || c.tldr, 110),
          difficulty: 2,
        });
      }
    }
  }

  // Supplement from pack.questions (already pack-matched) if fewer than count
  for (let i = 0; i < rawQuestions.length && quizzes.length < count; i += 1) {
    const q = rawQuestions[i];
    const prompt = q?.prompt || q?.question || '';
    const opts = Array.isArray(q?.options) && q.options.length > 0 ? q.options : Array.isArray(q?.choices) ? q.choices : [];
    if (!prompt || opts.length < 2 || !q?.answer || usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);
    quizzes.push({
      id: q.id || `sc_${scenario.id}_pq_${quizzes.length + 1}`,
      conceptId: q.concept_id || concepts[0]?.id || '',
      type: (q.type || 'mcq').toLowerCase(),
      prompt,
      options: opts.map(String),
      answer: String(q.answer),
      explanation: q.explanation || '방금 짚은 개념의 핵심 원리를 다시 확인해 보세요.',
      difficulty: Number(q.difficulty || 2),
    });
  }

  // If pack had only 1 concept and no questions, synthesize a secondary keyword/pitfall check from that single concept
  if (quizzes.length === 0 && concepts.length > 0) {
    const c = concepts[0];
    const answerText = shortenConceptText(c.key_point || c.tldr || c.summary || c.title, 72);
    quizzes.push({
      id: `sc_${scenario.id}_fallback_1`,
      conceptId: c.id,
      type: 'mcq',
      prompt: `「${c.title}」 학습 시 가장 먼저 붙잡아야 할 핵심 포인트는?`,
      options: [answerText, '세부 조건을 무시하고 단순 암기로만 접근한다', '문맥과 무관한 임의의 추측으로 판단한다'],
      answer: answerText,
      explanation: shortenConceptText(c.summary || c.tldr, 110) || `「${c.title}」의 핵심 구조를 정확히 파악해야 합니다.`,
      difficulty: 1,
    });
  }

  // Absolute last resort if pack itself is completely empty
  if (quizzes.length === 0) {
    const packTitle = pack?.title || '오늘의 스터디 팩';
    quizzes.push({
      id: `sc_${scenario.id}_empty_1`,
      type: 'mcq',
      prompt: `「${packTitle}」에서 새로운 개념을 실전에 적용할 때 가장 효과적인 학습 전략은?`,
      options: ['핵심 정의와 인과관계를 자신의 말로 인출해 본다', '정답 번호만 외우고 이유를 확인하지 않는다', '오답을 건너뛰고 확인 없이 넘어간다'],
      answer: '핵심 정의와 인과관계를 자신의 말로 인출해 본다',
      explanation: '능동적 인출(Active Recall)과 핵심 개념 구조화가 실전 정답률을 가장 빠르게 끌어올립니다.',
      difficulty: 1,
    });
  }

  return quizzes.slice(0, count);
}

function buildScenarioPlot({ scenario, mode, theme, useHanboneo, char, rival, bf, voice, concepts, quizzes, playerName, bg }) {
  const isAdult = mode === 'adult';
  const genreMeta = SCENARIO_GENRES.find((g) => g.id === scenario.genre) || SCENARIO_GENRES[0];
  const studySetting = getThemeStudySetting(theme, mode);
  const c0Title = concepts[0]?.title || '핵심 개념';
  const c1Title = concepts[1]?.title || concepts[0]?.title || '심화 원리';
  const bridge0 = voice.format(voice.conceptBridge, { concept: c0Title, player: playerName });
  const bridge1 = voice.format(
    voice.conceptBridges[1] || voice.conceptBridge,
    { concept: c1Title, player: playerName }
  );

  const charCenter = [makeSpriteEntry(char, 'center', true)].filter(Boolean);
  const charDim = [makeSpriteEntry(char, 'center', false)].filter(Boolean);
  const rivalLeftRight = rival
    ? [makeSpriteEntry(char, 'left', false), makeSpriteEntry(rival, 'right', true)].filter(Boolean)
    : charCenter;
  const charFocusWithRival = rival
    ? [makeSpriteEntry(char, 'left', true), makeSpriteEntry(rival, 'right', false)].filter(Boolean)
    : charCenter;
  const bfPair = bf
    ? [makeSpriteEntry(bf, 'right', true), makeSpriteEntry(char, 'left', false)].filter(Boolean)
    : charCenter;

  const line = (text, emotion = 'neutral', extra = {}) => ({
    type: 'line',
    bg,
    speaker: char.name,
    speakerId: char.id,
    emotion,
    sprites: charCenter,
    ...extra,
    text: formatVoiceText(text, { name: playerName }, { concept: c0Title, rival: rival?.name || '' }),
  });

  const narration = (text, emotion = 'neutral', sprites = charDim) => ({
    type: 'line',
    bg,
    speaker: '내레이션',
    emotion,
    sprites,
    text: formatVoiceText(text, { name: playerName }, { concept: c0Title, rival: rival?.name || '' }),
  });

  const quizStep = (qIdx, promptLine) => {
    const q = quizzes[qIdx];
    if (!q) return null;
    return {
      type: 'quiz',
      bg,
      speakerId: char.id,
      charName: char.name,
      char,
      quizPromptLine: formatVoiceText(promptLine, { name: playerName }),
      sprites: charCenter,
      question: q,
      allowFever: true,
      affinityOnPass: 4,
    };
  };

  // Genre-specific dramatic arcs (10-14 lines + narration + 1 choice + 2-3 concept quizzes)
  const genreArcBuilders = {
    romance: () => {
      const openNar =
        scenario.id === 'rom_rainy_umbrella'
          ? isAdult
            ? `비 내리는 도심 저녁. 젖은 코트 자락을 털며 들어선 아늑한 공간에서 ${char.name}이(가) ${studySetting.prop}을 펼친다.`
            : `갑작스러운 소나기를 피해 나란히 들어온 카페 창가. 빗방울이 유리창을 두드리는 가운데 ${char.name}이(가) ${studySetting.prop}을 내민다.`
          : isAdult
            ? `야경이 내려다보이는 조용한 테라스. 서늘한 밤공기 사이로 ${char.name}과(와) 시선이 자연스럽게 얽힌다.`
            : `노을빛이 식어가는 옥상 난간 옆. 바람에 넘어가는 노트 페이지를 ${char.name}이(가) 손으로 꾹 눌러 잡는다.`;

      const choiceHeading = isAdult
        ? `${char.name}의 시선이 평소보다 더 깊게 머문다. 이 순간 당신의 선택은?`
        : `심장 소리가 들릴 것 같은 한 뼘 거리. ${char.name}에게 건넬 말은?`;

      return [
        narration(openNar),
        narration(`${char.name}이(가) ${voice.signatureAction}.`),
        line(voice.morningGreeting, 'happy'),
        line(
          isAdult
            ? `“빗소리 때문에 목소리가 더 가깝게 들리네, {player}. 자, 이 페이지부터 같이 훑어보자.”`
            : `“이상하게 {player} 너랑 단둘이 있으면 긴장되던 마음도 금방 차분해져.”`,
          'blush'
        ),
        line(bridge0, 'neutral'),
        quizStep(0, `“이 순간의 집중력을 보여줘, {player}. 「${c0Title}」 핵심부터 확인해 보자!”`),
        narration(useHanboneo ? `창밖의 빗소리를 배경 삼아 ${char.name}이(가) 자연스럽게 한본어 리액션을 건넨다.` : studySetting.nonJpSpot, 'happy'),
        line(useHanboneo ? voice.hanbonReaction : studySetting.flavorLine, 'happy'),
        {
          type: 'choice',
          bg,
          heading: choiceHeading,
          choices: [
            {
              label: isAdult
                ? `“오늘 밤엔 문제보다 ${char.name} 눈빛에 더 시선이 가는데요.”`
                : `“비 덕분에 ${char.name}이랑 이렇게 오래 붙어 있어서 오히려 좋아.”`,
              tag: '심쿵 직진 · 호감도 +6',
              affinityDelta: { [char.id]: 6 },
              bpmDelta: { [char.id]: 9 },
              fx: 'passion',
              nextSteps: [
                line(
                  isAdult
                    ? `“그렇게 직설적으로 말하면… 나도 이성 유지하기 어려워지는데, {player}.”`
                    : `“갑자기 그런 말 반칙이잖아… 얼굴 붉어진 거 티 나?”`,
                  'blush',
                  { fx: 'passion', sfx: 'heartbeat' }
                ),
              ],
            },
            {
              label: `“좋아, 「${c1Title}」까지 완벽하게 마스터하고 제대로 축하하자!”`,
              tag: '찰떡 호흡 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 6 },
              nextSteps: [
                line(`“역시 {player}답네. 끝까지 같이 완주하면 내가 특별히 상 줄게.”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'serious'),
        quizStep(1, `“두 번째 관문이야. 「${c1Title}」의 핵심을 정확히 짚어봐!”`),
        quizStep(2, `“마지막으로 하나만 더! 우리 호흡이 얼마나 단단한지 증명해 볼까?”`),
        line(voice.nightOpener, 'blush', { sfx: 'heartbeat', fx: 'passion' }),
        narration(`두 사람의 노트 위에 적힌 밑줄 사이로, 오늘 밤만의 따뜻한 여운이 길게 남았다.`),
      ];
    },

    mystery: () => {
      const openNar =
        scenario.id === 'mys_locked_archive'
          ? `자정이 가까운 아카이브 서고. 묵직한 문이 잠긴 책상 위에는 ${studySetting.prop}과 숫자 패드만 남아 있다.`
          : `조명이 어두워진 스터디 공간. 누군가 남겨둔 익명의 쪽지 한 장이 ${char.name}의 책상 위에서 발견된다.`;

      return [
        narration(openNar),
        narration(`${char.name}이(가) 주변을 훑어본 뒤 ${voice.signatureAction}.`),
        line(`“{player}, 침착해. 이 암호를 풀 수 있는 열쇠는 오늘 우리가 함께 본 개념 안에 있어.”`, 'serious'),
        line(
          isAdult
            ? `“누가 이런 장난을 쳤든 상관없어. 내 곁에 붙어 있어, {player}.”`
            : `“무서워할 필요 없어. 단서 하나씩 맞혀보면 금방 문이 열릴 거야.”`,
          'neutral'
        ),
        line(bridge0, 'serious'),
        quizStep(0, `“1차 잠금장치 해제 코드! 「${c0Title}」에서 단서를 찾아내!”`),
        narration(`경쾌한 해제음과 함께 서랍 속 두 번째 단서 카드가 모습을 드러냈다.`, 'neutral'),
        line(useHanboneo ? voice.hanbonReaction : studySetting.nonJpSpot, 'happy'),
        {
          type: 'choice',
          bg,
          heading: `두 갈래의 추리가 동시에 떠올랐다. ${char.name}과(와) 어떤 방향으로 움직일까?`,
          choices: [
            {
              label: `“${char.name}, 내 감각을 믿고 정면 암호부터 바로 뚫어보자!”`,
              tag: '과감한 돌파 · 호감도 +6',
              affinityDelta: { [char.id]: 6 },
              bpmDelta: { [char.id]: 8 },
              fx: 'passion',
              nextSteps: [
                line(`“대담해서 마음에 들어, {player}. 내 등 뒤는 네가 맡아줘.”`, 'blush', { sfx: 'heartbeat' }),
              ],
            },
            {
              label: `“단서의 앞뒤 맥락을 차근차근 대조해서 빈틈을 막자.”`,
              tag: '치밀한 추리 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 5 },
              nextSteps: [
                line(`“정확해. {player}의 그 냉철한 눈빛이 지금 가장 든든해.”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'serious'),
        quizStep(1, `“결정적 알리바이 검증 문제야! 「${c1Title}」로 함정을 깨뜨려!”`),
        quizStep(2, `“마지막 보안 코드! 이것만 통과하면 모든 진실이 밝혀져!”`),
        line(
          isAdult
            ? `“결국 우리 둘이서 완벽하게 해결했네. 오늘 밤 비밀 공범은 {player}, 너 하나뿐이야.”`
            : `“해냈다! 역시 {player}이랑 함께라면 어떤 미스터리도 다 풀 수 있을 것 같아.”`,
          'blush',
          { fx: 'passion' }
        ),
        narration(`잠겨 있던 아카이브의 비밀이 풀리고, 두 사람 사이엔 누구도 끼어들 수 없는 신뢰가 자리 잡았다.`),
      ];
    },

    rival: () => {
      const rName = rival?.name || '라이벌';
      const openNar =
        scenario.id === 'riv_midnight_bet'
          ? `긴장감이 감도는 스터디 홀. 맞은편에 앉은 ${rName}이(가) 차가운 미소를 지으며 즉석 실전 대결을 제안해 왔다.`
          : `라운지 한가운데서 ${rName}이(가) 불쑥 ${playerName}의 옆자리를 노리며 다가오자, 공기가 순식간에 차가워진다.`;

      return [
        narration(openNar, 'serious', rivalLeftRight),
        {
          type: 'line',
          bg,
          speaker: rName,
          speakerId: rival?.id,
          emotion: 'tease',
          sprites: rivalLeftRight,
          text: isAdult
            ? `“{player}, 오늘 밤 내기 하나 할까? 누가 더 완벽한 파트너인지 여기서 증명해 보자고.”`
            : `“{player}, 나랑도 한 번 맞춰보지 그래? 내가 1점 차로 앞서고 있는 거 알지?”`,
        },
        line(`“잠깐, ${rName}. {player}의 파트너는 나야. 얕보지 않는 게 좋을걸.”`, 'serious', {
          sprites: charFocusWithRival,
          sfx: 'heartbeat',
        }),
        narration(`${char.name}이(가) ${voice.signatureAction}.`, 'serious', charCenter),
        line(bridge0, 'serious'),
        quizStep(0, `“기선 제압용 첫 번째 승부! 「${c0Title}」 완벽한 정답으로 꺾어버려!”`),
        narration(`답을 맞히자마자 ${rName}의 미간이 미세하게 찌푸려지며 긴장감이 한층 더 팽팽해진다.`, 'serious', charFocusWithRival),
        line(useHanboneo ? voice.hanbonReaction : studySetting.flavorLine, 'tease'),
        {
          type: 'choice',
          bg,
          heading: `${rName}의 날카로운 시선 앞에서, ${char.name}의 손을 어떻게 잡아줄까?`,
          choices: [
            {
              label: `“승부는 이미 정해졌어. 난 처음부터 끝까지 ${char.name} 편이니까.”`,
              tag: '독점 선언 · 호감도 +6',
              affinityDelta: { [char.id]: 6 },
              bpmDelta: { [char.id]: 10 },
              fx: 'passion',
              nextSteps: [
                line(`“…그 한마디면 충분해, {player}. 이제 1점도 내줄 생각 없어.”`, 'blush', { fx: 'passion', sfx: 'heartbeat' }),
              ],
            },
            {
              label: `“감정 싸움 말고 실력으로 압도하자. 다음 문제 바로 내!”`,
              tag: '정면 승부 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 7 },
              nextSteps: [
                line(`“좋아, 그 냉정한 승부욕이 내가 반한 이유지. 가자, {player}!”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'serious'),
        quizStep(1, `“역전을 허락하지 않는 두 번째 승부! 「${c1Title}」 핵심을 관통해!”`),
        quizStep(2, `“최후의 쐐기를 박을 마지막 문항이야! 보여줘, {player}!”`),
        {
          type: 'line',
          bg,
          speaker: rName,
          speakerId: rival?.id,
          emotion: 'serious',
          sprites: rivalLeftRight,
          text: `“……인정하지. 오늘 두 사람 호흡엔 빈틈이 전혀 없네. 다음엔 내가 반드시 이긴다.”`,
        },
        line(
          isAdult
            ? `“봤지, {player}? 네 옆자린 누구한테도 양보할 생각이 없어. 오늘 밤도 내 거야.”`
            : `“완벽한 승리야, {player}! 우리 콤비가 최고라는 걸 확실히 보여줬네.”`,
          'blush',
          { sprites: charCenter, fx: 'passion' }
        ),
        narration(`팽팽했던 긴장이 사르르 풀리고, 승리감보다 달콤한 여운이 두 사람 사이에 내려앉았다.`),
      ];
    },

    comedy: () => {
      const friendName = bf?.name || char.name;
      const openNar =
        scenario.id === 'com_caffeine_chaos'
          ? `책상 위 빈 커피 잔이 나란히 놓인 늦은 오후. 카페인 과다 충전 상태의 ${char.name}이(가) 눈을 반짝이며 노트를 펼쳐 든다.`
          : `나른한 오후 햇살 아래, 잠깐 졸음을 참던 중 책상 위에 정체불명의 기발한 낙서가 등장해 분위기가 단번에 뒤집어진다.`;

      return [
        narration(openNar, 'happy', bf ? bfPair : charDim),
        ...(bf
          ? [
              {
                type: 'line',
                bg,
                speaker: friendName,
                speakerId: bf.id,
                emotion: 'happy',
                sprites: bfPair,
                text: isAdult
                  ? `“{player}, 두 사람 분위기 너무 진지해서 커피 좀 독하게 타 왔어요! 기분 전환하고 가자고요!”`
                  : `“야 {player}! 방금 나 졸다가 노트에 이상한 거 적은 거 같은데… 모른 척해라 진짜!”`,
              },
            ]
          : []),
        narration(`${char.name}이(가) 웃음을 참으며 ${voice.signatureAction}.`, 'happy', charCenter),
        line(voice.morningGreeting, 'happy'),
        line(`“푸흡… 잠깐만, {player}. 방금 그 엉뚱한 연상법 뭐야? 근데 이상하게 머리에 쏙 박히네?”`, 'happy'),
        line(bridge0, 'tease'),
        quizStep(0, `“웃음기 살짝 거두고 실전 체크! 「${c0Title}」 이번엔 제대로 맞혀보자!”`),
        line(useHanboneo ? voice.hanbonReaction : studySetting.nonJpSpot, 'happy'),
        {
          type: 'choice',
          bg,
          heading: `웃음이 터져 나온 스터디 테이블! ${char.name}에게 어떤 반응을 보일까?`,
          choices: [
            {
              label: `“방금 ${char.name} 웃는 얼굴 보니까 피곤이 한 번에 다 날아갔어!”`,
              tag: '유쾌한 설렘 · 호감도 +6',
              affinityDelta: { [char.id]: 6 },
              bpmDelta: { [char.id]: 8 },
              fx: 'passion',
              nextSteps: [
                line(`“어… 갑자기 진지하게 치고 들어오면 나 심장 멎는다고, {player}!”`, 'blush', { sfx: 'heartbeat' }),
              ],
            },
            {
              label: `“이 엉뚱한 암기법 그대로 「${c1Title}」까지 한 방에 외워버리자!”`,
              tag: '텐션 시너지 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 6 },
              nextSteps: [
                line(`“좋았어! 웃으면서 외우는 게 제일 오래 남는 법이지!”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'happy'),
        quizStep(1, `“유쾌한 텐션 그대로 두 번째 문제! 「${c1Title}」 빠르게 골라봐!”`),
        quizStep(2, `“마지막 보너스 퀴즈까지 깔끔하게 터뜨려 보자!”`),
        line(voice.transitionQuote, 'happy', { fx: 'passion' }),
        narration(`시끌벅적한 웃음소리 덕분에 어렵게만 느껴졌던 개념들마저 유쾌한 추억으로 바뀌었다.`),
      ];
    },

    travel: () => {
      const openNar =
        scenario.id === 'trv_field_mission'
          ? `형형색색 불빛이 반짝이는 거리 한복판. 책상 대신 실제 현장 속에서 ${char.name}과(와) 함께하는 특별 미션이 시작된다.`
          : `노을이 길게 드리워진 역 플랫폼. 막차 출발 안내 방송이 울리기 전, 두 사람에게 15분의 여유가 주어졌다.`;

      return [
        narration(openNar),
        narration(`${char.name}이(가) 주변 풍경을 둘러본 뒤 ${voice.signatureAction}.`),
        line(
          isAdult
            ? `“가끔은 사무실 밖으로 나와 이렇게 호흡하는 것도 좋네, {player}. 현장 감각은 지금부터야.”`
            : `“교실 밖에서 같이 공부하니까 꼭 진짜 여행 온 것 같지 않아, {player}?”`,
          'happy'
        ),
        line(bridge0, 'neutral'),
        quizStep(0, `“현장 실전 미션 1단계! 「${c0Title}」 원리로 눈앞의 상황을 해결해 봐!”`),
        line(voice.morningGreeting, 'happy'),
        narration(useHanboneo ? `거리의 소음 사이로 ${char.name}이(가) 재치 있는 한본어로 엄지를 치켜세운다.` : studySetting.nonJpSpot, 'happy'),
        line(useHanboneo ? voice.hanbonReaction : studySetting.flavorLine, 'happy'),
        {
          type: 'choice',
          bg,
          heading: `저녁 바람이 불어오는 현장 한가운데, ${char.name}이(가) 잠시 걸음을 멈춘다.`,
          choices: [
            {
              label: `“잠깐 손 잡아도 돼? 인파 속에서 떨어지면 안 되니까.”`,
              tag: '로맨틱 동행 · 호감도 +6',
              affinityDelta: { [char.id]: 6 },
              bpmDelta: { [char.id]: 9 },
              fx: 'passion',
              nextSteps: [
                line(`“…핑계 치고는 꽤 로맨틱하네, {player}. 놓지 말고 꼭 잡고 걸어.”`, 'blush', { sfx: 'heartbeat', fx: 'passion' }),
              ],
            },
            {
              label: `“저쪽 안내판에서 본 「${c1Title}」 포인트도 지금 바로 확인하고 가자!”`,
              tag: '현장 마스터 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 6 },
              nextSteps: [
                line(`“집중력 대단한걸? 역시 {player}이랑 다니면 놓치는 게 없어.”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'serious'),
        quizStep(1, `“현장 응용 2단계! 「${c1Title}」 개념을 바로 적용해 볼 차례야!”`),
        quizStep(2, `“돌아가기 전 마지막 체크포인트! 깔끔히 통과하자!”`),
        line(
          isAdult
            ? `“오늘 밤 풍경은 오래 기억에 남을 것 같아, {player}. 다음 여행 땐 시험 걱정 없이 오자.”`
            : `“오늘 현장 학습 최고였어! 다음엔 합격증 들고 진짜 여행 떠나는 거다, 약속!”`,
          'blush',
          { sfx: 'heartbeat' }
        ),
        narration(`노을과 야경이 교차하는 거리 위에서, 학습과 설렘이 하나의 기억으로 엮였다.`),
      ];
    },

    epilogue: () => {
      const openNar =
        scenario.id === 'epi_dday_eve_vow'
          ? `모든 소음이 잦아든 밤. 창밖 불빛 아래에서 ${char.name}이(가) 마지막 최종 점검 노트를 천천히 펼쳐 놓는다.`
          : `찬란한 아침 햇살이 쏟아지는 공간. 길었던 레이스의 끝자락에서 ${char.name}이(가) 가장 환한 미소로 기다리고 있다.`;

      return [
        narration(openNar),
        narration(`${char.name}이(가) 조용히 숨을 고르며 ${voice.signatureAction}.`),
        line(voice.morningGreeting, 'happy'),
        line(
          isAdult
            ? `“여기까지 버텨온 {player}의 시간 전부를 내가 옆에서 지켜봤어. 넌 이미 충분히 증명했어.”`
            : `“처음 만났던 날보다 지금 네 눈빛이 훨씬 단단해졌어, {player}. 정말 멋져.”`,
          'blush'
        ),
        line(bridge0, 'serious'),
        quizStep(0, `“최종 점검 첫 번째 관문! 「${c0Title}」 흔들림 없이 맞혀보자!”`),
        narration(`문제를 풀어낼 때마다 ${char.name}의 긴장했던 어깨가 서서히 풀리며 다정한 미소가 번진다.`, 'blush'),
        line(useHanboneo ? voice.hanbonReaction : studySetting.nonJpSpot, 'happy'),
        {
          type: 'choice',
          bg,
          heading: `모든 준비의 끝자락에서 마주 본 시간. ${char.name}에게 어떤 마음을 전할까?`,
          choices: [
            {
              label: `“${char.name} 덕분에 여기까지 왔어. 끝난 뒤에도 계속 내 옆에 있어 줘.”`,
              tag: '진심 고백 · 호감도 +7',
              affinityDelta: { [char.id]: 7 },
              bpmDelta: { [char.id]: 10 },
              fx: 'passion',
              nextSteps: [
                line(
                  isAdult
                    ? `“당연하지, {player}. 이제부터 시작될 모든 날의 첫 자리도 전부 내 거야.”`
                    : `“응, 절대 안 떨어질 거야. {player}, 앞으로도 계속 나란히 걷자.”`,
                  'blush',
                  { fx: 'passion', sfx: 'heartbeat' }
                ),
              ],
            },
            {
              label: `“마지막까지 방심하지 말자. 남은 개념까지 완벽하게 매듭짓고 웃자!”`,
              tag: '완벽한 피날레 · 호감도 +5',
              affinityDelta: { [char.id]: 5 },
              bpmDelta: { [char.id]: 7 },
              nextSteps: [
                line(`“그래, 그 단단한 태도가 우리가 끝까지 승리할 수 있는 이유야.”`, 'happy'),
              ],
            },
          ],
        },
        line(bridge1, 'serious'),
        quizStep(1, `“파이널 시너지 퀴즈! 「${c1Title}」까지 완벽히 마무리하자!”`),
        quizStep(2, `“마지막 한 문제! 우리 두 사람의 이름을 걸고 정답을 찍어봐!”`),
        line(voice.transitionQuote, 'blush', { fx: 'passion', sfx: 'heartbeat' }),
        narration(`가장 빛나는 성취와 가장 깊은 진심이 같은 페이지 위에 나란히 기록되었다.`),
      ];
    },
  };

  const rawSteps = (genreArcBuilders[scenario.genre] || genreArcBuilders.romance)().filter(Boolean);

  return {
    id: `scenario_${scenario.id}_${char.id}`,
    phase: 'scenario',
    scenarioId: scenario.id,
    genre: scenario.genre,
    title: `${genreMeta.icon} ${scenario.title}`,
    subtitle: scenario.subtitle,
    completeLabel: `${genreMeta.label} 스페셜 완료 · 허브로 돌아가기`,
    bg,
    bgm: isAdult ? 'adult_tension' : 'youth_date',
    ambient: scenario.mood === 'heartfelt' || scenario.genre === 'mystery' ? 'rain' : isAdult ? 'bokeh' : 'petals',
    episodeBanner: {
      kicker: `SPECIAL EPISODE · ${genreMeta.label.toUpperCase()}`,
      title: scenario.title,
      sub: `파트너: ${char.name} · ${scenario.subtitle}`,
    },
    charId: char.id,
    char,
    steps: rawSteps,
    meta: {
      scenarioId: scenario.id,
      genre: scenario.genre,
      mode,
      theme,
      recommendedDay: scenario.recommendedDay,
      charId: char.id,
    },
  };
}

export function buildSpecialScenarioScene(scenarioId, ctx = {}) {
  const scenario = SPECIAL_SCENARIOS.find((s) => s.id === scenarioId) || SPECIAL_SCENARIOS[0];
  const mode = ctx.mode === 'adult' || ctx.profile?.mode === 'adult' || ctx.char?.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const pack = ctx.pack || {};
  const theme = ctx.theme || inferThemeFromPack(pack);
  const isJpTheme = String(theme).startsWith('japanese');
  const useHanboneo = isJpTheme && (ctx.hanboneo !== undefined ? Boolean(ctx.hanboneo) : true);

  const romanceables = getRomanceables(mode, gender);
  const char =
    ctx.char ||
    (ctx.charId ? getCharacterById(ctx.charId) : null) ||
    (ctx.gameState?.selectedCharId ? getCharacterById(ctx.gameState.selectedCharId) : null) ||
    romanceables[0];
  const rivalPool = romanceables.filter((r) => r.id !== char?.id);
  const rival = ctx.rival || rivalPool[0] || null;
  const bf = ctx.bf || getBestFriend(mode, gender);

  const day = Number(ctx.gameState?.day || scenario.recommendedDay || 1);
  const actNum = day <= 3 ? 1 : day <= 7 ? 2 : day <= 11 ? 3 : 4;
  const playerName = ctx.profile?.name || '나';
  const voice = getCharacterVoice(char, actNum, day, { profile: ctx.profile, playerName });

  const concepts = Array.isArray(pack.concepts) ? pack.concepts : [];
  const quizzes = buildConceptQuizzes(pack, scenario, 3);
  const bg = resolveScenarioBg(scenario, mode, theme, ctx.BACKGROUNDS || DEFAULT_BACKGROUNDS);

  return buildScenarioPlot({
    scenario,
    mode,
    theme,
    useHanboneo,
    char,
    rival,
    bf,
    voice,
    concepts,
    quizzes,
    playerName,
    bg,
  });
}
