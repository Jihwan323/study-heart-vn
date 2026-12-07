/**
 * dialogue_engine.js
 * Converts any Study Pack (built-in or user-uploaded PDF/text/DOCX/image)
 * into interactive Korean VN scenes, active recall quizzes, fever CG cut-ins,
 * jealousy interruptions, night chats, D-Day boss exam, and 4 endings.
 */

import {
  BACKGROUNDS,
  getRomanceables,
  getBestFriend,
  getCharacterById,
  getAffinityLevel,
  pickCharLine,
  getCharDramaLine,
  getThemedCharacterMeta,
  formatDialogueText,
} from './characters.js';
import {
  isJapaneseTheme,
  getJapaneseSpeechStyle,
  getJapaneseEpisodePreview,
  getJapaneseMorningScript,
  getJapaneseDateScript,
  getJapaneseNightChat,
  getJapaneseExamSceneData,
  getJapaneseEndingData,
  getJapaneseReviewData,
} from './japanese_story.js';
import {
  getActMetadata,
  getLinearEpisodeMeta,
  getLinearChapterScript,
} from './story_arcs.js';
import { pickMinigameForDay } from './minigames.js';
import { getCharacterVoice } from './character_voices.js';

export function getPackTotalDays(pack) {
  if (pack && Number(pack.total_days) >= 7) {
    return Math.min(21, Math.max(7, Math.round(Number(pack.total_days))));
  }
  const concepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
  const questions = Array.isArray(pack?.questions) ? pack.questions : [];
  let maxDay = 7;
  for (const c of concepts) {
    const d = Number(c?.day || 0);
    if (d > maxDay) maxDay = d;
  }
  for (const q of questions) {
    const d = Number(q?.day || 0);
    if (d > maxDay) maxDay = d;
  }
  return maxDay > 7 ? Math.min(21, maxDay) : 7;
}

export function formatDayCountdown(day = 1, totalDays = 7) {
  const td = Math.max(7, Number(totalDays || 7));
  const d = Math.max(1, Number(day || 1));
  if (d > td) return 'D-DAY';
  return `D-${Math.max(1, td + 1 - d)}`;
}

export function getActInfo(day = 1, totalDays = 14) {
  return getActMetadata(day, totalDays);
}

export function detectPackTheme(pack) {
  const hay = [
    pack?.id,
    pack?.title,
    pack?.subject,
    ...(Array.isArray(pack?.concepts) ? pack.concepts.slice(0, 3).map((c) => `${c.title || ''} ${c.subject || ''}`) : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/japanese_travel|일본\s*여행|여행\s*회화|도톤보리|면세|체크인/.test(hay)) {
    return 'japanese_travel';
  }
  if (/japanese_n3|jlpt\s*n3|\bn3\b/.test(hay)) {
    return 'japanese_n3';
  }
  if (/japanese_n4|jlpt\s*n4|\bn4\b|보통형|사역수동|경어/.test(hay)) {
    return 'japanese_n4';
  }
  if (/japanese_n5|japanese_kana|jlpt\s*n5|\bn5\b|히라가나|가타카나|일본어/.test(hay)) {
    return 'japanese_n5';
  }
  if (/economics_finance|경제.*금융|거시경제|자산운용|기준금리|per.*pbr/.test(hay)) {
    return 'economics_finance';
  }
  if (/korean_history|한국사|고조선|삼국|고려|조선|근현대/.test(hay)) {
    return 'korean_history';
  }
  if (/english_toeic|toeic|토익|실전\s*영어|비즈니스\s*영어|영문법/.test(hay)) {
    return 'english_toeic';
  }
  if (/cs_ai|컴퓨터과학|파이썬|알고리즘|인공지능|\bllm\b|머신러닝/.test(hay)) {
    return 'cs_ai';
  }
  return 'general';
}

export function getEpisodePreview(day = 1, mode = 'youth', pack = null) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const totalDays = pack ? getPackTotalDays(pack) : 14;
  const d = Math.min(totalDays + 1, Math.max(1, Number(day || 1)));
  const theme = detectPackTheme(pack);

  if (isJapaneseTheme(theme)) {
    return getJapaneseEpisodePreview(theme, d, m, BACKGROUNDS, totalDays);
  }

  const linearMeta = getLinearEpisodeMeta(theme, d, m, BACKGROUNDS);
  const code = d > totalDays ? 'D-DAY' : `D-${Math.max(1, totalDays + 1 - d)}`;
  return {
    ...linearMeta,
    code,
    hook:
      d > totalDays
        ? `${totalDays}일 동안 쌓아 올린 모든 개념과 파트너와의 신뢰를 실전에서 증명할 최종 평가 날입니다.`
        : linearMeta.hook,
  };
}

function normalizePack(pack) {
  const concepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
  const questions = Array.isArray(pack?.questions) ? pack.questions : [];
  const totalDays = getPackTotalDays(pack);
  return {
    id: pack?.id || 'pack_default',
    title: pack?.title || '핵심 스터디 팩',
    subject: pack?.subject || '핵심 과목',
    total_days: totalDays,
    concepts: concepts.map((c, idx) => {
      const keywords = Array.isArray(c.keywords) ? c.keywords.map(String) : [];
      return {
        id: c.id || `c_${idx + 1}`,
        day: Number(c.day || 0),
        title: c.title || `핵심 개념 ${idx + 1}`,
        subject: c.subject || '',
        summary: c.summary || c.content || '',
        keywords,
        key_point: c.key_point || c.keyPoint || (keywords.length ? keywords.join(', ') : ''),
        example: c.example || '',
        tldr: typeof c.tldr === 'string' ? c.tldr : '',
        bullets: Array.isArray(c.bullets) ? c.bullets.map(String).filter(Boolean) : [],
        deep_notes: Array.isArray(c.deep_notes) ? c.deep_notes.map(String).filter(Boolean) : [],
        comparison: Array.isArray(c.comparison)
          ? c.comparison.map((row) => (row && typeof row === 'object' ? { ...row } : row)).filter(Boolean)
          : [],
        examples: Array.isArray(c.examples)
          ? c.examples.map((ex) => (ex && typeof ex === 'object' ? { ...ex } : ex)).filter(Boolean)
          : [],
        mnemonic: typeof c.mnemonic === 'string' ? c.mnemonic : '',
        pitfall: typeof c.pitfall === 'string' ? c.pitfall : '',
        quick_check: c.quick_check && typeof c.quick_check === 'object' ? { ...c.quick_check } : null,
        quick_check_2: c.quick_check_2 && typeof c.quick_check_2 === 'object' ? { ...c.quick_check_2 } : null,
        tags: Array.isArray(c.tags) ? c.tags.map((t) => String(t).toLowerCase()) : [],
      };
    }),
    questions: questions.map((q, idx) => {
      const opts = Array.isArray(q.options) && q.options.length > 0
        ? q.options
        : Array.isArray(q.choices)
          ? q.choices
          : [];
      return {
        id: q.id || `q_${idx + 1}`,
        day: Number(q.day || 0),
        concept_id: q.concept_id || '',
        type: (q.type || 'mcq').toLowerCase(),
        prompt: q.prompt || q.question || '',
        options: opts,
        answer: String(q.answer ?? ''),
        accepted_answers: Array.isArray(q.accepted_answers) ? q.accepted_answers.map(String) : [],
        explanation: q.explanation || '핵심 개념을 다시 한 번 확인해 보세요.',
        difficulty: Number(q.difficulty || 1),
        tags: Array.isArray(q.tags) ? q.tags.map((t) => String(t).toLowerCase()) : [],
      };
    }),
  };
}

function pickConceptsForDay(concepts, studiedIds = [], day = 1, count = 2) {
  if (!concepts.length) return [];
  const studiedSet = new Set((studiedIds || []).map(String));
  const targetDay = Number(day || 1);
  const result = [];
  const pushUnique = (c) => {
    if (result.length >= count) return;
    if (!result.some((r) => r.id === c.id)) result.push(c);
  };

  // 1. Target day unseen -> 2. Target day seen -> 3. Any unseen sorted by day -> 4. Fallback
  for (const c of concepts) {
    if (c.day === targetDay && !studiedSet.has(String(c.id))) pushUnique(c);
  }
  for (const c of concepts) {
    if (c.day === targetDay) pushUnique(c);
  }
  const remainingUnseen = concepts
    .filter((c) => !studiedSet.has(String(c.id)))
    .sort((a, b) => (a.day || 99) - (b.day || 99));
  for (const c of remainingUnseen) {
    pushUnique(c);
  }
  let offset = (targetDay - 1) * count;
  while (result.length < Math.min(count, concepts.length)) {
    pushUnique(concepts[offset % concepts.length]);
    offset += 1;
    if (offset > concepts.length * 3) break;
  }
  return result;
}

function pickQuestionsForSession(questions, answeredIds = [], day = 1, count = 3, preferHard = false, preferredTags = []) {
  if (!questions.length) return [];
  const targetDay = Number(day || 1);
  const hasDays = questions.some((q) => q.day > 0);
  const tagSet = new Set((preferredTags || []).map((t) => String(t).toLowerCase()));
  const answeredSet = new Set((answeredIds || []).map(String));
  const pool = [...questions];

  const dayScore = (q) => {
    if (!hasDays || !q.day) return 0;
    if (q.day === targetDay) return 2;
    if (q.day > 0 && q.day < targetDay) return 1;
    return 0;
  };

  pool.sort((a, b) => {
    const dDiff = dayScore(b) - dayScore(a);
    if (dDiff !== 0) return dDiff;
    const aMatch = tagSet.size > 0 && (a.tags || []).some((t) => tagSet.has(t)) ? 1 : 0;
    const bMatch = tagSet.size > 0 && (b.tags || []).some((t) => tagSet.has(t)) ? 1 : 0;
    if (bMatch !== aMatch) return bMatch - aMatch;
    if (preferHard) return (b.difficulty || 1) - (a.difficulty || 1);
    return 0;
  });

  const unseen = pool.filter((q) => !answeredSet.has(String(q.id)));
  const chosen = [];
  for (const q of unseen) {
    if (chosen.length >= count) break;
    chosen.push(q);
  }
  for (const q of pool) {
    if (chosen.length >= Math.min(count, pool.length)) break;
    if (!chosen.some((x) => x.id === q.id)) chosen.push(q);
  }
  return chosen;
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

function getMorningBg(mode, theme = 'general') {
  if (theme === 'economics_finance') {
    return BACKGROUNDS.themes?.tradingHall || BACKGROUNDS.themes?.financeSkyline || (mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.morning);
  }
  if (theme === 'english_toeic') {
    return BACKGROUNDS.themes?.airportLounge || (mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.morning);
  }
  if (theme === 'cs_ai') {
    return BACKGROUNDS.themes?.techLab || (mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.morning);
  }
  if (theme === 'korean_history') {
    return BACKGROUNDS.history?.hanokStudy || (mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.morning);
  }
  return mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.morning;
}

function getExamBg(mode) {
  return mode === 'adult' ? BACKGROUNDS.adult.lounge : BACKGROUNDS.youth.exam;
}

/**
 * 1. Morning Concept Study Scene (오전 개념 수업)
 */
export function buildMorningScene(ctx = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const pack = normalizePack(ctx.pack);
  const totalDays = pack.total_days || getPackTotalDays(pack);
  const day = Math.min(totalDays, Math.max(1, Number(gameState.day || 1)));

  const romanceables = getRomanceables(mode, gender);
  const bf = getBestFriend(mode, gender);
  const featured =
    (gameState.selectedCharId && getCharacterById(gameState.selectedCharId)) ||
    romanceables[0];

  const dayConceptCount = pack.concepts.filter((c) => c.day === day).length;
  const conceptPickCount = dayConceptCount >= 3 ? 3 : 2;
  const warmupPickCount = dayConceptCount >= 4 ? 3 : dayConceptCount >= 2 ? 2 : 1;
  const concepts = pickConceptsForDay(pack.concepts, gameState.studiedConceptIds || [], day, conceptPickCount);
  const warmupQs = pickQuestionsForSession(pack.questions, gameState.answeredQuestionIds || [], day, warmupPickCount);

  const theme = detectPackTheme(pack);
  const bg = getMorningBg(mode, theme);
  const steps = [];
  const dLabel = day === totalDays ? 'D-1' : `D-${Math.max(1, totalDays + 1 - day)}`;
  const act = getActMetadata(day, totalDays);
  const introSprites = [makeSpriteEntry(bf, 'left', false), makeSpriteEntry(featured, 'right', false)].filter(Boolean);

  const firstConceptTitle = concepts[0]?.title || pack.title;
  const pName = formatDialogueText('{name}', ctx.profile);
  const jpMorning = isJapaneseTheme(theme)
    ? getJapaneseMorningScript({ theme, day, totalDays, mode, bf, featured, firstConceptTitle, playerName: pName })
    : null;
  const linearChapter = !jpMorning
    ? getLinearChapterScript({
        theme,
        day,
        totalDays,
        mode,
        char: featured,
        rival: romanceables.find((r) => r.id !== featured?.id) || romanceables[1],
        bf,
        profile: ctx.profile,
        ep: getEpisodePreview(day, mode, pack),
        firstConceptTitle,
        morningBg: bg,
        BACKGROUNDS,
      })
    : null;
  const featuredMeta = getThemedCharacterMeta(featured, theme, { profile: ctx.profile });

  if (jpMorning) {
    steps.push({
      type: 'line',
      bg,
      speaker: '내레이션',
      emotion: 'neutral',
      sprites: introSprites,
      text: jpMorning.narration,
    });
    if (bf) {
      steps.push({
        type: 'line',
        bg,
        speaker: bf.name,
        speakerId: bf.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(bf, 'left', true), makeSpriteEntry(featured, 'right', false)].filter(Boolean),
        text: jpMorning.bfLine,
      });
    }
    if (featured) {
      steps.push({
        type: 'line',
        bg,
        speaker: featured.name,
        speakerId: featured.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(bf, 'left', false), makeSpriteEntry(featured, 'right', true)].filter(Boolean),
        text: jpMorning.partnerLine,
      });
    }
  } else if (linearChapter?.morningOpening?.length) {
    for (const lineStep of linearChapter.morningOpening) {
      steps.push(lineStep);
    }
  }

  concepts.forEach((concept, idx) => {
    const bridge = linearChapter?.conceptBridges?.[idx - 1];
    if (idx > 0 && bridge) {
      steps.push({
        type: 'line',
        bg,
        speaker: bridge.speaker || featured?.name || '파트너',
        speakerId: bridge.speakerId || featured?.id,
        emotion: bridge.emotion || 'happy',
        sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
        text: bridge.text,
      });
    } else if (idx > 0 && jpMorning) {
      steps.push({
        type: 'line',
        bg,
        speaker: featured?.name || bf?.name || '파트너',
        speakerId: featured?.id || bf?.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
        text:
          idx === 1
            ? `“좋아, 첫 번째 개념 잡았지? 바로 연결되는 「${concept.title}」도 4단계로 완벽히 뜯어보자!”`
            : `“마지막 오전 핵심 「${concept.title}」! 여기까지 챙기면 오늘 에피소드는 완전 우리 거야.”`,
      });
    }

    const themedNote =
      theme !== 'general' && idx === 1 && featuredMeta.studyEncourage
        ? featuredMeta.studyEncourage
        : idx === 0
          ? `첫 번째 핵심 개념 「${concept.title}」 — 원리·비교·예문·함정 4단계로 완벽히 정리하자.`
          : idx === 2
            ? `세 번째 핵심 개념 「${concept.title}」 — 오후 에피소드까지 이어질 결정적 퍼즐이야.`
            : `두 번째 핵심 개념 「${concept.title}」 — 실전 문제에 바로 쓰이는 포인트야.`;
    steps.push({
      type: 'concept',
      bg,
      speaker: featured ? featured.name : bf?.name || '개념 노트',
      speakerId: featured?.id || bf?.id,
      emotion: 'neutral',
      sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
      concept,
      text: jpMorning
        ? (jpMorning.conceptLines[idx] || (idx === 2 ? `세 번째 핵심 개념 「${concept.title}」 — 오늘 실전 회화까지 이어질 핵심이야.` : jpMorning.conceptLines[0]))
        : themedNote,
    });
  });

  warmupQs.forEach((q, qIdx) => {
    steps.push({
      type: 'line',
      bg,
      speaker: featured ? featured.name : '선생님',
      speakerId: featured?.id,
      emotion: 'tease',
      sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
      text:
        qIdx === 0
          ? (jpMorning
              ? jpMorning.warmupIntro
              : mode === 'adult'
                ? '“읽기만 하면 기억에 안 남지. 방금 본 개념 3종, 확인 문제로 바로 검증해 보자.”'
                : '“방금 배운 개념들이 머릿속에 자리 잡았는지, 워밍업 퀴즈로 가볍게 체크해 볼까?”')
          : qIdx === 1
            ? '“두 번째 확인 문제! 방금 비교표로 짚어둔 구분 포인트를 떠올려 봐.”'
            : '“오전 마지막 체크! 실전 함정까지 완벽히 피할 수 있는지 보여줘.”',
    });
    steps.push({
      type: 'quiz',
      bg,
      speakerId: featured?.id,
      charName: featured?.name,
      quizPromptLine: jpMorning
        ? jpMorning.warmupPrompt
        : mode === 'adult'
          ? '“방금 짚은 핵심 포인트야. 망설이지 말고 바로 답해 봐.”'
          : '“방금 본 개념 기억나지? 확인 퀴즈 정답을 골라보자!”',
      sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
      question: q,
      allowFever: false,
      affinityOnPass: 3,
    });
  });

  const ep = getEpisodePreview(day, mode, pack);
  steps.push({
    type: 'line',
    bg,
    speaker: featured ? featured.name : bf?.name || '내레이션',
    speakerId: featured?.id || bf?.id,
    emotion: 'tease',
    fx: 'passion',
    sprites: [makeSpriteEntry(featured || bf, 'center', true)].filter(Boolean),
    text: jpMorning
      ? `${jpMorning.wrapupLine} (이어지는 챕터: ${ep.epNum} 「${ep.title}」)`
      : mode === 'adult'
        ? `“오전 개념 정리는 완벽해. 이제 「${ep.title}」 무대로 바로 이동하자.”`
        : `“오전 심화 수업 완료! 다음은 「${ep.title}」 1:1 메인 스토리야. 바로 이어서 출발하자!”`,
  });

  return {
    id: `morning_d${day}`,
    phase: 'morning',
    title: `${dLabel} 오전 심화 · ${ep.epNum}`,
    ambient: mode === 'adult' ? 'bokeh' : 'petals',
    episodeBanner: {
      kicker: jpMorning ? jpMorning.bannerKicker : `${dLabel} · ${act.actTitle}`,
      title: jpMorning ? jpMorning.bannerTitle : `오전 심화 개념 수업`,
      sub: `다음 챕터: ${ep.epNum} ${ep.title}`,
    },
    bgm: mode === 'adult' ? 'adult_lounge' : 'youth_morning',
    bg,
    charId: featured?.id || null,
    steps,
    meta: { day, totalDays, featuredCharId: featured?.id || null },
  };
}

function createMinigameStep({ theme, day, mode, char, epBg }) {
  const kind = pickMinigameForDay(day);
  const han = getJapaneseSpeechStyle() === 'hanboneo';
  const charSprite = [makeSpriteEntry(char, 'center', true)];

  let introLine = '“잠깐 머리 식히면서 둘만의 미니게임 타임 어때?”';
  let passLine = '“역시 우리 호흡이 딱 맞네! 심장도 덩달아 뛰잖아.”';
  let failLine = '“괜찮아, 방금 웃는 얼굴만 봐도 충분히 기분 좋아졌어.”';

  if (isJapaneseTheme(theme)) {
    if (han) {
      introLine =
        kind === 'memory'
          ? '“촛토 맛테(ちょっと 待って)! 방금 본 단어 카드 짝맞추기 미니게임 한 판 하고 가자~”'
          : kind === 'speed_catch'
            ? '“타임어택(タイムアタック)! 20초 안에 일본어 단어 캐치, 마지데(まじで) 스고이하게 뽑아봐!”'
            : kind === 'ox_blitz'
              ? '“번개 서바이벌! 15초 O/X 일본어 퀴즈 6연속, 마지데(まじで) 스고이하게 뚫어봐!”'
              : '“내 심박이랑 리듬 맞춰볼래? 도키도키(どきどき) 하트존 탭 미니게임 스타트!”';
      passLine = '“스고이!(すごい！) 역시 내 파트너! 호감도도 텐션도 완전 떡상각이네~”';
      failLine = '“돈마이!(ドンマイ！) 아까웠지만 재미있었잖아? 다이죠부(だいじょうぶ), 다음 퀴즈로 만회하자!”';
    } else {
      introLine =
        kind === 'ox_blitz'
          ? '“15초 번개 O/X 서바이벌! 오늘 배운 일본어 감각으로 빠르게 O/X를 골라보자!”'
          : '“잠깐 리프레시! 오늘 배운 일본어 감각으로 미니게임 한 판 겨뤄볼래?”';
      passLine = '“「すごい！(대단해!)」 완벽한 호흡이었어! 이 기세로 남은 문제도 풀자.”';
      failLine = '“「だいじょうぶ(괜찮아)。」 다음엔 꼭 기록 경신하자!”';
    }
  } else if (theme === 'korean_history') {
    introLine = '“잠시 쉬어가는 한국사 보너스 미니게임! 핵심 키워드 호흡을 맞춰보자.”';
    passLine = '“역사 감각에 순발력까지 완벽하네! 오늘 컨디션 최고다.”';
    failLine = '“아쉽지만 좋은 워밍업이었어! 다시 본론으로 집중해 보자.”';
  } else if (theme === 'english_toeic') {
    introLine = '“잠깐 머리 식히며 TOEIC 핵심 표현 미니게임 한 판 겨뤄볼까? Let’s go!”';
    passLine = '“Spot on! 영어 감각이랑 순발력 둘 다 완벽한걸?”';
    failLine = '“Good try! 아쉽지만 감각은 충분히 올라왔어. 다음 문제로 만회하자!”';
  } else if (theme === 'cs_ai') {
    introLine = '“잠깐 디버깅 브레이크! CS·AI 핵심 키워드 미니게임으로 뇌를 깨워볼래?”';
    passLine = '“O(1) 급 반응속도인데?! 완벽한 페어 프로그래밍 호흡이야!”';
    failLine = '“버그 하나쯤은 금방 패치하면 돼. 다시 집중해서 가보자!”';
  } else if (theme === 'economics_finance') {
    introLine = '“잠깐 마켓 브레이크! 금리·환율·투자 감각을 깨우는 금융 미니게임 한 판 어때?”';
    passLine = '“알파(Alpha) 수익률 급 반응속도인데?! 시장 흐름을 완벽히 읽었어!”';
    failLine = '“일시적 변동성일 뿐이야! 금방 리밸런싱해서 다음 라운드로 만회하자!”';
  } else if (mode === 'adult') {
    introLine =
      kind === 'heartbeat'
        ? '“잠깐… 내 심박수에 네 타이밍을 맞춰볼래? 눈을 떼지 마.”'
        : '“긴장 풀 겸 가벼운 내기 하나 할까? 이기면 내 보너스를 줄게.”';
    passLine = '“대단하네… 정말 심장을 파고드는 감각이야.”';
    failLine = '“아쉽네. 대신 다음 밤에 복수할 기회는 얼마든지 줄게.”';
  }

  return {
    type: 'minigame',
    bg: epBg,
    kind,
    theme,
    day,
    speakerId: char.id,
    charName: char.name,
    sprites: charSprite,
    introLine,
    passLine,
    failLine,
  };
}

function buildThemedDateSteps({ theme, day, totalDays = 14, mode, char, highestRival, bf, ep, epBg, quizList, concepts = [], playerName, ctx, pushQuiz, outSteps }) {
  const steps = outSteps || [];
  const charSprite = [makeSpriteEntry(char, 'center', true)];
  const charDim = [makeSpriteEntry(char, 'center', false)];

  if (isJapaneseTheme(theme)) {
    const jpArc = getJapaneseDateScript({ theme, day, totalDays, mode, char, rival: highestRival, bf, profile: ctx.profile, playerName });
    if (!jpArc) return steps;
    steps.push({ type: 'line', bg: epBg, speaker: '내레이션', emotion: 'neutral', sprites: charDim, text: jpArc.openNar });
    steps.push({ type: 'line', bg: epBg, speaker: char.name, speakerId: char.id, emotion: 'happy', sprites: charSprite, text: jpArc.openLine });
    if (jpArc.rivalLine && highestRival) {
      steps.push({
        type: 'line',
        bg: epBg,
        speaker: highestRival.name,
        speakerId: highestRival.id,
        emotion: 'tease',
        sprites: [makeSpriteEntry(char, 'left', false), makeSpriteEntry(highestRival, 'right', true)],
        text: `“${jpArc.rivalLine}”`.replaceAll('““', '“').replaceAll('””', '”'),
      });
      steps.push({
        type: 'line',
        bg: epBg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'serious',
        sprites: [makeSpriteEntry(char, 'left', true), makeSpriteEntry(highestRival, 'right', false)],
        text: `“${jpArc.rivalRespond}”`.replaceAll('““', '“').replaceAll('””', '”'),
      });
    } else if (jpArc.sceneBeat) {
      steps.push({ type: 'line', bg: epBg, speaker: '내레이션', emotion: 'neutral', sprites: charDim, text: jpArc.sceneBeat });
    }
    if (concepts.length > 0) {
      steps.push({
        type: 'concept',
        bg: epBg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'neutral',
        sprites: charSprite,
        concept: concepts[0],
        text: `현장에서 꼭 짚어야 할 4번째 핵심 포인트 「${concepts[0].title}」! 바로 확인해 보자.`,
      });
    }
    pushQuiz(0, jpArc.q0);
    // Strictly 1 meaningful emotional choice per episode (zero choice clutter)
    steps.push({
      type: 'choice',
      bg: epBg,
      heading: jpArc.c1Heading,
      choices: [
        {
          label: jpArc.c1A,
          tag: '심쿵 모먼트 · 호감도 +5',
          affinityDelta: { [char.id]: 5 },
          bpmDelta: { [char.id]: 8 },
          fx: 'passion',
          nextSteps: [{ type: 'line', bg: epBg, speaker: char.name, speakerId: char.id, emotion: 'blush', fx: 'passion', sfx: 'heartbeat', sprites: charSprite, text: `“${jpArc.c1AResp}”`.replaceAll('““', '“').replaceAll('””', '”') }],
        },
        {
          label: jpArc.c1B,
          tag: '학습 시너지 · 호감도 +4',
          affinityDelta: { [char.id]: 4 },
          bpmDelta: { [char.id]: 6 },
          nextSteps: [{ type: 'line', bg: epBg, speaker: char.name, speakerId: char.id, emotion: 'tease', sprites: charSprite, text: `“${jpArc.c1BResp}”`.replaceAll('““', '“').replaceAll('””', '”') }],
        },
      ],
    });
    if (jpArc.jpSpotlight) {
      steps.push({
        type: 'line',
        bg: epBg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'blush',
        sfx: 'heartbeat',
        sprites: charSprite,
        text: jpArc.jpSpotlight,
      });
    }
    steps.push(createMinigameStep({ theme, day, mode, char, epBg }));
    pushQuiz(1, jpArc.q1);
    if (quizList[2]) pushQuiz(2, null);
    // Smooth linear emotional payoff (converted from 2nd choice to rich linear storytelling)
    if (jpArc.c2Heading) {
      steps.push({ type: 'line', bg: epBg, speaker: '내레이션', emotion: 'blush', sprites: charDim, text: jpArc.c2Heading });
    }
    if (jpArc.c2AResp) {
      steps.push({ type: 'line', bg: epBg, speaker: char.name, speakerId: char.id, emotion: 'blush', sprites: charSprite, text: `“${jpArc.c2AResp}”`.replaceAll('““', '“').replaceAll('””', '”') });
    }
    if (quizList[3]) pushQuiz(3, null);
    if (quizList[4]) pushQuiz(4, null);
    if (jpArc.closeLine) {
      steps.push({ type: 'line', bg: epBg, speaker: char.name, speakerId: char.id, emotion: 'happy', sprites: charSprite, text: jpArc.closeLine });
    }
    return steps;
  }

  // Serialized 14-day Linear Act I-IV story arc for korean_history, english_toeic, cs_ai, economics_finance, and general
  const linear = getLinearChapterScript({
    theme,
    day,
    totalDays,
    mode,
    char,
    rival: highestRival,
    bf,
    profile: ctx.profile,
    ep,
    BACKGROUNDS,
  });

  for (const s of linear.openingLines) steps.push(s);
  if (concepts.length > 0) {
    steps.push({
      type: 'concept',
      bg: epBg,
      speaker: char.name,
      speakerId: char.id,
      emotion: 'neutral',
      sprites: charSprite,
      concept: concepts[0],
      text: `본격 돌파 직전, 오늘의 4번째 핵심 개념 「${concepts[0].title}」을(를) 현장에서 완벽히 다지자.`,
    });
  }
  pushQuiz(0, linear.quizPrompts[0]);
  for (const s of linear.midTwistLines) steps.push(s);
  pushQuiz(1, linear.quizPrompts[1]);
  // Single meaningful emotional choice (at most 1 choice per episode)
  steps.push({
    type: 'choice',
    bg: epBg,
    heading: linear.singleChoice.heading,
    choices: linear.singleChoice.choices,
  });
  if (quizList[2]) pushQuiz(2, linear.quizPrompts[2]);
  steps.push(createMinigameStep({ theme, day, mode, char, epBg }));
  if (quizList[3]) pushQuiz(3, linear.quizPrompts[3]);
  if (quizList[4]) pushQuiz(4, linear.quizPrompts[4]);
  for (const s of linear.climaxLines) steps.push(s);
  return steps;
}

/**
 * 2. Afternoon / Midnight 1:1 Date Episode Scene (테마별 맞춤형 + K-드라마 에피소드)
 */
export function buildDateScene(charIdOrCtx, maybeCtx) {
  let charId = charIdOrCtx;
  let ctx = maybeCtx;
  if (typeof charIdOrCtx === 'object' && charIdOrCtx !== null) {
    ctx = charIdOrCtx;
    charId = maybeCtx || ctx.charId || ctx.gameState?.selectedCharId;
  }
  ctx = ctx || {};
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const pack = normalizePack(ctx.pack);
  const totalDays = pack.total_days || getPackTotalDays(pack);
  const day = Math.min(totalDays, Math.max(1, Number(gameState.day || 1)));
  const theme = detectPackTheme(pack);

  const romanceables = getRomanceables(mode, gender);
  const char = getCharacterById(charId) || romanceables[0];
  const bf = getBestFriend(mode, gender);
  const rivalPool = romanceables.filter((r) => r.id !== char.id);
  const highestRival =
    [...rivalPool].sort((a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0))[0] ||
    rivalPool[0];
  const aff = Number(gameState.affinities?.[char.id] || 0);
  const lv = getAffinityLevel(aff);

  const ep = getEpisodePreview(day, mode, pack);
  const epBg = ep.bg || char.defaultBg || (mode === 'adult' ? BACKGROUNDS.adult.bar : BACKGROUNDS.youth.library);
  const dLabel = day === totalDays ? 'D-1' : `D-${Math.max(1, totalDays + 1 - day)}`;
  const quizList = pickQuestionsForSession(pack.questions, gameState.answeredQuestionIds || [], day, 5, false, ep.tags);
  const hasUnseenToday = pack.concepts.some(
    (c) => c.day === day && !(gameState.studiedConceptIds || []).map(String).includes(String(c.id))
  );
  const concepts = pickConceptsForDay(pack.concepts, gameState.studiedConceptIds || [], hasUnseenToday ? day : Math.min(totalDays, day + 1), 1);
  const playerName = ctx.profile?.name || '나';

  const steps = [];
  const themedQuizPrompts = {
    japanese_n5: {
      1: ['“히라가나 읽기와 발음 규칙 문제야. 입으로 먼저 따라 읽으며 답을 골라봐!”', '“작은 っ(촉음)이나 장음 규칙도 놓치지 마!”', '“기초 50음도 퀴즈, 자신 있게 체크해!”', '“오늘 배운 히라가나 복습 확인!”'],
      2: ['“가타카나 단어와 첫 인사 표현 문제야! 정확히 읽어보자.”', '“シ/ツ·ソ/ン 함정을 피해서 골라봐!”', '“일본 카페 주문 실전 확인!”', '“오늘 익힌 인사와 외래어 복습!”'],
      3: ['“지시어(これ/この)와 시각 예외 문제야!”', '“요일과 시간 명사(昨日·今日·明日)를 맞혀봐!”', '“3일차 핵심 문형 체크!”', '“이것만 맞히면 3일차 완주!”'],
      4: ['“조사 は·を·の 핵심 용법을 맞혀봐!”', '“장소/수단 조사 に vs で 구별 문제!”', '“라이벌 앞에서 완벽한 정답을!”', '“조사 파트 최종 확인!”'],
      5: ['“い형용사 활용과 いい→よくない 예외 문제!”', '“な형용사 명사 수식 규칙을 골라봐!”', '“감정·묘사 형용사 실전 체크!”', '“5일차 형용사 마무리 퀴즈!”'],
      6: ['“동사 1·2·3그룹 ます형과 います/あります 구별!”', '“て형 음편(行く→行って)과 N5 필수 문형 문제야!”', '“허가(~てもいいですか) & 희망(~たいです) 체크!”', '“6일차 동사 마스터 확인!”'],
      7: ['“N5 필수 한자와 부정 부사(あまり) 문제야!”', '“여행 회화와 이유 조사 から 실전 문제!”', '“D-Day 직전 최종 N5 모의 점검!”', '“마지막 보너스 N5 퀴즈!”'],
    },
    japanese_n4: {
      1: ['“보통형 4시제와 명사 접속(だ) 문제야!”', '“인용 「~と思う」와 명사 수식절 주어(が) 체크!”', '“1일차 보통형 핵심 확인!”', '“보통형 전환 실전 점검!”'],
      2: ['“가능형(書ける·こられる)과 조사 が 문제야!”', '“의지형(お단+う)과 계획 표현 「~つもり」 체크!”', '“2일차 가능·의지 복습!”', '“실전 유학 회화 퀴즈!”'],
      3: ['“조건 4대장(と·ば·たら·なら) 뉘앙스 구별!”', '“양보/아쉬움 「~のに」와 조언 「~ないほうがいい」!”', '“조건문 함정 회피 퀴즈!”', '“3일차 최종 확인!”'],
      4: ['“수수 동사(あげる·くれる·もらう) 방향 판별!”', '“은혜 표현(~てくれる)과 정중 부탁 「~ていただけませんか」!”', '“4일차 질투 소동 정리 퀴즈!”', '“수수·경어 감각 체크!”'],
      5: ['“직접 수동과 간접 피해 수동(雨に降られる)!”', '“사역형(させる)과 허락 구하기 「~させていただけませんか」!”', '“사역수동 「させられる」 구분 문제!”', '“5일차 핵심 정리!”'],
      6: ['“양태(어간+そうだ) vs 전문(보통형+そうだ) 구별!”', '“사전 준비 「~ておく」와 완료/후회 「~てしまう」!”', '“추측 「~かもしれない」와 변화 「~ようになる」 체크!”', '“6일차 최종 점검!”'],
      7: ['“존경어(召し上がる) vs 겸양어(参る·拝見する) 정면 승부!”', '“목표 「~ように」 vs 이유 「~ために」, 방금 「~たばかり」!”', '“D-Day 전야 N4 총정리 문제!”', '“마지막 N4 마스터 점검!”'],
    },
    japanese_n3: {
      1: ['“N3 피동·사역·사역수동 뉘앙스 구분 문제야!”', '“정중 사역 「~ていただく」와 수동 주체 체크!”', '“1일차 N3 태 전환 확인!”', '“피동·사역 실전 점검!”'],
      2: ['“확신 「~はずだ」 vs 귀결 「~わけだ」 구별!”', '“부분 부정 「~わけではない」와 「~に違いない」 체크!”', '“2일차 추론 문형 복습!”', '“논리 추론 퀴즈!”'],
      3: ['“역접 「~ものの / ~わりに / ~くせに」 뉘앙스!”', '“격식 역접 「~にもかかわらず」 접속 체크!”', '“3일차 양보·역접 함정 피하기!”', '“역접 문형 마무리!”'],
      4: ['“N3 비즈니스 경어와 수수 「~てくださる/いただく」!”', '“이중 경어 오류 판별 문제!”', '“라이벌을 꺾을 경어 한 방!”', '“4일차 경어 총정리!”'],
      5: ['“시점 이동 「~ていく」 vs 「~てくる」 구별!”', '“진행·추세 「~つつある / ~一方だ」 체크!”', '“5일차 변화 표현 퀴즈!”', '“시점·진행 마무리!”'],
      6: ['“N3 부사 호응(せっかく·まるで·けっして)!”', '“N3 빈출 한자 음독·훈독 어휘 문제!”', '“헷갈리는 부사 실전 체크!”', '“6일차 한자·어휘 확인!”'],
      7: ['“N3 장문 독해 접속사와 지시어 추론!”', '“필자의 주장 「~ではないだろうか」 찾기!”', '“D-Day 전야 N3 최종 모의!”', '“마지막 N3 종합 점검!”'],
    },
    japanese_travel: {
      1: ['“공항 입국 심사 목적 답변과 교통패스 표현!”', '“Suica 충전과 신칸센·특급열차 질문 체크!”', '“1일차 공항·이동 실전 확인!”', '“첫날 여행 회화 보너스!”'],
      2: ['“호텔 체크인 인사와 짐 보관 「預かってもらえますか」!”', '“어메니티·조식·체크아웃 시간 질문 체크!”', '“2일차 호텔 프런트 회화 확인!”', '“체크인 마무리 퀴즈!”'],
      3: ['“식당 인원수(名)와 추천 메뉴 주문 표현!”', '“알레르기 재료 제외와 계산 「お会計」 체크!”', '“3일차 라멘·맛집 주문 퀴즈!”', '“미식 회화 최종 확인!”'],
      4: ['“면세(免税) 조건과 사이즈·색상 문의 표현!”', '“시착(試着) 요청과 카드 일시불 결제 체크!”', '“라이벌을 꺾을 쇼핑 일본어 한 방!”', '“4일차 면세 쇼핑 마무리!”'],
      5: ['“길 묻기와 전철 환승(乗り換え) 질문!”', '“사진 부탁 「撮っていただけますか」와 예약 확인!”', '“5일차 교토 길 찾기·예약 퀴즈!”', '“여행 동선 회화 확인!”'],
      6: ['“편의점 봉투·데우기 질문과 약국 증상 말하기!”', '“분실물 신고와 긴급 도움 요청 표현 체크!”', '“6일차 돌발 상황 대처 퀴즈!”', '“위기 대응 회화 마무리!”'],
      7: ['“현지인 스몰토크 리액션과 일본 여행 에티켓!”', '“귀국 공항 면세 수속과 인사 표현 체크!”', '“D-Day 전야 여행 회화 최종 점검!”', '“마지막 일본 여행 보너스 퀴즈!”'],
    },
    economics_finance: {
      1: ['“기준금리·실질금리(피셔 방정식) 핵심 문제!”', '“CPI vs 근원물가·PCE 인플레이션 구분!”', '“1일차 금리·물가 메커니즘 확인!”', '“거시 기초 보너스 퀴즈!”'],
      2: ['“원/달러 환율 상승·하락이 수출입에 미치는 영향!”', '“경상수지와 무역수지 구성 항목 체크!”', '“2일차 외환·국제수지 확인!”', '“환율 시사 실전 퀴즈!”'],
      3: ['“주식 가치평가 PER·PBR·ROE 공식 비교!”', '“채권 금리 vs 가격 역관계 및 듀레이션 문제!”', '“3일차 밸류에이션·채권 확인!”', '“투자 지표 마무리 퀴즈!”'],
      4: ['“명목 vs 실질 GDP 및 경기순환 국면 판별!”', '“한국은행 통화정책 수단 vs 정부 재정정책!”', '“라이벌을 꺾을 매크로 논리 한 방!”', '“4일차 정책 조합 확인!”'],
      5: ['“72의 법칙 복리 계산과 ETF·인덱스 특징!”', '“체계적 위험 vs 비체계적 위험 & 샤프지수!”', '“5일차 포트폴리오 이론 체크!”', '“자산운용 마무리 퀴즈!”'],
      6: ['“글로벌 공급망 재편과 보호무역 관세 영향!”', '“AI 반도체 사이클과 ESG·탄소국경세(CBAM)!”', '“6일차 글로벌 시사 확인!”', '“산업·무역 이슈 퀴즈!”'],
      7: ['“고용지표·PMI 50 기준선과 장단기 금리차 역전!”', '“경제지표 선행·동행·후행 종합 해석!”', '“D-Day 전야 매크로 최종 점검!”', '“마지막 경제·금융 파이널 퀴즈!”'],
    },
    english_toeic: {
      1: ['“주어·동사 수일치와 8품사 자리 판별 문제야!”', '“가산·불가산 명사와 대명사 격 체크!”', '“1일차 문장 뼈대 확인!”', '“Part 5 품사 기본기 점검!”'],
      2: ['“현재완료(have p.p.) vs 과거 시제 구분!”', '“능동태·수동태 및 자동사 함정 체크!”', '“2일차 동사 시제·태 퀴즈!”', '“시간 단서 부사 실전!”'],
      3: ['“전치사(명사구) vs 접속사(S+V) 구별 문제!”', '“although vs despite 및 상관접속사 짝꿍!”', '“3일차 연결어 함정 돌파!”', '“전치사·접속사 최종!”'],
      4: ['“관계대명사 vs 관계부사 완전/불완전 절 판별!”', '“현재분사(-ing) vs 과거분사(-ed) & 준동사!”', '“라이벌을 꺾을 문법 한 방!”', '“4일차 관계사·준동사 확인!”'],
      5: ['“가정법 시제 짝꿍과 If 생략 도치 구문!”', '“비교급 강조 부사와 부정어 도치 체크!”', '“5일차 고득점 문법 퀴즈!”', '“가정법·비교 마무리!”'],
      6: ['“비즈니스 핵심 동사·명사 콜로케이션!”', '“혼동 어휘 및 Part 6 문맥 연결어 체크!”', '“6일차 실전 어휘 점검!”', '“필수 숙어 최종 확인!”'],
      7: ['“Part 7 패러프레이징 동의어 추론!”', '“복수 지문 교차 근거 찾기 문제!”', '“D-Day 전야 토익 최종 점검!”', '“마지막 실전 보너스 퀴즈!”'],
    },
    cs_ai: {
      1: ['“빅오(Big-O) 시간 복잡도와 해시 테이블 원리!”', '“스택·큐·힙 자료구조 비교 문제야!”', '“1일차 자료구조 핵심 확인!”', '“파이썬 객체·복잡도 체크!”'],
      2: ['“이진 탐색과 그래프 BFS/DFS 구분 문제!”', '“정렬 알고리즘과 동적 계획법(DP) 체크!”', '“2일차 알고리즘 최적화!”', '“탐색·DP 실전 점검!”'],
      3: ['“프로세스 vs 스레드 및 데드락 4조건!”', '“TCP 3-Way Handshake와 HTTP 상태 코드!”', '“3일차 OS·네트워크 방어!”', '“REST·보안 기초 확인!”'],
      4: ['“트랜잭션 ACID와 B-Tree 인덱스 원리!”', '“SQL JOIN 및 쿼리 실행 순서 문제!”', '“경쟁 팀을 꺾을 DB 한 방!”', '“4일차 데이터베이스 확인!”'],
      5: ['“경사 하강법, 손실함수, 역전파 핵심!”', '“과적합 방지 정규화와 F1-Score 평가지표!”', '“5일차 ML/DL 원리 체크!”', '“딥러닝 모델 튜닝 퀴즈!”'],
      6: ['“트랜스포머 Self-Attention(Q·K·V) 원리!”', '“RAG vs Fine-tuning(LoRA) & Temperature!”', '“6일차 LLM 아키텍처 확인!”', '“생성형 AI 파이프라인!”'],
      7: ['“캐시 전략(Cache-Aside)과 로드 밸런싱!”', '“AI 안전성(Prompt Injection) & Eval 지표!”', '“D-Day 전야 CS·AI 총정리!”', '“마지막 프로덕션 최종 점검!”'],
    },
    korean_history: {
      1: ['“선사 시대 도구와 유적 구분 단서야!”', '“고조선 8조법과 철기 여러 나라 퀴즈!”', '“박물관 야간 암호 해독!”', '“1일차 고대 입문 확인!”'],
      2: ['“삼국 전성기 왕과 불국사·천마총 단서야!”', '“통일신라와 발해 ‘해동성국’ 쟁점 체크!”', '“경주 현장 추리 문제!”', '“2일차 남북국 마무리!”'],
      3: ['“고려 태조·광종·성종의 정책 문제야!”', '“거란·여진·몽골 항쟁과 무신정권 체크!”', '“고려 개경 아카이브 퀴즈!”', '“공민왕 반원 자주 개혁 확인!”'],
      4: ['“조선 전기 태종·세종·성종 업적 비교!”', '“사림 세력 성장과 붕당 정치 문제야!”', '“라이벌을 꺾을 조선사 결정적 한 수!”', '“4일차 조선 전기 마무리!”'],
      5: ['“임진왜란·병자호란 극복과 조세 개편!”', '“영·정조 탕평과 실학자 저서 구별 문제!”', '“실학자 비밀 서재 해독!”', '“조선 후기 최종 확인!”'],
      6: ['“강화도 조약부터 동학·대한제국 흐름!”', '“3·1 운동과 대한민국 임시정부·독립투쟁!”', '“1919 비밀 통신문 해독!”', '“근대사 마무리 퀴즈!”'],
      7: ['“대한민국 정부 수립과 4·19·5·18·6월 항쟁!”', '“경제 성장과 남북 통일 정책 연표 체크!”', '“D-Day 전야 최종 모의 문제!”', '“한국사 전범위 마지막 점검!”'],
    },
  };

  const episodeQuizPrompts = {
    1: [
      '“비상 보안 도어록이 잠겼어! 암호를 풀어야 골목을 빠져나갈 수 있어!”',
      '“추격자 따돌릴 마지막 방화벽이야! 집중해서 답을 골라!”',
      '“안전지대 도착 전 마지막 확인! 이 문제까지 돌파하자!”',
      '“숨 고르기 전에 딱 하나만 더! 우리 호흡을 증명해 보자!”',
    ],
    2: [
      '“현장 아카이브 1차 잠금장치야! 핵심 개념 단서를 맞혀봐!”',
      '“비밀 자료 금고 2차 암호! 지금 바로 해제해야 해!”',
      '“의심의 알리바이를 깨뜨릴 결정적 한 수야!”',
      '“오늘 밤 탐사를 마무리할 마지막 단서, 놓치지 마!”',
    ],
    3: [
      '“야간 대관람차 게이트! 핵심 퀴즈를 맞혀야 열려!”',
      '“높이 올라갈수록 선명해지는 야경! 이 문제도 깔끔하게 돌파해!”',
      '“정전 비상 복구 콘솔! 정확한 답을 입력해줘!”',
      '“오늘 밤 데이트를 장식할 마지막 보너스 관문!”',
    ],
    4: [
      '“라이벌 측이 들이민 억지 논리! 핵심 개념으로 박살 내!”',
      '“숨겨진 함정을 폭로할 결정적 반격 문제야!”',
      '“모두가 지켜보고 있어! 완벽한 정답으로 기선을 제압하자!”',
      '“최후의 쐐기를 박을 마지막 질문, 보여줘!”',
    ],
    5: [
      '“오해를 풀 첫 번째 알리바이 증명 문제야!”',
      '“잠긴 서재 너머 진실! 이 핵심 개념을 맞혀야 문이 열려!”',
      '“의심이 신뢰로 바뀌는 순간이야. 망설이지 말고 답해!”',
      '“진실에 다가가기 위한 마지막 퍼즐 조각이야!”',
    ],
    6: [
      '“1차 보안 암호! 정확하게 풀어야 위기를 돌파할 수 있어!”',
      '“2차 해제 코드! 흔들리지 말고 침착하게 선택해!”',
      '“탈출 경로를 확보할 최후의 핵심 문제야!”',
      '“무사 귀환을 확정 짓는 마지막 돌파 문제!”',
    ],
    7: [
      '“결전 전야의 첫 번째 내기! D-Day 전 반드시 정복해야 할 문제야!”',
      '“숨결이 흔들리면 안 되지. 이 고난도 쟁점, 내 눈을 보며 맞혀봐!”',
      '“마지막 밤의 승부처야! 완벽한 실력으로 날 납득시켜 봐.”',
      '“D-Day 직전 최종 보너스! 끝까지 집중해!”',
    ],
  };

  // Helper to push a quiz woven into drama
  function pushQuiz(qIdx, reasonSpeak, allowFever = true, bgOverride = epBg) {
    const q = quizList[qIdx];
    if (!q) return;
    const prompts = themedQuizPrompts[theme]?.[day] || episodeQuizPrompts[day] || episodeQuizPrompts[1];
    const promptLine = prompts[qIdx % prompts.length];
    if (reasonSpeak) {
      steps.push({
        type: 'line',
        bg: bgOverride,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'serious',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: reasonSpeak,
      });
    }
    steps.push({
      type: 'quiz',
      bg: bgOverride,
      speakerId: char.id,
      charName: char.name,
      char,
      quizPromptLine: promptLine,
      sprites: [makeSpriteEntry(char, 'center', true)],
      question: q,
      allowFever,
      affinityOnPass: 4,
    });
  }

  // ROUTE STORY BY PACK THEME (unified linear 14-day Act I-IV flow; <= 1 choice per episode)
  buildThemedDateSteps({
    theme,
    day,
    totalDays,
    mode,
    char,
    highestRival,
    bf,
    ep,
    epBg,
    quizList,
    concepts,
    playerName,
    ctx,
    pushQuiz,
    outSteps: steps,
  });
  // Soft dramatic rival tension line (no extra choice clutter in linear mode)
  const jealousRivals = romanceables
    .filter((r) => r.id !== char.id && (gameState.affinities?.[r.id] || 0) >= 20)
    .sort((a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0));

  if (jealousRivals.length > 0) {
    const rival = jealousRivals[0];
    const jLine =
      (rival.jealousyLines && rival.jealousyLines.length > 0
        ? rival.jealousyLines[day % rival.jealousyLines.length]
        : mode === 'adult'
          ? `“{name}, 아까 {rival}의 공간에 있더군. 내 소유욕을 시험하려는 건가?”`
          : `“잠깐, {name}. 아까 {rival}이랑 붙어 있더라? 내가 눈치 못 챌 줄 알았어?”`
      )
        .replaceAll('{name}', playerName)
        .replaceAll('{rival}', char.name);

    steps.push({
      type: 'line',
      bg: epBg,
      speaker: rival.name,
      speakerId: rival.id,
      emotion: 'serious',
      sfx: 'heartbeat',
      sprites: [makeSpriteEntry(char, 'left', false), makeSpriteEntry(rival, 'right', true)],
      text: jLine,
    });
    steps.push({
      type: 'line',
      bg: epBg,
      speaker: char.name,
      speakerId: char.id,
      emotion: 'blush',
      sprites: [makeSpriteEntry(char, 'center', true)],
      text:
        mode === 'adult'
          ? `“${rival.name}, 신경 쓰지 마. 오늘 밤 ${playerName}의 파트너는 분명히 나니까.”`
          : `“${rival.name}, 미안하지만 오늘 ${playerName}랑 함께 완주하기로 이미 약속했어!”`,
    });
  }

  const charMeta = getThemedCharacterMeta(char, theme, { profile: ctx.profile });

  // Romantic closing line
  steps.push({
    type: 'line',
    bg: epBg,
    speaker: char.name,
    speakerId: char.id,
    emotion: 'blush',
    fx: 'passion',
    sfx: 'heartbeat',
    sprites: [makeSpriteEntry(char, 'center', true)],
    text:
      theme !== 'general' && charMeta.farewell
        ? charMeta.farewell
        : pickCharLine(char, aff, 'farewell', day, { profile: ctx.profile }),
  });

  const ambientMap = {
    1: 'rain',
    2: 'petals',
    3: 'bokeh',
    4: 'bokeh',
    5: 'rain',
    6: 'rain',
    7: mode === 'adult' ? 'rain' : 'petals',
  };

  // Soften harsh flash strobes and keep sprites smoothly mounted across every step
  const cleanSteps = steps.map((st) => {
    const next = { ...st };
    if (typeof next.fx === 'string' && next.fx.includes('flash')) {
      next.fx = next.fx.replace(/\bflash\b/g, '').trim() || undefined;
    }
    if (Array.isArray(next.sprites) && next.sprites.length === 0) {
      next.sprites = [makeSpriteEntry(char, 'center', false)];
    }
    return next;
  });

  return {
    id: `date_${char.id}_d${day}`,
    phase: 'date',
    title: `${ep.epNum} · ${ep.title}`,
    ambient: ambientMap[((day - 1) % 7) + 1] || 'bokeh',
    episodeBanner: {
      kicker: `${dLabel} · ${ep.epNum} · ${ep.settingTag}`,
      title: ep.title,
      sub: `파트너: ${char.name} (${charMeta.roleSubtitle || char.title})`,
    },
    bgm: mode === 'adult' ? 'adult_tension' : 'youth_date',
    bg: epBg,
    charId: char.id,
    char,
    steps: cleanSteps,
    meta: { day, totalDays, charId: char.id, epNum: ep.epNum, theme },
  };
}

/**
 * 3. Night Messenger Script Builder (심야 톡 & 오답 비밀 복습)
 */
export function buildNightChat(charId, ctx = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const romanceables = getRomanceables(mode, gender);

  // Pick explicit charId, else last selected, else highest affinity
  let char = charId ? getCharacterById(charId) : null;
  if (!char && gameState.selectedCharId) {
    char = getCharacterById(gameState.selectedCharId);
  }
  if (!char) {
    const sorted = [...romanceables].sort(
      (a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0)
    );
    char = sorted[0] || romanceables[0];
  }

  const nc = char.nightChat || {};
  const profile = ctx.profile || {};
  const fmt = (s) => formatDialogueText(s, profile);

  // Find unresolved SRS mistake (prefer mistakes from the active pack)
  const pack = normalizePack(ctx.pack);
  const theme = detectPackTheme(pack);
  const allUnresolved = Array.isArray(ctx.srsMistakes)
    ? ctx.srsMistakes.filter((m) => !m.resolved)
    : [];
  const packMistakes = pack?.id
    ? allUnresolved.filter((m) => !m.pack_id || String(m.pack_id) === String(pack.id))
    : allUnresolved;
  const mistakes = packMistakes.length > 0 ? packMistakes : (pack?.id ? [] : allUnresolved);
  const targetMistake = mistakes[0] || null;

  let remediationQuestion = null;
  let remediationMistakeId = null;

  if (targetMistake) {
    remediationMistakeId = targetMistake.id;
    const rawQ = targetMistake.question || targetMistake;
    remediationQuestion = {
      id: rawQ.id || targetMistake.question_id || 'srs_q',
      type: (rawQ.type || 'mcq').toLowerCase(),
      prompt: rawQ.prompt || targetMistake.prompt || '',
      options: Array.isArray(rawQ.options) ? rawQ.options : [],
      answer: String(rawQ.answer ?? ''),
      explanation: rawQ.explanation || '오답 노트에서 다시 한 번 개념을 확인하세요.',
    };
  } else if (pack.questions.length > 0) {
    const day = Number(gameState.day || 1);
    remediationQuestion = pack.questions[(day * 3) % pack.questions.length];
  }

  const totalDays = pack.total_days || getPackTotalDays(pack);
  const day = Math.min(totalDays, Math.max(1, Number(gameState.day || 1)));
  const todayEp = getEpisodePreview(day, mode, pack);
  const nextEp = getEpisodePreview(Math.min(totalDays + 1, day + 1), mode, pack);

  if (isJapaneseTheme(theme)) {
    const jpChat = getJapaneseNightChat({
      theme,
      day,
      totalDays,
      mode,
      char,
      todayEp,
      nextEp,
      playerName: fmt('{name}'),
    });
    return {
      char,
      mode,
      opener: jpChat.opener,
      replyChoices: jpChat.replyChoices,
      mistakeIntro: jpChat.mistakeIntro,
      remediationMistakeId,
      remediationQuestion,
      mistakePass: jpChat.mistakePass,
      mistakeFail: jpChat.mistakeFail,
      cliffhanger: jpChat.cliffhanger,
    };
  }

  const replyChoices =
    mode === 'adult'
      ? [
          {
            label: '“방금까지 네 목소리가 귓가에서 안 떠나던 참이야.”',
            replyText: '방금까지 네 목소리가 귓가에서 안 떠나던 참이야.',
            partnerReaction: fmt(nc.followups?.[0] || '오늘 가까이 있었을 때 정말 아찔했어.'),
            affinityBonus: 4,
            bpmBonus: 6,
          },
          {
            label: '“복습 중이었어. 내일 밤에도 네가 책임져 줄 거지?”',
            replyText: '복습 중이었어. 내일 밤에도 네가 책임져 줄 거지?',
            partnerReaction: fmt(nc.followups?.[1] || '당연하지. 내일 밤엔 더 깊이 알려줄게.'),
            affinityBonus: 3,
            bpmBonus: 4,
          },
        ]
      : [
          {
            label: '“나도 방금 네 생각하면서 노트 다시 보던 중이었어!”',
            replyText: '나도 방금 네 생각하면서 노트 다시 보던 중이었어!',
            partnerReaction: fmt(nc.followups?.[0] || '진짜? 나도 오늘 너랑 공부해서 엄청 설렜어.'),
            affinityBonus: 4,
            bpmBonus: 5,
          },
          {
            label: '“안 자고 뭐해! 내일도 같이 열공하자!”',
            replyText: '안 자고 뭐해! 내일도 같이 열공하자!',
            partnerReaction: fmt(nc.followups?.[1] || '좋아! 내일도 내 옆자리 꼭 맡아둬!'),
            affinityBonus: 3,
            bpmBonus: 3,
          },
        ];

  const actNum = Math.min(4, Math.max(1, Math.ceil((day * 4) / totalDays)));
  const voice = getCharacterVoice(char, actNum, day, { profile: ctx.profile, playerName: fmt('{name}') });
  const baseOpener = fmt(nc.opener || voice?.nightOpener || '아직 안 자고 복습 중이야?');
  const themeChatExtras = {
    english_toeic: {
      opener:
        mode === 'adult'
          ? `오늘 「${todayEp.epNum} ${todayEp.title}」 브리핑 여운이 남아서 톡했어. 자기 전에 영어 감각 잃지 않게 딱 한 문장만 더 맞혀볼래?`
          : `Hey! 오늘 「${todayEp.epNum} ${todayEp.title}」 같이 공부해서 너무 좋았어! 자기 전에 영단어 하나만 더 체크하자!`,
      mistakeIntro: '자기 전에 TOEIC·실전 영어 핵심 문항 딱 하나만 가볍게 확인하고 자자!',
      mistakePass: 'Spot on! 영어 문맥 파악이 갈수록 날카로워지네. Good night!',
      mistakeFail: '아쉽지만 좋은 체크였어! 내일 공항 라운지 만나자마자 같이 다시 짚어보자.',
    },
    cs_ai: {
      opener:
        mode === 'adult'
          ? `오늘 「${todayEp.epNum} ${todayEp.title}」 아키텍처 논의가 계속 맴도네. 자기 전에 핵심 개념 하나만 머릿속에 커밋하고 자자.`
          : `오늘 「${todayEp.epNum} ${todayEp.title}」 페어 코딩 진짜 재밌었어! 자기 전에 CS 퀴즈 하나만 풀고 자자!`,
      mistakeIntro: '자기 전에 오늘 헷갈렸던 CS·AI 버그 포인트 딱 하나만 패치하고 자자!',
      mistakePass: 'Clean commit! 복잡도도 원리도 완벽히 뚫었네. 푹 쉬어!',
      mistakeFail: '사소한 오타였을 뿐이야! 내일 랩실 모이자마자 같이 디버깅하자.',
    },
    economics_finance: {
      opener:
        mode === 'adult'
          ? `오늘 「${todayEp.epNum} ${todayEp.title}」 매크로 브리핑 여운이 아직 남네. 자기 전에 시장 지표 하나만 체크하고 자자.`
          : `오늘 「${todayEp.epNum} ${todayEp.title}」 경제 스터디 완전 알찼어! 자기 전에 핵심 개념 하나만 더 확인하자!`,
      mistakeIntro: '자기 전에 오늘 헷갈렸던 경제·금융 포인트 딱 하나만 리밸런싱하고 자자!',
      mistakePass: '완벽한 어닝 서프라이즈야! 지표 해석 감각이 확실히 올랐네. 잘 자!',
      mistakeFail: '단기 노이즈일 뿐이야! 내일 개장 전에 나랑 같이 다시 짚어보자.',
    },
  };
  const themedNight = themeChatExtras[theme];
  const epRefOpener = themedNight
    ? themedNight.opener
    : `오늘 「${todayEp.epNum} ${todayEp.title}」 겪고 나니까 심장이 안 진정돼서… ${baseOpener}`;
  const baseCliff = fmt(nc.cliffhangers?.[0] || '내일 만나면 꼭 해주고 싶은 말이 있어.');
  const episodeTease =
    day < totalDays
      ? ` (내일 예고: ${nextEp.epNum} 「${nextEp.title}」)`
      : ' (내일 드디어 D-DAY 최종 결전의 날!)';

  return {
    char,
    mode,
    opener: epRefOpener,
    replyChoices,
    mistakeIntro: themedNight
      ? themedNight.mistakeIntro
      : targetMistake
        ? fmt(nc.mistakeIntro || '오늘 틀렸던 그 문제, 자기 전에 딱 하나만 복습하고 자자!')
        : mode === 'adult'
          ? '자기 전에 감각 잃지 않게 딱 한 문제만 비밀 테스트 해볼까?'
          : '오늘 배운 내용 안 까먹게, 자기 전에 보너스 퀴즈 하나만 맞히고 자자!',
    remediationMistakeId,
    remediationQuestion,
    mistakePass: themedNight ? themedNight.mistakePass : fmt(nc.mistakePass || '정답! 역시 한 번 짚어주면 완벽하게 해내네.'),
    mistakeFail: themedNight ? themedNight.mistakeFail : fmt(nc.mistakeFail || '아깝다! 내가 적어둔 해설 딱 한 번만 읽고 자자.'),
    cliffhanger: `${baseCliff}${episodeTease}`,
  };
}

/**
 * 4. D-Day Final Boss Exam Scene (D-Day 최종 실전 시험)
 */
export function buildFinalExamScene(ctx = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const pack = normalizePack(ctx.pack);
  const totalDays = pack.total_days || getPackTotalDays(pack);

  const romanceables = getRomanceables(mode, gender);
  const preferred = gameState.selectedCharId ? getCharacterById(gameState.selectedCharId) : null;
  const sorted = [...romanceables].sort(
    (a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0)
  );
  const topChar = preferred || sorted[0] || romanceables[0];
  const bf = getBestFriend(mode, gender);

  const examCount = totalDays >= 14 ? 10 : 6;
  const examQs = pickQuestionsForSession(pack.questions, [], totalDays + 1, examCount, true);
  const theme = detectPackTheme(pack);
  const bg =
    theme === 'economics_finance'
      ? (BACKGROUNDS.themes?.tradingHall || BACKGROUNDS.themes?.financeSkyline || getExamBg(mode))
      : theme === 'english_toeic'
        ? (BACKGROUNDS.themes?.airportLounge || getExamBg(mode))
        : theme === 'cs_ai'
          ? (BACKGROUNDS.themes?.techLab || getExamBg(mode))
          : getExamBg(mode);
  const jpExam = isJapaneseTheme(theme)
    ? getJapaneseExamSceneData({ theme, totalDays, mode, char: topChar, bf, playerName: formatDialogueText('{name}', ctx.profile) })
    : null;
  const themeExamExtras = {
    english_toeic: {
      title: '실전 영어 · TOEIC D-DAY 최종 평가',
      introNar:
        mode === 'adult'
          ? `[D-DAY · 글로벌 TOEIC 최종 평가] 인천공항 라운지 VIP Evaluation 룸. ${totalDays}일간 갈고닦은 실전 영어 감각을 증명할 시간이다.`
          : `[D-DAY · 영어·TOEIC 파이널] ${totalDays}일 동안 쌓아온 영문법·어휘·독해 실력을 쏟아부을 결전의 아침이 밝았다!`,
      promptPrefix: '「TOEIC 실전」',
    },
    cs_ai: {
      title: 'CS · AI D-DAY 최종 데모데이 평가',
      introNar:
        mode === 'adult'
          ? `[D-DAY · AI·CS 시니어 평가전] ${totalDays}일 밤의 코드 리뷰와 아키텍처 특훈을 지나, 마침내 프로덕션 최종 검증의 순간이 왔다.`
          : `[D-DAY · CS·AI 해커톤 결선] 자료구조부터 LLM까지 ${totalDays}일의 질주! 마지막 기술 평가를 통과할 순간이다.`,
      promptPrefix: '「CS·AI 최종」',
    },
    economics_finance: {
      title: '경제 · 금융 · 시사 D-DAY 최종 평가',
      introNar:
        mode === 'adult'
          ? `[D-DAY · 여의도 매크로·자산운용 최종 평가] ${totalDays}일간의 시장 분석과 밸류에이션 특훈을 지나, 트레이딩 홀 최종 검증의 종이 울렸다.`
          : `[D-DAY · 경제·금융 파이널] 금리·환율부터 글로벌 시사까지 ${totalDays}일의 여정! 최종 애널리스트 평가가 시작된다.`,
      promptPrefix: '「경제·금융」',
    },
  };
  const themedExam = themeExamExtras[theme];
  const steps = [];

  steps.push({
    type: 'line',
    bg,
    speaker: '내레이션',
    emotion: 'serious',
    sprites: [makeSpriteEntry(bf, 'left', false), makeSpriteEntry(topChar, 'right', false)].filter(Boolean),
    text: jpExam
      ? jpExam.introNar
      : themedExam
        ? themedExam.introNar
        : mode === 'adult'
          ? `[D-DAY · 최종 평가전] ${totalDays}일간의 치열한 밤을 지나 마침내 결전의 순간. 고요한 라운지 안, 심장 박동이 선명하게 울린다.`
          : `[D-DAY · 결전의 날] 지난 ${totalDays}일 동안 쌓아온 모든 노력을 증명할 시간! 시험장 문 앞에서 깊은 숨을 들이마셨다.`,
  });

  if (bf) {
    steps.push({
      type: 'line',
      bg,
      speaker: bf.name,
      speakerId: bf.id,
      emotion: 'happy',
      sprites: [makeSpriteEntry(bf, 'left', true), makeSpriteEntry(topChar, 'right', false)].filter(Boolean),
      text: jpExam
        ? jpExam.bfLine
        : mode === 'adult'
          ? `“여기까지 온 것만으로도 대단해, ${formatDialogueText('{name}', ctx.profile)}. 흔들리지 말고 판을 쓸어버려!”`
          : `“${formatDialogueText('{name}', ctx.profile)}! 우리가 얼마나 열심히 했는데! 떨지 말고 다 맞히고 와!”`,
    });
  }

  if (topChar) {
    steps.push({
      type: 'line',
      bg,
      speaker: topChar.name,
      speakerId: topChar.id,
      emotion: 'blush',
      sfx: 'heartbeat',
      sprites: [makeSpriteEntry(bf, 'left', false), makeSpriteEntry(topChar, 'right', true)].filter(Boolean),
      text: jpExam
        ? jpExam.partnerLine
        : mode === 'adult'
          ? `“시험 끝나고 내가 준비한 밤을 원한다면… 오늘 단 한 점의 오차도 용납하지 마. 난 너만 믿어.”`
          : `“시험 끝나고 바로 기다리고 있을게. 네가 웃으면서 나올 수 있게 응원할게, ${formatDialogueText('{name}', ctx.profile)}.”`,
    });
  }

  examQs.forEach((q, idx) => {
    steps.push({
      type: 'quiz',
      bg,
      speakerId: topChar?.id,
      charName: topChar?.name || '최종 시험',
      char: topChar,
      quizPromptLine: jpExam
        ? `${jpExam.examPromptPrefix} ${idx + 1}문항 — 침착하게 일본어 포인트를 떠올려 봐!`
        : themedExam
          ? `${themedExam.promptPrefix} ${idx + 1}문항 — 지금까지 익힌 핵심 포인트를 정확히 짚어봐!`
          : mode === 'adult'
            ? `“D-DAY 실전 ${idx + 1}문항. 단 한 점의 망설임도 없이 정답을 꿰뚫어 봐.”`
            : `“최종 결전 ${idx + 1}번 문제야! 지금까지의 노력을 믿고 차분히 풀자!”`,
      sprites: [makeSpriteEntry(topChar, 'center', true)].filter(Boolean),
      question: q,
      allowFever: true,
      isExamQuestion: true,
      examIndex: idx + 1,
      examTotal: examQs.length,
      affinityOnPass: 2,
    });
  });

  steps.push({
    type: 'line',
    bg,
    speaker: '내레이션',
    emotion: 'serious',
    sprites: [],
    text: jpExam ? jpExam.outroNar : `시험 종료를 알리는 종이 울리고, 마침내 ${totalDays}일간의 모든 결과와 운명의 답안이 공개된다….`,
  });

  return {
    id: 'final_exam_dday',
    phase: 'exam',
    title: jpExam ? jpExam.title : themedExam ? themedExam.title : 'D-DAY 최종 결전 시험',
    bgm: 'exam',
    bg,
    charId: topChar?.id || null,
    char: topChar,
    steps,
    meta: { day: totalDays + 1, totalDays, isBossExam: true, examTotal: examQs.length },
  };
}

/**
 * Resolve Ending Tier based on exam accuracy + affinity distribution
 */
export function evaluateEnding(ctx = {}, examResult = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const romanceables = getRomanceables(mode, gender);

  const affinities = { ...(gameState.affinities || {}) };
  if (examResult.affinityDelta) {
    for (const [k, v] of Object.entries(examResult.affinityDelta)) {
      affinities[k] = (affinities[k] || 0) + v;
    }
  }

  const sorted = [...romanceables].sort((a, b) => (affinities[b.id] || 0) - (affinities[a.id] || 0));
  const topChar = sorted[0] || romanceables[0];
  const secondChar = sorted[1] || romanceables[1];
  const topAff = affinities[topChar?.id] || 0;
  const secondAff = affinities[secondChar?.id] || 0;

  const qTotal = examResult.questionsTotal ?? gameState.totalAnswered ?? 0;
  const qCorrect = examResult.questionsCorrect ?? gameState.correctCount ?? 0;
  const passRatio = qTotal > 0 ? qCorrect / qTotal : 0.7;

  if (passRatio < 0.6) {
    return { endingType: 'retake', char: topChar, secondChar, passRatio, topAff };
  }
  if (topAff >= 45 && secondAff >= 40 && topAff - secondAff <= 15) {
    return { endingType: 'jealousy', char: topChar, secondChar, passRatio, topAff };
  }
  if (topAff >= 55) {
    return { endingType: 'true', char: topChar, secondChar, passRatio, topAff };
  }
  return { endingType: 'normal', char: topChar, secondChar, passRatio, topAff };
}

/**
 * 5. Ending Scene Builder (4 Endings: true, jealousy, normal, retake)
 */
export function buildEndingScene(ctx = {}, examResult = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const evaluation = examResult.endingType
    ? {
        endingType: examResult.endingType,
        char: getCharacterById(examResult.endingCharId) || evaluateEnding(ctx, examResult).char,
        secondChar: evaluateEnding(ctx, examResult).secondChar,
        passRatio: examResult.passRatio ?? 0.8,
      }
    : evaluateEnding(ctx, examResult);

  const { endingType, char, secondChar, passRatio } = evaluation;
  const pct = Math.round((passRatio || 0) * 100);
  const theme = detectPackTheme(ctx.pack);
  const totalDays = getPackTotalDays(ctx.pack);
  const jpEnd = isJapaneseTheme(theme)
    ? getJapaneseEndingData({
        theme,
        totalDays,
        mode,
        char,
        endingType,
        pct,
        playerName: formatDialogueText('{name}', ctx.profile),
      })
    : null;
  const bg =
    endingType === 'retake'
      ? getExamBg(mode)
      : char?.defaultBg || (mode === 'adult' ? BACKGROUNDS.adult.terrace : BACKGROUNDS.youth.rooftop);

  const steps = [];
  const rawEndLines = char?.endings?.[endingType] || [];
  const wrongSubjectRe = /로펌|계약법|민법|항소심|계약서|재무제표|법전|수임료|로스쿨|변호사/;
  const safeThemeEndFallback = {
    true: `“완벽한 합격이야, ${formatDialogueText('{name}', ctx.profile)}. ${totalDays}일 동안 함께 달려온 시간만큼, 이제 우리 진짜 시작하자.”`,
    jealousy: `“우리 둘 다 진심이었어. 네 마음이 하나로 정해질 때까지 조금만 기다릴게.”`,
    normal: `“목표 달성 축하해! 앞으로도 가장 든든한 파트너로 곁에 있을게.”`,
    retake: `“아직 끝난 거 아니야. 다음 도전까지 내가 끝까지 네 옆자리를 지켜줄게.”`,
  };
  const endLines =
    theme === 'general'
      ? rawEndLines
      : rawEndLines.filter((l) => !wrongSubjectRe.test(String(l || '')));
  if (theme !== 'general' && endLines.length === 0 && !jpEnd?.extraLine) {
    endLines.push(safeThemeEndFallback[endingType] || safeThemeEndFallback.normal);
  }

  const themeEndExtras = {
    english_toeic: {
      titles: {
        true: 'TRUE ENDING · 글로벌 TOEIC 마스터 & 보딩 게이트 고백',
        jealousy: 'JEALOUSY ENDING · TOEIC 합격과 엇갈린 두 시선',
        normal: 'NORMAL ENDING · 목표 점수 돌파!',
        retake: 'RETAKE ENDING · 다시 함께 달리는 영어 챌린지',
      },
      openNars: {
        true: `[TRUE ENDING · TOEIC ${pct}%] 글로벌 인증 스코어 리포트가 도착한 순간, 보딩 게이트 앞에서 ${char?.name || '파트너'}이(가) 환하게 웃으며 다가왔다.`,
        jealousy: `[JEALOUSY ENDING · TOEIC ${pct}%] 시험은 당당히 통과했지만, 두 파트너에게 동시에 설렘을 남긴 대가가 라운지 앞에서 터졌다.`,
        normal: `[NORMAL ENDING · TOEIC ${pct}%] ${totalDays}일간의 실전 영어·TOEIC 챌린지를 멋지게 완주했다!`,
        retake: `[RETAKE ENDING · ${pct}%] 목표 점수엔 살짝 모자랐지만 괜찮다. 옆에는 영문 노트를 다시 펴며 웃는 ${char?.name || '파트너'}이(가) 있다.`,
      },
    },
    cs_ai: {
      titles: {
        true: 'TRUE ENDING · AI·CS 데모데이 우승 & 페어 커밋 고백',
        jealousy: 'JEALOUSY ENDING · 데모데이 통과와 두 팀원의 시선',
        normal: `NORMAL ENDING · CS·AI ${totalDays}일 챌린지 배포 완료!`,
        retake: 'RETAKE ENDING · 다음 스프린트까지 함께하는 디버깅',
      },
      openNars: {
        true: `[TRUE ENDING · CS·AI ${pct}%] 최종 데모데이 100% 통과 배지가 뜬 순간, 모니터 너머 ${char?.name || '파트너'}과(와) 눈이 마주쳤다.`,
        jealousy: `[JEALOUSY ENDING · CS·AI ${pct}%] 기술 평가는 통과했지만, 두 파트너 사이에서 흔들린 마음이 랩실 앞에서 충돌했다.`,
        normal: `[NORMAL ENDING · CS·AI ${pct}%] 자료구조부터 LLM까지 ${totalDays}일간의 기술 챌린지를 성공적으로 배포했다!`,
        retake: `[RETAKE ENDING · ${pct}%] 아쉬운 버그가 남았지만 괜찮다. ${char?.name || '파트너'}과(와) 함께라면 다음 빌드는 완벽하다.`,
      },
    },
    economics_finance: {
      titles: {
        true: 'TRUE ENDING · 여의도 수석 애널리스트 인증 & 스카이라인 고백',
        jealousy: 'JEALOUSY ENDING · 시장 완승과 엇갈린 두 파트너의 시선',
        normal: `NORMAL ENDING · 경제·금융·시사 ${totalDays}일 마스터 달성!`,
        retake: 'RETAKE ENDING · 다음 장에서 함께 리밸런싱할 우리의 도전',
      },
      openNars: {
        true: `[TRUE ENDING · 경제·금융 ${pct}%] 최종 애널리스트 인증 리포트가 뜬 순간, 트레이딩 홀 창가에서 ${char?.name || '파트너'}이(가) 환하게 웃으며 걸어왔다.`,
        jealousy: `[JEALOUSY ENDING · 경제·금융 ${pct}%] 평가는 완벽히 통과했지만, 두 파트너 사이에서 흔들린 투자 시선이 라운지 앞에서 마주쳤다.`,
        normal: `[NORMAL ENDING · 경제·금융 ${pct}%] 금리·환율부터 밸류에이션·매크로 시사까지 ${totalDays}일 챌린지를 당당히 완주했다!`,
        retake: `[RETAKE ENDING · ${pct}%] 목표 수익률엔 조금 못 미쳤지만 괜찮다. 옆에는 리포트를 다시 펴며 웃는 ${char?.name || '파트너'}이(가) 있다.`,
      },
    },
  };
  const themedEnd = themeEndExtras[theme];

  if (endingType === 'true') {
    steps.push({
      type: 'line',
      bg,
      speaker: '내레이션',
      emotion: 'happy',
      sprites: [makeSpriteEntry(char, 'center', true)],
      text: jpEnd ? jpEnd.openNar : themedEnd ? themedEnd.openNars.true : `[TRUE ENDING · 합격률 ${pct}%] 시험 결과표의 ‘최종 합격’ 도장보다 눈부신 시선이 마주쳤다.`,
    });
    if (char?.cgImage) {
      steps.push({
        type: 'cg',
        cgId: char.cgId,
        charId: char.id,
        image: char.cgImage,
        title: `${char.name} — ${char.cgTitle}`,
        quote: formatDialogueText(char.cgQuote, ctx.profile),
        speaker: char.name,
        sfx: 'unlock',
      });
    }
    if (jpEnd?.extraLine) {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'blush',
        sfx: 'heartbeat',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: jpEnd.extraLine,
      });
    }
    endLines.forEach((line) => {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'blush',
        sfx: 'heartbeat',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: formatDialogueText(line, ctx.profile),
      });
    });
  } else if (endingType === 'jealousy') {
    steps.push({
      type: 'line',
      bg,
      speaker: '내레이션',
      emotion: 'serious',
      sfx: 'heartbeat',
      sprites: [makeSpriteEntry(char, 'left', true), makeSpriteEntry(secondChar, 'right', true)].filter(Boolean),
      text: jpEnd ? jpEnd.openNar : themedEnd ? themedEnd.openNars.jealousy : `[JEALOUSY ENDING · 수라장 엔딩 · 정답률 ${pct}%] 시험에는 합격했지만, 일주일간 두 사람에게 동시에 흔들렸던 대가가 찾아왔다.`,
    });
    if (jpEnd?.extraLine) {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'serious',
        sprites: [makeSpriteEntry(char, 'left', true), makeSpriteEntry(secondChar, 'right', false)].filter(Boolean),
        text: jpEnd.extraLine,
      });
    }
    endLines.forEach((line) => {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'serious',
        sprites: [makeSpriteEntry(char, 'left', true), makeSpriteEntry(secondChar, 'right', false)].filter(Boolean),
        text: formatDialogueText(line, ctx.profile),
      });
    });
    if (secondChar) {
      steps.push({
        type: 'line',
        bg,
        speaker: secondChar.name,
        speakerId: secondChar.id,
        emotion: 'tease',
        sprites: [makeSpriteEntry(char, 'left', false), makeSpriteEntry(secondChar, 'right', true)],
        text:
          mode === 'adult'
            ? `“글쎄, ${formatDialogueText('{name}', ctx.profile)}의 마음이 누구를 향하는지는 오늘 밤 끝까지 가봐야 알겠는데?”`
            : `“우리 둘 다 포기할 생각 없으니까, ${formatDialogueText('{name}', ctx.profile)} 너도 각오해!”`,
      });
    }
  } else if (endingType === 'normal') {
    steps.push({
      type: 'line',
      bg,
      speaker: '내레이션',
      emotion: 'happy',
      sprites: [makeSpriteEntry(char, 'center', true)],
      text: jpEnd ? jpEnd.openNar : themedEnd ? themedEnd.openNars.normal : `[NORMAL ENDING · 합격 달성 (${pct}%)] ${totalDays}일간의 스터디 챌린지를 성공적으로 완주했다!`,
    });
    if (jpEnd?.extraLine) {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: jpEnd.extraLine,
      });
    }
    endLines.forEach((line) => {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: formatDialogueText(line, ctx.profile),
      });
    });
  } else {
    steps.push({
      type: 'line',
      bg,
      speaker: '내레이션',
      emotion: 'serious',
      sprites: [makeSpriteEntry(char, 'center', true)],
      text: jpEnd ? jpEnd.openNar : themedEnd ? themedEnd.openNars.retake : `[RETAKE ENDING · 재도전 결심 (${pct}%)] 합격선인 60%에 조금 미치지 못했지만, 오답 노트를 덮기엔 아직 이르다.`,
    });
    if (jpEnd?.extraLine) {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: jpEnd.extraLine,
      });
    }
    endLines.forEach((line) => {
      steps.push({
        type: 'line',
        bg,
        speaker: char.name,
        speakerId: char.id,
        emotion: 'happy',
        sprites: [makeSpriteEntry(char, 'center', true)],
        text: formatDialogueText(line, ctx.profile),
      });
    });
  }

  const labelMap = {
    true: 'TRUE ENDING · 완벽한 합격 & 트루 로맨스',
    jealousy: 'JEALOUSY ENDING · 엇갈린 두 시선',
    normal: 'NORMAL ENDING · 빛나는 합격',
    retake: 'RETAKE ENDING · 끝까지 함께하는 재도전',
  };

  const gs = ctx.gameState || {};
  const totalAnswered = Number(gs.totalAnswered || examResult.questionsTotal || 0);
  const correctCount = Number(gs.correctCount || examResult.questionsCorrect || 0);
  const overallAccuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : pct;
  const topAff = Number(gs.affinities?.[char?.id] || 0);
  const epilogueMap = {
    true: `${char?.name || '파트너'}와(과) 합격의 기쁨과 설레는 진심을 동시에 나눈 완벽한 결말입니다.`,
    jealousy: `${char?.name || '파트너'}와(과) ${secondChar?.name || '라이벌'} 사이에서 불꽃 튀는 긴장감이 남은 수라장 결말입니다.`,
    normal: `${char?.name || '파트너'}의 응원과 함께 목표 시험을 당당히 통과했습니다.`,
    retake: `아쉬운 결과를 발판 삼아 ${char?.name || '파트너'}와(과) 다음 승부를 기약했습니다.`,
  };

  return {
    id: `ending_${endingType}`,
    phase: 'ending',
    title: jpEnd ? jpEnd.title : themedEnd ? (themedEnd.titles[endingType] || labelMap[endingType]) : (labelMap[endingType] || '엔딩'),
    bgm: 'ending',
    bg,
    charId: char?.id || null,
    steps,
    meta: {
      endingType,
      endingCharId: char?.id || null,
      endingCharName: char?.name || '',
      charSprite: char?.sprite || '',
      cgImage: endingType === 'true' ? char?.cgImage || '' : '',
      passRatio,
      examPct: pct,
      totalAnswered,
      correctCount,
      overallAccuracy,
      bestCombo: Number(gs.bestCombo || 0),
      studiedCount: Array.isArray(gs.studiedConceptIds) ? gs.studiedConceptIds.length : 0,
      topAffinity: topAff,
      topLevel: getAffinityLevel(topAff),
      epilogueSummary: jpEnd ? jpEnd.epilogueSummary : (epilogueMap[endingType] || ''),
      mode,
    },
  };
}

/**
 * 6. SRS Mistake Focused Mini-Date Scene (오답 집중 복습 미니 데이트)
 */
export function buildSrsReviewScene(ctx = {}, explicitCharId = null) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const romanceables = getRomanceables(mode, gender);

  let char = explicitCharId || ctx.charId ? getCharacterById(explicitCharId || ctx.charId) : null;
  if (!char) {
    const sorted = [...romanceables].sort(
      (a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0)
    );
    char = sorted[0] || romanceables[0];
  }

  const aff = Number(gameState.affinities?.[char.id] || 0);
  const pack = normalizePack(ctx.pack);
  const theme = detectPackTheme(pack);
  const bg =
    theme === 'economics_finance'
      ? (BACKGROUNDS.themes?.tradingHall || BACKGROUNDS.themes?.financeSkyline || char.defaultBg)
      : theme === 'english_toeic'
        ? (BACKGROUNDS.themes?.airportLounge || char.defaultBg)
        : theme === 'cs_ai'
          ? (BACKGROUNDS.themes?.techLab || char.defaultBg)
          : char.defaultBg || (mode === 'adult' ? BACKGROUNDS.adult.library : BACKGROUNDS.youth.cafe);
  const jpRev = isJapaneseTheme(theme)
    ? getJapaneseReviewData({ kind: 'srs', mode, char, playerName: formatDialogueText('{name}', ctx.profile) })
    : null;
  const themedSrs = !jpRev && (theme === 'english_toeic' || theme === 'cs_ai' || theme === 'economics_finance')
    ? {
        title:
          theme === 'english_toeic'
            ? `${char.name} · 영어·TOEIC 오답 집중 복습`
            : theme === 'economics_finance'
              ? `${char.name} · 경제·금융 오답 리밸런싱 복습`
              : `${char.name} · CS·AI 오답 디버깅 복습`,
        intro:
          theme === 'english_toeic'
            ? `“${formatDialogueText('{name}', ctx.profile)}, 영어는 헷갈렸던 문형과 어휘를 바로 잡아야 실력이 굳어. 나랑 같이 확인하자!”`
            : theme === 'economics_finance'
              ? `“${formatDialogueText('{name}', ctx.profile)}, 시장 지표나 공식에서 헷갈렸던 오답들은 지금 리밸런싱해서 완벽히 내 걸로 만들자!”`
              : `“${formatDialogueText('{name}', ctx.profile)}, 틀렸던 CS·AI 버그 포인트들 지금 내 앞에서 깔끔히 패치해 버리자!”`,
        promptPrefix: theme === 'english_toeic' ? '「TOEIC 오답」' : theme === 'economics_finance' ? '「금융 오답」' : '「CS·AI 디버깅」',
        outro:
          theme === 'english_toeic'
            ? '“완벽해! 헷갈리던 표현들이 이제 확실히 네 것이 됐어.”'
            : theme === 'economics_finance'
              ? '“완벽한 리밸런싱이야! 이제 매크로·밸류에이션 함정은 다 꿰뚫었네.”'
              : '“클린 패치 완료! 이제 같은 에러는 절대 안 날 거야.”',
      }
    : null;
  const allUnresolved = (Array.isArray(ctx.srsMistakes) ? ctx.srsMistakes : []).filter((m) => !m.resolved);
  const packFiltered = pack?.id
    ? allUnresolved.filter((m) => !m.pack_id || String(m.pack_id) === String(pack.id))
    : allUnresolved;
  const unresolved = (packFiltered.length > 0 ? packFiltered : (pack?.id ? [] : allUnresolved)).slice(0, 4);

  const steps = [];
  steps.push({
    type: 'line',
    bg,
    speaker: char.name,
    speakerId: char.id,
    emotion: 'tease',
    sprites: [makeSpriteEntry(char, 'center', true)],
    text: jpRev
      ? jpRev.intro
      : themedSrs
        ? themedSrs.intro
        : mode === 'adult'
          ? `“${formatDialogueText('{name}', ctx.profile)}, 오답 노트에 남은 약점을 그대로 둘 순 없지. 지금 내 앞에서 하나씩 완전히 지워버려.”`
          : `“${formatDialogueText('{name}', ctx.profile)}! 지난번에 헷갈렸던 오답들, 나랑 단둘이 집중 복습 미니 데이트로 싹 정복하자!”`,
  });

  unresolved.forEach((m, idx) => {
    const rawQ = m.question || m;
    const q = {
      id: rawQ.id || m.question_id || `srs_${idx + 1}`,
      type: (rawQ.type || 'mcq').toLowerCase(),
      prompt: rawQ.prompt || m.prompt || '',
      options: Array.isArray(rawQ.options) ? rawQ.options : [],
      answer: String(rawQ.answer ?? ''),
      explanation: rawQ.explanation || '핵심 포인트를 다시 확인하세요.',
      difficulty: Number(rawQ.difficulty || 2),
    };
    steps.push({
      type: 'quiz',
      bg,
      speakerId: char.id,
      charName: char.name,
      char,
      quizPromptLine: jpRev
        ? `${jpRev.promptPrefix} ${idx + 1}번 문제 — 이번엔 확실히 맞혀보자!`
        : themedSrs
          ? `${themedSrs.promptPrefix} ${idx + 1}번 문제 — 정확히 짚고 넘어가자!`
          : mode === 'adult'
            ? `“오답 ${idx + 1}번 정복. 이번엔 절대 같은 실수를 반복하지 마.”`
            : `“오답 ${idx + 1}번 복습이야! 이번엔 확실히 내 것으로 만들자!”`,
      sprites: [makeSpriteEntry(char, 'center', true)],
      question: q,
      mistakeId: m.id,
      allowFever: unresolved.length >= 3,
      affinityOnPass: 4,
    });
  });

  steps.push({
    type: 'line',
    bg,
    speaker: char.name,
    speakerId: char.id,
    emotion: 'happy',
    sprites: [makeSpriteEntry(char, 'center', true)],
    text: jpRev
      ? jpRev.outro
      : themedSrs
        ? themedSrs.outro
        : mode === 'adult'
          ? '“좋아, 약점을 정면으로 돌파했네. 오늘의 집중 복습은 여기서 마무리하지.”'
          : '“수고했어! 틀렸던 문제까지 다시 챙기는 모습이 진짜 멋지다, {name}.”'.replaceAll(
              '{name}',
              ctx.profile?.name || '너'
            ),
  });

  return {
    id: `srs_review_${char.id}`,
    phase: 'review',
    title: jpRev ? jpRev.title : themedSrs ? themedSrs.title : `${char.name} · 오답 집중 복습 미니 데이트`,
    ambient: 'bokeh',
    bgm: mode === 'adult' ? 'adult_tension' : 'youth_date',
    bg,
    charId: char.id,
    char,
    steps,
    meta: { isMistakeDrill: true, charId: char.id, totalMistakes: unresolved.length },
  };
}

export const buildMistakeDrillScene = buildSrsReviewScene;

/**
 * 7. Weak Topic Focused Tutoring Scene (취약 단원 집중 튜터링)
 */
export function buildWeakTopicScene(ctx = {}) {
  const mode = ctx.mode === 'adult' ? 'adult' : 'youth';
  const gender = ctx.profile?.gender === 'female' ? 'female' : 'male';
  const gameState = ctx.gameState || {};
  const pack = normalizePack(ctx.pack);
  const romanceables = getRomanceables(mode, gender);
  const tag = String(ctx.tag || '').trim().toLowerCase();

  let char = ctx.charId ? getCharacterById(ctx.charId) : null;
  if (!char) {
    const sorted = [...romanceables].sort(
      (a, b) => (gameState.affinities?.[b.id] || 0) - (gameState.affinities?.[a.id] || 0)
    );
    char = sorted[0] || romanceables[0];
  }

  const taggedQs = tag
    ? pack.questions.filter((q) => (q.tags || []).includes(tag))
    : pack.questions;
  const drillQs = (taggedQs.length > 0 ? taggedQs : pack.questions).slice(0, 4);
  const tagLabel = tag ? `#${tag}` : '취약 단원';
  const theme = detectPackTheme(pack);
  const bg =
    theme === 'economics_finance'
      ? (BACKGROUNDS.themes?.tradingHall || BACKGROUNDS.themes?.financeSkyline || char.defaultBg)
      : theme === 'english_toeic'
        ? (BACKGROUNDS.themes?.airportLounge || char.defaultBg)
        : theme === 'cs_ai'
          ? (BACKGROUNDS.themes?.techLab || char.defaultBg)
          : char.defaultBg || (mode === 'adult' ? BACKGROUNDS.adult.office : BACKGROUNDS.youth.library);
  const jpWeak = isJapaneseTheme(theme)
    ? getJapaneseReviewData({ kind: 'weak', mode, char, tagLabel, playerName: formatDialogueText('{name}', ctx.profile) })
    : null;
  const themedWeak = !jpWeak && (theme === 'english_toeic' || theme === 'cs_ai' || theme === 'economics_finance')
    ? {
        title: `${char.name} · [${tagLabel}] ${
          theme === 'english_toeic'
            ? '영어 취약 클리닉'
            : theme === 'economics_finance'
              ? '경제·금융 취약 클리닉'
              : 'CS·AI 취약 클리닉'
        }`,
        kicker: `${
          theme === 'english_toeic' ? 'ENGLISH CLINIC' : theme === 'economics_finance' ? 'FINANCE CLINIC' : 'TECH CLINIC'
        } · ${tagLabel}`,
        bannerTitle:
          theme === 'english_toeic'
            ? '영어 취약 파트 집중 튜터링'
            : theme === 'economics_finance'
              ? '경제·금융 취약 지표 집중 튜터링'
              : 'CS·AI 취약 영역 집중 튜터링',
        intro: `“${formatDialogueText('{name}', ctx.profile)}, [${tagLabel}] 영역만 확실히 잡으면 실력이 단숨에 올라가! 나랑 1:1로 뚫어보자.”`,
        promptPrefix:
          theme === 'english_toeic' ? `「${tagLabel} 영어」` : theme === 'economics_finance' ? `「${tagLabel} 금융」` : `「${tagLabel} 디버깅」`,
        outro: `“완벽해! 이제 [${tagLabel}] 영역은 완전히 네 강점이 됐어.”`,
      }
    : null;

  const steps = [];
  steps.push({
    type: 'line',
    bg,
    speaker: char.name,
    speakerId: char.id,
    emotion: 'tease',
    fx: 'passion',
    sprites: [makeSpriteEntry(char, 'center', true)],
    text: jpWeak
      ? jpWeak.intro
      : themedWeak
        ? themedWeak.intro
        : mode === 'adult'
          ? `“${formatDialogueText('{name}', ctx.profile)}, 분석 결과 [${tagLabel}] 영역이 가장 위태롭더군. 지금 내 곁에서 빈틈을 전부 메워버려.”`
          : `“${formatDialogueText('{name}', ctx.profile)}! [${tagLabel}] 단원만 잡으면 완벽해져! 나랑 단둘이 취약 단원 집중 튜터링 시작하자!”`,
  });

  drillQs.forEach((q, idx) => {
    steps.push({
      type: 'quiz',
      bg,
      speakerId: char.id,
      charName: char.name,
      char,
      quizPromptLine: jpWeak
        ? `${jpWeak.promptPrefix} ${idx + 1}문항 — 소리 내 읽고 확실히 맞히자!`
        : themedWeak
          ? `${themedWeak.promptPrefix} ${idx + 1}문항 — 핵심 포인트를 정확히 골라봐!`
          : mode === 'adult'
            ? `“[${tagLabel}] 집중 공략 ${idx + 1}문항. 시선 피하지 말고 답해.”`
            : `“[${tagLabel}] 핵심 트레이닝 ${idx + 1}번! 차근차근 맞춰보자!”`,
      sprites: [makeSpriteEntry(char, 'center', true)],
      question: q,
      allowFever: drillQs.length >= 3,
      affinityOnPass: 4,
    });
  });

  steps.push({
    type: 'line',
    bg,
    speaker: char.name,
    speakerId: char.id,
    emotion: 'happy',
    sprites: [makeSpriteEntry(char, 'center', true)],
    text: jpWeak
      ? jpWeak.outro
      : themedWeak
        ? themedWeak.outro
        : mode === 'adult'
          ? `“훌륭해. 이제 [${tagLabel}] 약점은 완전히 지워졌어.”`
          : `“완벽해! [${tagLabel}] 단원 정복 완료! 진짜 대단해, ${formatDialogueText('{name}', ctx.profile)}!”`,
  });

  return {
    id: `weak_topic_${tag || 'all'}_${char.id}`,
    phase: 'review',
    title: jpWeak ? jpWeak.title : themedWeak ? themedWeak.title : `${char.name} · [${tagLabel}] 취약 단원 집중 튜터링`,
    ambient: mode === 'adult' ? 'bokeh' : 'petals',
    episodeBanner: {
      kicker: jpWeak ? jpWeak.kicker : themedWeak ? themedWeak.kicker : `WEAK TOPIC CLINIC · ${tagLabel}`,
      title: jpWeak ? jpWeak.bannerTitle : themedWeak ? themedWeak.bannerTitle : `취약 단원 집중 튜터링`,
      sub: `파트너: ${char.name} · 약점 정복 세션`,
    },
    bgm: mode === 'adult' ? 'adult_tension' : 'youth_date',
    bg,
    charId: char.id,
    char,
    steps,
    meta: { isWeakTopic: true, tag, charId: char.id },
  };
}
