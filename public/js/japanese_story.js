/**
 * japanese_story.js
 * Dedicated 7-Day + D-DAY Japanese-only visual novel scenario module
 * tailored cleanly for Youth ("도쿄·교토 교환 프로젝트 · 桜の約束") and
 * Adult 19+ ("아오야마 심야 일본어 레슨 · MIDNIGHT IN TOKYO"), covering
 * both JLPT N5 (beginner from 50음도) and JLPT N4 (intermediate/keigo).
 */

import { getCharacterVoice } from './character_voices.js';
import { getExtendedJapaneseDateScript, getExtendedJapaneseNightChat } from './japanese_story_ext.js';

export const STORAGE_JP_STYLE = 'sr_vn_jp_style';

export function getJapaneseSpeechStyle() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_JP_STYLE) === 'standard') {
      return 'standard';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'hanboneo';
}

export function setJapaneseSpeechStyle(style) {
  const normalized = style === 'standard' ? 'standard' : 'hanboneo';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_JP_STYLE, normalized);
    }
  } catch {
    // Ignore storage access errors
  }
  return normalized;
}

const isHanboneo = () => getJapaneseSpeechStyle() === 'hanboneo';
const pickStyle = (hanboneoText, standardText) => (isHanboneo() ? hanboneoText : standardText);

export function isJapaneseTheme(theme) {
  return (
    theme === 'japanese_n5' ||
    theme === 'japanese_n4' ||
    theme === 'japanese_n3' ||
    theme === 'japanese_travel'
  );
}

const EXT_JP_EPISODES = {
  japanese_n5: {
    8: ['가족 호칭 · 숫자 조수사 심화', '우에노 공원 오후 산책 · 가족 소개와 개수·인원 단위', '“어머님(お母さん)과 우리 어머니(母) 구분!” N5 필수 호칭과 인원·매수·병·마리 조수사를 실전 연습한다.', ['japanese', 'counters', 'family']],
    9: ['의문사 · 빈도부사 완전 정복', '하라주쿠 카페 퀴즈 · いつ·どこ·だれ & あまり·ぜんぜん', '“ぜんぜん 뒤에는 무조건 부정!” 빈도부사 호응과 의문사 질문을 막힘없이 주고받는다.', ['japanese', 'adverb', 'question']],
    10: ['진행(~ています) & 요청·금지', '시부야 비 오는 거리 · “지금 기다리고 있어(待っています)”', '진행·상태 ~ています와 정중 요청 「~てください」·금지 「~ないでください」를 자연스럽게 구사한다.', ['japanese', 'te_form', 'request']],
    11: ['비교 · 최상급 · 선호/능력', '도쿄 타워 전망 데이트 · “야경보다 네가 더(ほうが) 예뻐”', 'AよりBのほうが와 최상급 いちばん, 그리고 好き·上手·ほしい까지 감정과 취향을 표현한다.', ['japanese', 'comparison', 'desire']],
    12: ['이동 목적 · 순서 · 경험 말하기', '아사쿠사 문화 체험 · “먹어 본 적이 있어요(~たことがある)”', '~に行く(목적), ~てから(순서), ~たり~たり(나열), ~たことがある(경험)을 한 번에 연결한다.', ['japanese', 'pattern', 'experience']],
    13: ['N5 필수 한자 30자 & 접속어', '우에노 서점 최종 정리 · 그리고(そして)·하지만(しかし)', '시험 직전 가장 잘 틀리는 N5 자연·동사 한자 음·훈독과 논리 접속사를 빠르게 정복한다.', ['japanese', 'kanji', 'reading']],
    14: ['D-1 N5 실전 독해·청해 파이널', '도쿄 유학 14일 완주 전야 · 표지판·메모·마지막 리허설', '실전 N5 메모·안내문 독해와 함정 청해 포인트를 최종 점검하며 내일 본시험을 약속한다.', ['japanese', 'reading', 'final']],
  },
  japanese_n4: {
    8: ['자동사 vs 타동사 & 결과 ~てある', '도쿄 연구실 점검 · “창문이 열려 있네(開けてある)”', '의지 있는 결과 ~てある와 자동사+ている 차이, 헷갈리는 자타동사 짝꿍을 완벽 구분한다.', ['n4', 'transitive', 'aspect']],
    9: ['~やすい/~にくい · 시도 ~てみる', '다이칸야마 편집숍 투어 · “이 책 읽기 쉬워(読みやすい)!”', '동작의 난이도와 정도 ~すぎる, 그리고 시도 「~てみる」·후회 「~てしまう」를 실전에 녹인다.', ['n4', 'auxiliary', 'expression']],
    10: ['복합동사 & 습관 ~ようにする', '아침 조깅과 스터디 · “점점 잘 말하게 됐어(~ようになる)”', '~始める·~続ける 등 복합동사와 능력 변화 「~ようになる」·습관 다짐 「~ようにする」를 익힌다.', ['n4', 'compound', 'habit']],
    11: ['의문사+か/も · ~ので vs ~ために', '오다이바 야경 대화 · “너를 위해(~ために) 준비했어”', '무정량 의문사 표현(何か·だれでも)과 객관 이유 「~ので」 vs 의지 목적 「~ために」를 가른다.', ['n4', 'reason', 'purpose']],
    12: ['추론 5대장 총비교 (~はず/~らしい)', '긴자 비 내리는 테라스 · “곧 그칠 것 같아(やみそうだ)”', '~でしょう·~はず·~ようだ·~らしい·~そうだ 다섯 가지 추측 표현의 근거 차이를 꿰뚫는다.', ['n4', 'conjecture', 'nuance']],
    13: ['N4 비즈니스·일상 경어 실전', '도쿄 본사 고객 응대 · 「확인해 주시겠습니까(~ていただけますか)」', '전화·방문·접객 현장에서 바로 쓰는 N4 존경어·겸양어 실전 회화를 완성한다.', ['n4', 'keigo', 'business']],
    14: ['D-1 N4 문장배열★ & 독해 파이널', '긴자 펜트하우스 최종 모의 · 14일차 완주 피날레', 'N4 최고 난이도 별표(★) 문장 배열과 중문 지시어 독해를 마무리하고 내일 결전을 맞는다.', ['n4', 'reading', 'final']],
  },
  japanese_n3: {
    8: ['시간·계기 심화 (~うちに/~とたん)', '시부야 교차로 미션 · “나가자마자(~たとたん) 내린 비”', '~うちに·~最中に·~とたん에·~ばかり다 등 순간·지속 시간 뉘앙스 차이를 정확히 가른다.', ['n3', 'time', 'aspect']],
    9: ['가정·조건 심화 (~さえ~ば/~としても)', '요코하마 야경 회의 · “설령 어렵다 해도(~としても) 포기 안 해”', '~としたら·~としても·~さえ~ば 등 N3 고급 조건문으로 논리력을 끌어올린다.', ['n3', 'conditional', 'grammar']],
    10: ['대상·기준·관점 (~に対して/~にとって)', '도쿄 학술 세미나 · “나에게 있어서(~にとって) 가장 소중한 사람”', '~に対して·~にとって·~に関して·~をもとに 등 화제·대조 표현을 자유자재로 구사한다.', ['n3', 'target', 'perspective']],
    11: ['부가·대비·강조 (~ばかりか/~反面)', '긴자 에디토리얼 룸 · “멋질 뿐만 아니라(~ばかりか) 다정해”', '~だけでなく·~ばかりか·~一方で·~反面으로 입체적인 비교와 강조 문장을 만든다.', ['n3', 'contrast', 'emphasis']],
    12: ['감정·불가피 (~ざるを得ない/~かねない)', '아오야마 심야 토론 · “빠져들 수밖에 없어(~ざるを得ない)”', '당위·우려·확신(~ざるを得ない·~かねない·~っけ·~にちがいない)의 미세한 뉘앙스를 다듬는다.', ['n3', 'judgment', 'modality']],
    13: ['N3 복합어·관용구·의태어 & 쿠션어', '교토 다실 최종 미팅 · 「실례지만(~恐れ入りますが)」', '일본인이 매일 쓰는 관용구·의태어와 정중한 비즈니스 쿠션어 표현을 집중 체득한다.', ['n3', 'idiom', 'keigo']],
    14: ['D-1 N3 중장문 논리 · 필자 의도', '14일 대장정 전야 · つまり·したがって·ではないだろうか', 'N3 독해 핵심 접속사와 필자 주장 패턴을 최종 점검하고 내일 D-DAY 승리를 약속한다.', ['n3', 'reading', 'final']],
  },
  japanese_travel: {
    8: ['이자카야·스시 오마카세 커스텀', '신주쿠 골목 이자카야 · “무제한(飲み放題)과 오토오시 문화”', '자리세 오토오시 확인, 스시 오마카세·이자카야 안주 주문, 술 종류/논알코올 요청을 능숙히 해낸다.', ['travel', 'izakaya', 'food']],
    9: ['료칸 & 온천(温泉) 완벽 에티켓', '하코네·유후인 료칸 · 노천탕(露天風呂)과 유카타·가이세키', '온천 이용 시간 확인, 대절탕(貸切風呂) 예약, 유카타 착용과 가이세키 저녁 코스 회화를 마스터한다.', ['travel', 'ryokan', 'onsen']],
    10: ['신칸센 지정석 · JR패스 · 지연 대응', '도쿄역 신칸센 승강장 · “후지산 보이는 창가(窓側) E석!”', '신칸센 지정석 창가/통로 요청, 대형 수하물 사전 예약석, 열차 지연·변경 대처까지 익힌다.', ['travel', 'shinkansen', 'train']],
    11: ['테마파크(USJ/디즈니) · 박물관', '오사카 USJ & 미술관 · 익스프레스 패스와 웨이팅 회화', '티켓 QR 입장, 익스프레스 대기열 확인, 한국어 음성 가이드 대여와 어트랙션 안내를 뚫는다.', ['travel', 'park', 'ticket']],
    12: ['드러그스토어 · 돈키호테 · 가전제품', '시부야 메가 돈키호테 · 택스프리 전용 카운터 & 전압 문의', '영양제·화장품 효능 질문, 전자제품 해외 보증·전압(100V) 확인, 면세 포장 규정을 완벽 정복한다.', ['travel', 'drugstore', 'shopping']],
    13: ['병원 · 치과 · 분실물 센터 긴급', '도쿄 도심 응급 클리닉 · “열이 나고(熱がある) 목이 아파요”', '병원 접수·알레르기 전달·복약 안내부터 지하철 유실물 센터·대사관 연락 표현까지 대비한다.', ['travel', 'hospital', 'emergency']],
    14: ['렌터카 · 택시 · 수하물 초과 파이널', '하네다 공항 출발 카운터 · “가득 주유(満タン) & 마지막 감사”', '렌터카/택시 목적지 안내, 주유소 가득 채우기, 수하물 초과 확인과 현지인 작별 인사로 완주한다.', ['travel', 'rental', 'final']],
  },
};

export function getJapaneseEpisodePreview(theme, day = 1, mode = 'youth', BACKGROUNDS = {}, totalDays = 14) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const d = Math.min(td + 1, Math.max(1, Number(day || 1)));
  const bg = BACKGROUNDS[m] || {};
  const ev = BACKGROUNDS.events || {};
  const jp = BACKGROUNDS.japan || {};

  const finalizeEp = (rawEp) => {
    const isDDay = d > td;
    const code = isDDay ? 'D-DAY' : `D-${Math.max(1, td + 1 - d)}`;
    const epNum = isDDay ? 'D-DAY' : `EP.${String(d).padStart(2, '0')}`;
    return { ...rawEp, epNum, code };
  };

  if (d >= 8 && d <= td && EXT_JP_EPISODES[theme]?.[d]) {
    const [settingTag, title, hook, tags] = EXT_JP_EPISODES[theme][d];
    const jpBgCycle = [
      jp.tokyoCafe,
      jp.kyotoShrine,
      jp.shibuyaStation,
      jp.osakaNight,
      jp.asakusaDusk,
      jp.ramenAlley,
      m === 'adult' ? jp.ginzaLounge || jp.aoyamaBar : BACKGROUNDS.themes?.sunlitLibrary,
    ];
    const chosenBg = jpBgCycle[(d - 8) % jpBgCycle.length] || bg.lounge || bg.cafe;
    return finalizeEp({
      epNum: `EP.${String(d).padStart(2, '0')}`,
      code: `D-${td + 1 - d}`,
      title,
      bg: chosenBg,
      settingTag: isHanboneo() ? `${settingTag} · 한본어` : settingTag,
      tags,
      hook: isHanboneo() ? `${hook} (한본어 믹스 ON)` : hook,
    });
  }

  const lookupDay = d > td ? 8 : d;

  if (theme === 'japanese_travel') {
    const youthTravel = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '하네다·간사이 공항 착륙 · 입국 심사와 Suica·특급 열차',
        bg: jp.shibuyaStation || BACKGROUNDS.themes?.airportLounge || bg.cafe,
        settingTag: '일본 여행 1일차 · 공항·교통 패스',
        tags: ['travel', 'airport', 'transport'],
        hook: '설레는 일본 도착 첫날! Visit Japan 입국 심사, IC카드 충전, 신칸센/특급권 발권을 1초 만에 통과한다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '도쿄·오사카 부티크 호텔 체크인 · 짐 보관과 룸 요청',
        bg: jp.tokyoCafe || BACKGROUNDS.youth?.library || bg.library,
        settingTag: '호텔 체크인 · 預かってもらえますか',
        tags: ['travel', 'hotel', 'checkin'],
        hook: '체크인 전 얼리 짐 보관(荷物 預かってもらえますか)부터 여권 제시, 조식·어메니티 요청까지 깔끔히 마스터한다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '따뜻한 라멘 골목(ラーメン横丁) · 주문과 계산(お会計)',
        bg: jp.ramenAlley || jp.asakusaDusk || bg.cafe,
        settingTag: '미식 주문 · 인원수·알레르기·계산',
        tags: ['travel', 'food', 'restaurant'],
        hook: '김이 모락모락 피어오르는 라멘 골목! 인원수(二名), 추천 메뉴, 면/국물 옵션과 계산(お会計 おねがいします)을 익힌다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '도톤보리 야경 쇼핑 대결 · 면세(免税) & 시착(試着)',
        bg: jp.osakaNight || jp.tokyoCafe || bg.rooftop,
        settingTag: '면세 쇼핑 · 라이벌 도발 & 결제',
        tags: ['travel', 'shopping', 'taxfree'],
        hook: '네온이 빛나는 도톤보리 쇼핑 거리! 라이벌의 허세를 꺾고 면세(免税)·사이즈 문의·카드 결제까지 완벽히 성공한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '교토 붉은 등불 골목 · 길 묻기와 인생샷 부탁',
        bg: jp.kyotoShrine || BACKGROUNDS.youth?.night,
        settingTag: '길 찾기·사진 부탁 · 撮っていただけますか',
        tags: ['travel', 'direction', 'photo'],
        hook: '교토 등불 아래 단둘의 산책! 환승 출구 묻기와 현지인에게 사진 부탁(撮っていただけますか)을 자연스럽게 건넨다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '편의점 야식 & 약국·분실물 센터 긴급 대처',
        bg: jp.asakusaDusk || BACKGROUNDS.youth?.night,
        settingTag: '편의점·약국·분실물 · 위기 돌파',
        tags: ['travel', 'convenience', 'emergency'],
        hook: '“봉투(袋) 필요하세요?” 편의점 단골 질문부터 약국 증상 설명, 분실물 신고까지 돌발 상황을 유연하게 돌파한다.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '도톤보리 마지막 밤 스몰토크 · 현지 에티켓 & 귀국 면세',
        bg: jp.osakaNight || jp.asakusaDusk || bg.morning,
        settingTag: '스몰토크·에티켓 · 귀국 파이널',
        tags: ['travel', 'smalltalk', 'etiquette'],
        hook: '현지인 리액션과 여행 에티켓, 공항 귀국 면세 수속까지 총정리하며 내일 최종 여행 테스트를 준비한다.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: '도쿄·오사카 자유여행 마스터 인증 & 귀국 게이트 고백',
        bg: BACKGROUNDS.themes?.airportLounge || BACKGROUNDS.youth?.exam,
        settingTag: '일본 여행 최종 테스트 · 4가지 멀티 엔딩',
        tags: [],
        hook: '공항 착륙부터 맛집·면세·긴급 대처까지 7일 완주! 진짜 일본 여행 티켓과 설레는 파트너의 고백은?',
      },
    };

    const adultTravel = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '도쿄행 퍼스트 라운지 · 입국 수속과 특급 열차 에스코트',
        bg: jp.shibuyaStation || BACKGROUNDS.themes?.airportLounge || bg.lounge,
        settingTag: '프라이빗 입국 · 공항·신칸센',
        tags: ['travel', 'airport', 'transport'],
        hook: '도쿄·오사카 미식 출장 겸 프라이빗 여행! 입국 심사와 그린샤·특급 열차 티켓팅을 품격 있게 통과한다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '아오야마 스위트 체크인 · 컨시어지 요청과 얼리 보관',
        bg: jp.aoyamaBar || BACKGROUNDS.adult?.apartment,
        settingTag: '부티크 호텔 · 체크인 & 룸 요청',
        tags: ['travel', 'hotel', 'checkin'],
        hook: '체크인 카운터에서의 여유로운 일본어 응대! 얼리 짐 보관과 고층 뷰·레이트 체크아웃 요청을 매끄럽게 건넨다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '심야 라멘 요코초(ラーメン横丁) · 오마카세·이자카야 주문',
        bg: jp.ramenAlley || jp.aoyamaBar || bg.bar,
        settingTag: '심야 미식 · 추천 메뉴·알레르기·계산',
        tags: ['travel', 'food', 'restaurant'],
        hook: '골목 안쪽 은밀한 미식 카운터! 주인장 추천(おまかせ) 주문과 사케 페어링, 깔끔한 계산 멘트를 맞춘다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '도톤보리 · 긴자 나이트 쇼핑 — 면세 카운터 라이벌전',
        bg: jp.osakaNight || jp.ginzaLounge || bg.lounge,
        settingTag: 'VIP 면세 쇼핑 · 라이벌 대치',
        tags: ['travel', 'shopping', 'taxfree'],
        hook: '면세 라운지에서 마주친 오만한 라이벌! 세련된 시착(試着) 요청과 면세(免税) 수속으로 실력 차이를 증명한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '교토 등불 산책로 · 길 안내와 레스토랑 예약 확인',
        bg: jp.kyotoShrine || BACKGROUNDS.adult?.terrace,
        settingTag: '교토 심야 산책 · 예약·사진 부탁',
        tags: ['travel', 'direction', 'photo'],
        hook: '붉은 등불이 번지는 교토 골목, 예약 시간 변경과 다정한 투샷 사진 부탁으로 한층 깊어진 밤을 보낸다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '심야 편의점·드럭스토어 & 분실물 긴급 응대',
        bg: jp.asakusaDusk || BACKGROUNDS.adult?.library,
        settingTag: '편의점·약국·분실물 · 돌발 대처',
        tags: ['travel', 'convenience', 'emergency'],
        hook: '늦은 밤 편의점 디저트 결제부터 드럭스토어 증상 상담, 여권/지갑 분실 신고까지 침착하게 해결한다.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '도톤보리 루프탑 전야 · 현지 스몰토크 & 귀국 면세 마무리',
        bg: jp.osakaNight || jp.ginzaLounge || bg.apartment,
        settingTag: '현지 스몰토크 · D-1 최종 점검',
        tags: ['travel', 'smalltalk', 'etiquette'],
        hook: '오사카 야경을 내려다보며 현지 에티켓과 공항 텍스리펀 마무리를 점검하는 달콤한 D-1 전야.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: '일본 트래블 마스터 최종 평가 & 심야 라운지의 고백',
        bg: BACKGROUNDS.themes?.airportLounge || BACKGROUNDS.adult?.lounge,
        settingTag: '일본 여행 최종 테스트 · 19+ 멀티 엔딩',
        tags: [],
        hook: '7일간의 현지 실전 회화 완주! 진짜 도쿄·오사카 여행을 함께 떠날 뜨거운 결말이 기다린다.',
      },
    };

    const tbl = m === 'adult' ? adultTravel : youthTravel;
    const ep = tbl[lookupDay] || tbl[1];
    if (!isHanboneo()) return finalizeEp(ep);
    const hanHooksTravel = {
      1: '스이카(Suica) 찍고 신칸센 올라타기 전에 공항 입국 심사부터 스근하게 클리어하자~',
      2: '프런트에서 「니모츠 아즈캇테 모라에마스카?(짐 맡겨도 될까요?)」 한 마디면 얼리 체크인 전에도 완벽!',
      3: '따끈한 라멘 골목 입성! 「오스스메(추천) 뭐예요?」랑 「오카이케이(계산)」까지 마지데 입에 착 붙는다~',
      4: '도톤보리 네온 아래 쇼핑 대결! 「멘제이(免税) 데키마스카?」로 라이벌 콧대 꺾어주자!',
      5: '교토 등불 아래서 「샤신 톳테 이타다케마스카?(사진 찍어주실래요?)」 — 둘만의 인생샷 남길 밤이야.',
      6: '편의점 “후쿠로(봉투) 이리마스카?” 당황 금지! 약국·분실물 센터까지 즈바리(ずばり) 돌파하자.',
      7: '도톤보리 야경 보면서 현지 스몰토크랑 귀국 면세 마무리까지! 내일 본방 다이죠부(だいじょうぶ)!',
      8: '공항~맛집~면세~긴급대처까지 풀코스 완주! 이제 진짜 일본행 비행기 타러 갈 시간~',
    };
    return finalizeEp({
      ...ep,
      settingTag: ep.settingTag ? `${ep.settingTag} · 한본어` : '한본어',
      hook: hanHooksTravel[lookupDay] || ep.hook,
    });
  }

  if (theme === 'japanese_n3') {
    const youthN3 = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '도쿄행 신칸센 · 피동(受身)과 사역(使役)의 갈림길',
        bg: jp.shibuyaStation || BACKGROUNDS.youth?.cafe || bg.cafe,
        settingTag: 'N3 도쿄 챌린지 · 태 전환 & 뉘앙스',
        tags: ['n3', 'passive', 'causative', 'nuance'],
        hook: '고교 일본어 스피치 전국결선! 자연스러운 피동·사역 문형과 감정 뉘앙스로 표현력을 한 단계 끌어올린다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '사쿠라 찻집의 원서 토론 · 추측과 판단(~はず·~わけ)',
        bg: jp.tokyoCafe || BACKGROUNDS.youth?.library || bg.library,
        settingTag: '판단·확신 · ~はずだ / ~わけがない',
        tags: ['n3', 'judgment', 'conjecture'],
        hook: '근거 있는 확신 「~はず」와 당연한 귀결 「~わけ」! 헷갈리는 N3 추론 문형을 완벽히 구분한다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '아사쿠사 황혼 산책 · 접속조사와 역접(~ものの·~くせに)',
        bg: jp.asakusaDusk || ev.amusement || BACKGROUNDS.youth?.rooftop,
        settingTag: '역접·양보 · ~にもかかわらず / ~くせに',
        tags: ['n3', 'conjunction', 'concession'],
        hook: '푸른 황혼의 아사쿠사 거리, 말과 다른 속마음을 담아내는 N3 역접 표현 「~ものの·~わりに」를 마스터한다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '교토 등불 아래 라이벌 결전 · 경어 & 수수 심화',
        bg: jp.kyotoShrine || BACKGROUNDS.youth?.library,
        settingTag: 'N3 비즈니스·존경어 · 라이벌 대치',
        tags: ['n3', 'keigo', 'giving'],
        hook: '전국대회 우승 후보 라이벌의 등장! 「~ていただく·~てくださる」와 이중경어 함정을 꺾고 설욕한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '소나기 피해 젖은 역전 · 변화와 진행(~ていく·~てくる)',
        bg: jp.shibuyaStation || BACKGROUNDS.youth?.night,
        settingTag: '시점 이동 · ~ていく / ~てくる / ~つつある',
        tags: ['n3', 'aspect', 'grammar'],
        hook: '어두워지는 시부야 역전 우산 아래, 시간의 흐름과 감정의 변화를 그리는 「~ていく·~てくる」를 체득한다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '도쿄 카페의 빈칸 추론 · 부사와 한자 어휘 200',
        bg: jp.tokyoCafe || BACKGROUNDS.youth?.rooftop,
        settingTag: 'N3 핵심 부사·한자 · せっかく/まさに',
        tags: ['n3', 'adverb', 'kanji', 'vocab'],
        hook: '‘모처럼(せっかく)’과 ‘마치(まるで)’의 호응 규칙, N3 핵심 한자 음·훈독을 총정리한다.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '아사쿠사 야경 아래 최종 리허설 · 장문 독해 속독',
        bg: jp.asakusaDusk || BACKGROUNDS.youth?.morning,
        settingTag: 'N3 실전 독해 · 접속사·지시어',
        tags: ['n3', 'reading', 'comprehension'],
        hook: '내일 N3 본시험을 앞둔 D-1! 필자의 주장 단서 「~ではないだろうか」와 장문 속독 전략을 완성한다.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: 'JLPT N3 최종 관문 & 도쿄 유학 합격선',
        bg: BACKGROUNDS.youth?.exam,
        settingTag: 'N3 종합 결전 · 4가지 멀티 엔딩',
        tags: [],
        hook: '초급을 넘어 중급 원어민 감각까지 7일 완주! 도쿄행 합격 티켓과 고백의 주인공은?',
      },
    };

    const adultN3 = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '아오야마 재즈바 · N3 문형으로 여는 도쿄 파견 전야',
        bg: jp.aoyamaBar || BACKGROUNDS.adult?.bar,
        settingTag: '도쿄 본사 TF · 피동·사역·감정 뉘앙스',
        tags: ['n3', 'passive', 'causative', 'nuance'],
        hook: '도쿄 본사 협상 테이블을 앞둔 첫날 밤. 직설을 피해 품격 있게 압박하는 N3 피동·사역 뉘앙스를 익힌다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '긴자 VIP 라운지 · 확신(~はず)과 근거(~わけ)의 심리전',
        bg: jp.ginzaLounge || BACKGROUNDS.adult?.office,
        settingTag: '비즈니스 추론 · ~はずだ / ~に違いない',
        tags: ['n3', 'judgment', 'conjecture'],
        hook: '상대의 속내를 꿰뚫는 추론 문형 「~に違いない」와 「~わけではない」 부분 부정으로 주도권을 쥔다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '시부야 야경 스카이라인 · 엇갈린 본심(~ものの·~ながら)',
        bg: jp.shibuyaStation || ev.amusement || BACKGROUNDS.adult?.terrace,
        settingTag: '역접·양보 · ~にもかかわらず / ~ながらも',
        tags: ['n3', 'conjunction', 'concession'],
        hook: '알면서도 빠져드는 마음(~と知りながら)처럼, 차가운 이성과 뜨거운 감정이 교차하는 N3 역접을 다룬다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '교토 비밀 료칸 회동 · VIP 경어와 라이벌의 도발',
        bg: jp.kyotoShrine || BACKGROUNDS.adult?.lounge,
        settingTag: '비즈니스 경어 · 라이벌 압도',
        tags: ['n3', 'keigo', 'giving'],
        hook: '도쿄 임원 만찬에 끼어든 라이벌! 완벽한 겸양어 「いたしかねます」와 수수 경어로 품격 있게 제압한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '심야 아오야마 바 · 깊어지는 거리(~ていく·~つつある)',
        bg: jp.aoyamaBar || BACKGROUNDS.adult?.library,
        settingTag: '변화·진행 · ~ていく / ~一方だ',
        tags: ['n3', 'aspect', 'grammar'],
        hook: '점점 더 깊어져만 가는 감정(~深まるばかりだ)과 진행 문형을 곁들여 단둘만의 밤이 깊어간다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '아사쿠사 등불 거리 · N3 고급 부사와 뉘앙스 한자',
        bg: jp.asakusaDusk || BACKGROUNDS.adult?.terrace,
        settingTag: 'N3 부사 호응·한자 · せっかく/あいにく',
        tags: ['n3', 'adverb', 'kanji', 'vocab'],
        hook: '공교롭게도(あいにく) 내린 밤비, 모처럼(せっかく) 잡은 기회. 어른의 회화를 완성하는 핵심 부사를 정리한다.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '긴자 펜트하우스 최종 브리핑 · 비즈니스 독해 완성',
        bg: jp.ginzaLounge || ev.penthouse || BACKGROUNDS.adult?.lounge,
        settingTag: 'N3 장문 독해 · 논리 구조 최종',
        tags: ['n3', 'reading', 'comprehension'],
        hook: '내일 도쿄 본사 최종 인증 직전! 고난도 비즈니스 문건과 필자 의도 추론을 빈틈없이 마감한다.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: 'JLPT N3 최종 인증 & 도쿄 나이트 플라이트',
        bg: BACKGROUNDS.adult?.lounge,
        settingTag: 'N3 최종 결전 · 19+ 멀티 엔딩',
        tags: [],
        hook: '중급 일본어 전 영역을 정복한 7일의 밤! 완벽한 합격 뒤 두 사람을 기다리는 도쿄의 밤은?',
      },
    };

    const tbl = m === 'adult' ? adultN3 : youthN3;
    const ep = tbl[lookupDay] || tbl[1];
    if (!isHanboneo()) return finalizeEp(ep);
    const hanHooksN3 = m === 'adult'
      ? {
          1: '아오야마 재즈바에서 여는 N3 스타트! 피동·사역 뉘앙스만 잡으면 비즈니스 회화 마지데(まじで) 레벨업이야.',
          2: '긴자 VIP 라운지 심리전! 「~はず」·「~わけ」 추론으로 상대 본심을 즈바리(ずばり) 꿰뚫어 봐.',
          3: '시부야 스카이라인 아래서 「~ながらも」 역접 레슨! 알면서도 끌리는 기분, 촛토(ちょっと) 야바이(やばい)하지?',
          4: '교토 료칸에 난입한 라이벌! 고급 경어 한 방으로 사스가(さすが) 소리 나오게 깔끔히 정리하자.',
          5: '점점 빠져드는 밤(~ていく·~一方だ)! 아오야마 바에서 둘만의 텐션, 다이죠부(だいじょうぶ)?',
          6: '아사쿠사 등불 아래 「せっかく·あいにく」 부사 호응 완성! 여기까지 온 거 혼토니(ほんとに) 대단해.',
          7: '긴자 라운지 최종 리허설! N3 장문 독해까지 즈바리 돌파하고 내일 본방 가보자!',
          8: 'N3 7일 완주 오츠카레사마(おつかれさま)! 합격 뒤에 펼쳐질 도쿄의 밤이 기다리고 있어.',
        }
      : {
          1: '도쿄행 신칸센 출발! N3 피동·사역 뉘앙스 장착하면 원어민 텐션 스고이(すごい)하게 올라갈걸!',
          2: '사쿠라 찻집에서 「~はず」·「~わけ」 논리 추론! 근거 확실히 잡으면 실수 제로 다이죠부(だいじょうぶ)!',
          3: '아사쿠사 황혼 거리~ 말과 다른 속마음 담는 「~ものの·~くせに」 도키도키(どきどき)하게 익혀보자!',
          4: '교토 등불 아래 라이벌 등장! 「~ていただく」 경어랑 수수 심화로 마지데(まじで) 압승하자!',
          5: '시부야 역전 소나기 아래 「~ていく·~てくる」 변화 표현! 시간 갈수록 가까워지는 거 느끼지?',
          6: '「せっかく」·「まるで」 부사 호응이랑 N3 한자 싹 정리! 간밧테(がんばって) 외치고 가보자!',
          7: '아사쿠사 야경 보며 N3 독해 최종 점검! 필자 의도 쏙쏙 뽑아내면 합격 확정각이야!',
          8: 'JLPT N3 7일 미라클 완주! 요시(よし), 도쿄행 티켓이랑 설레는 고백 다 쟁취하자!',
        };
    return finalizeEp({
      ...ep,
      settingTag: ep.settingTag ? `${ep.settingTag} · 한본어` : '한본어',
      hook: hanHooksN3[lookupDay] || ep.hook,
    });
  }

  if (theme === 'japanese_n4') {
    const youthN4 = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '존댓말을 벗은 방과후 · 보통형(普通形) 벚꽃 찻집',
        bg: jp.tokyoCafe || BACKGROUNDS.youth?.cafe || bg.cafe,
        settingTag: '도쿄 연수 2단계 · 보통형 첫 반말',
        tags: ['n4', 'plain_form', 'quotation', 'modifier'],
        hook: '“이제 N4니까 둘만 있을 땐 편하게 보통형(普通形)으로 말해도 되지?” 설레는 거리 좁히기가 시작된다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '도쿄 교환팀 선발전 · 가능형(書ける)과 다짐',
        bg: BACKGROUNDS.youth?.library || bg.library,
        settingTag: '도서관 창가 · 가능형 & 의지형',
        tags: ['n4', 'potential', 'volitional'],
        hook: '가능 동사 「書ける·こられる」와 계획 「~つもり」를 꿰뚫으며 내년 도쿄행 위시리스트를 함께 쓴다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '대관람차 아래 조건 4대장(~と·ば·たら·なら)',
        bg: ev.amusement || BACKGROUNDS.youth?.rooftop,
        settingTag: '야간 대관람차 · 조건·양보 분기점',
        tags: ['n4', 'conditional', 'concession', 'advice'],
        hook: '“네가 일본에 간다면(行くなら)…” 상황에 따라 달라지는 4가지 조건과 아쉬움 「のに」를 가른다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '도시락 선물 오해! 수수 동사 라이벌 대치전',
        bg: jp.tokyoCafe || BACKGROUNDS.youth?.cafe,
        settingTag: 'あげる·くれる·もらう · 질투 스캔들',
        tags: ['n4', 'giving', 'benefactive'],
        hook: '라이벌이 던진 도발! “선배가 나한테 くれた 거거든!” 수수 방향과 정중 부탁 「~ていただけませんか」로 반격한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '소나기 피해 수동(雨に降られる)과 사역의 처마 아래',
        bg: jp.shibuyaStation || BACKGROUNDS.youth?.night,
        settingTag: '빗속 피신 · 수동·사역·사역수동',
        tags: ['n4', 'passive', 'causative'],
        hook: '갑작스런 비를 맞아 갇힌(雨に降られた) 저녁, 좁은 우산 아래서 「~させて」 허용과 사역수동을 마스터한다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '소문(~そうだ)과 진심(~ようだ)이 엇갈린 옥상 석양',
        bg: jp.asakusaDusk || BACKGROUNDS.youth?.rooftop,
        settingTag: '양태 vs 전문 · ~ておく / ~てしまう',
        tags: ['n4', 'conjecture', 'auxiliary'],
        hook: '떠도는 소문(전문)보다 눈앞의 표정(양태)! 시험 전 완벽 준비 「~ておく」로 막판 불안을 잠재운다.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '도쿄 홈스테이 호스트 인사 리허설 · 기초 경어 완성',
        bg: jp.kyotoShrine || BACKGROUNDS.youth?.morning,
        settingTag: '존경어·겸양어 · N4 최종 점검',
        tags: ['n4', 'keigo', 'reading'],
        hook: '내일 N4 시험 직전 마지막 예행연습! 「召し上がる(존경)」와 「参る·拝見する(겸양)」를 완벽히 구사한다.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: 'JLPT N4 파이널 스테이지 & 도쿄행 게이트',
        bg: BACKGROUNDS.youth?.exam,
        settingTag: 'N4 종합 결전 · 4가지 멀티 엔딩',
        tags: [],
        hook: '보통형부터 경어까지 7일 완주! 도쿄 교환학생 티켓과 사랑의 결말이 오늘 결정된다.',
      },
    };

    const adultN4 = {
      1: {
        epNum: 'EP.01',
        code: 'D-7',
        title: '아오야마 심야 바 · 존댓말을 벗은 보통형(普通形) 첫 잔',
        bg: jp.aoyamaBar || BACKGROUNDS.adult?.bar,
        settingTag: '도쿄 파견 전야 · 보통형 친밀 레슨',
        tags: ['n4', 'plain_form', 'quotation', 'modifier'],
        hook: '“일할 땐 데스·마스지만, 오늘 밤 단둘이 있을 땐 보통형으로 불러줘.” 아찔한 거리 좁히기가 시작된다.',
      },
      2: {
        epNum: 'EP.02',
        code: 'D-6',
        title: '도쿄 지사 합동 TF 선발전 · 가능형과 승부수',
        bg: BACKGROUNDS.adult?.office,
        settingTag: '오피스 라운지 · 가능형 & 의지형',
        tags: ['n4', 'potential', 'volitional'],
        hook: '도쿄 핵심 프로젝트 합류를 걸고 가능형 「話せる·見られる」와 결심 「~ようと思う」를 겨룬다.',
      },
      3: {
        epNum: 'EP.03',
        code: 'D-5',
        title: '롯폰기 전망대 밤바람 · 조건 4대장(~と·ば·たら·なら)',
        bg: ev.amusement || BACKGROUNDS.adult?.terrace,
        settingTag: '야간 전망대 · 조건·양보 심화',
        tags: ['n4', 'conditional', 'concession', 'advice'],
        hook: '“네가 도쿄에 남는다면(残るなら)…” 어른의 미묘한 타이밍처럼 갈리는 4가지 조건과 「のに」를 꿰뚫는다.',
      },
      4: {
        epNum: 'EP.04',
        code: 'D-4',
        title: '시크릿 선물과 라이벌의 시선 · 수수 동사 스캔들',
        bg: jp.ginzaLounge || BACKGROUNDS.adult?.lounge,
        settingTag: 'あげる·くれる·もらう · 사내 질투',
        tags: ['n4', 'giving', 'benefactive'],
        hook: '라벨이 붙은 선물 상자를 둘러싼 라이벌의 견제! “그 사람이 내게 くれた 선물” 방향 추리로 반격한다.',
      },
      5: {
        epNum: 'EP.05',
        code: 'D-3',
        title: '빗속 프라이빗 서재 · 피해 수동과 사역수동의 밤',
        bg: BACKGROUNDS.adult?.library,
        settingTag: '심야 폭우 · 수동·사역·사역수동',
        tags: ['n4', 'passive', 'causative'],
        hook: '돌발 야근 지시(残業させられる)와 쏟아진 소나기(降られる)! 둘만 남은 서재에서 숨결이 닿는다.',
      },
      6: {
        epNum: 'EP.06',
        code: 'D-2',
        title: '루프탑 테라스 · 소문(~そうだ)보다 확실한 너(~ようだ)',
        bg: jp.shibuyaStation || BACKGROUNDS.adult?.terrace || BACKGROUNDS.adult?.hotel,
        settingTag: '양태 vs 전문 · ~ておく / ~てしまう',
        tags: ['n4', 'conjecture', 'auxiliary'],
        hook: '파견팀을 둘러싼 소문(전문) 속에서도 눈빛(양태)은 거짓말하지 않는다. D-2 밤의 고백 전초전.',
      },
      7: {
        epNum: 'EP.07',
        code: 'D-1',
        title: '긴자 VIP 임원 만찬 리허설 · 비즈니스 경어 마스터',
        bg: jp.ginzaLounge || ev.penthouse || BACKGROUNDS.adult?.lounge,
        settingTag: '존경어·겸양어 · N4 VIP 실전',
        tags: ['n4', 'keigo', 'reading'],
        hook: '내일 N4 최종 인증을 앞두고 VIP 접대 리허설 돌입! 「おっしゃる」와 「申し上げる」를 실수 없이 돌파하라.',
      },
      8: {
        epNum: 'D-DAY',
        code: 'D-DAY',
        title: 'JLPT N4 파이널 & 도쿄행 보딩패스',
        bg: BACKGROUNDS.adult?.lounge,
        settingTag: 'N4 최종 결전 · 19+ 멀티 엔딩',
        tags: [],
        hook: '보통형에서 VIP 경어까지 일주일의 밤을 함께 건넌 두 사람. 최종 시험 뒤 어떤 밤이 기다릴까?',
      },
    };
    const tbl = m === 'adult' ? adultN4 : youthN4;
    const ep = tbl[lookupDay] || tbl[1];
    if (!isHanboneo()) return finalizeEp(ep);
    const hanHooks = m === 'adult'
      ? {
          1: '“오늘부터 단둘일 땐 타메구치(ため口)로 하자? 존댓말 벗는 보통형 레슨, 꽤 야바이(やばい)할 텐데~”',
          2: '도쿄 지사 합류 걸고 가능형 「話せる·見られる」 풀가동! 사스가(さすが) 소리 나오게 뽑아보자.',
          3: '“네가 도쿄에 남는다면(残るなら)…” 미묘하게 갈리는 조건 4대장, 마지데(まじで) 타이밍 승부야.',
          4: '사내 질투 터진 선물 스캔들! 「くれた vs もらった」 방향 추리로 라이벌 멘탈 깔끔히 털어버리자.',
          5: '피해 수동(降られる)에 야근 지시(させられる)까지 당한 밤! 둘만의 서재에선 다이죠부(だいじょうぶ).',
          6: '소문(전문)은 무시하고 눈앞의 너(양태)만! 「오이시소(おいしそう)」처럼 느낌부터 캐치하는 D-2 밤.',
          7: '긴자 VIP 리허설 돌입! 「おっしゃる」·「申し上げる」 경어 실수 없이 즈바리(ずばり) 돌파하자.',
          8: '보통형부터 VIP 경어까지 일주일 클리어! 오츠카레사마(おつかれさま) 다음엔 어떤 밤이 기다릴까?',
        }
      : {
          1: '“이제 N4니까 둘만 있을 땐 타메구치(ため口·반말)로 말해볼래?” 두근거리는 도키도키(どきどき) 거리 좁히기!',
          2: '가능 동사 「書ける·こられる」랑 「~つもり」 장착하고 도쿄행 위시리스트 적어보자! 요시(よし)!',
          3: '“네가 일본에 간다면(行くなら)…” 상황에 따라 갈리는 조건 4대장이랑 아쉬움 「のに」 클리어!',
          4: '라이벌의 도발! “선배가 나한테 くれた 거거든!” 혼토니(ほんとに) 마지데? 수수 동사로 반격하자!',
          5: '갑자기 비 맞은(降られた) 처마 아래! 좁은 우산 속에서 「~させて」 허용이랑 사역수동 마스터~',
          6: '소문(~そうだ)보다 눈앞 표정(~ようだ)! 시험 전 「~ておく」로 미리 준비해 두면 다이죠부(だいじょうぶ)!',
          7: 'D-DAY 직전 최종 리허설! 「召し上がる(존경)」랑 「参る·拝見する(겸양)」 혼토니 완벽하게 챙기자!',
          8: '보통형부터 경어까지 7일 완주! 간밧테(がんばって) 외치고 도쿄행 티켓이랑 고백 다 잡자!',
        };
    return finalizeEp({
      ...ep,
      settingTag: ep.settingTag ? `${ep.settingTag} · 한본어` : '한본어',
      hook: hanHooks[lookupDay] || ep.hook,
    });
  }

  // Default Japanese theme: japanese_n5
  const youthN5 = {
    1: {
      epNum: 'EP.01',
      code: 'D-7',
      title: '첫 글자 「あ」와 벚꽃 노트 · 비밀 방과후 과외',
      bg: jp.tokyoCafe || BACKGROUNDS.youth?.cafe,
      settingTag: '도쿄 교환 D-7 · 히라가나 50음도',
      tags: ['japanese', 'hiragana'],
      hook: '벚꽃 잎이 흩날리는 방과후 카페. 「あ·い·う·え·お」 첫 획부터 촉음(っ)·장음 규칙까지 1:1 교정이 시작된다.',
    },
    2: {
      epNum: 'EP.02',
      code: 'D-6',
      title: '도쿄풍 킷사텐 메뉴판 · 가타카나 주문 리허설',
      bg: jp.tokyoCafe || BACKGROUNDS.youth?.cafe,
      settingTag: '가타카나(カタカナ) · 일본 카페 인사',
      tags: ['japanese', 'katakana', 'greeting'],
      hook: '메뉴판이 온통 コーヒー·ケーキ·アイス! 헷갈리는 シ/ツ · ソ/ン을 구별하고 첫 일본어 인사를 건넨다.',
    },
    3: {
      epNum: 'EP.03',
      code: 'D-5',
      title: '노을 진 시계탑 7時(しちじ) 약속 & 지시어 대작전',
      bg: jp.shibuyaStation || BACKGROUNDS.youth?.rooftop,
      settingTag: '시각·요일 · これ/この · 부정문',
      tags: ['japanese', 'grammar', 'numbers'],
      hook: '“오늘 저녁 7時(しちじ)에 시계탑에서 만나!” 4·7·9시 예외 읽기와 지시어 코소아도를 놓치면 디저트 약속은 무효!',
    },
    4: {
      epNum: 'EP.04',
      code: 'D-4',
      title: '일어동아리 라이벌 기습 · 조사 「に·で·を」 정면 승부',
      bg: BACKGROUNDS.youth?.library,
      settingTag: '조사 정복 · 라이벌 퀴즈 대결',
      tags: ['japanese', 'particle'],
      hook: '도서관에 불쑥 나타난 라이벌의 도발! 장소 조사 「に」와 「で」, 목적격 「を」의 차이로 완벽히 꺾어준다.',
    },
    5: {
      epNum: 'EP.05',
      code: 'D-3',
      title: '교토 감성 등불 골목 산책 · 「きれい」로 전하는 진심',
      bg: jp.kyotoShrine || ev.gyeongju || BACKGROUNDS.youth?.rooftop,
      settingTag: '등불 축제 · い/な형용사 감정 표현',
      tags: ['japanese', 'adjective'],
      hook: '유카타와 등불이 어우러진 문화제 골목. い끝나도 な형용사인 「きれい·静か」로 서로를 향한 진심을 말한다.',
    },
    6: {
      epNum: 'EP.06',
      code: 'D-2',
      title: '소나기와 막차 전 · 「~てもいいですか」 심쿵 고백',
      bg: jp.shibuyaStation || BACKGROUNDS.youth?.night,
      settingTag: '동사 3그룹·て형 · 허가·희망',
      tags: ['japanese', 'verb', 'te_form', 'n5_grammar'],
      hook: '갑작스러운 비 속, 「行く→行って」 음편과 “손 잡아도 될까요?(~てもいいですか)”로 두 사람의 거리가 0cm가 된다.',
    },
    7: {
      epNum: 'EP.07',
      code: 'D-1',
      title: '출국 전야 · 가상 아사쿠사 상점가 & 오마모리 교환',
      bg: jp.asakusaDusk || BACKGROUNDS.youth?.night,
      settingTag: '일본 상점 회화 · N5 필수 한자',
      tags: ['japanese', 'kanji', 'reading'],
      hook: '내일 결전을 앞두고 아사쿠사 모의 부스로 워밍업! 「いくらですか / これを ください」와 한자 駅·安い를 마스터한다.',
    },
    8: {
      epNum: 'D-DAY',
      code: 'D-DAY',
      title: 'JLPT N5 인증 시험 & 벚꽃 비행기 티켓',
      bg: BACKGROUNDS.youth?.exam,
      settingTag: 'N5 종합 결전 · 4가지 멀티 엔딩',
      tags: [],
      hook: '히라가나 첫 획에서 N5 합격권까지 7일간의 기적! 시험장을 나서며 내밀어질 고백과 티켓의 주인공은?',
    },
  };

  const adultN5 = {
    1: {
      epNum: 'EP.01',
      code: 'D-7',
      title: '아오야마 출장 프로젝트 D-7 · 심야 재즈바 히라가나 과외',
      bg: jp.aoyamaBar || BACKGROUNDS.adult?.bar,
      settingTag: '심야 벨벳 바 · 히라가나 50음도',
      tags: ['japanese', 'hiragana'],
      hook: '다음 주 도쿄 아오야마 론칭 파티를 앞둔 자정. 나란히 앉아 칵테일 잔 옆에 「あ·い·う·え·お」 50음도 노트를 편다.',
    },
    2: {
      epNum: 'EP.02',
      code: 'D-6',
      title: '긴자 라운지 가타카나 메뉴판 · 은밀한 주문 리허설',
      bg: jp.ginzaLounge || BACKGROUNDS.adult?.lounge,
      settingTag: '가타카나(カタカナ) · 라운지 인사',
      tags: ['japanese', 'katakana', 'greeting'],
      hook: '영문 대신 전부 칵테일·디저트 가타카나로 적힌 VIP 바 메뉴! 「シ/ツ·ソ/ン」을 가려내며 은은한 시선을 나눈다.',
    },
    3: {
      epNum: 'EP.03',
      code: 'D-5',
      title: '도쿄 미팅 스케줄 & 7時(しちじ) 프라이빗 시계 약속',
      bg: jp.shibuyaStation || BACKGROUNDS.adult?.terrace || BACKGROUNDS.youth?.rooftop,
      settingTag: '시각 예외 · 지시어 & 부정문',
      tags: ['japanese', 'grammar', 'numbers'],
      hook: '도쿄 현지 미팅과 오늘 밤 7시(しちじ) 테라스 약속을 동시에 잡기 위한 숫자·시각·지시어 실전 테스트.',
    },
    4: {
      epNum: 'EP.04',
      code: 'D-4',
      title: '임원실 라이벌 견제 · 조사 「に·で·を」 완벽 제압',
      bg: BACKGROUNDS.adult?.office,
      settingTag: '조사 정밀 타격 · 사내 라이벌전',
      tags: ['japanese', 'particle'],
      hook: '도쿄 출장 자리를 노리는 라이벌이 들이민 함정 질문! 장소 「に vs で」와 방향 「へ」의 완벽한 설명으로 압도한다.',
    },
    5: {
      epNum: 'EP.05',
      code: 'D-3',
      title: '교토풍 료칸 라운지 · 「きれいだね」 형용사 직구 고백',
      bg: jp.kyotoShrine || ev.gyeongju || BACKGROUNDS.adult?.library,
      settingTag: '야간 산책 · い/な형용사 감정선',
      tags: ['japanese', 'adjective'],
      hook: '조용한 등불 아래 단둘만의 산책. 「静か(조용해)」와 「きれい(예뻐)」 같은 예외 な형용사로 속마음을 건드린다.',
    },
    6: {
      epNum: 'EP.06',
      code: 'D-2',
      title: '마지막 전철이 끊긴 호텔 라운지 · 「ここに いても いい?」',
      bg: jp.ginzaLounge || BACKGROUNDS.adult?.terrace || BACKGROUNDS.adult?.lounge,
      settingTag: '동사 변신·て형 · ~てもいいですか',
      tags: ['japanese', 'verb', 'te_form', 'n5_grammar'],
      hook: '동사 ます·て형 음편을 모두 통과한 밤. “오늘 밤 여기 조금 더 있어도 돼?(いても いい?)” 심박이 치솟는다.',
    },
    7: {
      epNum: 'EP.07',
      code: 'D-1',
      title: '아오야마 출국 전야 · 아파트 프라이빗 레슨 & 한자 총정리',
      bg: jp.asakusaDusk || BACKGROUNDS.adult?.apartment,
      settingTag: '도쿄 현지 회화 · N5 한자 최종',
      tags: ['japanese', 'kanji', 'reading'],
      hook: '여권과 항공권 옆에서 마지막 와인을 기울이며 「駅·安い」 한자와 「これを ください」 실전 회화를 완성한다.',
    },
    8: {
      epNum: 'D-DAY',
      code: 'D-DAY',
      title: 'JLPT N5 어른의 최종 평가 & 아오야마의 밤',
      bg: BACKGROUNDS.adult?.lounge,
      settingTag: 'N5 종합 결전 · 19+ 멀티 엔딩',
      tags: [],
      hook: '왕초보 히라가나에서 당당한 일본어 비즈니스 대화까지 7일의 완주. 합격을 축하할 짜릿한 밤의 엔딩은?',
    },
  };

  const tbl = m === 'adult' ? adultN5 : youthN5;
  const ep = tbl[lookupDay] || tbl[1];
  if (!isHanboneo()) return finalizeEp(ep);
  const hanHooksN5 = m === 'adult'
    ? {
        1: '아오야마 론칭 일주일 전 자정! 칵테일 옆에서 「あ·い·う·え·お」 히라가나부터 스근하게 스타트~',
        2: '메뉴판이 온통 가타카나(カタカナ) 투성이! 「シ/ツ·ソ/ン」 구분하고 바 주문까지 스무스하게 가보자.',
        3: '도쿄 미팅이랑 오늘 밤 7시(しちじ) 테라스 데이트! 시각 예외 틀리면 나, 촛토(ちょっと) 삐질지도?',
        4: '도쿄 출장 노리는 라이벌의 함정 질문! 「に vs で」 깔끔한 한방으로 콧대 꺾고 마지데(まじで) 압도해.',
        5: '등불 아래 단둘의 밤산책~ 「키레이(きれい)다네」 「시즈카(静か)다네」 な형용사 직구로 심쿵 주의!',
        6: '막차 끊긴 호텔 라운지! 「이테모 이이(いても いい)?」 허가 문형 던지면 거절 못 하는 밤이야.',
        7: '여권 옆 와인 한 잔 기울이며 「이쿠라 데스카」·「고레오 쿠다사이」까지! 내일 본방 다이죠부(だいじょうぶ)!',
        8: '히라가나 왕초보에서 7일 만에 비즈니스 회화까지! 스고이(すごい) 완주 뒤에 기다릴 밤의 엔딩은?',
      }
    : {
        1: '벚꽃 날리는 방과후 카페! 히라가나 「あ·い·う·え·お」 첫 획부터 촉음(っ)까지 텐션 올려서 가보자!',
        2: '메뉴판이 전부 가타카나(カタカナ)! 「シ/ツ·ソ/ン」 함정 피해서 킷사텐 첫 주문 혼토니(ほんとに) 성공시켜 봐!',
        3: '“오늘 저녁 7시(しちじ)에 시계탑!” 4·7·9시 예외랑 「고레·소레·아레」 틀리면 디저트 패스래~',
        4: '도서관 라이벌 기습 등장! 장소 「に vs で」 완벽 구분으로 라이벌 앞에서 사스가(さすが) 인증받자!',
        5: '등불 반짝이는 문화제 골목! 「키레이(きれい)」랑 「시즈카(静か)」로 두근거리는 진심을 전해볼까?',
        6: '소나기 피해 멈춘 정류장! 「이쿠→잇테」 음편이랑 “손 잡아도 될까?(~ても いい?)” 도키도키(どきどき) 찬스!',
        7: 'D-DAY 전야 아사쿠사 부스 워밍업! 「고레오 쿠다사이」랑 한자 駅·安い 챙기면 합격은 떼어 놓은 당상!',
        8: '히라가나 첫 글자부터 N5 합격권까지 7일의 미라클! 간밧테(がんばって) 외치고 벚꽃 티켓 쟁취하자!',
      };
  return finalizeEp({
    ...ep,
    settingTag: ep.settingTag ? `${ep.settingTag} · 한본어` : '한본어',
    hook: hanHooksN5[lookupDay] || ep.hook,
  });
}

export function getJapaneseMorningScript({ theme, day = 1, totalDays = 14, mode = 'youth', bf, featured, firstConceptTitle = '', playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const d = Math.max(1, Number(day || 1));
  const dLabel = d >= td ? 'D-1' : `D-${Math.max(1, td + 1 - d)}`;
  const isN4 = theme === 'japanese_n4';
  const isN3 = theme === 'japanese_n3';
  const isTravel = theme === 'japanese_travel';

  const narN5Ext = {
    8: `[${dLabel} · 가족 호칭과 조수사] 남의 어머니(お母さん)와 내 어머니(母), 그리고 인원(人)·매수(枚)·병(本)·마리(匹) 조수사를 완벽히 구별한다.`,
    9: `[${dLabel} · 의문사와 빈도부사] いつ·どこ·だれ·いくら 의문 질문과 あまり·ぜんぜん 뒤에 반드시 부정이 붙는 호응 규칙을 정리한다.`,
    10: `[${dLabel} · 진행과 요청·금지] 「지금 기다리고 있어요(待っています)」와 정중 요청 「~てください」·금지 「~ないでください」를 다진다.`,
    11: `[${dLabel} · 비교·최상급·선호] 「Aより Bのほうが」 비교 표현, 최상급 「いちばん」, 好き·上手·ほしい까지 감정과 취향을 완성한다.`,
    12: `[${dLabel} · 목적·순서·경험] 이동 목적 「~に行く」, 순서 「~てから」, 나열 「~たり~たり」, 경험 「~たことがある」을 연결한다.`,
    13: `[${dLabel} · N5 한자 30자 & 접속어] 자연·동사·방향 한자의 음·훈독 짝과 そして·しかし·だから 논리 접속사를 정리한다.`,
    14: `[${dLabel} · D-1 N5 최종 파이널] 14일 대장정의 마지막 오전! 안내문·메모 독해와 청해 함정 포인트를 최종 점검한다.`,
  };

  const narN4Ext = {
    8: `[${dLabel} · 자타동사 & ~てある] 閉まる/閉める 같은 자타동사 짝꿍과 의도적 결과 상태 「~てある」 vs 자동사+「~ている」을 구분한다.`,
    9: `[${dLabel} · 난이·정도·시도] 「~やすい·~にくい」, 과도함 「~すぎる」, 시도 「~てみる」와 후회 「~てしまう」를 실전에 녹인다.`,
    10: `[${dLabel} · 복합동사 & 습관] 「~始める·~続ける·~忘れる」 복합동사와 능력 변화 「~ようになる」, 습관 다짐 「~ようにする」을 익힌다.`,
    11: `[${dLabel} · 의문사+か/も & 이유·목적] 何か·だれでも 표현과 객관 이유 「~ので」 vs 의지 목적 「~ために」·「~ように」를 가른다.`,
    12: `[${dLabel} · 추론 5대장 비교] ~でしょう·~はず·~ようだ·~らしい·~そうだ 다섯 가지 추측의 확신도와 근거를 완벽 구분한다.`,
    13: `[${dLabel} · N4 실전 경어 회화] 전화·방문·접객 현장에서 바로 쓰는 「~ていただけますか」와 존경어·겸양어 조합을 완성한다.`,
    14: `[${dLabel} · D-1 N4 문장배열 & 독해] 14일 과정 마지막 오전! 별표(★) 어순 배열과 중문 지시어 해독을 최종 점검한다.`,
  };

  const narN3Ext = {
    8: `[${dLabel} · 시간·계기 심화] 「~うちに·~最中に·~とたん(に)·~ばかりだ」 순간·지속 시간 접속의 미묘한 제약을 짚는다.`,
    9: `[${dLabel} · 가정·조건 심화] 「~としたら·~としても·~さえ~ば·~ことなしに」 고급 조건문을 완벽히 다듬는다.`,
    10: `[${dLabel} · 대상·기준·관점] 「~に対して·~にとって·~に関して·~をもとに」 논설·비즈니스 필수 문형을 익힌다.`,
    11: `[${dLabel} · 부가·대비·강조] 「~だけでなく·~ばかりか·~一方で·~反面·~こそ」 입체적인 강조·대비 문장을 훈련한다.`,
    12: `[${dLabel} · 판단·당위·우려] 「~ざるを得ない·~かねない·~っけ·~にちがいない」 화자의 태도와 심리를 포착한다.`,
    13: `[${dLabel} · N3 관용·의태어·쿠션어] 원어민이 사랑하는 관용구·의태어와 정중 비즈니스 쿠션어 「恐れ入りますが」를 익힌다.`,
    14: `[${dLabel} · D-1 N3 장문 논리 파이널] 14일 과정 최종 오전! 중·장문 접속어와 필자 주장 「~ではないだろうか」를 마무리한다.`,
  };

  const narTravelExt = {
    8: `[${dLabel} · 이자카야·스시 커스텀] 기본 안주 오토오시(お通し), 음료 무제한(飲み放題), 오마카세·카페 디테일 주문을 연습한다.`,
    9: `[${dLabel} · 료칸 & 온천 에티켓] 노천탕(露天風呂), 대절탕 예약, 유카타 옷깃 방향과 가이세키 저녁 회화를 다듬는다.`,
    10: `[${dLabel} · 신칸센 & 지연 대응] 후지산 뷰 창가 좌석(窓側 E석) 발권, 대형 수하물 예약, 지연·환불 문의를 익힌다.`,
    11: `[${dLabel} · 테마파크 & 박물관] USJ/디즈니 익스프레스 패스, 대기열 확인, 한국어 음성 가이드 대여 표현을 연습한다.`,
    12: `[${dLabel} · 드러그스토어 & 돈키호테] 약품·화장품 효능 질문, 전자제품 100V 전압·보증, 면세 봉인 규정을 정복한다.`,
    13: `[${dLabel} · 병원 & 유실물 긴급] 병원 증상 설명(熱がある·痛い), 알레르기 전달, 유실물 센터 신고 회화를 다진다.`,
    14: `[${dLabel} · D-1 렌터카 & 귀국 파이널] 14일 여행 회화 마지막 날! 주유소 가득 채우기(満タン)와 공항 수하물 초과 대응으로 완성한다.`,
  };

  const narN5 = {
    1: m === 'adult'
      ? `[${dLabel} · 도쿄 프로젝트 1일차] 다음 주 아오야마 론칭 출장을 앞두고, 아침 라운지 테이블에 50음도 연습장이 놓였다.`
      : `[${dLabel} · 도쿄 교환학생 7일 작전] 아침 햇살이 스며든 교실 창가. 오늘 첫 걸음은 히라가나(ひらがな) 「あ·い·う·え·お」부터다.`,
    2: `[${dLabel} · 가타카나 & 인사] 킷사텐 메뉴판과 일본 현지 첫 인사를 대비해 가타카나(カタカナ)와 「おはようございます」를 입에 붙일 아침이다.`,
    3: `[${dLabel} · 시각과 지시어] 약속 시간을 틀리지 않기 위한 숫자·시각 예외(4時·7時·9時)와 지시어(これ·それ·あれ)를 정리할 차례다.`,
    4: `[${dLabel} · 조사 집중 공략] 문장의 뼈대를 세우는 일본어 핵심 조사 「は·を·の·に·で」! 오늘 오후 라이벌 도발에 대비해 예열한다.`,
    5: `[${dLabel} · 형용사 표현] 감정과 풍경을 일본어로 묘사하는 い형용사·な형용사 활용! 「きれい」 같은 함정 단어까지 정확히 짚는다.`,
    6: `[${dLabel} · 동사와 て형] 드디어 회화의 핵심인 동사 3그룹·て형 음편과 「~てもいいですか(허가)」를 마스터하는 날이다.`,
    7: `[${dLabel} · 출국 전야 D-1] 일본 상점·지하철 실전 회화와 N5 필수 한자(駅·安い·行く)를 총정리할 마지막 오전 브리핑이다.`,
  };

  const narN4 = {
    1: `[${dLabel} · JLPT N4 1일차] N5의 존댓말(です·ます)을 한 꺼풀 벗고, 원어민처럼 자연스러운 보통형(普通形)을 익힐 아침이다.`,
    2: `[${dLabel} · 가능형 & 의지형] “일본어로 자유롭게 말할 수 있다(話せる)” 가능 동사와 다짐의 의지형(お단+う)을 다듬는다.`,
    3: `[${dLabel} · 조건 4대장] 상황에 따라 미세하게 갈리는 일본어 조건문 「~と·~ば·~たら·~なら」를 완벽히 해부한다.`,
    4: `[${dLabel} · 수수 동사 방향] “내가 주다(あげる)·나에게 주다(くれる)·내가 받다(もらう)”! 헷갈리면 오해가 생기는 방향 문법을 정리한다.`,
    5: `[${dLabel} · 수동 & 사역] 억울한 피해 수동(雨に降られる)부터 사역(させる)·사역수동(させられる)까지 단숨에 관통한다.`,
    6: `[${dLabel} · 양태 vs 전문] 눈으로 본 추측(おいしそうだ)과 전해 들은 소문(降るそうだ), 보조동사 「~ておく·~てしまう」를 정리한다.`,
    7: `[${dLabel} · D-1 경어 완결] VIP 만찬과 시험 직전! 존경어(召し上がる) vs 겸양어(参る·拝見する) 최종 점검에 들어간다.`,
  };

  const narN3 = {
    1: `[${dLabel} · JLPT N3 1일차] 중급 일본어의 첫 관문! 피동·사역의 뉘앙스 차이와 감정의 결을 살리는 문형을 정리할 아침이다.`,
    2: `[${dLabel} · 추론 & 확신] 근거 있는 추측 「~はずだ」와 당연한 결론 「~わけだ」, 부분 부정 「~わけではない」를 정밀 구분한다.`,
    3: `[${dLabel} · 역접 & 양보] 말과 속마음이 교차하는 N3 역접 표현 「~ものの·~わりに·~くせに·~にもかかわらず」를 익힌다.`,
    4: `[${dLabel} · 고급 경어 & 수수] 비즈니스 현장에서 품격을 지키는 「~ていただく·~てくださる」와 이중경어 함정을 점검한다.`,
    5: `[${dLabel} · 변화 & 진행] 시점의 흐름을 담는 「~ていく·~てくる」와 진행·변화 「~つつある·~一方だ」를 정리한다.`,
    6: `[${dLabel} · N3 부사 & 한자] 문장 호응을 결정짓는 「せっかく·まるで·あいにく」와 N3 빈출 한자 어휘를 총정리한다.`,
    7: `[${dLabel} · D-1 N3 장문 독해] 내일 N3 본시험을 앞둔 마지막 오전! 접속사 단서와 필자의 주장 추론을 최종 점검한다.`,
  };

  const narTravel = {
    1: `[${dLabel} · 일본 여행 1일차] 공항 도착부터 입국 심사, Suica·IC카드 충전, 신칸센 특급권 발권까지 첫 관문을 정리할 아침이다.`,
    2: `[${dLabel} · 호텔 체크인] 프런트 여권 제시부터 얼리 짐 보관(預かってもらえますか)과 어메니티 요청을 입에 익힌다.`,
    3: `[${dLabel} · 맛집 & 이자카야 주문] 라멘 골목과 카페에서 인원수(名), 알레르기, 추천 메뉴, 계산(お会計) 표현을 연습한다.`,
    4: `[${dLabel} · 면세 쇼핑 & 시착] 백화점·드럭스토어에서 면세(免税), 사이즈·색상 교환, 카드 결제 회화를 다듬는다.`,
    5: `[${dLabel} · 길 찾기 & 사진 부탁] 역 환승 방향을 묻고, 관광지에서 정중히 사진 촬영을 부탁하는 핵심 문장을 익힌다.`,
    6: `[${dLabel} · 편의점·약국·긴급 대처] 편의점 응대부터 약국 증상 말하기, 분실물 센터 신고까지 돌발 상황 대비 특훈이다.`,
    7: `[${dLabel} · D-1 스몰토크 & 귀국] 현지인과의 유쾌한 리액션, 여행 에티켓, 귀국 공항 면세 수속으로 마무리한다.`,
  };

  const remDays = Math.max(1, td + 1 - d);
  const bfLines = isHanboneo()
    ? (m === 'adult'
      ? [
          `“오하요(おはよう), ${playerName}! 도쿄 출국까지 D-${remDays}인데 텐션 다이죠부(だいじょうぶ)? 오늘 분량만 끝내면 현장에서도 즈바리(ずばり) 통할 거야.”`,
          `“오츠카레(おつかれ), ${playerName}! 간밤 복습 덕분에 얼굴에 여유가 넘치네? 일본어 실력만큼 파트너 케미도 마지데(まじで) 기대되는걸~”`,
        ]
      : [
          `“오하요(おはよう), ${playerName}! 도쿄 교환 테스트까지 딱 D-${remDays}! 오늘 노트 정리하면 혼토니(ほんとに) 현지 가도 되겠는데?”`,
          `“오하요 고자이마스(おはようございます), ${playerName}! 오늘도 이치방(いちばん·1등)으로 일찍 왔네! 이 텐션이면 JLPT 싹 다 클리어각이야!”`,
        ])
    : (m === 'adult'
      ? [
          `“おはようございます, ${playerName}! 도쿄 출국까지 딱 ${remDays}일 남았어. 오늘 분량만 끝내면 현장에서도 안 떨릴 거야.”`,
          `“${playerName}, 간밤 복습 덕분에 표정이 여유로운데? 일본어 실력만큼 파트너와의 케미도 기대되는걸.”`,
        ]
      : [
          `“おはようございます, ${playerName}! 도쿄 교환 테스트까지 D-${remDays}! 오늘 노트 정리하면 진짜 현지 갈 수 있겠는데?”`,
          `“${playerName}, 오늘도 아침부터 일찍 왔네! 이 기세면 시험 합격까지 한 번에 뚫겠어!”`,
        ]);

  const partnerLine = isHanboneo()
    ? (isTravel
      ? m === 'adult'
        ? `“오하요, ${playerName}. 이번 도쿄·오사카 여행에선 「${firstConceptTitle}」 한 마디만 즈바리(ずばり) 꺼내도 현지인 취급받을 수 있어. 발음부터 맞춰볼래?”`
        : `“오하요(おはよう), ${playerName}! 도쿄·오사카 여행 가서 당황 안 하려면 「${firstConceptTitle}」부터 입에 착 붙여야지! 나랑 실전 연습 스타트하자~”`
      : isN3
      ? m === 'adult'
        ? `“오하요, ${playerName}. 이젠 N3 중급이야. 「${firstConceptTitle}」 같은 고급 뉘앙스까지 살려서, 도쿄 본사에서도 스고이(すごい)하게 통하는 일본어 보여줄래?”`
        : `“오하요(おはよう), ${playerName}! N4까지 뚫었으니 이제 N3 중급! 「${firstConceptTitle}」만 겟(ゲット)하면 원서도 드라마도 마지데(まじで) 술술 들릴걸!”`
      : isN4
      ? m === 'adult'
        ? `“오하요, ${playerName}. 이젠 N4 레벨이야. 「${firstConceptTitle}」 같은 미묘한 뉘앙스 살려서, 스고이(すごい)한 어른의 일본어 한 번 들려줄래?”`
        : `“오하요(おはよう), ${playerName}! N5 기초는 이미 퍼펙트잖아? 오늘 「${firstConceptTitle}」만 내 걸로 킵해두면 일본인 친구랑도 막힘없이 수다 가능!”`
      : day === 1
        ? m === 'adult'
          ? `“${playerName}, 시작이 반이잖아? 히라가나 「あ·い·う·え·お」부터 🔊 발음 듣기 눌러보면서 내 옆에서 유쿠리(ゆっくり·천천히) 따라 읽어봐.”`
          : `“킨쵸(きんちょう·긴장) 풀고 ${playerName}! 히라가나 「あ·い·う·え·お」부터 🔊 발음 듣기 탁 누르고 나랑 이치니산(いちにさん) 스타트하자!”`
        : day === 2
          ? `“${playerName}, 어제 히라가나 감 딱 잡았지? 오늘은 일본 킷사텐 메뉴판 읽는 가타카나랑 「오하요 고자이마스(おはようございます)」 입에 착 붙여보자!”`
          : `“요시(よし), ${playerName}! 오늘은 「${firstConceptTitle}」 차례야. 개념 카드 보고 발음도 직접 들으면서 확실하게 겟(ゲット)하고 넘어가자.”`)
    : (isTravel
      ? m === 'adult'
        ? `“${playerName}, 도쿄·오사카 현지에서 바로 쓰는 실전 회화야. 「${firstConceptTitle}」부터 자연스럽게 소리 내어 익혀두자.”`
        : `“${playerName}, 일본 여행 가서 막힘없이 말하려면 「${firstConceptTitle}」부터 입에 붙여야 해! 나랑 현지 상황극처럼 연습해 보자!”`
      : isN3
      ? m === 'adult'
        ? `“${playerName}, 이제 N3 중급 단계야. 「${firstConceptTitle}」처럼 문맥의 결을 가르는 표현으로 품격 있는 일본어를 들려줘.”`
        : `“${playerName}, N4를 넘어 N3 중급이야! 오늘 「${firstConceptTitle}」만 내 걸로 만들면 일본어 원서와 회화가 한층 자연스러워질 거야.”`
      : isN4
      ? m === 'adult'
        ? `“${playerName}, 이젠 N4 단계야. 「${firstConceptTitle}」처럼 미묘한 뉘앙스가 담긴 표현으로 진짜 어른의 일본어를 들려줘.”`
        : `“${playerName}, N5 기초는 완벽해! 오늘 「${firstConceptTitle}」만 내 걸로 만들면 일본인 친구랑도 막힘없이 수다 떨 수 있어.”`
      : day === 1
        ? m === 'adult'
          ? `“${playerName}, 시작이 반이야. 히라가나 「あ·い·う·え·お」부터 🔊 발음 듣기 버튼 눌러가며 내 목소리 옆에서 천천히 따라 읽어봐.”`
          : `“${playerName}, 긴장 풀고! 히라가나 「あ·い·う·え·お」부터 입으로 소리 내어 읽고 🔊 발음 듣기도 누르면서 나랑 같이 시작하자!”`
        : day === 2
          ? `“${playerName}, 히라가나 감 잡았지? 오늘은 일본 킷사텐 메뉴판 읽는 가타카나랑 「おはようございます」 인사를 완벽히 익혀보자!”`
          : `“${playerName}, 좋아! 오늘은 「${firstConceptTitle}」 차례야. 개념 카드 보고 발음도 직접 들으면서 확실히 짚고 넘어가자.”`);

  const baseNar = isTravel ? narTravel : isN3 ? narN3 : isN4 ? narN4 : narN5;
  const extNar = isTravel ? narTravelExt : isN3 ? narN3Ext : isN4 ? narN4Ext : narN5Ext;
  const activeNar = { ...baseNar, ...extNar };

  return {
    narration: activeNar[d] || activeNar[1],
    bfLine: bfLines[(d - 1) % bfLines.length],
    partnerLine,
    conceptLines: isHanboneo()
      ? [
          `첫 번째 키 포인트 「${firstConceptTitle || '오늘의 포인트'}」 — 소리와 쓰임새를 머릿속에 콕(こく) 박아두자!`,
          `두 번째 키 포인트 — 바로 뒤 회화 이벤트랑 퀴즈에서 마지데(まじで) 결정적 힌트가 될 거야.`,
          `세 번째 핵심 개념 — 오늘 오후 실전 에피소드까지 이어질 결정적 한 방이니까 확실히 킵해 두자!`,
        ]
      : [
          `첫 번째 일본어 핵심 「${firstConceptTitle || '오늘의 포인트'}」 — 소리와 쓰임을 함께 머리에 새겨두자.`,
          `두 번째 일본어 핵심 — 바로 뒤 회화 이벤트와 퀴즈에서 결정적인 힌트가 될 거야.`,
          `세 번째 핵심 개념 — 오늘 에피소드 실전까지 이어지는 마무리 포인트야.`,
        ],
    warmupIntro: isHanboneo()
      ? (m === 'adult'
        ? '“「하이(はい)」라고 고개만 끄덕이지 말고, 감각 딱 살아있을 때 워밍업 퀴즈 하나 즈바리(ずばり) 맞혀봐.”'
        : '“「간밧테!(がんばって！)」 방금 본 일본어 개념, 미니 퀴즈 하나로 가볍게 체크해 볼까?”')
      : (m === 'adult'
        ? '“「はい(네)」라고 답만 하지 말고, 방금 익힌 감각이 살아있을 때 확인 문제 하나 바로 맞혀봐.”'
        : '“「がんばって！(화이팅!)」 방금 본 일본어 개념, 워밍업 퀴즈 하나로 가볍게 테스트해 볼까?”'),
    warmupPrompt: isHanboneo()
      ? '“방금 짚은 일본어 포인트야! 속으로 소리 내보면서 정답을 쏙 골라봐~”'
      : '“방금 짚은 일본어 포인트야. 소리 내듯 떠올리며 정답을 골라봐!”',
    wrapupLine: isHanboneo()
      ? (m === 'adult'
        ? `“「오츠카레사마(おつかれさま)」. 오전 레슨은 여기까지! 이따 밤엔 오늘 에피소드가 기다리고 있으니까… 기대하고 와, 마지데(まじで)?”`
        : `“「요쿠 데키마시타!(よく できました！)」 오전 개념 완벽 클리어! 이따 방과후엔 누가 먼저 말 걸어올지 골라봐~”`)
      : (m === 'adult'
        ? `“「おつかれさま(수고했어)」. 오전 레슨은 여기까지. 이따 저녁엔 오늘 에피소드가 기다리고 있으니까… 기대하고 와.”`
        : `“「よく できました！(참 잘했어!)」 오전 개념 완료! 방과후엔 누가 먼저 말을 걸어올지 선택해 봐!”`),
    bannerKicker: isTravel ? `${dLabel} · JAPAN TRAVEL BRIEFING` : `${dLabel} · JAPANESE PROJECT`,
    bannerTitle: isHanboneo()
      ? (isTravel ? '실전 일본 여행 한본어 레슨' : isN3 ? 'JLPT N3 한본어 모닝 레슨' : isN4 ? 'JLPT N4 한본어 모닝 레슨' : '왕초보~N5 한본어 모닝 레슨')
      : (isTravel ? '일본 여행 실전 오전 레슨' : isN3 ? 'JLPT N3 오전 개념 레슨' : isN4 ? 'JLPT N4 오전 개념 레슨' : '왕초보~N5 오전 개념 레슨'),
  };
}

export function getJapaneseDateScript({ theme, day = 1, totalDays = 14, mode = 'youth', char, rival, bf, profile, playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const d = Math.max(1, Number(day || 1));
  const cName = char?.name || '파트너';
  const rName = rival?.name || '라이벌';

  if (d >= 8 && d <= td && EXT_JP_EPISODES[theme]?.[d]) {
    const [settingTag, epTitle, epHook] = EXT_JP_EPISODES[theme][d];
    const epNum = `EP.${String(d).padStart(2, '0')}`;
    const han = isHanboneo();
    const fmtText = (txt) => String(txt || '').replaceAll('{name}', playerName);
    const extScript = getExtendedJapaneseDateScript({
      theme,
      d,
      day: d,
      char,
      rival,
      bf,
      profile: profile || { name: playerName, mode: m },
      hanboneo: han,
      epHook,
      settingTag,
      isAdult: m === 'adult',
      formatDialogueText: fmtText,
    });
    if (extScript) return extScript;

    const isTravel = theme === 'japanese_travel';
    const actWord = d <= 11 ? 'ACT III 심화 코스' : 'ACT IV 파이널 스퍼트';
    const voice = getCharacterVoice(char, d <= 11 ? 3 : 4, d, { playerName });
    const spots = [
      '「きみ と いっしょに なら、ぜんぜん むずかしく ない よ。」 (너와 함께라면 전혀 어렵지 않아.)',
      '「きのう より きょう、もっと じょうずに なった ね！」 (어제보다 오늘 훨씬 능숙해졌네!)',
      '「また ひとつ、だいじな 約束(やくそく) が ふえた ね。」 (또 하나, 소중한 약속이 늘었네.)',
    ];
    return {
      openNar: `[${epNum} · ${actWord}] ${epTitle}. ${epHook}`,
      openLine: voice?.morningGreeting || (han
        ? `“${playerName}, 「오츠카레!(おつかれ！)」 ${d}일차 ${settingTag} 현장이야. 오늘 포인트도 마지데(まじで) 즈바리(ずばり) 꿰뚫어 보자!”`
        : `“${playerName}, 오늘 ${epNum}에서는 「${epTitle}」를 실전처럼 연습해 보자! 나만 믿고 따라와!”`),
      sceneBeat: `${epTitle}의 무대 위에서 ${cName}이(가) 노트를 펼치며 나란히 발음과 문형 뉘앙스를 맞춰준다.`,
      q0: han
        ? '“오늘 핵심 1차 테스트! 방금 배운 표현 떠올리며 스근하게 골라봐~”'
        : '“오늘 핵심 1차 확인! 방금 익힌 문형과 표현을 떠올리며 답을 골라봐.”',
      c1Heading: `${epTitle}의 결정적 순간, ${cName}의 시선이 한층 깊게 닿는다.`,
      c1A: isTravel
        ? `“「${playerName}, 다음 일본 여행 코스도 꼭 네 옆자리로 予約(예약)할게」 웃으며 말한다”`
        : `“「きみ と いっしょに がんばれて よかった」(너랑 함께 힘낼 수 있어 좋았어)” 진심을 전한다`,
      c1AResp: han
        ? '“혼토니(ほんとに)?! 갑자기 직구 일본어 던지면 내 심장 도키도키(どきどき)해서 못 참잖아…”'
        : '“정말? 갑자기 그렇게 다정한 일본어를 들려주면 나까지 설레서 미소가 멈추질 않아.”',
      c1B: '방금 배운 핵심 표현과 비교 포인트를 깔끔히 읊으며 실전을 마무리한다',
      c1BResp: han
        ? '“사스가(さすが)! 발음부터 활용까지 완전 100점이야! 이 기세로 바로 밀어붙이자!”'
        : '“역시 대단해! 발음부터 쓰임새까지 빈틈이 하나도 없네.”',
      jpSpotlight: spots[(d - 8) % spots.length],
      q1: han
        ? '“후반 실전 퀴즈까지 깔끔히 클리어하고 다이죠부(だいじょうぶ) 인증받자!”'
        : '“후반 응용 문제까지 완벽하게 돌파하고 오늘 챕터를 마무리하자!”',
      c2Heading: `${d === td ? '14일 대장정의 마지막 노을' : '하루가 저물어 가는 고요한 저녁'}, 서로에게 한 걸음 다가선다.`,
      c2A: '“오늘도 네 덕분에 한 단계 성장했어. 내일도 잘 부탁해” 손끝을 맞잡는다',
      c2AResp: han
        ? '“모치론(もちろん)! 내일 챕터도 내가 제일 먼저 옆에서 기다리고 있을게!”'
        : '“물론이지! 내일 챕터에서도 제일 먼저 네 옆에서 응원하고 있을게.”',
      closeLine:
        d >= td
          ? han
            ? `“드디어 ${td}일 완주 직전이야! 「이요이요 아시타가 혼방!(いよいよ あした が 本番！)」”`
            : `“드디어 ${td}일 과정을 모두 건너왔네. 「いよいよ あした が 本番！(드디어 내일이 결전!)」”`
          : han
            ? `“${d}일차 완벽 클리어! 「마타 아시타(また あした)」 — 내일 ${d + 1}일차도 기대해!”`
            : `“${d}일차 챕터 완료! 「また あした(내일 또 봐)」 — 내일 더 깊어질 이야기도 기대해줘.”`,
    };
  }

  if (theme === 'japanese_travel') {
    const travelYouth = {
      1: {
        openNar: '[EP.01] 도쿄 하네다·간사이 공항 도착 게이트! 낯선 안내판과 IC카드 개찰구 앞에서 두 사람의 일본 자유여행이 시작된다.',
        openLine: `“${playerName}, 「とうちゃく しました！(도착했어요!)」 입국 심사 때 ‘관광입니다(観光 です)’랑 Suica 충전 표현부터 먼저 써먹어 보자!”`,
        sceneBeat: `캐리어 옆에서 티켓 발권기를 보며 ${cName}과(와) 나란히 특급열차 노선표를 확인한다.`,
        q0: '“첫 미션! 공항 입국 심사 목적 말하기랑 IC카드·특급권 표현부터 골라봐!”',
        c1Heading: '개찰구 앞 전광판이 반짝이고 출발 벨 소리가 울린다.',
        c1A: '“「きみ と いっしょなら、どこへ でも 行けるよ」(너랑 같이라면 어디든 갈 수 있어)” 웃으며 말한다',
        c1AResp: '“어머, 출발 전부터 그런 여행 로맨스 대사를 쓰면 내 심장이 신칸센보다 빨리 뛰잖아!”',
        c1B: '“「この 電車は 東京駅に 止まりますか？」(이 열차 도쿄역에 서나요?)” 실전 질문을 정확히 연습한다',
        c1BResp: '“완벽해! 일본 역에서 급행·특급 헷갈릴 때 딱 쓰는 1순위 문장이야.”',
        jpSpotlight: `“「これから 七日間、よろしく おねがい します！」 (앞으로 7일간, 잘 부탁해요!)”`,
        q1: '“신칸센 지정석/자유석과 교통패스 질문 퀴즈도 가뿐히 넘겨보자!”',
        c2Heading: '열차가 도심을 향해 미끄러지듯 달리기 시작한다.',
        c2A: '창밖 풍경을 보며 “내일 호텔 체크인할 때도 내가 든든하게 앞장설게” 말한다',
        c2AResp: '“응! 네가 옆에 있으면 짐이 아무리 무거워도 든든하지.”',
        c2B: '공항~시내 이동 필수 표현 3가지를 노트에 정리한다',
        c2BResp: '“1일차 공항 통과 완료! 내일 호텔 체크인 편도 기대해!”',
        closeLine: `“첫날부터 여행 텐션 최고였어! 「おつかれさま！」”`,
      },
      2: {
        openNar: '[EP.02] 세련된 도쿄·오사카 호텔 로비. 체크인 시간보다 일찍 도착해 프런트 직원에게 짐 보관과 방 요청을 건넬 차례다.',
        openLine: `“「チェックイン おねがい します。」 체크인 전에 짐부터 맡길 땐 「荷物(にもつ) を 預かって もらえますか？」 — 입에 꼭 붙여!”`,
        sceneBeat: `로비 소파에 잠깐 앉아 ${cName}과(와) 여권을 챙기며 어메니티·와이파이 질문 표현을 맞춰본다.`,
        q0: '“호텔 카운터 1단계! 체크인 인사와 짐 보관 요청 문장부터 맞혀봐!”',
        c1Heading: '카드키를 받아 들고 엘리베이터로 향하는 순간.',
        c1A: '“「部屋(へや) は となり 同士(どうし) が いいな」(방은 서로 옆방이면 좋겠네)” 장난스레 속삭인다',
        c1AResp: '“뭐야~ 갑자기 옆방이면 밤에도 자꾸 문 두드릴 거잖아? …싫진 않지만!”',
        c1B: '“「朝食(ちょうしょく) は 何時 から ですか？」(조식은 몇 시부터인가요?)” 필수 질문을 확인한다',
        c1BResp: '“조식이랑 체크아웃 시간 확인까지! 여행 고수 센스가 돋보이네.”',
        jpSpotlight: `“「もし 困った こと が あったら、いつでも よんで ね。」 (혹시 곤란한 일 있으면 언제든 불러줘.)”`,
        q1: '“어메니티 추가·타월 요청과 체크아웃 연장 표현까지 체크하자!”',
        c2Heading: '호텔 라운지 창밖으로 저녁 노을이 번진다.',
        c2A: '“짐도 풀었으니 내일 저녁엔 따뜻한 라멘 골목 가자” 약속한다',
        c2AResp: '“콜! 내가 진짜 로컬 라멘 맛집 골라뒀으니까 기대해도 좋아.”',
        c2B: '호텔 프런트 핵심 표현 4문장을 한 번 더 소리 내 읽는다',
        c2BResp: '“완벽한 체크인이었어! 내일 미식 투어에서 만나!”',
        closeLine: `“오늘 밤 푹 쉬고 내일 라멘 먹으러 가자~ 「おやすみ！」”`,
      },
      3: {
        openNar: '[EP.03] 붉은 제등이 따뜻하게 빛나는 라멘 요코초(ラーメン横丁)! 고소한 육수 향이 골목 가득 퍼진다.',
        openLine: `“「いらっしゃいませ！ 何名様(なんめいさま) ですか？」 — 둘이니까 ‘후타리(二人·二名)’! 알레르기 빼달라고 하는 말도 꼭 챙겨야 해.”`,
        sceneBeat: `작은 나무 카운터에 나란히 앉아 ${cName}과(와) 메뉴판을 보며 추천 메뉴와 계산 멘트를 맞춘다.`,
        q0: '“식당 입장 첫 관문! 인원수(名) 말하기와 추천 메뉴(おすすめ) 주문 퀴즈!”',
        c1Heading: '김이 모락모락 나는 라멘 두 그릇이 눈앞에 놓였다.',
        c1A: '“「きみ と 食べる ラーメン が いちばん おいしい！」(너랑 먹는 라멘이 제일 맛있어!)” 웃으며 젓가락을 든다',
        c1AResp: '“라멘 한 그릇에 그렇게 웃어주면… 다음 맛집 투어도 평생 같이 가고 싶어지잖아.”',
        c1B: '“「これ は ぬいて いただけますか？」(이 재료는 빼주실 수 있나요?)” 알레르기 요청 표현을 연습한다',
        c1BResp: '“못 먹는 재료·고수 빼기까지 매끄럽게 말하다니! 현지인 급이야.”',
        jpSpotlight: `“「ごちそうさま でした！ 本当に おいしかった です。」 (잘 먹었습니다! 정말 맛있었어요.)”`,
        q1: '“물(お水) 부탁하기, 추가 주문, 그리고 계산 「お会計 おねがい します」까지 클리어!”',
        c2Heading: '배부르게 가게를 나서며 골목 바람이 포근하게 감싼다.',
        c2A: '“디저트도 내가 살게, 내일 도톤보리 쇼핑도 같이 가자” 말한다',
        c2AResp: '“좋아! 내일 쇼핑할 땐 면세 혜택까지 야무지게 챙기자.”',
        c2B: '식당·카페 주문 필수 표현을 메모장에 저장한다',
        c2BResp: '“이제 일본 어떤 맛집을 가도 주문 걱정 제로야!”',
        closeLine: `“오늘 미식 데이트 진짜 행복했어! 「また あした ね！」”`,
      },
      4: {
        openNar: `[EP.04] 화려한 네온사인이 강물에 비치는 오사카 도톤보리 쇼핑 거리! 그때 아는 척하며 나타난 라이벌 ${rName}이(가) 쇼핑 회화로 시비를 건다.`,
        openLine: `“어라, 면세(免税) 조건이랑 시착(試着) 표현도 모르고 쇼핑하러 온 건 아니지?” 라이벌의 도발에 ${cName}이(가) 눈을 반짝인다.`,
        rivalLine: `“${playerName}, 계산대에서 점원이 ‘신용카드 일시불이세요?’ 물을 때 어버버할 거면 쇼핑백은 내가 대신 들어줄까?”`,
        rivalRespond: `“사양할게, ${rName}! 「免税 できますか？(면세 되나요?)」랑 「試着 しても いい ですか？(입어봐도 될까요?)」는 ${playerName}이(가) 이미 완벽하거든!”`,
        q0: '“라이벌 앞에서 보여줘! 면세(免税) 조건과 사이즈·색상 문의 퀴즈!”',
        c1Heading: `쇼윈도 앞에서 ${cName}과(와) 시선이 마주치며 승부욕이 불타오른다.`,
        c1A: '“「この 色、きみ に とても 似合う よ」(이 색, 너한테 정말 잘 어울려)”라며 쿨하게 시착(試着)을 부탁한다',
        c1AResp: '“라이벌 앞에서 그렇게 다정하게 골라주면… 내 마음은 이미 네 거잖아!”',
        c1B: '“「一括払い(いっかつばらい) で おねがい します」(일시불로 해주세요)” 결제 멘트를 깔끔히 읊는다',
        c1BResp: '“일시불·영수증·봉투 요청까지 완벽해! 라이벌 얼굴 구겨진 거 봤어?”',
        jpSpotlight: `“「きみ への おみやげ、どれ に しようか な。」 (너한테 줄 선물, 뭘로 고를까.)”`,
        q1: '“시착 가능 여부와 교환·환불 주의 표현까지 완벽히 제압하자!”',
        c2Heading: '기세가 꺾인 라이벌이 떠나고 도톤보리 다리 위에 둘만 남았다.',
        c2A: '“네가 아까 멋지게 내 편 들어줘서 쇼핑이 두 배로 즐거웠어” 웃는다',
        c2AResp: '“내 여행 메이트 건드리는 건 절대 못 참지. 이 선물도 네 거야!”',
        c2B: '면세(Tax-Free) 여권 제시 체크리스트를 점검한다',
        c2BResp: '“4일차 쇼핑 대결 완승! 내일은 교토 등불 길 찾기야.”',
        closeLine: `“도톤보리 야경보다 네가 더 빛났어! 내일 교토에서 만나~”`,
      },
      5: {
        openNar: '[EP.05] 붉은 도리이와 석등이 빛나는 교토 야간 산책로. 역 환승 출구를 찾고 현지인에게 둘만의 사진 한 장을 부탁할 시간이다.',
        openLine: `“「すみません、駅 は どちら ですか？」 길 묻는 표현이랑 「写真 を 撮って いただけませんか？」 — 둘만의 인생샷 남기려면 필수지!”`,
        sceneBeat: `안내 지도를 함께 들여다보며 ${cName}과(와) 방향(まっすぐ·右·左)과 예약 확인 문장을 연습한다.`,
        q0: '“길 묻기 기본! ‘똑바로·오른쪽·왼쪽’ 방향과 출구 찾기 퀴즈!”',
        c1Heading: '등불이 가장 예쁘게 비치는 신사 돌계단 앞, 카메라를 꺼내 들었다.',
        c1A: '“「すみません、二人 の 写真 を 撮って いただけませんか？」” 정중히 부탁해 나란히 선다',
        c1AResp: '“찰칵 소리 날 때 살짝 내 어깨 쪽으로 기대는 거… 나 심장 터질 뻔했어.”',
        c1B: '“「予約 を 確認 したい のですが」(예약을 확인하고 싶은데요)” 레스토랑·입장권 확인 문장을 짚는다',
        c1BResp: '“예약자명 말하기랑 시간 확인까지 막힘없네! 정말 든든해.”',
        jpSpotlight: `“「この 写真、ずっと たいせつ に する ね。」 (이 사진, 계속 소중히 간직할게.)”`,
        q1: '“전철 환승(乗り換え) 질문과 소요 시간 「どのくらい かかりますか」 체크!”',
        c2Heading: '고즈넉한 교토 밤거리를 나란히 걸으며 역으로 돌아간다.',
        c2A: '“방금 찍은 투샷, 내 배경화면으로 해도 돼?” 조심스레 묻는다',
        c2AResp: '“당연하지! 나도 똑같이 해둘 건데?”',
        c2B: '방향 어휘(まっすぐ·角·信号)를 마지막으로 복습한다',
        c2BResp: '“이제 일본 어디서든 길 잃을 일은 없겠다! 내일 편의점·약국 편도 파이팅!”',
        closeLine: `“교토 밤산책 최고였어! 「おやすみなさい」~”`,
      },
      6: {
        openNar: '[EP.06] 밤이 깊어가는 아사쿠사 골목 편의점과 드럭스토어! 여행 중 갑작스러운 두통이나 분실물 같은 돌발 상황을 대비한다.',
        openLine: `“편의점 직원이 「レジ袋(ぶくろ) ご利用(りよう) ですか？」 물어보면 당황하지 말고! 약국 증상 말하기랑 분실물 표현도 챙기자.”`,
        sceneBeat: `따뜻한 캔음료를 손에 쥐여주며 ${cName}이(가) 증상 표현(頭が 痛い·熱が ある)과 긴급 문장을 짚어준다.`,
        q0: '“편의점 단골 질문 3종! 봉투·데우기(温め)·수저/젓가락 표현 퀴즈!”',
        c1Heading: '편의점을 나와 가로등 아래서 호빵을 반씩 나누어 든다.',
        c1A: '“「きみ が そばに いれば、どんな ハプニング も だいじょうぶ！」(네가 곁에 있으면 어떤 돌발상황도 괜찮아!)” 웃는다',
        c1AResp: '“그 말 진짜 따뜻하다… 나도 네가 아프거나 물건 잃어버리면 제일 먼저 달려갈게.”',
        c1B: '“「財布(さいふ) を なくして しまいました」(지갑을 잃어버렸어요)” 분실물 센터 핵심 문장을 외운다',
        c1BResp: '“‘~て しまいました’ 유감 표현까지 자연스럽게 쓰다니! 위기 대처 100점이야.”',
        jpSpotlight: `“「むり しないで ね。いつも わたしが 守って あげる から。」 (무리하지 마. 항상 내가 지켜줄 테니까.)”`,
        q1: '“약국 증상 표현(배탈·감기·반창고)과 긴급 도움 「助けて ください」 체크!”',
        c2Heading: '아사쿠사 밤바람이 잦아들며 이제 내일이면 D-1 최종 마무리다.',
        c2A: '“오늘 챙겨준 따뜻한 음료 덕분에 피로가 다 녹았어” 말한다',
        c2AResp: '“다행이다! 내일 마지막 스몰토크랑 귀국 면세까지 깔끔히 끝내자.”',
        c2B: '긴급 연락처와 약국 필수 단어 5개를 메모한다',
        c2BResp: '“6일차 돌발 대처 완벽 마스터! 내일 파이널에서 보자!”',
        closeLine: `“오늘도 정말 고생했어! 「おやすみ、いい 夢を！」”`,
      },
      7: {
        openNar: '[EP.07] 귀국을 하루 앞둔 오사카 도톤보리 야경 앞! 현지인과 자연스럽게 어울리는 스몰토크, 여행 에티켓, 귀국 면세를 총정리한다.',
        openLine: `“「なるほど！(그렇군요!)」 「すごい ですね！(대단하네요!)」 — 리액션 한 마디랑 팁 문화 없음 같은 에티켓만 알아도 현지 여행 만족도가 두 배야!”`,
        sceneBeat: `7일간의 여행 회화 노트를 펼쳐놓고 공항 텍스리펀 카운터와 마지막 인사 표현을 리허설한다.`,
        q0: '“현지인 리액션과 일본 식당/온천 에티켓(お通し·노팁) 퀴즈!”',
        c1Heading: '도톤보리 강물에 반사되는 네온 불빛 아래, 7일간의 여행 회화가 완성됐다.',
        c1A: '“「この 七日間、きみ と の 旅行 準備 が 一番 の 思い出 だ よ」(이 7일간, 너와의 여행 준비가 최고의 추억이야)” 진심을 전한다',
        c1AResp: '“나도! 내일 최종 테스트 통과하면, 이제 진짜 도쿄랑 오사카 비행기표 예매하러 가자!”',
        c1B: '“「免税 の 手続き(てつづき) は どこ ですか？」(면세 수속은 어디인가요?)” 귀국 공항 표현을 마무리한다',
        c1BResp: '“공항 출국 수속부터 면세 확인까지 1도 빈틈이 없네!”',
        jpSpotlight: `“「あした 試験 が 終わったら、ほんとう の 旅行 に でかけよう！」 (내일 시험 끝나면, 진짜 여행을 떠나자!)”`,
        q1: '“일본 여행 회화 전범위 최종 파이널 체크! 유종의 미를 거두자!”',
        c2Heading: '반짝이는 야경을 뒤로하고 내일 D-DAY를 약속한다.',
        c2A: '“내일 시험 끝나고 공항 게이트처럼 웃으면서 만나자” 손가락을 건다',
        c2AResp: '“약속! 누구보다 먼저 달려가서 반겨줄게.”',
        c2B: '7일치 핵심 회화 10문장을 마지막으로 훑어본다',
        c2BResp: '“완벽해! 내일 D-DAY 당당히 만점 받고 만나자!”',
        closeLine: `“여행 회화 7일 완주 축하해! 내일 「がんばろう！(화이팅!)」”`,
      },
    };

    const travelAdult = {
      1: {
        openNar: '[EP.01] 도쿄행 심야 라운지와 시부야행 특급 열차 플랫폼. 입국 수속부터 IC카드·신칸센 지정석까지 품격 있는 여행의 서막이 열린다.',
        openLine: `“${playerName}, 「ようこそ 東京へ(도쿄에 오신 걸 환영해요)。」 입국 목적 답변이랑 그린샤·특급열차 티켓팅부터 우아하게 통과해 볼까?”`,
        sceneBeat: `캐리어 손잡이 위로 맞닿는 시선 속, ${cName}이(가) 공항 철도와 Suica 충전 문장을 나긋하게 짚어준다.`,
        q0: '“첫 테스트야. 공항 입국 심사 답변과 IC카드·특급권 표현부터 맞춰봐.”',
        c1Heading: '네온이 비치는 승강장, 출발 안내음이 은은하게 울린다.',
        c1A: '“「あなた と 一緒 なら、どこへ でも 行きたい です」(당신과 함께라면 어디든 가고 싶어요)” 낮게 속삭인다',
        c1AResp: '“출발 첫날부터 그런 어른스러운 직구라니… 이번 여행, 꽤 위험하고 달콤하겠는걸?”',
        c1B: '“「この 特急 は 新宿 に 止まりますか？」(이 특급은 신주쿠에 정차하나요?)” 정확히 발음한다',
        c1BResp: '“톤도 발음도 완벽해. 현지 비즈니스맨처럼 자연스럽네.”',
        jpSpotlight: `“「今夜 から の 旅、わたし だけ に 集中 して ください。」 (오늘 밤부터의 여행, 나에게만 집중해 주세요.)”`,
        q1: '“신칸센 지정석·수하물 구역 예약 표현까지 깔끔히 마무리하자.”',
        c2Heading: '도심 야경 속으로 열차가 부드럽게 미끄러진다.',
        c2A: '“내일 부티크 호텔 체크인도 내가 완벽하게 에스코트할게” 말한다',
        c2AResp: '“기대하고 있을게. 네 옆자리만큼은 아무에게도 양보 못 하지.”',
        c2B: '공항·교통 핵심 표현 3가지를 메모에 정리한다',
        c2BResp: '“1일차 완벽 클리어. 내일 아오야마 체크인 편에서 만나.”',
        closeLine: `“오늘 밤 푹 쉬어. 「また あしたの 夜 に」.”`,
      },
      2: {
        openNar: '[EP.02] 아오야마의 은은한 부티크 호텔 라운지. 프라이빗 체크인과 짐 보관, 고층 뷰 룸 요청을 자연스럽게 건네는 밤이다.',
        openLine: `“「チェックイン を おねがい します。」 체크인 전 짐 보관은 「荷物 を 預かって いただけますか？」 — 어른의 여행은 정중함이 무기야.”`,
        sceneBeat: `바 카운터 옆 컨시어지 데스크 앞에서 여권 제시와 레이트 체크아웃 요청 문장을 맞춘다.`,
        q0: '“호텔 체크인 1관문! 짐 보관 요청과 예약 확인 표현부터 맞혀봐.”',
        c1Heading: '프라이빗 룸 키 두 개가 테이블 위에 나란히 놓였다.',
        c1A: '“「今夜、レイト チェックアウト に できますか？」(오늘 밤 레이트 체크아웃 될까요?)” 나긋하게 웃으며 묻는다',
        c1AResp: '“어머, 체크아웃을 늦추자는 말은… 내일 아침도 여유롭게 함께 보내고 싶다는 뜻으로 들어도 될까?”',
        c1B: '“「静かな 高層階 の 部屋 を おねがい します」(조용한 고층 방으로 부탁해요)” 정중히 요청한다',
        c1BResp: '“현지 호텔리어들도 감탄할 만큼 세련된 어휘 선택이야.”',
        jpSpotlight: `“「今夜 は、この 部屋 で ゆっくり 話しましょう か。」 (오늘 밤은, 이 방에서 천천히 이야기할까요.)”`,
        q1: '“어메니티 요청과 룸서비스·조식 안내 질문까지 돌파하자.”',
        c2Heading: '도심 불빛이 창밖으로 번지며 2일차 밤이 깊어진다.',
        c2A: '“내일 밤엔 골목 안쪽 심야 라멘·이자카야에서 한 잔 하자” 제안한다',
        c2AResp: '“좋아. 숨겨둔 단골 카운터 자리 예약해 둘게.”',
        c2B: '호텔 컨시어지 표현 노트를 깔끔히 저장한다',
        c2BResp: '“2일차 체크인 완벽했어. 내일 미식의 밤 기대해.”',
        closeLine: `“오늘 밤은 좋은 꿈 꿔. 「おやすみ、いい 夢 を」.”`,
      },
      3: {
        openNar: '[EP.03] 아오야마 골목 끝 따뜻한 등불이 반기는 심야 라멘 요코초 & 이자카야! 오마카세 주문과 페어링 계산의 시간이다.',
        openLine: `“「おまかせ で おねがい します。」 주인장 추천 주문부터 알레르기 제외, 그리고 우아한 계산 멘트 「お会計 おねがい します」까지 마스터해 보자.”`,
        sceneBeat: `카운터석에서 어깨가 살짝 닿을 거리로 앉아 사케 메뉴와 주문 일본어를 속삭인다.`,
        q0: '“미식 카운터 1단계! 인원수(名)와 추천 메뉴·재료 제외 요청 퀴즈!”',
        c1Heading: '따뜻한 사케 잔과 정갈한 요리가 테이블을 채운다.',
        c1A: '“「あなた と の 乾杯 が いちばん ぜいたく ですね」(당신과의 건배가 가장 호사스럽네요)” 잔을 부딪친다',
        c1AResp: '“일본어로 그렇게 속삭이면 술보다 네 목소리에 먼저 취해버리잖아.”',
        c1B: '“「別々 で お会計 できますか？」(따로 계산 가능한가요?)” 실전 계산 옵션을 정확히 짚는다',
        c1BResp: '“일괄 계산과 분할 계산까지 깔끔하네. 현업 출장에서도 100점이야.”',
        jpSpotlight: `“「おいしかった です。また 必ず 来ます ね。」 (맛있었어요. 꼭 다시 올게요.)”`,
        q1: '“예약 인원 변경과 계산서(領収書) 요청 표현까지 마무리하자!”',
        c2Heading: '골목 바람을 맞으며 다음 일정을 기약한다.',
        c2A: '“내일 도톤보리·긴자 쇼핑할 땐 내가 어울리는 선물 골라줄게” 말한다',
        c2AResp: '“기대되네. 네 안목만큼은 절대 의심 안 해.”',
        c2B: '식당·바 필수 표현 4가지를 다시 복습한다',
        c2BResp: '“3일차 미식 코스 완주! 내일은 면세 쇼핑 라이벌전이야.”',
        closeLine: `“오늘 밤 정말 근사했어. 「また あした！」”`,
      },
      4: {
        openNar: `[EP.04] 네온이 황홀하게 빛나는 오사카 도톤보리 & VIP 면세 라운지. 사내 라이벌 ${rName}이(가) 면세 수속 실력을 시험하겠다며 가로막는다.`,
        openLine: `“면세 카운터랑 사이즈·시착(試着) 요청도 못 하면서 VIP 쇼핑 에스코트를 맡겠다고?” 라이벌의 냉소에 ${cName}이(가) 차갑게 미소 짓는다.`,
        rivalLine: `“${playerName}, 여권 제시랑 소비세 면제 조건도 헷갈리면서 여기서 명품 결제할 수 있겠어?”`,
        rivalRespond: `“걱정 접어둬, ${rName}. 「免税 手続き おねがい します」부터 시착·결제 수단까지 ${playerName}은(는) 이미 완벽하니까.”`,
        q0: '“라이벌의 콧대를 꺾어줄 한 수! 면세(免税) 조건과 시착 요청 퀴즈!”',
        c1Heading: `VIP 피팅 룸 앞에서 ${cName}과(와) 시선이 마주친다.`,
        c1A: '“「これ、試着 しても いい ですか？ あなた に 見て ほしくて。」(입어봐도 될까요? 당신에게 보여주고 싶어서.)” 대담하게 말한다',
        c1AResp: '“라이벌 코앞에서 그런 눈빛으로 말하면… 오늘 밤 내가 다 사줄 수밖에 없잖아.”',
        c1B: '“「もう少し 小さい サイズ は あります か？」(조금 더 작은 사이즈 있나요?)” 유창하게 응수한다',
        c1BResp: '“사이즈·컬러 문의에 카드 일시불까지 완벽해. 라이벌이 완전히 밀렸네!”',
        jpSpotlight: `“「どんな ブランド より、きみ の 笑顔 が いちばん 似合う よ。」 (어떤 브랜드보다 네 미소가 가장 잘 어울려.)”`,
        q1: '“면세 봉투 개봉 금지 규칙과 결제 수단 표현까지 완벽히 제압하자!”',
        c2Heading: '라이벌이 사라진 야경 다리 위, 고요한 여운이 흐른다.',
        c2A: '“오늘 내 편에 서서 빛내줘서 고마워” 손을 잡는다',
        c2AResp: '“내 파트너니까 당연하지. 내일 교토 야간 산책은 더 특별할 거야.”',
        c2B: '면세 쇼핑 주의사항을 깔끔히 체크한다',
        c2BResp: '“4일차 완승! 내일 교토 등불 거리에서 만나.”',
        closeLine: `“오늘 밤 정말 짜릿했어. 「おやすみ」.”`,
      },
      5: {
        openNar: '[EP.05] 붉은 등불이 길게 드리워진 교토 신사 산책로. 길 안내 질문과 고급 레스토랑 예약 확인, 그리고 둘만의 사진 부탁이 이어진다.',
        openLine: `“「すみません、予約 した ○○ です。」 예약 확인부터 길 묻기, 사진 부탁까지 — 여유로운 말투가 어른의 매력이지.”`,
        sceneBeat: `등불 아래서 ${cName}의 어깨에 코트를 살짝 걸쳐주며 방향 전치사와 예약 표현을 맞춘다.`,
        q0: '“길 묻기 & 환승 질문 「どこ で 乗り換えます か？」 퀴즈부터 돌파!”',
        c1Heading: '등불 빛이 두 사람의 실루엣을 감싸는 조용한 돌다리 앞.',
        c1A: '“「二人 の 写真 を 撮って いただけませんか？」(두 사람 사진 좀 찍어주시겠어요?)”라며 가까이 당겨 선다',
        c1AResp: '“이렇게 가까이 붙으면 사진보다 내 심장 뛰는 소리가 먼저 찍히겠어…”',
        c1B: '“「7時 に 予約 を 変更 できますか？」(7시로 예약 변경 될까요?)” 실전 문장을 확인한다',
        c1BResp: '“시간 변경과 인원 변경까지 매끄럽네! 비즈니스 트립도 문제없겠어.”',
        jpSpotlight: `“「きみ と 歩く 夜 の 京都 は、まるで 映画 みたい だ ね。」 (너와 걷는 밤의 교토는, 마치 영화 같네.)”`,
        q1: '“역 출구(出口) 방향과 택시 목적지 전달 표현까지 완료하자!”',
        c2Heading: '돌다리 위에서 밤공기를 마시며 발걸음을 맞춘다.',
        c2A: '“방금 찍은 사진, 우리 둘만 간직하자” 속삭인다',
        c2AResp: '“응, 다른 사람한텐 절대 안 보여줄 비밀 사진이야.”',
        c2B: '교통·예약 핵심 표현을 스마트폰에 메모한다',
        c2BResp: '“5일차도 우아하게 클리어! 내일 밤은 편의점·약국 돌발 대처야.”',
        closeLine: `“이 밤이 계속 이어졌으면 좋겠네. 「また あした」.”`,
      },
      6: {
        openNar: '[EP.06] 비 내리는 아사쿠사 심야 거리. 늦은 밤 편의점·드럭스토어 쇼핑과 예상치 못한 분실물·컨디션 난조 대처법을 익힌다.',
        openLine: `“「温めます か？(데워드릴까요?)」 편의점 질문부터 약국에서 ‘두통약 있나요?’ 묻는 말까지—위기일수록 차분한 일본어가 빛나지.”`,
        sceneBeat: `따뜻한 차를 건네며 ${cName}이(가) 증상 설명과 분실물 센터 신고 표현을 귓가에 짚어준다.`,
        q0: '“심야 편의점 & 드럭스토어 필수 질문 퀴즈부터 해결하자!”',
        c1Heading: '빗소리가 잔잔한 처마 아래, 우산 하나를 함께 나눠 쓴다.',
        c1A: '“「わたし の カサ、いっしょ に 入りません か？」(제 우산 같이 쓰실래요?)” 낮게 묻는다',
        c1AResp: '“비 오는 밤에 그런 말 들으면… 우산 밖으로 나갈 생각이 전혀 안 들잖아.”',
        c1B: '“「パスポート を なくした みたい です」(여권을 잃어버린 것 같아요)” 긴급 신고 문장을 연습한다',
        c1BResp: '“여권·지갑 분실과 경찰서/분실물 센터 요청까지 침착하게 완벽해.”',
        jpSpotlight: `“「どんな トラブル が あっても、わたし が そば に いる から 安心 して。」 (무슨 일이 있어도 내가 곁에 있으니 안심해.)”`,
        q1: '“약국 증상 설명과 알레르기·긴급 도움 요청 표현까지 클리어!”',
        c2Heading: '비가 잦아들고 내일이면 드디어 D-1 최종 마무리다.',
        c2A: '“네가 곁에서 챙겨주니까 낯선 도쿄 밤도 전혀 안 무섭네” 웃는다',
        c2AResp: '“앞으로 어떤 여행을 떠나도 내 자리는 항상 네 옆이야.”',
        c2B: '긴급 대처 문장 5개를 최종 체크한다',
        c2BResp: '“6일차 돌발 상황 완벽 방어! 내일 도톤보리 전야에서 만나.”',
        closeLine: `“오늘 밤도 수고했어. 「ゆっくり やすんで ね」.”`,
      },
      7: {
        openNar: '[EP.07] 귀국 전날 밤, 도톤보리 강변이 내려다보이는 루프탑 라운지. 현지 스몰토크와 여행 에티켓, 귀국 면세 마무리 리허설이다.',
        openLine: `“「お気 に 召しました か？(마음에 드셨나요?)」 현지 스몰토크 리액션과 공항 출국·면세 수속까지 끝내면 진짜 여행 마스터야.”`,
        sceneBeat: `여권과 보딩 패스 케이스를 정리하며 일주일간 쌓아온 여행 회화를 잔잔한 미소로 복습한다.`,
        q0: '“현지 에티켓·스몰토크 리액션 및 귀국 면세 수속 퀴즈!”',
        c1Heading: '오사카의 야경이 잔 속에 일렁이며 마지막 밤이 깊어간다.',
        c1A: '“「試験 が 終わったら、ふたり だけ の 秘密 旅行 に 行こう」(시험 끝나면 둘만의 비밀 여행 떠나자)” 고백한다',
        c1AResp: '“그 제안, 거절할 이유가 하나도 없지. 내일 평가 끝나자마자 바로 출발할까?”',
        c1B: '“「保安 検査場 は どちら ですか？」(보안검색대는 어느 쪽인가요?)” 귀국 공항 표현을 마무리한다',
        c1BResp: '“출국 수속부터 면세 텍스리펀까지 한 치의 빈틈도 없네.”',
        jpSpotlight: `“「七日間、あなた と の 時間 が いちばん ぜいたく な 旅 でした。」 (7일간, 당신과의 시간이 가장 호사스러운 여행이었어요.)”`,
        q1: '“일본 여행 회화 전범위 최종 파이널 테스트! 완벽하게 끝내자!”',
        c2Heading: '루프탑의 불빛을 뒤로하고 내일 D-DAY를 기약한다.',
        c2A: '“내일 결과 나오면 가장 먼저 내 품으로 와” 속삭인다',
        c2AResp: '“응, 라운지 문 앞에서 제일 먼저 기다리고 있을게.”',
        c2B: '7일치 핵심 여행 회화 카드를 마지막으로 스캔한다',
        c2BResp: '“완벽한 준비야. 내일 D-DAY에서 승리를 건배하자!”',
        closeLine: `“「あした、待ってる よ(내일, 기다리고 있을게)」. 좋은 꿈 꿔.”`,
      },
    };

    const tbl = m === 'adult' ? travelAdult : travelYouth;
    const base = tbl[day] || tbl[1];
    if (!isHanboneo()) return base;

    const hanTravelOverride = {
      1: {
        openLine: `“${playerName}, 「도쿄 토우챠쿠!(とうちゃく！)」 입국 심사에서 ‘칸코우 데스(観光 です)’랑 스이카(Suica) 충전부터 즈바리(ずばり) 써먹어 보자~”`,
        c1AResp: '“어머, 출발 첫날부터 그런 여행 멘트 던지면 내 심장이 신칸센보다 빨라지잖아?”',
        closeLine: `“1일차 공항 미션 완전 클리어! 「오츠카레사마(おつかれさま)！」”`,
      },
      2: {
        openLine: `“「체크인 오네가이시마스(チェックイン おねがい します)。」 짐 먼저 맡길 땐 「니모츠 아즈캇테 모라에마스카?(荷物 預かって もらえますか？)」 필수야~”`,
        closeLine: `“호텔 회화도 깔끔히 겟(ゲット)! 내일 라멘 골목 가자~ 「오야스미(おやすみ)」!”`,
      },
      3: {
        openLine: `“「이랏샤이마세! 난메이사마?(何名様？)」 — 둘이면 ‘후타리(二人)’! 추천 메뉴 「오스스메」랑 계산 「오카이케이(お会計)」까지 마지데 입에 착 붙는다!”`,
        closeLine: `“오늘 라멘 데이트 사스가(さすが) 최고였어! 「마타 아시타(また あした)」!”`,
      },
      4: {
        openLine: `“「멘제이(免税) 데키마스카?」랑 「시챠쿠(試着) 시테모 이이 데스카?」도 모르면서 쇼핑하겠다고?” 라이벌 도발에 ${cName}이(가) 차갑게 웃는다.`,
        rivalLine: `“${playerName}, 계산대에서 점원이 ‘잇카츠바라이(일시불)?’ 물으면 당황할 거면서 무슨 면세 쇼핑이야~ 촛토(ちょっと) 무리 아냐?”`,
        rivalRespond: `“무슨 소리야, ${rName}! 「멘제이(免税)」랑 「잇카츠바라이(一括払い)」까지 ${playerName}이(가) 방금 완벽히 마스터했거든!”`,
        closeLine: `“도톤보리 쇼핑 라이벌전 완승! 오늘 밤 톡에서 기분 좋게 수다 떨자~”`,
      },
      5: {
        openLine: `“「스미마센, 에키와 도치라?(駅 は どちら？)」 길 묻기랑 「샤신 톳테 이타다케마스카?(写真 撮って いただけませんか？)」는 교토 데이트 치트키지!”`,
        closeLine: `“교토 등불 아래 투샷 마지데(まじで) 레전드였어! 「오야스미나사이」!”`,
      },
      6: {
        openLine: `“편의점 알바가 「부쿠로(袋·봉투) 이리마스카?」 물어도 노 당황! 약국 증상 말하기랑 분실물 표현까지 즈바리(ずばり) 정리하자~”`,
        closeLine: `“돌발 상황 방어까지 다이죠부(だいじょうぶ)! 내일 도톤보리 피날레에서 만나!”`,
      },
      7: {
        openLine: `“「나루호도!(なるほど！)」 「스고이 데스네!(すごい ですね！)」 리액션이랑 귀국 공항 면세 수속까지 겟(ゲット)하면 여행 준비 100% 끝!”`,
        closeLine: `“7일 완주 사스가(さすが)! 내일 D-DAY 「간바로우!(がんばろう！)」”`,
      },
    };
    return { ...base, ...(hanTravelOverride[day] || {}) };
  }

  if (theme === 'japanese_n3') {
    const n3Youth = {
      1: {
        openNar: '[EP.01] 노을이 물드는 도쿄행 신칸센 플랫폼. 고교 일본어 스피치 전국결선 연습 첫날, N3 중급 뉘앙스의 막이 오른다.',
        openLine: `“${playerName}, 「いよいよ 本格的(ほんかくてき)な 日本語だね！」 N3부터는 피동(受身)과 사역(使役)의 섬세한 감정선을 살려야 해.”`,
        sceneBeat: `발차 안내 방송이 울리는 역전에서, ${cName}과(와) 나란히 앉아 중급 문형 카드를 펼쳤다.`,
        q0: '“첫 관문! 피해 피동 「~られる」와 사역 「~させる」의 핵심 구분부터 맞혀봐!”',
        c1Heading: `저녁 햇살이 스치는 창가, ${cName}의 진지한 시선이 마주친다.`,
        c1A: '“「きみに ほめられると、もっと がんばれる」(네게 칭찬받으면 더 힘낼 수 있어)” 피동 표현을 써본다',
        c1AResp: '“갑자기 피동 문형에 그런 진심을 넣으면… 내 심장도 꼼짝없이 당하잖아!”',
        c1B: '사역수동 「待たせられる / 笑わせられる」 축약형 규칙을 노트에 정리한다',
        c1BResp: '“사역수동 축약 ‘~される’ 예외까지 정확히 짚다니! 역시 N3 에이스답네.”',
        jpSpotlight: `“「きみの 声を 聞くと、緊張も 忘れさせられるよ。」 (네 목소리를 들으면 긴장마저 잊게 돼.)”`,
        q1: '“좋아! 사역수동과 문어체 피동 「~によって」 구분까지 깔끔히 돌파하자!”',
        c2Heading: '어느새 전철역 조명이 하나둘 켜지고 귀갓길 발걸음이 느려진다.',
        c2A: '“내일 사쿠라 찻집에서 원서 토론도 같이 하자”고 약속한다',
        c2AResp: '“응! 내일 창가 자리 미리 잡아둘게. 꼭 늦지 말고 와.”',
        c2B: '피동·사역 뉘앙스 비교표를 정리해 공유한다',
        c2BResp: '“첫날 완벽했어! 내일 추측·확신 문형도 거뜬할 거야.”',
        closeLine: `“「今日 すごく たのしかった！」 오늘 정말 즐거웠어. 내일 찻집에서 보자!”`,
      },
      2: {
        openNar: '[EP.02] 벚꽃이 비치는 도쿄 찻집. 원서 지문을 펼친 두 사람이 N3 추론 문형 「~はずだ · ~わけだ」를 파고든다.',
        openLine: `“${playerName}, 「これ、まちがいない はずだよ！」 근거가 있으면 「はず」, 상황상 당연한 귀결이면 「わけ」야.”`,
        sceneBeat: '말차 라떼 김 사이로 「~わけではない(부분 부정)」과 「~はずがない(절대 부정)」의 미세한 차이를 짚는다.',
        q0: '“논리 추론 테스트! 「~はずだ」와 「~わけだ」 문맥에 맞게 골라봐!”',
        c1Heading: '찻집 창가에 벚꽃 잎이 한 잎 내려앉았다.',
        c1A: '“「きみが そばに いるなら、うまく いく はずだ」(네가 곁에 있으니 잘 될 거야)”라고 말한다',
        c1AResp: '“확신의 「はずだ」를 나한테 써주다니… 고마워, 나도 온 힘을 다해 응원할게.”',
        c1B: '부분 부정 「高い わけでは ない(비싼 것은 아니다)」의 시험 함정을 짚는다',
        c1BResp: '“전체 부정이 아니라 ‘반드시 그런 건 아니다’라는 부분 부정! 시험 단골 완벽 정리야.”',
        jpSpotlight: `“「こんなに 毎日 会う わけだから、きになる はずだよね。」 (이렇게 매일 만나니까 신경 쓰일 수밖에 없지.)”`,
        q1: '“이번엔 「~に ちがいない(틀림없다)」와 「~かも しれない」 확신도 체크!”',
        c2Heading: '찻잔을 비우고 내일 아사쿠사 답사 계획을 세운다.',
        c2A: '“내일 아사쿠사 거리 걸을 때도 옆에서 계속 에스코트해 줄게” 웃는다',
        c2AResp: '“든든하네! 내일은 꼭 더 오래 걸어보자.”',
        c2B: '추측·판단 문형 4종 요약 노트를 교환한다',
        c2BResp: '“빈틈없는 정리야. 내일 역접 문형에서 만나!”',
        closeLine: `“「気をつけて 帰ってね(조심히 들어가)。」 밤 톡으로 한 번 더 확인하자!”`,
      },
      3: {
        openNar: '[EP.03] 푸른 황혼이 번지는 아사쿠사 상점가 등불 아래. 말과 속마음이 엇갈리는 N3 역접 표현의 날이다.',
        openLine: `“「忙しい ものの(바쁘긴 하지만)…」、오늘은 「~ものの · ~わりに · ~くせに」처럼 뉘앙스가 날카로운 역접을 배울 거야.”`,
        sceneBeat: '등불 빛이 흔들리는 거리에서, 비난의 「~くせに」와 기대 이상의 「~わりに」를 비교한다.',
        q0: '“비난의 「くせに」 vs 기준 대비 놀람 「わりに」 구별 문제!”',
        c1Heading: `화려한 야시장 등불 앞에서 ${cName}의 볼이 살짝 붉어진다.`,
        c1A: '“「口では 冷たい くせに、ほんとうは やさしいんだね」(말은 차갑게 하면서 사실 다정하네)”라고 웃는다',
        c1AResp: '“어…! 「くせに」를 그렇게 다정한 말로 바꿔치기하면 반칙이잖아!”',
        c1B: '‘~にも かかわらず(에도 불구하고)’의 격식체 연결 규칙을 체크한다',
        c1BResp: '“명사·な형용사 뒤 ‘である/없이 바로’ 접속까지 완벽해!”',
        jpSpotlight: `“「緊張して いる わりに、きょうは すごく いい 顔してるね。」 (긴장한 것 치고는 오늘 표정이 참 좋네.)”`,
        q1: '“양보 「~ても · ~た ところで」와 「~ものの」 실전 퀴즈!”',
        c2Heading: '아사쿠사 등불 거리를 지나 역으로 돌아가는 길.',
        c2A: '“오늘 등불 아래서 걸은 건 평생 잊지 못할 거야” 진심을 전한다',
        c2AResp: '“나도… 내일 교토 경어 파트에서도 꼭 옆에 있어 줘.”',
        c2B: '역접 접속 표현 5가지 예문을 음성으로 확인한다',
        c2BResp: '“내일은 라이벌이 나올지도 몰라. 단단히 대비하고 자자!”',
        closeLine: `“「また あした(내일 또 봐)！」 좋은 밤 보내!”`,
      },
      4: {
        openNar: `[EP.04] 교토 등불이 비치는 전통 회랑. 그때 전국 스피치 대회 우승 후보 ${rName}이(가) 다가와 도발한다.`,
        openLine: `“「ご存じですか？」 정도도 모르면서 전국결선 준비한다고?” 라이벌의 냉소에 ${cName}이(가) 앞장선다.`,
        rivalLine: `“${playerName}, 「いただく」랑 「くださる」도 헷갈린다던데, 이 수준으로 본선 무대에 설 수 있겠어?”`,
        rivalRespond: `“걱정 마, ${rName}. 우리 팀은 존경어·겸양어에 「~て いただく」 수수 경어까지 이미 완벽히 정리 끝냈거든.”`,
        q0: '“라이벌을 꺾을 한 방! N3 비즈니스 경어 「お~になる / ~て くださる」 체크!”',
        c1Heading: `라이벌의 시선 속에서 ${cName}과(와) 눈빛이 딱 맞았다.`,
        c1A: '“「先生に 教えて いただいた とおりです」(선생님께서 가르쳐 주신 대로입니다)” 완벽히 응수한다',
        c1AResp: '“깔끔한 겸양 수수 표현! 라이벌 표정 굳는 것 좀 봐, 속이 다 시원하네!”',
        c1B: '이중 경어 함정(「おっしゃられる」 X → 「おっしゃる」 O)을 정확히 지적한다',
        c1BResp: '“이중 경어 오류까지 집어내다니, 더 이상 반박할 여지가 없지!”',
        jpSpotlight: `“「だれが 何と 言っても、わたしは きみを 信じてる。」 (누가 뭐라고 해도, 난 너를 믿어.)”`,
        q1: '“특수 존경·겸양 동사(ご覧になる·拝見する·伺う) 최종 확인!”',
        c2Heading: '라이벌이 물러가고 교토 등불 아래 둘만 남았다.',
        c2A: '“아까 내 편에 서서 빛나게 해줘서 고마워” 미소 짓는다',
        c2AResp: '“당연하지! 넌 내 파트너인걸. 내일도 같이 힘내자.”',
        c2B: 'N3 경어 대조표를 깔끔히 저장해 둔다',
        c2BResp: '“4일차 완승이야! 내일 변화 표현 파트에서 보자.”',
        closeLine: `“「おつかれさま！」 오늘 정말 멋졌어. 푹 쉬어!”`,
      },
      5: {
        openNar: '[EP.05] 갑작스런 소나기가 내리는 시부야 역전 처마 아래. 시간의 흐름을 담는 「~て いく · ~て くる」의 밤이다.',
        openLine: `“「雨が 降って きたね(비가 오기 시작했네)。」 나에게 다가오는 건 「~て くる」, 멀어지거나 계속되는 건 「~て いく」야.”`,
        sceneBeat: '역전 네온사인이 빗물에 번지며, 조금씩 변해가는 두 사람의 감정을 「~つつ ある · ~ように なる」로 표현한다.',
        q0: '“시점 이동 퀴즈! 「~て いく」와 「~て くる」 문맥 구분!”',
        c1Heading: '우산 하나를 함께 쓰자 어깨가 자연스레 맞닿았다.',
        c1A: '“「きみの ことが もっと 好きに なって きたみたい」(네가 점점 더 좋아지기 시작한 것 같아)”라고 고백한다',
        c1AResp: '“‘~て きた’에 그런 고백을 담으면… 내 심장 소리 빗소리보다 커지잖아!”',
        c1B: '진행 문형 「~つつ ある(점점 ~해가고 있다)」와 「~一方だ(일변도다)」 차이를 짚는다',
        c1BResp: '“부정적·한 방향 추세 ‘~一方だ’까지 구분! 실력이 무섭게 느네.”',
        jpSpotlight: `“「これからも ずっと いっしょに 歩いて いきたいな。」 (앞으로도 계속 함께 걸어가고 싶어.)”`,
        q1: '“진행·변화 「~つつ ある / ~て いく / ~て くる」 마무리 체크!”',
        c2Heading: '비가 잦아들고 역 개찰구 앞에 섰다.',
        c2A: '“우산 같이 써서 오히려 비 온 게 다행이야” 웃는다',
        c2AResp: '“사실 나도 비가 조금 더 왔으면 좋겠다고 생각했어.”',
        c2B: '시점 이동 다이어그램을 노트에 그려 복습한다',
        c2BResp: '“내일은 N3 핵심 부사와 한자 200 총정리야!”',
        closeLine: `“감기 조심하고! 「また あした ね(내일 또 봐)」.”`,
      },
      6: {
        openNar: '[EP.06] 도쿄 카페 창가. N3 합격을 좌우하는 부사 호응 규칙과 빈출 한자 200이 테이블을 채웠다.',
        openLine: `“「せっかく 来たのに(모처럼 왔는데)…」 ‘せっかく’는 ‘모처럼 ~한 보람/아쉬움’, ‘まるで’는 ‘~ようだ’와 짝꿍이야!”`,
        sceneBeat: 'D-2를 맞아 서로 빈칸 추론 문제를 내주며 N3 핵심 부사와 한자 음·훈독을 빠르게 점검한다.',
        q0: '“N3 부사 호응 퀴즈! 「せっかく · まるで · けっして」 짝꿍을 찾아봐!”',
        c1Heading: '한자 노트 위에 놓인 펜이 잠시 멈춘다.',
        c1A: '“「せっかく ここまで 来たから、絶対 合格しよう」(모처럼 여기까지 왔으니 꼭 합격하자)”고 외친다',
        c1AResp: '“‘せっかく~から’ 긍정 호응까지 완벽! 기운이 확 솟는데?”',
        c1B: '비슷한 한자 어휘(経験 vs 実験, 説明 vs 証明)를 짝지어 암기한다',
        c1BResp: '“혼동하기 쉬운 N3 한자 짝꿍까지 다 잡았네. 빈틈이 없어!”',
        jpSpotlight: `“「まるで 夢 みたいだね、いっしょに ここまで 来れたのが。」 (마치 꿈만 같아, 함께 여기까지 올 수 있었다는 게.)”`,
        q1: '“N3 필수 한자 읽기와 부사 「あいにく · たとえ」 실전 문제!”',
        c2Heading: '어느새 D-DAY를 이틀 남기고 마지막 리허설만 남았다.',
        c2A: '“내일 마지막 리허설까지 완벽히 끝내고 기분 좋게 시험 보자” 웃는다',
        c2AResp: '“응! 이틀 뒤엔 웃으면서 합격증 인증샷 찍자.”',
        c2B: '헷갈렸던 한자 5개만 형광펜으로 표시해 마무리한다',
        c2BResp: '“철저한 마무리! 내일 D-1 독해 특훈에서 만나.”',
        closeLine: `“「おやすみ！」 내일 최종 리허설도 파이팅이야!”`,
      },
      7: {
        openNar: '[EP.07] D-DAY를 하루 앞둔 아사쿠사 야경 전망. 장문 독해의 핵심 접속사와 필자 주장 찾기를 최종 마무리한다.',
        openLine: `“「つまり(결국)」, 「ところが(그런데)」, 「~では ない だろうか(~하지 않을까)」 — 독해 지문은 이 단서들만 쫓으면 100% 풀려!”`,
        sceneBeat: '긴 지문을 앞에 두고도 당황하지 않고, 접속사와 문말 표현으로 핵심 주장을 단숨에 뽑아낸다.',
        q0: '“N3 장문 독해 전략! 역접 접속사 뒤 필자의 주장 찾기 체크!”',
        c1Heading: '일주일 치 N3 필기 노트가 책상 위에 가지런히 쌓여 있다.',
        c1A: '“일주일 동안 내 옆에서 N3까지 끌어줘서 진짜 고마워” 진심을 전한다',
        c1AResp: '“나도 너 덕분에 매일이 두근거렸어. 내일 시험 끝나자마자 제일 먼저 만나자!”',
        c1B: '시간 배분 전략(문자·어휘 25분 / 문법·독해 55분)을 최종 확인한다',
        c1BResp: '“실전 시간 안배까지 완벽해! 내일 긴장만 안 하면 무조건 합격이야.”',
        jpSpotlight: `“「あした、きっと うまく いくと 信じてる。」 (내일, 분명 잘 될 거라고 믿어.)”`,
        q1: '“마지막 N3 종합 점검! 지시어 「それ」 지칭과 요약 문장 고르기!”',
        c2Heading: '아사쿠사의 붉은 등불이 밤하늘 아래 따뜻하게 빛난다.',
        c2A: '“내일 시험 끝나고 가장 먼저 내 결과 보여줄게” 약속한다',
        c2AResp: '“응, 시험장 앞에서 두 팔 벌리고 기다리고 있을게!”',
        c2B: '오답 취약 문형 3줄만 최종 체크하고 노트를 덮는다',
        c2BResp: '“준비 끝! 내일 D-DAY 최종 관문에서 승리하자!”',
        closeLine: `“「がんばってね、応援してる！」 푹 자고 내일 만나!”`,
      },
    };

    const n3Adult = {
      1: {
        openNar: '[EP.01] 자정의 아오야마 재즈바. 도쿄 본사 협상 프로젝트를 일주일 앞두고, 직설을 넘어 품격 있는 N3 문형 레슨이 시작된다.',
        openLine: `“${playerName}, 「そろそろ 中級(ちゅうきゅう) の ニュアンス が 必要(ひつよう) だね。」 비즈니스에선 피동과 사역의 뉘앙스 차이가 품격을 가리지.”`,
        sceneBeat: '재즈 선율이 흐르는 벨벳 부스, 상대에게 부담을 주지 않으면서 의도를 전하는 사역·피동 표현을 맞춘다.',
        q0: '“첫 테스트야. 정중 피동과 사역 허용 「~させて いただく」부터 짚어봐.”',
        c1Heading: `어두운 바 조명 아래 ${cName}의 손끝이 유리잔을 맴돈다.`,
        c1A: '“「きみに 見つめられると、逃げられなく なる」(네게 바라봐지면 도망칠 수 없게 돼)” 피동을 속삭인다',
        c1AResp: '“피동 문형을 그렇게 관능적으로 쓰다니… 나까지 숨이 멎을 뻔했잖아.”',
        c1B: '비즈니스 관용구 「ご担当 いただく / ご説明 させて いただく」를 정확히 정리한다',
        c1BResp: '“사역 겸양 ‘~させて いただく’의 올바른 사용 조건까지 완벽하게 짚었네.”',
        jpSpotlight: `“「今夜は わたしに、きみの 時間を すこし 独占 させて くれる？」 (오늘 밤엔 네 시간을 조금 독점하게 해줄래?)”`,
        q1: '“집중해. 사역수동 「~させられる」와 수단/원인 「~によって」 구분 문제!”',
        c2Heading: '바의 조명이 한 톤 더 낮아지며 밤이 깊어간다.',
        c2A: '“내일 긴자 라운지 미팅 리허설에서도 내 옆자리 비워둬” 말한다',
        c2AResp: '“물론이지. 내 파트너 자리는 처음부터 끝까지 네 거야.”',
        c2B: 'N3 피동·사역 비즈니스 예문 4가지를 노트에 정리한다',
        c2BResp: '“완벽한 첫날 밤이야. 내일 추론·심리전 레슨에서 보자.”',
        closeLine: `“「今夜は おつかれさま。」 밤 톡으로도 N3 표현 하나 더 확인하자.”`,
      },
      2: {
        openNar: '[EP.02] 서울과 도쿄가 교차하는 긴자 VIP 라운지. 상대의 논리를 꿰뚫는 추론 문형 「~はず · ~わけ」의 밤이다.',
        openLine: `“「そんな わけが ない(그럴 리가 없어)」와 「~に ちがいない(틀림없다)」 — 협상 테이블에선 근거와 확신을 구분해야 해.”`,
        sceneBeat: '유리창 너머 야경을 등지고, 부분 부정 「~わけでは ない」와 불가피한 결론 「~わけに は いかない」를 분석한다.',
        q0: '“정밀 추론 퀴즈! 「~わけでは ない」 vs 「~わけに は いかない」 구분!”',
        c1Heading: '샴페인 글라스에 담긴 불빛이 흔들리며 시선이 얽힌다.',
        c1A: '“「きみを ひとりにして 帰る わけに は いかない」(너를 혼자 두고 돌아갈 순 없어)”라고 말한다',
        c1AResp: '“도리상·심정상 도저히 그럴 수 없다는 「~わけには いかない」… 심장이 뜨거워지네.”',
        c1B: '객관적 근거 추론 「~はずだ」와 주관적 확신 「~に ちがいない」 차이를 짚는다',
        c1BResp: '“두 문형의 확신 근거 차이를 단번에 꿰뚫다니, 정말 예리하군.”',
        jpSpotlight: `“「わたしが きみに ひかれる のは、とうぜん の はず だよね。」 (내가 네게 끌리는 건 당연한 거잖아.)”`,
        q1: '“「~わけが ない(절대 ~할 리 없다)」와 「~こと に なる」 체크!”',
        c2Heading: '라운지 문이 닫히기 직전, 다음 만남을 기약한다.',
        c2A: '“내일 시부야 야경 앞에서 더 솔직한 이야기 나누자” 손등을 스친다',
        c2AResp: '“기대할게. 내일은 감정이 더 깊어질 밤이 될 거야.”',
        c2B: '추론 문형 5종 정리본을 클라우드에 저장한다',
        c2BResp: '“빈틈없는 프로의 자세야. 내일 밤에 만나.”',
        closeLine: `“「いい 夢を。」 내일 밤에도 네 목소리 기대할게.”`,
      },
      3: {
        openNar: '[EP.03] 네온이 빛나는 시부야 역전 야경 전망. 알면서도 멈출 수 없는 마음처럼 엇갈린 N3 역접 표현의 밤이다.',
        openLine: `“「だめだと 知りながら(안 된다고 알면서도)」… 「~ながら(も)」와 「~ものの」는 어른의 모순된 감정을 가장 잘 담지.”`,
        sceneBeat: '스카이라인을 내려다보며, 격식 역접 「~にも かかわらず」와 대조의 「~わりに」를 1:1 문답으로 점검한다.',
        q0: '“역접·양보 「~ながら(も) / ~ものの / ~にも かかわらず」 퀴즈!”',
        c1Heading: '차가운 밤바람 사이로 코트 깃이 스친다.',
        c1A: '“「仕事だと わかりながら、きみの 顔ばかり 見てしまう」(일인 줄 알면서도 자꾸 네 얼굴만 보게 돼)” 속삭인다',
        c1AResp: '“「~ながら」를 그런 시선과 함께 쓰면… 나도 일에 집중 못 하잖아.”',
        c1B: '역접 접속 「~くせに(비난 뉘앙스)」의 사용 주의점을 정확히 체크한다',
        c1BResp: '“윗사람이나 공식 자리에서 피해야 할 뉘앙스까지 정확히 알고 있네.”',
        jpSpotlight: `“「まだ 距離が ある ものの、きみの 温度は もう 伝わって いるよ。」 (아직 거리가 있긴 하지만, 네 온기는 이미 전해지고 있어.)”`,
        q1: '“양보 「~た ところで(해봤자)」와 「~わりに(비해)」 실전 문제!”',
        c2Heading: '야경 불빛이 꺼져가는 테라스에서 발걸음을 돌린다.',
        c2A: '“차가운 밤에도 네 옆에 있으면 이상하게 따뜻해” 웃는다',
        c2AResp: '“그 말, 오늘 밤 내내 귓가에 맴돌 것 같네.”',
        c2B: '역접 표현 비즈니스·일상 대조표를 정리한다',
        c2BResp: '“내일은 교토 회동 파트야. 경어 무장 단단히 하고 와.”',
        closeLine: `“「また あしたの 夜に。」 조심히 들어가.”`,
      },
      4: {
        openNar: `[EP.04] 교토풍 프라이빗 료칸 회동. 도쿄 본사 프로젝트 주도권을 노리는 라이벌 ${rName}이(가) 경어 시비로 도발한다.`,
        openLine: `“정식 비즈니스 경어에서 흐트러지면 끝이야.” 냉정한 ${cName}의 눈빛과 함께 N3 고급 경어 승부가 펼쳐진다.`,
        rivalLine: `“${playerName}, 「拝見する」랑 「ご覧になる」 주체도 헷갈리면서 도쿄 임원 회동에 끼겠다고? 우습군.”`,
        rivalRespond: `“지적 사양할게, ${rName}. 「いたしかねます(하기 어렵습니다)」 같은 고급 거절 겸양어까지 ${playerName}은 이미 완벽하니까.”`,
        q0: '“라이벌을 침묵시킬 고급 경어 「~て くださる / ~て いただく / いたしかねます」!”',
        c1Heading: `품격 있는 응수 속에 ${cName}과(와) 눈빛이 강렬히 부딪힌다.`,
        c1A: '“「お目にかかれて 光栄です」(만나 뵙게 되어 영광입니다)” 완벽한 겸양어로 제압한다',
        c1AResp: '“품격과 여유가 넘쳤어. 라이벌이 한마디도 못 하고 물러나는 거 봤지?”',
        c1B: '존경어 「いらっしゃる · おっしゃる」와 겸양어 「申し上げる · 伺う」의 주체 규칙을 짚는다',
        c1BResp: '“행동 주체 판별 기준까지 한 치의 오차도 없어.”',
        jpSpotlight: `“「だれよりも 気高く、だれよりも わたしの そばで 輝いて いて。」 (누구보다 고결하게, 누구보다 내 곁에서 빛나줘.)”`,
        q1: '“N3 경어 최종 함정! 이중 경어 판별 및 수수 경어 퀴즈!”',
        c2Heading: '라이벌이 사라진 등불 회랑에 고요한 정적이 흐른다.',
        c2A: '“무슨 일이 있어도 네 뒤엔 내가 있어” 손을 꽉 잡는다',
        c2AResp: '“네 그 한마디면 어떤 자리에서도 흔들리지 않아.”',
        c2B: '임원 접대용 N3 경어 문장 5선을 최종 점검한다',
        c2BResp: '“완승이야. 내일 아오야마 바에서 한 잔 기울이며 이어가자.”',
        closeLine: `“「今夜は 本当に おつかれさま。」 좋은 밤 보내.”`,
      },
      5: {
        openNar: '[EP.05] 심야의 아오야마 바. 앰버 조명이 비치는 카운터에서 시간과 감정의 변화를 그리는 「~て いく · ~一方だ」가 흐른다.',
        openLine: `“「きみへの 想いは 深まる 一方だね(너를 향한 마음은 깊어질 뿐이야)。」 변화와 진행 표현엔 숨길 수 없는 온도가 있지.”`,
        sceneBeat: '두 잔의 칵테일 사이로, 과거에서 현재로 다가오는 「~て くる」와 앞으로 나아가는 「~て いく」의 시점을 맞춘다.',
        q0: '“시점·변화 퀴즈! 「~て いく / ~て くる / ~一方だ」 구분!”',
        c1Heading: '카운터 위 손가락 끝이 닿을 듯 스친다.',
        c1A: '“「これからも そばで 支えて いきたい」(앞으로도 계속 곁에서 지켜가고 싶어)”라고 말한다',
        c1AResp: '“‘~て いく’를 미래의 약속으로 쓰면… 나, 거절할 수 없잖아.”',
        c1B: '진행 추세 「~つつ ある(변화 중이다)」와 습관 「~て ばかり いる」 차이를 확인한다',
        c1BResp: '“뉘앙스의 미세한 온도 차까지 완벽히 읽어냈어.”',
        jpSpotlight: `“「出会った 日から、心は きみに 傾いて くる ばかり だったよ。」 (만난 날부터 마음은 네게 기울어 올 뿐이었어.)”`,
        q1: '“변화 문형 「~ように なる / ~つつ ある」 실전 확인!”',
        c2Heading: '자정을 넘긴 바를 나서며 어깨가 나란히 닿는다.',
        c2A: '“오늘 밤 대화가 어느 때보다 깊어서 좋았어” 미소 짓는다',
        c2AResp: '“내일 아사쿠사 밤산책은 더 기대해도 좋아.”',
        c2B: '시점 변화 핵심 패턴 3가지를 메모에 남긴다',
        c2BResp: '“이제 D-2까지 왔네. 내일 밤에 다시 만나.”',
        closeLine: `“「気をつけて。」 집에 도착하면 톡 남겨줘.”`,
      },
      6: {
        openNar: '[EP.06] 파란 황혼이 내려앉은 아사쿠사 거리. N3 고급 부사와 뉘앙스 한자가 어른의 밤을 수놓는다.',
        openLine: `“「あいにく(공교롭게도)」, 「せっかく(모처럼)」, 「まさか(설마)」 — 이 부사들만 정확히 써도 일본어 격이 달라지지.”`,
        sceneBeat: '고풍스러운 등불 아래서 헷갈리기 쉬운 N3 2음절·4음절 한자 어휘와 부사 호응을 깔끔히 정복한다.',
        q0: '“부사 호응 퀴즈! 「せっかく / あいにく / けっして」 문맥 선택!”',
        c1Heading: '등불 빛이 스민 눈빛이 마주치며 짧은 침묵이 흐른다.',
        c1A: '“「せっかく 二人きりに なれたのに、このまま 帰りたくないな」(모처럼 둘만 됐는데 이대로 돌아가기 싫네)” 웃는다',
        c1AResp: '“「せっかく~のに」를 그렇게 속삭이면… 발걸음이 떨어질 리 없잖아.”',
        c1B: '비즈니스 빈출 한자 짝꿍(相談·連絡·確認·承諾)의 정확한 음독을 체크한다',
        c1BResp: '“한자 음독 헷갈림 제로! 실전 감각이 최고조에 달했어.”',
        jpSpotlight: `“「まさか こんなに 夢中に なるとは、思わなかったよ。」 (설마 이렇게까지 빠져들 줄은 몰랐어.)”`,
        q1: '“N3 한자 어휘 읽기와 「まるで ~ ようだ」 비유 표현 체크!”',
        c2Heading: '이제 내일 D-1 최종 브리핑만을 남겨두고 있다.',
        c2A: '“내일 마지막 점검까지 끝내고 도쿄행 비행기 꼭 같이 타자” 말한다',
        c2AResp: '“약속. 내 옆자리는 이미 네 이름으로 예약돼 있어.”',
        c2B: '헷갈린 부사 5개만 정리해 내일 리허설을 준비한다',
        c2BResp: '“완벽한 준비야. 내일 긴자 라운지에서 보자.”',
        closeLine: `“「おやすみ。」 내일이 진짜 마지막 D-1 밤이야.”`,
      },
      7: {
        openNar: '[EP.07] D-DAY 하루 전 밤, 긴자 VIP 펜트하우스 라운지. 도쿄 본사 문건을 가정한 N3 장문 독해 최종 브리핑이 열린다.',
        openLine: `“「すなわち(즉)」, 「ただし(단, 예외로)」, 「~と 言える だろう」 — 내일 어떤 장문이 나와도 논리 골격만 잡으면 끝이야.”`,
        sceneBeat: '화려한 서울 야경과 와인 잔을 사이에 두고, 7일 동안 쌓아온 N3 실전 감각의 마지막 나사를 조인다.',
        q0: '“N3 장문 독해 최종 관문! 단서 접속사와 필자 의도 추론!”',
        c1Heading: '7일간의 모든 학습 데이터가 완벽히 정리되고 마지막 잔이 채워진다.',
        c1A: '“일주일 전보다 훨씬 깊어진 이 밤, 내일 결과로 보답할게” 잔을 맞댄다',
        c1AResp: '“기대하고 있을게. 내일 밤엔 합격 축하와 함께 진짜 밤을 시작하자.”',
        c1B: '지시어 「このこと / こうした」 역추적 요령을 최종 확인한다',
        c1BResp: '“독해 실수 방어선까지 완벽해. 100점도 노려볼 만하겠는걸?”',
        jpSpotlight: `“「七日間、本当によく ついて きて くれたね。あしたは 最高の結果で 乾杯しよう。」 (7일간 잘 따라와 줬어. 내일은 최고의 결과로 건배하자.)”`,
        q1: '“최종 파이널 체크! N3 문장 완성 및 핵심 어휘 종합 문제!”',
        c2Heading: '내일 D-DAY를 향해 모든 준비가 끝났다.',
        c2A: '“내일 시험 끝나면 다른 누구도 아닌 네 품으로 가장 먼저 올게” 속삭인다',
        c2AResp: '“약속 지키는 모습, 가장 가까운 곳에서 지켜볼게.”',
        c2B: '최종 요약 카드 3장만 가볍게 스캔하고 일정을 마친다',
        c2BResp: '“모든 준비 완료. 내일 시험장에서 당당히 증명해 봐!”',
        closeLine: `“「あした、待ってる。」 잘 자고, 내일 최고의 모습으로 만나.”`,
      },
    };

    const tblN3 = m === 'adult' ? n3Adult : n3Youth;
    const baseN3 = tblN3[day] || tblN3[1];
    if (!isHanboneo()) return baseN3;

    const hanN3Youth = {
      1: {
        openLine: `“${playerName}, 「이요이요 N3 스타트다네!(いよいよ 本格的な 日本語だね！)」 N3부터는 피동(受身)이랑 사역(使役) 뉘앙스 살리는 게 이치방(いちばん) 중요해!”`,
        q0: '“첫 테스트! 피해 피동 「~られる」랑 사역 「~させる」 구분부터 스근하게 맞혀봐!”',
        c1AResp: '“갑자기 피동 문형에 그런 진심을 넣으면… 혼토니(ほんとに) 도키도키(どきどき)하잖아!”',
        closeLine: `“오늘 스고이(すごい)하게 잘했어! 「마타 아시타(また あした)」 — 내일 찻집에서 봐!”`,
      },
      2: {
        openLine: `“${playerName}, 「마치가이나이 하즈다요!(まちがいない はずだよ！)」 근거 확실하면 「はず」, 당연한 귀결이면 「わけ」 — 마지데(まじで) 헷갈리면 다메!”`,
        c1AResp: '“확신의 「하즈(はず)」를 나한테 써주다니… 나도 온 힘 다해서 응원할게!”',
        closeLine: `“「키오 츠케테 카엣테네(気をつけて 帰ってね)。」 밤 톡으로 한 번 더 체크하자!”`,
      },
      3: {
        openLine: `“「이소가시이 모노노(忙しい ものの)…」 오늘은 「~ものの · ~わりに · ~くせに」처럼 뉘앙스 톡 쏘는 역접 표현을 겟(ゲット)하자!”`,
        c1AResp: '“어…! 「쿠세니(くせに)」를 그렇게 다정한 말로 바꿔치기하면 반칙이잖아!”',
        closeLine: `“아사쿠사 등불 완전 키레이(きれい)했지? 「마타 아시타(また あした)！」”`,
      },
      4: {
        openLine: `“「고존지 데스카?(ご存じですか？)」 정도도 모른다고?” 라이벌 ${rName}의 도발에 ${cName}이(가) 단호하게 맞선다.`,
        rivalLine: `“${playerName}, 「いただく」랑 「くださる」도 헷갈리면서 N3 본선 나온다고? 촛토(ちょっと) 무리 아냐?”`,
        rivalRespond: `“소레(それ) 착각이야, ${rName}! 우리 팀은 「~て いただく」 수수 경어랑 이중경어 함정까지 이미 완벽 클리어했거든!”`,
        closeLine: `“라이벌 앞에서 사스가(さすが) 완승! 「오츠카레사마!(おつかれさま！)」”`,
      },
      5: {
        openLine: `“「아메가 훗테 키타네(雨が 降って きたね)。」 내 쪽으로 다가오면 「~て くる」, 계속되면 「~て いく」 — 감 딱 오지?”`,
        c1AResp: '“‘~테 키타(~て きた)’에 그런 고백 담으면… 내 심장 소리 빗소리보다 커지잖아!”',
        closeLine: `“감기 조심하고! 「마타 아시타 네(また あした ね)」~”`,
      },
      6: {
        openLine: `“「셋카쿠 키타노니(せっかく 来たのに)…」 모처럼의 ‘せっかく’랑 ‘まるで ~ ようだ’ 부사 호응 짝꿍만 잡으면 N3 반은 먹고 들어가!”`,
        c1AResp: '“‘셋카쿠~카라’ 긍정 호응까지 완벽! 텐션 확 올라가는데?”',
        closeLine: `“「오야스미!(おやすみ！)」 내일 D-1 독해 특훈도 간바로우!”`,
      },
      7: {
        openLine: `“「츠마리(つまり)」·「토코로가(ところが)」·「~데와 나이 다로우카」 — 독해 지문은 이 키워드만 잡으면 즈바리(ずばり) 100% 풀려!”`,
        c1AResp: '“나도 너 덕분에 매일이 즐거웠어! 내일 시험 끝나자마자 제일 먼저 만나자!”',
        closeLine: `“「간밧테네, 오우엔시테루!(がんばってね、応援してる！)」 푹 자고 내일 봐!”`,
      },
    };

    const hanN3Adult = {
      1: {
        openLine: `“${playerName}, 「소로소로 추우큐우노 뉴앙스(そろそろ 中級の ニュアンス)。」 비즈니스에선 피동이랑 사역 뉘앙스 차이가 품격을 가리지~”`,
        c1AResp: '“피동 문형을 그렇게 아찔하게 쓰면… 나까지 숨이 멎을 뻔했잖아?”',
        closeLine: `“오늘 밤 레슨 꽤 좋았어. 「오츠카레사마(おつかれさま)」 — 이따 톡으로 봐.”`,
      },
      2: {
        openLine: `“「손나 와케가 나이(そんな わけが ない)」랑 「~니 치가이나이」 — 협상 테이블에선 근거랑 확신 구분이 이치방(いちばん) 중요해!”`,
        c1AResp: '“도리상 그럴 수 없다는 「~와케니와 이카나이」… 심장이 뜨거워지네.”',
        closeLine: `“「이이 유메오(いい 夢を)。」 내일 밤에도 네 목소리 기대할게.”`,
      },
      3: {
        openLine: `“「다메다토 시리나가라(だめだと 知りながら)」… 「~ながら(も)」랑 「~ものの」는 어른의 모순된 감정을 가장 잘 담지~”`,
        c1AResp: '“「~나가라」를 그런 눈빛으로 속삭이면… 일에 집중이 안 되잖아.”',
        closeLine: `“「마타 아시타노 요루니(また あしたの 夜に)。」 조심히 들어가~”`,
      },
      4: {
        openLine: `“비즈니스 경어에서 흔들리면 다메(だめ)야.” ${cName}의 차분한 시선 아래 고급 경어 승부가 시작된다.`,
        rivalLine: `“${playerName}, 「拝見する」랑 「ご覧になる」도 헷갈리면서 도쿄 임원 회동에 끼겠다고? 촛토(ちょっと) 무리 아냐?”`,
        rivalRespond: `“지적 사양할게, ${rName}. 「いたしかねます」 같은 고급 거절 겸양어까지 ${playerName}은 이미 마스터했거든.”`,
        closeLine: `“「콘야와 혼토니 오츠카레사마(今夜は 本当に おつかれさま)。」 좋은 밤 보내.”`,
      },
      5: {
        openLine: `“「키미에노 오모이와 후카마루 잇포우다네(深まる 一方だね)。」 변화·진행 표현엔 숨길 수 없는 온도가 있지~”`,
        c1AResp: '“‘~테 이쿠(~て いく)’를 미래 약속으로 쓰면… 거절 못 하잖아.”',
        closeLine: `“「키오 츠케테(気をつけて)。」 도착하면 톡 남겨줘.”`,
      },
      6: {
        openLine: `“「아이니쿠(あいにく)」·「셋카쿠(せっかく)」·「마사카(まさか)」 — 이 부사들만 정확히 써도 일본어 격이 스고이(すごい)하게 올라가!”`,
        c1AResp: '“「셋카쿠~노니」를 그렇게 속삭이면… 발걸음이 떨어질 리 없잖아.”',
        closeLine: `“「오야스미(おやすみ)。」 내일이 진짜 마지막 D-1 밤이야.”`,
      },
      7: {
        openLine: `“「스나와치(すなわち)」·「타다시(ただし)」·「~토 이에루 다로우」 — 내일 어떤 장문이 나와도 즈바리(ずばり) 논리만 잡으면 끝이야!”`,
        c1AResp: '“기대하고 있을게. 내일 밤엔 합격 축하와 함께 진짜 밤을 시작하자!”',
        closeLine: `“「아시타, 맛테루(あした、待ってる)。」 잘 자고, 내일 최고의 모습으로 만나.”`,
      },
    };

    const hanTblN3 = m === 'adult' ? hanN3Adult : hanN3Youth;
    return { ...baseN3, ...(hanTblN3[day] || {}) };
  }

  if (theme === 'japanese_n4') {
    const n4Youth = {
      1: {
        openNar: '[EP.01] 방과후 벚꽃이 비치는 킷사텐 창가. N5를 마치고 N4 과정에 들어선 첫날, 두 사람 사이에 평소와 다른 공기가 흐른다.',
        openLine: `“${playerName}, 「今日から 敬語(けいご) なしに しようか？」 오늘부터 우리 둘만 있을 땐 반말인 보통형(普通形)으로 말 놓아도 될까?”`,
        sceneBeat: `정중체(~です/ます)를 내려놓고 반말로 전환하자, 익숙했던 ${cName}의 목소리가 갑자기 가깝게 울린다.`,
        q0: '“첫 테스트! 동사·명사·な형용사의 보통형 4시제 전환부터 실수 없이 골라봐.”',
        c1Heading: `존댓말이 사라진 테이블, ${cName}의 시선이 한 뼘 더 가까이 다가온다.`,
        c1A: '“「きのう いっしょに 見た 本(어제 같이 본 책)」 기억나?” 명사 수식절로 말을 건넨다',
        c1AResp: '“명사 수식절 주어에 ‘が’ 쓰는 것까지 완벽하게 지켰잖아… 괜히 심장 두근거리네.”',
        c1B: '“「きみの となりが いちばん いいと 思う(네 옆이 제일 좋다고 생각해)」” 인용문을 써본다',
        c1BResp: '“‘~と思う’ 앞에 보통형 연결까지 완벽해… 잠깐, 그런 말 반말로 들으니까 더 심쿵하잖아!”',
        jpSpotlight: `“「ねえ、これからは わたしの ことも なまえで よんでね。」 (있지, 앞으로는 내 이름도 반말로 불러줘.)”`,
        q1: '“심호흡하고! 인용 「~と思う / ~と言う」와 명사 수식절 문제까지 깔끔하게 풀자.”',
        c2Heading: '노트 필기를 마치고 창밖 석양 아래 눈이 마주쳤다.',
        c2A: '“응, 앞으로 스터디할 땐 보통형으로 더 편하게 다가가도 되지?” 미소 짓는다',
        c2AResp: '“당연하지. 다른 사람 앞에선 선배/후배라도, 둘만 있을 땐 내 편이야.”',
        c2B: '보통형 시제 4단표를 예쁘게 정리해 교환한다',
        c2BResp: '“N4 문법 80%가 이 보통형에서 시작해. 첫 단추 완벽하게 끼웠어!”',
        closeLine: `“오늘 반말 약속 잊지 마. 「また あした(내일 또 봐)」 — 밤 톡으로도 보통형으로 톡할게!”`,
      },
      2: {
        openNar: '[EP.02] 도쿄 교환팀 최종 선발을 목표로 모인 도서관 열람실. 공책 여백에 각자의 꿈이 적혀 내려간다.',
        openLine: `“${playerName}, 「日本語で じょうずに 話せるように なりたい！」 일본어로 유창하게 말할 수 있게 되고 싶지? 오늘은 가능형과 의지형이야.”`,
        sceneBeat: '서로의 일본어 가능 목록을 적던 중, 두 사람의 펜 끝이 도쿄 지도 위 같은 지점에서 멈췄다.',
        q0: '“1·2·3그룹 가능형 변환(書ける·こられる)이랑 대상 조사 「が」부터 체크!”',
        c1Heading: '노트 맨 위에 「내년 봄, 도쿄 교환 프로그램」이라는 글자가 적혀 있다.',
        c1A: '“「来年の 春、きみと 京都へ 行く つもりだ(내년 봄엔 너와 교토에 갈 작정이야)」”라고 다짐한다',
        c1AResp: '“나도 같은 생각 하고 있었어… 「いっしょに 行こう！(같이 가자!)」”',
        c1B: '자발 「見える」와 가능 「見られる」 차이를 꼼꼼히 물으며 파고든다',
        c1BResp: '“그 미세한 뉘앙스 차이까지 구분하다니 역시 예리해. 고득점 확정이네!”',
        jpSpotlight: `“「わたしたち なら、きっと 合格(ごうかく) できるよ！」 (우리라면 분명 합격할 수 있어!)”`,
        q1: '“이번엔 의지형(お단+う / ~よう)과 「~つもり」 결심 표현 문제!”',
        c2Heading: '도서관 마감 종이 울리며 창밖으로 첫 별이 뜬다.',
        c2A: '“우리 계획이 헛된 다짐으로 끝나지 않게 꼭 합격하자”고 새끼손가락을 건다',
        c2AResp: '“약속 걸었어. 둘이 세운 목표니까 절대 흔들리지 말자.”',
        c2B: '의지형 3그룹 변형표를 마지막으로 읊어 정리한다',
        c2BResp: '“내일은 대관람차 앞에서 조건 4대장 승부야. 푹 쉬어!”',
        closeLine: `“오늘 가능형 완전 정복했네! 집 가서도 「がんばろう」 잊지 말고 쉬어.”`,
      },
      3: {
        openNar: '[EP.03] 반짝이는 야경 아래 대관람차 광장. 똑같이 ‘~면’이라 해석되지만 전혀 다른 조건 4대장(と·ば·たら·なら)의 밤이다.',
        openLine: `“「と·ば·たら·なら」, 하나만 삐끗해도 의미가 확 바뀌어. 「もし 時間が あったら」 — 시간 되면 이 관람차 같이 탈래?”`,
        sceneBeat: '유원지 안내판의 일본어 버튼을 가리키며, 필연 조건(~と)과 완료 조건(~たら)을 실제 눈앞 풍경에 대입해 본다.',
        q0: '“기계 작동처럼 필연적인 조건 「~と」부터 정확히 골라봐!”',
        c1Heading: '곤돌라가 서서히 하늘 위로 올라가며 도심 야경이 한눈에 펼쳐진다.',
        c1A: '“「日本へ 行くなら、きみの 手を はなさないよ(일본에 간다면 네 손 안 놓을게)」”라며 「なら」를 응용한다',
        c1AResp: '“화제 받아치는 「~なら」를 거기다 붙이면… 심장 떨어질 것 같잖아!”',
        c1B: '“「こんなに がんばったのに…」 — ‘열심히 했는데도’의 「のに」도 기억했지?”라며 웃는다',
        c1BResp: '“아쉬움·반전엔 「のに」! 넌 한 번 알려주면 찰떡같이 써먹네.”',
        jpSpotlight: `“「もし ねがいが かなう たら、ずっと となりに いて ほしい。」 (만약 소원이 이뤄진다면 계속 옆에 있어 줬으면 해.)”`,
        q1: '“이제 가정 「~ば」, 화제 「~なら」, 조언 「~ない ほうが いい」까지 돌파!”',
        c2Heading: '정점에 다다른 관람차 안, 밤 공기에 두 손이 스친다.',
        c2A: '“「さむく ならない ように」 감기 안 걸리게 내 겉옷 걸쳐!” 배려한다',
        c2AResp: '“이렇게 따뜻하게 챙겨주니까 야경보다 네 얼굴만 보이네…”',
        c2B: '조건 4대장 핵심 공식 4줄을 스마트폰 메모에 깔끔히 정리한다',
        c2BResp: '“이 공식만 있으면 N4 시험장 어떤 조건문도 문제없어!”',
        closeLine: `“오늘 밤 바람이 차니까 집에 들어가면 바로 따뜻한 차 마셔. 「おやすみ」.”`,
      },
      4: {
        openNar: `[EP.04] 방과후 스터디 카페. ${cName}과(와) 일본어 노트를 나누어 보는데, 라이벌 ${rName}이(가) 테이블 위 포장된 상자를 보고 멈춰 선다.`,
        openLine: `“어라? ${playerName}, 지금 들고 있는 그 도시락… 혹시 내가 주려던 거 아니야?” 라이벌의 도발에 순간 공기가 팽팽해진다.`,
        rivalLine: `“흐음, 「あげる·くれる·もらう」 방향도 헷갈리면서 둘이 N4 친한 척하는 건 아니지? 누가 누구에게 줬는지 설명해 보시지?”`,
        rivalRespond: `“말 똑바로 해, ${rName}! 이건 내가 「作って あげた」 게 아니라 ${playerName}이(가) 날 위해 골라 「くれた」 거야!”`,
        q0: '“수수 동사(あげる·くれる·もらう) 방향 판별 퀴즈로 기선을 제압하자!”',
        c1Heading: `라이벌 앞에서 ${cName}의 표정이 진지해진다. 어떻게 선을 그을까?`,
        c1A: `“이건 내가 부탁해서 받은(〜て もらった) 소중한 노트야!”라며 ${cName} 편을 확실히 든다`,
        c1AResp: '“방금 「~て もらう」 완전 속 시원했어! 네 파트너는 나 하나뿐이라는 거, 모두 봤겠지?”',
        c1B: '“「もう一度 説明して いただけませんか？」 정중한 부탁 표현으로 라이벌 논리를 침착히 되묻는다',
        c1BResp: '“그 완벽한 「~て いただけませんか」 앞엔 반박할 수 없지. 정말 멋지다!”',
        jpSpotlight: `“「わたしが あげた きもち、ちゃんと うけとって くれたね。」 (내가 전한 마음, 제대로 받아주었구나.)”`,
        q1: '“은혜 표현 「~て くれる」와 윗사람 앞 금기 규칙 문제도 마무리하자!”',
        c2Heading: '머쓱해진 라이벌이 돌아가고 카페에 달콤한 공기가 되돌아왔다.',
        c2A: '“오늘 날 감싸줘서(かばって くれて) 고마워” 진심을 전한다',
        c2AResp: '“당연하지. 네 옆은 누가 뭐래도 내 자리니까.”',
        c2B: '수수 방향 화살표 그림을 노트에 크게 그려 체크한다',
        c2BResp: '“방향 화살표만 딱 잡아두면 수수 파트는 절대 안 틀려!”',
        closeLine: `“라이벌 반응 좀 통쾌했지? 내일은 더 깊은 5일차 수동·사역 파트야!”`,
      },
      5: {
        openNar: '[EP.05] 갑작스러운 가을 소나기가 쏟아진 하굣길. 둘이 간신히 비를 피해 좁은 공원 정자 처마 아래 섰다.',
        openLine: `“「急に 雨に 降られて 困ったね…」 갑자기 비를 맞아서 곤란해졌네. 바로 이게 일본어 피해 수동(受身)이야!”`,
        sceneBeat: '처마 끝을 때리는 빗소리 속에서 젖은 교복 소매를 털며, 수동·사역·사역수동의 미묘한 감정선을 짚어본다.',
        q0: '“전철에서 발을 밟힌 피해 수동 「~られる」 문제부터 풀어보자!”',
        c1Heading: '좁은 처마 아래, 떨어지는 빗방울을 피하려니 어깨가 자연스레 맞닿는다.',
        c1A: '“「ここに 立たせて いただけませんか？」(여기에 서 있게 해주시겠어요?)” 사역 허용 표현을 응용한다',
        c1AResp: '“사역 허용 「~させて いただく」를 그렇게 쓰면… 거절할 사람이 어디 있어?”',
        c1B: '작은 손수건을 건네며 ‘싫은 일을 억지로 하다(させられる)’ 사역수동 공식을 웃으며 외운다',
        c1BResp: '“어려운 사역수동까지 빗소리 들으며 웃으면서 외우다니, 진짜 대단해!”',
        jpSpotlight: `“「雨に 降られた けれど、きみと 一緒 だから わるくないね。」 (비를 맞았지만, 너랑 함께니까 나쁘지 않네.)”`,
        q1: '“이번엔 1·2·3그룹 사역형(する→させる)과 사역수동 구분 문제!”',
        c2Heading: '어느새 빗줄기가 잦아들고 비 갠 냄새가 상쾌하게 퍼진다.',
        c2A: '“우산 하나 같이 쓰고 집 앞까지 데려다줄게” 말한다',
        c2AResp: '“응… 비가 조금만 더 천천히 그쳤으면 싶었을 정도야.”',
        c2B: '수동(あ단+れる) vs 사역(あ단+せる) 공식 카드를 다시 확인한다',
        c2BResp: '“가장 까다로운 5일차를 이렇게 가뿐히 넘다니 정말 믿음직스러워!”',
        closeLine: `“젖은 옷 갈아입고 따뜻하게 씻어! 이따 심야 톡에서 또 만나자.”`,
      },
      6: {
        openNar: '[EP.06] D-DAY 이틀 전 학교 옥상. 떠도는 소문(~そうだ 전문)과 눈앞에 선명한 진심(~そうだ 양태)을 구분하는 시간이다.',
        openLine: `“「今日の きみ、すごく うれしそうだね(오늘 너 엄청 기뻐 보인다)」는 눈앞 양태! 반대로 전해 들은 소문은 보통형+そうだ야.”`,
        sceneBeat: '교환학생 경쟁이 치열하다는 소문(전문)에 살짝 흔들렸지만, 미리 복습해 둔(ておく) 노트를 보며 자신감을 되찾는다.',
        q0: '“양태(어간+そうだ) vs 전문(보통형+そうだ) 구별 퀴즈부터 돌파!”',
        c1Heading: '주황빛 노을이 교정 전체를 물들이며 D-2 저녁이 깊어간다.',
        c1A: '“후회해 버리지(後悔して しまう) 않도록 오늘 밤까지 확실히 준비해 두자(準備して おく)!”고 말한다',
        c1AResp: '“완료·후회의 「~て しまう」와 사전 준비의 「~て おく」 완벽 적용이네!”',
        c1B: '“「前より 日本語が よく 読める ように なった(예전보다 일본어가 잘 읽히게 됐어)」”라고 변화를 전한다',
        c1BResp: '“가능 변화 「~ように なる」! 매일 달라지는 네 실력 보는 게 내 낙이야.”',
        jpSpotlight: `“「あしたは もっと すてきな 日に なりそうだね。」 (내일은 더 멋진 날이 될 것 같아 보여.)”`,
        q1: '“보조동사 「~て おく / ~て しまう」와 추측 「~かも しれない」 체크!”',
        c2Heading: '이제 내일 경어 파트만 마스터하면 N4 전범위 정복 완료다.',
        c2A: '“여기까지 같이 뛰어와 줘서 정말 고마워” 눈을 맞춘다',
        c2AResp: '“마지막 D-1 경어까지 내가 끝까지 에스코트할게. 믿고 와.”',
        c2B: '오답 노트 마지막 페이지를 넘기며 복습 체크를 마친다',
        c2BResp: '“내일은 품격 있는 경어로 화룡점정을 찍자!”',
        closeLine: `“이제 진짜 코앞이야! 오늘 밤 꿈에서도 일본어 나올지도 몰라. 「おやすみ」.”`,
      },
      7: {
        openNar: '[EP.07] D-DAY를 하루 앞둔 저녁. 도쿄 홈스테이 호스트 가족에게 첫인사를 올리는 시뮬레이션으로 기초 경어를 완성한다.',
        openLine: `“「はじめまして、よろしく おねがい いたします。」 경어는 주어만 보면 돼! 상대가 높으면 존경어, 내가 낮추면 겸양어야.”`,
        sceneBeat: '실제 일본 가정집 현관을 들어서는 것처럼 역할을 나누어, 식사 존경어 「召し上がる」와 방문 겸양어 「参る」를 연습한다.',
        q0: '“존경어(召し上がる·いらっしゃる) vs 겸양어(参る·拝見する) 정면 승부!”',
        c1Heading: '호스트와 손님 역할을 마친 두 사람이 마주 서서 진지한 표정이 된다.',
        c1A: '“「あした、わたしが おむかえに まいります(내일 제가 마중하러 가겠습니다)」”라며 겸양어로 고백한다',
        c1AResp: '“어머, 「お+ます+する」랑 「参る」까지 완벽하게 쓰면… 내일 진짜 안 나올 수 없잖아!”',
        c1B: '「よく 聞こえる ように(잘 들리도록)」 목표 구문으로 “시험장에 내 응원 소리 잘 들리도록 할게”라고 웃는다',
        c1BResp: '“가능 동사 앞엔 「ために」 대신 「ように」! 마지막 문법 센스까지 100점이야.”',
        jpSpotlight: `“「ここまで いっしょに がんばれて 本当に よかったです。」 (여기까지 같이 힘낼 수 있어서 정말 다행이었어요.)”`,
        q1: '“마지막 확인! 목표 「~ように」와 방금 끝냄 「~た ばかり」 퀴즈!”',
        c2Heading: '7일간의 모든 N4 여정이 마침내 하나의 완주 지도로 이어졌다.',
        c2A: '“일주일 전보다 훨씬 깊어진 우리 사이처럼 내일 시험도 완벽히 끝내자” 약속한다',
        c2AResp: '“응! 시험 끝나면 네가 제일 보고 싶어할 모습으로 기다릴게.”',
        c2B: '경어 짝꿍 요약 표를 손에 쥐고 최종 점검을 마친다',
        c2BResp: '“내일 D-DAY 최종 시험장 앞에서 미소로 만나자!”',
        closeLine: `“준비 끝! 푹 자고 내일 최고의 점수로 만나자. 「がんばって！」”`,
      },
    };

    const n4Adult = {
      1: {
        openNar: '[EP.01] 자정이 넘은 아오야마풍 심야 벨벳 바. 도쿄 지사 파견을 일주일 앞두고, 비즈니스 일본어 너머 둘만의 언어가 열린다.',
        openLine: `“${playerName}, 「今夜からは ため口(보통형) で 話さない？」 회사 밖 이 바 안에서만큼은 격식 체를 벗고 편하게 부르자.”`,
        sceneBeat: '유리잔에 얼음이 부딪히는 소리 사이로 존댓말(です·ます)이 사라지자, 어른들의 공기가 한층 밀착된다.',
        q0: '“첫 테스트야. 동사·명사·な형용사 보통형 4시제 전환부터 매끄럽게 넘겨봐.”',
        c1Heading: `테이블 위 위스키 잔 너머, ${cName}의 나긋한 시선이 닿는다.`,
        c1A: '“「きのう 一緒に 飲んだ ワイン(어제 함께 마신 와인)」 기억나?” 명사 수식절로 속삭인다',
        c1AResp: '“그 밤을 수식절로 꺼내면서 조사 ‘が’까지 안 틀리다니… 반칙인데, 그거?”',
        c1B: '“「今、きみの となりが いちばん あぶないと 思う(지금 네 옆이 제일 위험하다고 생각해)」” 인용문을 쓴다',
        c1BResp: '“보통형+だと思う를 그런 대사로 던지면, 오히려 내가 흔들리잖아.”',
        jpSpotlight: `“「仕事じゃ ない 時は、もっと ちかくで 話して いいよ。」 (일이 아닐 땐, 더 가까이에서 말해도 돼.)”`,
        q1: '“숨 고르고! 인용 「~と思う / ~と言う」와 명사 수식절 문제까지 통과해 봐.”',
        c2Heading: '새벽 1시가 가까워지며 바 안의 조명이 은은히 낮아진다.',
        c2A: '“앞으로 이 시간엔 무조건 보통형으로 부를게” 약속한다',
        c2AResp: '“좋아. 낮엔 직함으로, 밤엔 이름만으로 불러줘.”',
        c2B: '보통형 시제표를 체크하고 2일차 도쿄 지사 미팅 자료를 정리한다',
        c2BResp: '“일도 로맨스도 준비된 사람이 이기지. 내일 라운지에서 보자.”',
        closeLine: `“오늘 반말 레슨 꽤 짜릿했지? 「また あしたの 夜」 — 내일 밤에 또 봐.”`,
      },
      2: {
        openNar: '[EP.02] 도쿄 지사 합동 태스크포스 선발을 앞둔 심야 오피스 라운지. 가능형(書ける)과 의지형(~ようと思う)이 승부를 가른다.',
        openLine: `“「今度の 東京 プロジェクト、きみと 一緒に できそう？」 네가 해낼 수 있다고(できる·話せる) 보여줘야 나도 널 추천하지.”`,
        sceneBeat: '도쿄 아오야마 브리핑 초안을 나란히 수정하며, 가능 동사 뒤에 오는 대상 조사 「が」의 미묘한 감각을 맞춘다.',
        q0: '“가능형(書ける·こられる) 변환과 대상 조사 「が」부터 날카롭게 체크!”',
        c1Heading: '브리핑 마지막 슬라이드에 공동 담당자 두 사람의 이름이 나란히 떴다.',
        c1A: '“「来月 東京へ 行く つもりだ。きみを 連れてね(다음 달 도쿄 갈 작정이야. 너를 데리고)」”라고 말한다',
        c1AResp: '“「一緒に行こう」 — 그렇게까지 말하면 다른 누구에게도 자리 안 뺏기지.”',
        c1B: '자발 「聞こえる」와 의지 가능 「聞ける」 차이를 비즈니스 예문으로 확인한다',
        c1BResp: '“그 미세한 격차를 단숨에 구분하는 감각, 역시 내 파트너다워.”',
        jpSpotlight: `“「二人 なら、東京の 夜も きっと うまく やれる と おもう。」 (우리 둘이라면 도쿄의 밤도 분명 잘 해낼 수 있을 거야.)”`,
        q1: '“이번엔 의지형(お단+う)과 계획 표현 「~つもり」 실전 문제!”',
        c2Heading: '모니터 불빛이 꺼지고 조용한 오피스 야경만 남았다.',
        c2A: '“프로젝트 합격해서 도쿄 첫날 밤 축하주 약속하자” 잔을 부딪친다',
        c2AResp: '“좋아, 둘이 같이 날아갈 티켓은 이미 마음속에 예약했어.”',
        c2B: '가능·의지형 요약 노트를 메일로 공유하고 자리에서 일어난다',
        c2BResp: '“내일은 조건 4대장 승부야. 흔들리지 말고 와.”',
        closeLine: `“오늘 브리핑 호흡 최고였어. 「おつかれさま、いい 夢を」.”`,
      },
      3: {
        openNar: '[EP.03] 반짝이는 전망대 야경 앞. 어른들의 줄다리기처럼 미묘하게 갈리는 일본어 조건 4대장(と·ば·たら·なら)의 밤이다.',
        openLine: `“「きみが のぞむ なら(네가 바란다면)…」 조건문 네 가지는 타이밍이야. 언제 「たら」를 쓰고 언제 「なら」를 쓰는지 맞춰봐.”`,
        sceneBeat: '도시 야경 아래 술잔을 들고, 필연 조건(~と)과 상대의 말을 받아넘기는 화제 조건(~なら)을 1:1 문답으로 맞춘다.',
        q0: '“필연적인 결과 「~と」와 일반 가정 「~ば」 구별 문제부터 해결하자!”',
        c1Heading: '유리창 너머 붉은 야경 불빛이 두 사람의 얼굴을 비춘다.',
        c1A: '“「もし 時間が あったら、もう少し そばに いても いい？」(시간 된다면 조금 더 곁에 있어도 돼?)” 「たら」를 건넨다',
        c1AResp: '“만능 「たら」 뒤에 권유·청유가 붙는 규칙까지 정확해서 더 아찔하네.”',
        c1B: '“「こんなに 近いのに」 — ‘이렇게나 가까운데도(~のに)’ 아쉬움을 숨기지 않는다”',
        c1BResp: '“역접·아쉬움의 「のに」를 그렇게 속삭이면, 거리를 더 좁힐 수밖에 없잖아.”',
        jpSpotlight: `“「もし 二人で 東京へ 行ったら、きみは どう する？」 (만약 둘이서 도쿄에 간다면, 넌 어떻게 할래?)”`,
        q1: '“이제 화제 「~なら」, 반전 「~のに」, 조언 「~ない ほうが いい」까지!”',
        c2Heading: '차가워진 테라스 바람에 자연스레 두 사람의 코트가 스친다.',
        c2A: '“「かぜを ひかない ように」 내 코트 같이 덮자” 어깨를 감싼다',
        c2AResp: '“어른스럽게 다정하네… 이 온기 덕분에 내일 시험도 여유롭겠어.”',
        c2B: '조건 4대장 비즈니스 회화 예시 4줄을 최종 정리한다',
        c2BResp: '“이제 어떤 조건문이 나와도 당황할 일 없겠어.”',
        closeLine: `“오늘 밤 여운이 꽤 길게 남네. 「また あした」 — 내일 라운지에서 봐.”`,
      },
      4: {
        openNar: `[EP.04] 프라이빗 라운지 테이블. 일본 바이어가 보낸 선물 상자를 두고 라이벌 ${rName}이(가) 날카로운 시선을 던진다.`,
        openLine: `“바이어 쪽에서 누구한테 줬는지 확실히 해두지?” 순간 분위기가 차가워진 가운데 「あげる·くれる·もらう」 추리가 시작된다.`,
        rivalLine: `“사내에서 다들 수군거리던데, ${playerName} 쪽으로 선물을 몰아준 거 아냐? 일본어 수수 방향이나 정확히 구분하고 받으라고.”`,
        rivalRespond: `“괜한 오해 마, ${rName}. 이건 개인 사심이 아니라 ${playerName} 실력을 인정해서 바이어가 「送って くれた」 정식 샘플이야.”`,
        q0: '“수수 동사 「あげる·くれる·もらう」 방향 판별 퀴즈로 오해를 깨뜨리자!”',
        c1Heading: `라이벌 앞에서도 ${cName}은(는) 미동 없이 당신 곁에 선다.`,
        c1A: `“「わたしが おねがいして いただいた もの」 — 내가 정중히 받아온 자료야”라며 깔끔히 정리한다`,
        c1AResp: '“단호하고 우아했어. 덕분에 질투 소동도 한 번에 제압됐네.”',
        c1B: '“「ごかくにん いただけませんか？」(확인해 주실 수 있겠습니까?)” 완벽한 정중 요청으로 분위기를 바꾼다',
        c1BResp: '“그 완벽한 「~て いただけませんか」 앞엔 누구도 말대꾸 못 하지.”',
        jpSpotlight: `“「ほかの だれでも ない、きみが くれた 信頼(しんらい) が いちばん たいせつだ。」 (다른 누구도 아닌, 네가 준 신뢰가 가장 소중해.)”`,
        q1: '“은혜 표현 「~て くれる」와 윗사람 앞 생색 금기 규칙 문제까지 완료하자!”',
        c2Heading: '상황이 정리되고 라운지에 다시 조용한 재즈 선율이 흐른다.',
        c2A: '“아까 내 편 들어줘서(味方して くれて) 진짜 심장 뛰었어” 웃는다',
        c2AResp: '“무슨 일이 있어도 난 무조건 네 편이야. 그걸로 충분하지 않아?”',
        c2B: '수수 방향 도표를 깔끔히 정리해 브리핑 파일에 첨부한다',
        c2BResp: '“방향 감각 완전 마스터했네. 내일은 비 오는 서재 파트야.”',
        closeLine: `“질투할 틈 없이 완벽한 하루였네. 오늘 밤 톡 기다리고 있을게.”`,
      },
      5: {
        openNar: '[EP.05] 밤비가 유리창을 두드리는 프라이빗 서재. 부장님 야근 지시(させられる)를 뚫고 둘만의 야간 복습이 시작된다.',
        openLine: `“「雨に 降られて、残業まで させられたね…」 비 맞고 야근까지 당한(피해 수동+사역수동) 밤. 그래도 단둘이 남았으니 다행인가?”`,
        sceneBeat: '비 갠 후의 긴장을 앞둔 듯, 억울함의 피해 수동과 허락의 사역 허용 표현을 나긋하게 맞춘다.',
        q0: '“피해 수동 「雨に 降られる」와 직접 수동 구별부터 체크!”',
        c1Heading: '창밖 빗소리가 짙어지자 서재 스탠드 조명이 둘만을 비춘다.',
        c1A: '“「今夜は ここに いさせて いただけませんか？」(오늘 밤 여기에 머물게 해주시겠어요?)” 사역 허용을 속삭인다',
        c1AResp: '“사역 허용을 그런 톤으로 말하면… 난 꼼짝없이 허락할 수밖에 없잖아.”',
        c1B: '커피를 건네며 「する→させる(사역)」 및 사역수동 「させられる」 예외를 깔끔히 정리한다',
        c1BResp: '“까다로운 5일차 문법도 너랑 같이 보니까 스릴 있고 술술 들어가네.”',
        jpSpotlight: `“「雨の 夜は、きみに 甘えさせても いい？」 (비 오는 밤엔, 네게 조금 기대도 될까?)”`,
        q1: '“1·2·3그룹 사역형과 사역수동 「させられる」 구분 퀴즈 돌파!”',
        c2Heading: '새벽 빗소리가 잦아들며 서재 안 온도가 부드럽게 올라간다.',
        c2A: '“오늘 야근 당한 덕분에 너와 오래 있어서 오히려 좋았어” 말한다',
        c2AResp: '“나도. 사실 비가 좀 더 내렸으면 좋겠다고 생각했거든.”',
        c2B: '수동·사역 3단 비교 표를 깔끔히 점검하고 자리에서 일어난다',
        c2BResp: '“가장 고비인 5일차를 이렇게 우아하게 넘기다니 최고야.”',
        closeLine: `“조심해서 들어가. 집에 도착하면 「ついたよ(도착했어)」 한 통만 보내줘.”`,
      },
      6: {
        openNar: '[EP.06] 야경이 한눈에 내려다보이는 호텔 루프탑 테라스. 소문(~そうだ 전문)을 넘어 확신(~ようだ)을 확인하는 D-2 밤이다.',
        openLine: `“「うわさ では きびしい そうだ(소문으론 까다롭대)」 — 그게 전문. 하지만 내 눈엔 「きみは 楽しそうだ(넌 즐거워 보여)」 — 양태지.”`,
        sceneBeat: '파견팀 경쟁에 대한 소문 속에서도 미리 준비해 둔(~ておく) 자료를 펼치며 흔들림 없는 눈빛을 맞춘다.',
        q0: '“양태(어간+そうだ) vs 전문(보통형+そうだ) 정밀 구별 퀴즈!”',
        c1Heading: '샴페인 글라스 너머, 내일 모레 D-DAY를 앞둔 진심이 묻어난다.',
        c1A: '“실수해 버리지(~て しまう) 않게 내 마음을 미리 예약해 두고 싶어(~て おく)”라고 말한다',
        c1AResp: '“「~て しまう」랑 「~て おく」로 고백하면, 내 심장은 어떡하라고?”',
        c1B: '“「前より きみの 気持ちが わかる ように なった(전보다 네 마음을 알 수 있게 됐어)」” 「ように なる」를 쓴다',
        c1BResp: '“능력·상태의 변화 「~ように なる」까지… 오늘 밤 정말 완벽하네.”',
        jpSpotlight: `“「うわさ より、目の 前の きみ だけを 信じる よ。」 (소문보다, 눈앞의 너만을 믿을게.)”`,
        q1: '“추측 「~かも しれない」와 보조동사 「~て おく / ~て しまう」 완료!”',
        c2Heading: '테라스 조명이 일렁이며 내일 최종 경어 리허설을 앞둔다.',
        c2A: '“여기까지 같이 걸어와 줘서(きて くれて) 고마워” 손을 잡는다',
        c2AResp: '“마지막 D-1 밤까지 내 손 놓지 마. 끝은 더 화려할 테니까.”',
        c2B: '오답 취약 태그만 스마트폰으로 복습하며 호흡을 가다듬는다',
        c2BResp: '“내일은 긴자 VIP 만찬 리허설이야. 최고의 컨디션으로 만나.”',
        closeLine: `“이제 이틀 뒤면 도쿄야. 오늘 밤은 「ゆっくり やすんで(푹 쉬어)」.”`,
      },
      7: {
        openNar: '[EP.07] D-DAY 하루 전 저녁, 펜트하우스 라운지. 일본 본사 VIP 임원 만찬을 가정한 최종 경어(敬語) 리허설이 시작된다.',
        openLine: `“「ようこそ いらっしゃいました。」 오늘 밤은 품격의 승부야. 상대는 존경어(召し上がる), 우리는 겸양어(参る·拝見する)!”`,
        sceneBeat: '서로 임원과 프로젝트 리더 역할을 번갈아 맡아, 완벽한 비즈니스 일본어로 건배 인사를 나눈다.',
        q0: '“존경어 vs 겸양어! VIP 만찬 실전 퀴즈부터 매끄럽게 돌파해!”',
        c1Heading: '만찬 리허설을 마치고 두 사람이 샴페인 잔을 맞부딪쳤다.',
        c1A: '“「あしたの 夜、わたしが むかえに まいります(내일 밤 제가 모시러 가겠습니다)」” 겸양어로 고백한다',
        c1AResp: '“공식 자리 경어를 둘만의 약속에 쓰면… 난 무조건 승낙할 수밖에 없지.”',
        c1B: '「よく つたわる ように(잘 전해지도록)」 목표 구문으로 “합격 축하 건배가 잘 전해지도록 준비했어” 말한다',
        c1BResp: '“「~ように」 구문까지 완벽한 마무리야. 온 마음 다해 축하할 준비 끝났어.”',
        jpSpotlight: `“「これまで おつかれさまでした。あした、最高の結果で 乾杯(かんぱい)しよう！」 (그동안 수고했어. 내일 최고의 결과로 건배하자!)”`,
        q1: '“최종 관문! 겸양어 「拝見する」와 목표 「~ように」, 「~た ばかり」 체크!”',
        c2Heading: '모든 N4 퍼즐이 완벽히 맞춰지고 D-DAY 전야의 막이 내린다.',
        c2A: '“N5 처음부터 여기 N4까지 함께 밤을 건넌 게 내 최고의 행운이야” 속삭인다',
        c2AResp: '“나도. 내일 시험장 나오자마자 제일 먼저 내 품으로 와.”',
        c2B: '최종 경어 요약 카드를 가방에 넣고 내일 아침 출격 준비를 마친다',
        c2BResp: '“내일 D-DAY에서 완벽한 승리와 함께 만나자!”',
        closeLine: `“「あした、待ってるよ(내일, 기다리고 있을게)」. 좋은 꿈 꿔.”`,
      },
    };

    const tbl = m === 'adult' ? n4Adult : n4Youth;
    const base = tbl[day] || tbl[1];
    if (!isHanboneo()) return base;

    const hanN4Youth = {
      1: {
        openLine: `“${playerName}, 「今日から 敬語(けいご) なしに しようか？」 오늘부터 우리 둘만 있을 땐 타메구치(ため口·반말)인 보통형으로 말 놔도 다이죠부(だいじょうぶ)지?”`,
        q0: '“첫 테스트! 동사·명사·な형용사 보통형 4시제 전환부터 실수 없이 사쿠사쿠(さくさく·술술) 골라봐!”',
        c1AResp: '“명사 수식절 주어에 ‘が’ 쓰는 것까지 완벽하게 지키면… 혼토니(ほんとに) 도키도키(どきどき)하잖아!”',
        c1BResp: '“‘~と思う’ 앞에 보통형 연결까지 완벽해… 잠깐, 그런 고백 타메구치(ため口)로 들으니까 마지데(まじで) 심쿵인데?!”',
        c2AResp: '“아타리마에(あたりまえ·당연하지)! 다른 애들 앞에선 선후배라도 둘만 있을 땐 내 편인 거 알지?”',
        closeLine: `“오늘 반말 약속 잊으면 다메(だめ)야! 「마타 아시타(また あした)」 — 밤 톡에서도 타메구치로 보내!”`,
      },
      2: {
        openLine: `“${playerName}, 「日本語で じょうずに 話せるように なりたい！」 나도 너랑 일본어로 페라페라(ぺらぺら·술술) 말하고 싶어! 오늘은 가능형이랑 의지형이야!”`,
        c1AResp: '“헐, 나도 방금 딱 그 생각 했는데… 「잇쇼니 이코우!(いっしょに 行こう！)」”',
        c1BResp: '“오오, 자발이랑 가능 차이까지 구분하다니 사스가(さすが) 역시 예리해!”',
        c2BResp: '“내일은 관람차 앞에서 조건 4대장 배틀이야. 콘디션 챙기고 오츠카레(おつかれ)!”',
        closeLine: `“오늘 가능형 완전체로 겟(ゲット)했네! 집 가서도 「간바로우(がんばろう)」 잊지 마!”`,
      },
      3: {
        openLine: `“「と·ば·たら·なら」 조건 4대장, 하나만 미스 나면 뜻이 확 바뀌어! 「모시 지칸가 앗타라(もし 時間が あったら)」 — 시간 되면 나랑 관람차 탈래?”`,
        c1AResp: '“화제 받아치는 「~なら」를 거기다 붙이면… 마지데(まじで) 심장 멎을 것 같잖아!”',
        c2AResp: '“야바이(やばい)… 이렇게 야사시이(やさしい·다정)하게 챙겨주니까 야경보다 너만 보이네.”',
        closeLine: `“밤바람 꽤 사무리(さむい·춥다)니까 들어가면 따뜻한 차 마셔! 「오야스미(おやすみ)」~”`,
      },
      4: {
        openLine: `“에에(ええ)?! ${playerName}, 지금 들고 있는 그 도시락… 혹시 나 주려고 만든 거 아냐?” 라이벌이 훅 들어오며 공기가 얼어붙는다.`,
        rivalLine: `“흐음~ 「あげる·くれる·もらう」 방향도 헷갈리면서 둘이 N4 친한 척은 촛토(ちょっと) 무리아냐? 누가 누구한테 줬는지 말해 보시지?”`,
        rivalRespond: `“소레(それ) 착각이야, ${rName}! 이건 내가 「만들어 준(作って あげた)」 게 아니라 ${playerName}이(가) 날 위해 골라 「くれた」 거야! 마지데(まじで)?”`,
        c1AResp: '“방금 「~て もらう」 완전 사이다였어! 네 파트너는 나 하나뿐이라는 거 제대로 못 박았네!”',
        c1BResp: '“오오~ 그 퍼펙트한 「~て いただけませんか」 앞엔 반박 불가네. 혼토니 스고이(すごい)!”',
        c2AResp: '“모치론(もちろん·물론이지)! 네 옆자린 누가 뭐래도 내 지정석인걸.”',
        closeLine: `“라이벌 표정 완전 멍해진 거 봤지? 내일은 5일차 비 오는 수동·사역 편이야!”`,
      },
      5: {
        openLine: `“「큐니 아메니 후라레테(急に 雨に 降られて)…」 갑자기 비 맞아서 코맛타네(困ったね·곤란하네)~ 바로 이게 일본어 피해 수동이야!”`,
        c1AResp: '“사역 허용 「~させて いただく」를 그렇게 쓰면… 거절할 사람 제로(ゼロ)잖아?”',
        c2AResp: '“응… 혼토니(ほんとに) 비가 조금만 더 천천히 그쳤으면 싶었어, 실은.”',
        closeLine: `“젖은 옷 감기 걸리면 다메(だめ)니까 빨리 갈아입고! 이따 심야 톡에서 또 보자!”`,
      },
      6: {
        openLine: `“「오늘 너 혼토니 우레시소(うれしそう)다네~」 이건 눈앞 양태! 반대로 남한테 들은 소문은 보통형+そうだ야, 오케이?”`,
        c1AResp: '“완료·후회의 「~て しまう」랑 미리 준비 「~て おく」 완벽 콤보네!”',
        c2AResp: '“마지막 D-1 경어까지 내가 끝까지 에스코트할게. 믿고 따라와!”',
        closeLine: `“이제 D-DAY 코앞이다! 오늘 꿈에서도 일본어 나올지도 몰라~ 「오야스미(おやすみ)」!”`,
      },
      7: {
        openLine: `“「하지메마시테, 요로시쿠 오네가이 이타시마스(よろしく おねがい いたします)。」 경어는 주어만 딱 보면 다이죠부(だいじょうぶ)! 상대 높이면 존경어, 나 낮추면 겸양어야!”`,
        c1AResp: '“어머, 「오+마스+스루」랑 「마이루(参る)」까지 완벽하게 던지면… 내일 시험장 안 나갈 수가 없잖아!”',
        c2AResp: '“응! 시험 끝나고 나오면 네가 제일 보고 싶어 할 표정으로 기다릴게!”',
        closeLine: `“준비 완벽 클리어! 푹 자고 내일 베스트 점수로 만나자. 「간밧테!(がんばって！)」”`,
      },
    };

    const hanN4Adult = {
      1: {
        openLine: `“${playerName}, 「콘야카라와 타메구치(今夜からは ため口)로 말해도 되지?」 회사 밖 이 바 안에서만큼은 격식 치우고 편하게 부르자~”`,
        q0: '“첫 테스트야! 동사·명사·な형용사 보통형 4시제 전환부터 스무스하게 넘겨봐.”',
        c1AResp: '“그 밤을 수식절로 꺼내면서 조사 ‘が’까지 안 틀리다니… 마지데(まじで) 반칙인데?”',
        c1BResp: '“보통형+だと思う를 그런 대사로 던지면, 오히려 내 심장이 야바이(やばい)하잖아.”',
        c2AResp: '“요시(よし). 낮엔 직함으로, 밤엔 이름만으로 불러줘. 약속이야?”',
        closeLine: `“오늘 반말 레슨 꽤 스릴 있었지? 「마타 아시타노 요루(また あしたの 夜)」 — 내일 밤에 봐.”`,
      },
      2: {
        openLine: `“「이번 도쿄 프로젝트, 너랑 같이 데키소(できそう)?」 네가 해낼 수 있다고(できる·話せる) 보여줘야 나도 스고이(すごい)하게 밀어주지~”`,
        c1AResp: '“「잇쇼니 이코우(一緒に行こう)」 — 그렇게 직구 날리면 누구한테도 자리 안 뺏기지.”',
        c2AResp: '“이이네(いいね)~ 둘이 도쿄 날아갈 티켓은 이미 마음속에 킵해 뒀어.”',
        closeLine: `“오늘 브리핑 호흡 최고였어! 「오츠카레사마, 이이 유메오(おつかれさま、いい 夢を)」.”`,
      },
      3: {
        openLine: `“「키미가 노조무 나라(きみが のぞむ なら)…」 조건문 네 가지는 마지데(まじで) 타이밍 승부야. 언제 「たら」고 언제 「なら」인지 맞춰볼래?”`,
        c1AResp: '“만능 「たら」 뒤에 권유가 붙는 룰까지 정확해서 더 도키도키(どきどき)하네.”',
        c2AResp: '“어른스럽게 야사시이(やさしい)하네… 이 온기 덕분에 내일 시험도 다이죠부(だいじょうぶ)야.”',
        closeLine: `“오늘 밤 여운이 꽤 길게 남네~ 「마타 아시타(また あした)」 내일 라운지에서 봐.”`,
      },
      4: {
        openLine: `“바이어 쪽에서 누구한테 보낸 건지 촛토(ちょっと) 확실히 해둘까? 순간 싸해진 공기를 「あげる·くれる·もらう」로 뚫어보자.”`,
        rivalLine: `“사내에서 다들 수군거리던데, ${playerName} 쪽으로 몰아준 거 아냐? 일본어 수수 방향이나 알고 받는 거야? 촛토(ちょっと) 무리 아냐?”`,
        rivalRespond: `“괜한 오해 다메(だめ)야, ${rName}. 개인 사심 아니라 ${playerName} 실력 보고 바이어가 「送って くれた」 정식 샘플이거든.”`,
        c1AResp: '“단호하고 쿨했어! 덕분에 질투 스캔들도 원샷으로 정리됐네, 사스가(さすが).”',
        c2AResp: '“모치론(もちろん)! 내 파트너 건드리는 건 절대 용납 안 해.”',
        closeLine: `“질투할 틈 없이 퍼펙트한 하루였네. 오늘 밤 톡 기다리고 있을게!”`,
      },
      5: {
        openLine: `“「아메니 후라레테, 잔교마데 사세라레타네(雨に 降られて、残業まで させられたね)…」 비 맞고 야근까지 당한 밤! 그래도 단둘이니 오히려 이이요(いいよ)?”`,
        c1AResp: '“사역 허용을 그런 낮은 톤으로 말하면… 거절 못 하는 거 알면서 혼토니(ほんとに).”',
        c2AResp: '“나도 실은 비가 촛토(ちょっと) 더 내렸으면 했거든~”',
        closeLine: `“조심해서 들어가. 집 도착하면 「츠이타요(ついたよ·도착했어)」 한 통만 꼭 보내줘.”`,
      },
      6: {
        openLine: `“소문(전문)으론 「키비시이 소우다(きびしい そうだ)」지만, 내 눈엔 「키미와 타노시소우다(きみは 楽しそうだ)」 — 이게 양태야, 알아듣겠지?”`,
        c1AResp: '“「~て しまう」랑 「~て おく」로 고백하면 내 심장은 어떡하라고, 마지데(まじで)?”',
        c2AResp: '“마지막 D-1 밤까지 내 손 놓지 마. 끝은 더 아찔할 테니까.”',
        closeLine: `“이제 이틀 뒤면 도쿄야! 오늘 밤은 「윳쿠리 야슨데(ゆっくり やすんで)」~”`,
      },
      7: {
        openLine: `“「요우코소 이랏샤이마시타(ようこそ いらっしゃいました)。」 오늘 밤은 품격 승부야! 상대는 존경어(召し上がる), 우리는 겸양어(参る·拝見する) 즈바리(ずばり) 가자!”`,
        c1AResp: '“VIP 자리 경어를 둘만의 약속에 쓰면… 난 무조건 하이(はい) 할 수밖에 없지.”',
        c2AResp: '“나도! 내일 시험장 나오자마자 제일 먼저 내 품으로 와, 오케이?”',
        closeLine: `“「아시타, 맛테루요(あした、待ってるよ)」 — 좋은 꿈 꿔, ${playerName}.”`,
      },
    };

    const hanTbl = m === 'adult' ? hanN4Adult : hanN4Youth;
    return { ...base, ...(hanTbl[day] || {}) };
  }

  // Japanese N5 (Days 1..7)
  const n5Youth = {
    1: {
      openNar: '[EP.01] 방과후 벚꽃 그림자가 비치는 아담한 카페. 7일 뒤 도쿄·교토 교환 프로그램 시험을 목표로 첫 일본어 노트가 펼쳐졌다.',
      openLine: `“${playerName}, 「これから いっしょに がんばろう！(이제부터 같이 힘내자!)」 오늘은 첫날이니까 히라가나 「あ·い·う·え·お」부터 차근차근 시작하자.”`,
      sceneBeat: '펜을 쥐고 다섯 글자 ‘あ·い·う·え·お’를 따라 쓰는 손끝 옆에서, 파트너의 따뜻한 목소리가 발음 입모양을 짚어준다.',
      q0: '“첫 실전 테스트! 방금 본 히라가나 기본 단어를 직접 소리 내듯 골라봐.”',
      c1Heading: `${cName}이(가) 50음도 연습 노트를 슬며시 당신 쪽으로 더 당겨 놓는다.`,
      c1A: '노트에 즉흥으로 「あい(사랑)」를 적어 보여주며 무슨 뜻이냐고 장난스레 묻는다',
      c1AResp: '“방금 「あい(사랑)」라고 쓴 거지? 첫날부터 그런 글자 적으면 심장 두근거리잖아…”',
      c1B: `${cName}과(와) 어깨를 나란히 맞대고 ‘さしすせそ’ 획순을 또박또박 따라 적는다`,
      c1BResp: '“어머, 어깨가 닿을 뻔했네… 하지만 이렇게 나란히 봐야 발음도 글씨도 더 잘 늘지!”',
      jpSpotlight: `“「あしたも ここで いっしょに べんきょう しようね。」 (내일도 여기서 같이 공부하자, 알았지?)”`,
      q1: '“좋아! 이제 작은 「っ(촉음)」이랑 장음 규칙(おう→오-) 문제도 완벽히 잡자.”',
      c2Heading: '글씨를 다 쓰고 고개를 드니 커피 향 너머 다정한 눈맞춤이 이어진다.',
      c2A: '“내일 가타카나 수업 때도 딱 이 창가 자리에 앉자”고 예약한다',
      c2AResp: '“응, 내일도 이 자리 꼭 비워둘게. 다른 사람 옆엔 앉으면 안 돼?”',
      c2B: '따뜻한 머그컵을 건네며 첫날 가르쳐줘서 「ありがとう(고마워)」라고 인사한다',
      c2BResp: '“가르쳐줄 맛이 나네! 집 가서도 밤 톡으로 히라가나 한 번 더 복습하자.”',
      closeLine: `“오늘 히라가나 첫걸음 대성공이야! 「また あした(내일 또 보자)」!”`,
    },
    2: {
      openNar: '[EP.02] 도쿄 시모키타자와풍 브런치 킷사텐. 칠판과 메뉴판이 온통 가타카나로 적혀 있어 미리 일본 여행을 온 기분이다.',
      openLine: `“「いらっしゃいませ！」 오늘은 점원과 손님 놀이를 하면서 가타카나 메뉴 읽기와 첫 인사 「おはようございます」를 마스터할 거야.”`,
      sceneBeat: '메뉴판 맨 위 ‘コーヒー(커피)·ケーキ(케이크)·アイスクリーム’ 옆에 함정처럼 붙은 「シ(시)」와 「ツ(츠)」를 비교한다.',
      q0: '“자, 헷갈리기 쉬운 가타카나 외래어 단어부터 정확히 읽어봐!”',
      c1Heading: '모형 카운터 앞에 마주 선 두 사람. 점원 역할을 맡은 당신의 차례다.',
      c1A: '“「おはようございます！」” 상쾌한 아침 인사 발음으로 모닝 커피를 건넨다',
      c1AResp: '“발음 완전 일본 드라마 주인공 같은데? 아침부터 그렇게 웃어주면 반칙이야.”',
      c1B: '“「すみません、ケーキを ください。」” 정중한 여행 주문 멘트를 완벽히 연기한다',
      c1BResp: '“푸훗, 은근히 연기 잘한다? 진짜 일본 여행 가면 네가 통역 다 해줘!”',
      jpSpotlight: `“「あなたの 発音(はつおん)、すごく きれい ですね。」 (네 발음, 정말 예쁘다.)”`,
      q1: '“방심 금물! 「シ/ツ·ソ/ン」 구별과 일본 필수 인사 표현 퀴즈까지 풀자!”',
      c2Heading: '달콤한 케이크 접시를 사이에 두고 분위기가 한층 포근해진다.',
      c2A: '앞 접시에 케이크 한 조각을 덜어주며 「どうぞ(여기 있어요)」 건넨다',
      c2AResp: '“「いただきます！」 이렇게 챙겨주니까 진짜 일본 카페 데이트 같아.”',
      c2B: '시험 합격하면 진짜 도쿄 킷사텐에 가자고 약속한다',
      c2BResp: '“정말? N5 합격 통지서만 들고 와. 그럼 바로 여행 계획 짜자!”',
      closeLine: `“히라가나에 가타카나까지 이틀 만에 다 읽다니 대단해! 「お疲れさま！」”`,
    },
    3: {
      openNar: '[EP.03] 노을이 물드는 시계탑 광장. 오늘은 날짜·시각 예외 읽기와 ‘이것·그것·저것(これ·それ·あれ)’을 배운다.',
      openLine: `“「いま 何時(なんじ) ですか？」 저 시계탑이 7시일 땐 나나지가 아니라 「しちじ」야! 틀리면 오늘 디저트 약속 취소!”`,
      sceneBeat: '4時(よじ)·7時(しちじ)·9時(くじ) 예외를 입으로 외우며, 손으로 쥔 음료(これ)와 시계탑(あれ)을 가리켜 본다.',
      q0: '“명사 부정 「~じゃ ありません」이랑 지시어(これ/この)부터 맞혀봐!”',
      c1Heading: '노을빛 아래 7시 정각을 알리는 시계탑 종소리가 울려 퍼진다.',
      c1A: '“‘오늘(きょう)’보다 ‘내일(あした)’ 네가 더 좋을 것 같아”라고 시간 명사를 응용한다',
      c1AResp: '“시간 명사로 그렇게 달콤하게 말하면… 내일 아침이 엄청 기다려지잖아.”',
      c1B: '바람이 불자 겉옷 소매를 살짝 잡아주며 바람 막아주는 쪽으로 자리를 바꾼다',
      c1BResp: '“「ありがとう…」 갑자기 매너가 이렇게 좋으면 설레잖아.”',
      jpSpotlight: `“「あしたの 七時(しちじ) に、また ここ で 会いましょう。」 (내일 7시에, 또 여기서 만나요.)”`,
      q1: '“이제 시각(4時/7時/9時) 예외랑 요일 문제까지 통과하면 완벽해!”',
      c2Heading: '어둠이 내려앉은 광장에 가로등이 하나둘 켜진다.',
      c2A: '난간에 나란히 서서 손등을 살짝 스치며 「さむくない?(안 추워?)」 묻는다',
      c2AResp: '“응, 너랑 같이 있으니까 하나도 안 추워. 손 잠깐 잡아도 돼?”',
      c2B: '시각 예외 3종(よじ·しちじ·くじ)을 손가락 세며 복습한다',
      c2BResp: '“내일 조사 파트도 오늘처럼 깔끔하게 완주하자!”',
      closeLine: `“내일 약속 시간 잊지 마, 「しちじ(7시)」! 조심히 들어가!”`,
    },
    4: {
      openNar: `[EP.04] 도서관 일본어 스터디 코너. 조사 「は·を·に·で」를 정리하던 중, 라이벌 ${rName}이(가) 불쑥 테이블 앞을 막아선다.`,
      openLine: `“조사 정복이 일본어 반이라던데, 자신 있겠어?” 순간 긴장이 도는 사이 라이벌이 비웃으며 퀴즈를 던진다.`,
      rivalLine: `“야 ${playerName}, 너 아직도 ‘도서관에서 공부한다’가 「に」인지 「で」인지 헷갈린다며? 이 실력으로 일본 간다고?”`,
      rivalRespond: `“무슨 소리야, ${rName}! 동작 장소는 「で」, 존재 장소는 「に」인 거, ${playerName}이(가) 방금 나한테 완벽히 설명했거든?”`,
      q0: '“좋아! 라이벌 앞에서 조사 「は·を·の」 기본기부터 압도해 주자!”',
      c1Heading: `라이벌의 시선이 쏠린 가운데 ${cName}과(와) 눈빛을 맞춘다.`,
      c1A: `${cName}의 조사 노트를 가리키며 “우린 동작 「で」·존재 「に」 완벽히 구분했어”라고 당당히 맞선다`,
      c1AResp: '“완전 멋졌어! 든든해서 오늘 무슨 조사 문제가 나와도 다 뚫을 것 같아.”',
      c1B: `${cName}의 손을 가볍게 잡으며 조용한 미소로 라이벌 도발을 여유롭게 넘긴다`,
      c1BResp: '“방금 라이벌 앞에서 일부러 잡은 거지…? 심장 멎는 줄 알았잖아!”',
      jpSpotlight: `“「わたし の となり に、いつも いて くださいね。」 (내 옆에, 항상 있어 주세요.)”`,
      q1: '“장소·교통수단 「で」와 출발·도착 「から~まで」까지 깔끔히 끝내자!”',
      c2Heading: '기세에 밀린 라이벌이 슬며시 자리를 비키고 둘만 남았다.',
      c2A: '“방금 나 감싸줘서 고마워, 역시 네가 최고야” 말한다',
      c2AResp: '“당연하지. 네 파트너는 나잖아. 앞으로도 내 옆자리만 지켜.”',
      c2B: '초코 우유를 사 와서 조사 구분표를 깔끔히 마무리한다',
      c2BResp: '“이제 조사 파트는 완전 정복이야. 정말 잘하고 있어!”',
      closeLine: `“라이벌 앞에서 완전 완승이었어! 내일은 감성 가득한 교토 등불 산책 편이야!”`,
    },
    5: {
      openNar: '[EP.05] 교토 풍 등불이 켜진 야간 문화제 산책로. 오늘은 사물과 마음을 전하는 い형용사 · な형용사의 날이다.',
      openLine: `“「この みち、とても きれい ですね。」 오늘 밤 정말 예쁘고 조용하지(しずか)? 둘 다 い로 끝나도 な형용사인 거 기억해!”`,
      sceneBeat: '단풍등불과 찻잔을 바라보며 「たのしい(즐겁다)」와 「きれい(예쁘다)」로 서로의 첫인상을 일본어로 말해본다.',
      q0: '“첫 문제! い형용사 부정이랑 「いい→よくない」 예외 함정부터 피해 봐!”',
      c1Heading: '붉은 등불이 일렁이자 골목의 설렘이 한층 깊어진다.',
      c1A: `“「わたし には、${cName} が いちばん きれい です。」” 수줍게 응용해 말한다`,
      c1AResp: '“갑자기 일본어로 그런 직구를 던지면… 어, 나 대답을 못 하겠잖아!”',
      c1B: '찻잔을 들며 “안 맛있는(おいしくない) 게 아니라, 최고로 ‘おいしい(맛있다)’!” 분위기를 띄운다',
      c1BResp: '“하하, 형용사 부정 변신을 그렇게 쓰니까 머리에 쏙 박히네!”',
      jpSpotlight: `“「きょう の 思い出(おもいで) は、すごく たのしかった です。」 (오늘의 추억은, 정말 즐거웠어요.)”`,
      q1: '“な형용사 명사 수식 「~な + 명사」까지 맞히면 5일차도 완전 정복이야!”',
      c2Heading: '산책을 마치고 돌아가는 돌담길, 발걸음이 자꾸 느려진다.',
      c2A: '“우리 발걸음 조금만 더 천천히 가자”며 속도를 맞춘다',
      c2AResp: '“그래. 바람도 좋고 이 밤이 조금 더 길었으면 좋겠어.”',
      c2B: '내일 동사 변신 노트 미리 보기를 살짝 체크하며 하이파이브한다',
      c2BResp: '“내일 동사만 넘기면 진짜 N5 합격권이야! 푹 쉬어!”',
      closeLine: `“오늘 밤 등불보다 네 미소가 더 기억나네. 「おやすみなさい！」”`,
    },
    6: {
      openNar: '[EP.06] 저녁 빗방울이 창을 적시는 아담한 라운지. 드디어 일본어 회화의 심장 동사 3그룹·て형 미션이 시작된다.',
      openLine: `“「いく(가다)」는 1그룹이지만 예외로 「いって」！ 그리고 허가 「~ても いいですか」까지 오늘 다 내 걸로 만들자.”`,
      sceneBeat: '소나기 때문에 막차 전까지 시간이 남았다. 카드 덱을 펼치고 동사 기본형을 て형으로 척척 바꾸는 릴레이를 펼친다.',
      q0: '“동사 1·2·3그룹 ます형과 존재 동사 「います / あります」부터 돌파!”',
      c1Heading: '6일차 절정, 막차 시간까지 10분을 남기고 두 시선이 마주쳤다.',
      c1A: '“「て を つないでも いい ですか？(손 잡아도 될까요?)」” N5 허가 문형을 진지하게 건넨다',
      c1AResp: '“…지금 배운 문형을 거기다 쓰는 거야? 응, 「いい ですよ(좋아요)」.”',
      c1B: '“「いちばん したい こと は、きみ と 合格(ごうかく) する こと！」” 희망 ~たい를 말한다',
      c1BResp: '“‘하고 싶다’는 ~たい를 그렇게 말하면… 나도 진짜 더 기대되잖아!”',
      jpSpotlight: `“「もう少し だけ、ここ に いても いい ですか？」 (조금만 더, 여기에 있어도 될까요?)”`,
      q1: '“심장 진정하고! て형 음편과 「~ても いいですか / ~たいです」 클리어!”',
      c2Heading: '비가 개고 정류장 가로등 불빛 아래 마지막 인사 시간이다.',
      c2A: '정류장까지 우산을 함께 쓰고 바래다주며 D-1 각오를 다진다',
      c2AResp: '“내일 하루만 더 넘기면 우리 드디어 D-DAY야. 끝까지 함께하자.”',
      c2B: '오늘 헷갈렸던 行く→行って 예외 노트를 사진으로 남겨 저장한다',
      c2BResp: '“네 성실함이 제일 매력적이야. 조심해서 들어가!”',
      closeLine: `“오늘 「いい ですよ」 답한 거 진짜였어. 내일 D-1 전야에 만나!”`,
    },
    7: {
      openNar: '[EP.07] 내일 JLPT N5 인증 시험을 앞둔 D-1 전야! 책상 위에 가상 아사쿠사 상점 지도와 N5 필수 한자 카드가 놓였다.',
      openLine: `“「いよいよ あした だね！」 오늘은 아사쿠사 가게에서 바로 쓰는 「いくら ですか」 회화랑 한자 「駅·安い·行く」로 최종 마무리하자.”`,
      sceneBeat: '모의 여행 부스에서 상점 주인과 여행객 역할을 주고받으며, 일주일 전 히라가나도 몰랐던 첫날을 미소로 떠올린다.',
      q0: '“긴장 풀고 첫 문제! 한자 「駅(えき)」·「行く」와 부정 부사 「あまり」 체크!”',
      c1Heading: '아사쿠사 부스 모의 쇼핑 롤플레이 중, 마지막 계산대 앞이다.',
      c1A: '“「これ を ください！」 — 내일 합격 통지서도, 네 마음도 내 걸로 할게” 웃는다',
      c1AResp: '“후후, 자신감 넘쳐서 멋지다! 난 그 옆자리에 딱 붙어 있을게.”',
      c1B: '「雨が ふって います から」 이유 구문으로 “내일 비 오더라도 같이 가자” 말한다',
      c1BResp: '“원인·이유 「から」까지 센스 만점이네! 내일 시험 무조건 100점 맞아야지?”',
      jpSpotlight: `“「一週間(いっしゅうかん) 本当に ありがとう。あした いっしょに 笑おうね！」 (일주일간 정말 고마웠어. 내일 같이 웃자!)”`,
      q1: '“마지막 확인 문제! 이유 접속 「から」와 여행 회화 실전 조합 풀어보자!”',
      c2Heading: '종이 부적 오마모리(お守り) 하나를 조심스레 내밀어 주는 순간.',
      c2A: '“「おまもり ありがとう」 시험장까지 꼭 품에 지니고 갈게” 약속한다',
      c2AResp: '“응! 시험 끝나고 나오면 내가 제일 먼저 달려가서 안아줄게.”',
      c2B: '내일 시험 끝나고 함께 일본 디저트를 먹자고 훈훈하게 약속한다',
      c2BResp: '“약속! D-DAY에서 최고의 결과로 만나자!”',
      closeLine: `“준비는 100% 끝났어! 오늘은 일찍 자고 내일 「がんばろう！(화이팅!)」”`,
    },
  };

  const n5Adult = {
    1: {
      openNar: '[EP.01] 자정이 가까운 아오야마풍 심야 재즈 바. 다음 주 도쿄 론칭 출장을 앞두고, 촛불 아래 둘만의 일본어 과외가 시작된다.',
      openLine: `“${playerName}, 「今夜から スタート ですね。」 다른 사람한텐 비밀이야. 오늘 밤은 왕초보 히라가나 「あ·い·う·え·お」부터 나랑 둘이서 마스터하자.”`,
      sceneBeat: '칵테일 냅킨 옆에 놓인 만년필을 쥐어주며, 파트너가 손등을 살짝 감싼 채 히라가나 첫 다섯 음의 호흡을 맞춰준다.',
      q0: '“첫 테스트야. 방금 익힌 히라가나 기초 단어부터 발음 떠올리며 맞춰봐.”',
      c1Heading: `테이블 위 어두운 바 조명 아래, ${cName}과(와)의 거리가 한 뼘으로 좁혀진다.`,
      c1A: '냅킨 한쪽에 「あい(사랑)」 두 글자를 적고 “도쿄 가면 제일 먼저 쓸 단어”라며 웃는다',
      c1AResp: '“어머, 첫날부터 「あい(사랑)」를 꺼내면… 도쿄 가기 전에 내 마음부터 흔들릴 텐데?”',
      c1B: `${cName}의 손끝 시선을 따라 「さしすせそ」 발음과 획순을 나긋하게 복습한다`,
      c1BResp: '“이렇게 집중해서 따라오는 눈빛, 꽤 매력적인데? 다음 주 출장이 기대되는걸.”',
      jpSpotlight: `“「あしたの 夜も、また ここ で あえますか？」 (내일 밤도, 또 여기서 만날 수 있을까요?)”`,
      q1: '“이번엔 작은 「っ(촉음)」이랑 장음 규칙(おう→오-)까지 깔끔히 정리해 봐.”',
      c2Heading: '글라스 바닥에 남은 얼음이 녹으며 바의 재즈 선율이 낮아진다.',
      c2A: '“내일 밤에도 다른 사람은 못 오는 이 구석 자리 꼭 비워둬” 말한다',
      c2AResp: '“물론이지. 이 시간만큼은 온전히 우리 둘만의 일본어 레슨이니까.”',
      c2B: '오늘 쓴 50음도 메모를 챙기며 「おつかれさま(수고했어요)」 인사한다',
      c2BResp: '“이따 집에 가서도 심야 톡으로 발음 체크할 테니까 기다리고 있어.”',
      closeLine: `“첫날 밤 치고 아주 훌륭했어. 「おやすみ」 — 이따 톡으로 보자.”`,
    },
    2: {
      openNar: '[EP.02] 긴자 감성의 심야 라운지. 바텐더 메뉴판부터 브랜드 카탈로그까지 온통 가타카나(カタカナ)로 채워져 있다.',
      openLine: `“「こんばんは！」 오늘은 도쿄 라운지 VIP 바에서 술·디저트 주문하는 가타카나 실전과 첫인사 레슨이야.”`,
      sceneBeat: '‘ワイン(와인)·カクテル(칵테일)·ケーキ(케이크)’ 사이로 비슷한 글자 「シ vs ツ」, 「ソ vs ン」을 집어내며 호흡을 맞춘다.',
      q0: '“메뉴판 속 가타카나 외래어 단어! 헷갈리지 않고 정확히 읽어봐.”',
      c1Heading: '글라스 두 개가 놓인 바 카운터, 이제 당신이 일본어로 주문을 건넬 차례다.',
      c1A: '“「すみません、これ を おねがい します。」” 나긋하고 낮게 일본어로 주문한다',
      c1AResp: '“어머, 그 낮은 톤 일본어 발음 뭐야? 현지 바에서도 인기 엄청 많겠는데?”',
      c1B: '“「はじめまして、よろしく おねがい します。」” 악수를 건네듯 정중한 인사를 연기한다',
      c1BResp: '“완벽해. 도쿄 임원진 앞에서도 전혀 주눅 들지 않겠어.”',
      jpSpotlight: `“「あなた の 声、日本語 に すると もっと セクシー ですね。」 (당신 목소리, 일본어로 하니 더 매력적이네요.)”`,
      q1: '“「シ/ツ·ソ/ン」 구별 함정이랑 일본 기본 인사 표현 퀴즈까지 돌파하자!”',
      c2Heading: '은은한 칵테일 향 너머, 시선이 깊게 얽힌다.',
      c2A: '“도쿄 가면 오늘 연습한 바보다 더 멋진 라운지에 데려가 줄게” 약속한다',
      c2AResp: '“그 약속 꼭 지켜야 해. N5 합격한 날 밤으로 미리 예약해 둘까?”',
      c2B: '헷갈리기 쉬운 가타카나 쌍둥이 4글자를 다시 한 번 손가락으로 써본다',
      c2BResp: '“이제 메뉴판 암호 해독 완료네. 내일 시간 약속 편도 기대해.”',
      closeLine: `“이틀 만에 히라가나·가타카나 다 읽다니 감각 최고야. 「また あした！」”`,
    },
    3: {
      openNar: '[EP.03] 서울 야경이 내려다보이는 호텔 테라스. 다음 주 도쿄 미팅 일정과 오늘 밤 7時(しちじ) 프라이빗 약속을 조율한다.',
      openLine: `“「きょう の 約束(やくそく) は 七時(しちじ) でしたよね？」 4시·7시·9시 예외 시간 읽기를 틀리면 오늘 밤 테라스 입장 금지야.”`,
      sceneBeat: '스카이라인 아래서 일정표(これ·それ·あれ)와 숫자 카운트를 맞추며 긴장감을 설렘으로 바꾼다.',
      q0: '“명사 부정 「~じゃ ありません」이랑 지시어(これ/この)부터 통과해 봐!”',
      c1Heading: '밤바람이 스치는 테라스 난간, 시간은 어느새 저녁 7시를 넘어간다.',
      c1A: '“‘내일(あした)’보다 ‘지금(いま)’이 제일 소중해”라며 낮게 속삭인다',
      c1AResp: '“시간 명사를 그렇게 쓰면… 오늘 밤은 그냥 보내기 싫어지잖아.”',
      c1B: '코트 소매가 날리지 않게 곁으로 당겨 바람을 가려준다',
      c1BResp: '“「ありがとう…」 어른스러운 다정함에 자꾸 기대고 싶어지네.”',
      jpSpotlight: `“「いま、この 瞬間(しゅんかん) が いちばん 好き です。」 (지금, 이 순간이 가장 좋아요.)”`,
      q1: '“시각(4時/7時/9時) 예외랑 요일 표현 문제까지 완벽히 마무리해 봐!”',
      c2Heading: '도심 불빛이 별처럼 빛나는 밤 테라스 위.',
      c2A: '난간 너머 살짝 손을 포개며 「あしたも いっしょに(내일도 함께)」 속삭인다',
      c2AResp: '“응, 다른 일정은 다 미뤄두고 네 옆자리만 비워둘게.”',
      c2B: '도쿄 미팅 시간표를 일본어 숫자 읽기로 마지막 체크한다',
      c2BResp: '“내일은 사내 라이벌이 노리는 조사 파트야. 기선 제압하자!”',
      closeLine: `“시간 감각까지 완벽했어. 「おやすみ、いい 夢を」.”`,
    },
    4: {
      openNar: `[EP.04] 오후 늦은 오피스 회의실. 도쿄 출장 핵심 포지션을 노리는 라이벌 ${rName}이(가) 불쑥 끼어들어 조사 테스트를 건다.`,
      openLine: `“도쿄 출장 팀에 들어가려면 조사 「に·で·を」 정도는 눈 감고도 써야 하지 않아?” 라이벌의 냉소에 ${cName}이(가) 차갑게 맞선다.`,
      rivalLine: `“${playerName}, 겨우 일주일 벼락치기로 「に」랑 「で」 차이도 모르면서 도쿄 VIP를 상대할 수 있겠어?”`,
      rivalRespond: `“걱정 붙들어 매, ${rName}. 동작 장소 「で」와 목적지 「へ/に」 구분은 어젯밤 나랑 ${playerName}이(가) 이미 끝냈으니까.”`,
      q0: '“조사 「は·を·の」 핵심 용법 문제로 라이벌의 콧대를 꺾어주자!”',
      c1Heading: `회의실 안 모두가 보는 가운데 ${cName}과(와) 날카로운 호흡을 맞춘다.`,
      c1A: `${cName}의 자료 옆으로 바짝 다가서며 “우린 한 팀으로 완벽히 검증 끝났다” 응수한다`,
      c1AResp: '“방금 카리스마 엄청났어… 역시 내 옆엔 네가 서야 딱 맞아.”',
      c1B: `${cName}의 손등을 가볍게 쥐고 침착한 미소로 조사 구분 원리를 깔끔히 읊는다`,
      c1BResp: '“어머, 라이벌 앞에서 그렇게 대담하게 손 잡으면 내가 더 설레잖아?”',
      jpSpotlight: `“「わたしたち の 邪魔(じゃま) は、だれにも させません。」 (우리의 방해는, 누구에게도 허용하지 않아요.)”`,
      q1: '“장소·수단 「で」와 시간·목적 「に」, 「から~まで」 퀴즈까지 완승하자!”',
      c2Heading: '할 말을 잃은 라이벌이 나가고 회의실에 은근한 여운만 남았다.',
      c2A: '“아까 단호하게 내 편 들어줘서 정말 고마웠어” 다정히 웃는다',
      c2AResp: '“내 파트너 건드리는 건 못 참거든. 앞으로도 내 뒤만 믿고 따라와.”',
      c2B: '회의실 화이트보드 조사 도표를 정리해 자료를 갈무리한다',
      c2BResp: '“조사만 정복하면 일본어 뼈대는 끝이야. 내일 밤은 분위기 좋은 야간 산책이야.”',
      closeLine: `“오늘 사내 라이벌전 완승! 밤 톡에서 기분 좋게 한 잔 하듯 수다 떨자.”`,
    },
    5: {
      openNar: '[EP.05] 고풍스러운 한옥·교토풍 등불이 어우러진 비밀 라운지 정원. 오늘은 감각과 매력을 표현하는 일본어 형용사 시간이다.',
      openLine: `“「今夜、とても きれい ですね。」 밤 풍경도, 그리고 네 눈빛도… 「きれい·静か」가 왜 な형용사인지 절대 잊지 마.”`,
      sceneBeat: '따뜻한 사케 찻잔이 놓인 누각 아래서 い형용사 いい→よくない 예외와 감정 표현을 귓가에 속삭인다.',
      q0: '“い형용사 활용이랑 「いい→よくない」 함정부터 여유롭게 피해 봐!”',
      c1Heading: '등불 그림자가 길게 드리운 찻집 처마 아래, 공기가 한층 농밀해진다.',
      c1A: `“「どんな 夜景(やけい) より、きみ が いちばん きれい です。」” 직구 일본어를 던진다`,
      c1AResp: '“이런 분위기에서 일본어로 그런 말까지 들으면… 오늘 밤 그냥 돌아가기 어렵잖아.”',
      c1B: '차를 한 모금 마시며 “「おいしく ない? 아니、すごく おいしい！」” 분위기 있게 웃는다',
      c1BResp: '“나긋나긋하면서도 센스 있게 활용하니까 귀에 쏙 감기네.”',
      jpSpotlight: `“「きみ と いる 時間(じかん) が、いちばん たいせつ です。」 (당신과 함께 있는 시간이, 가장 소중해요.)”`,
      q1: '“な형용사 명사 수식 「~な + 명사」 문제까지 깔끔히 클리어하자!”',
      c2Heading: '등불 정원을 나서는 밤길, 나란히 맞춘 발걸음이 멈춘다.',
      c2A: '“아쉬우니까 한 바퀴만 더 천천히 걸을까?” 보폭을 늦춘다',
      c2AResp: '“좋아. 이 밤이 조금만 더 천천히 흘렀으면 좋겠다고 나도 바랐거든.”',
      c2B: '내일 동사 변신 파트 예습 노트를 함께 확인하고 헤어진다',
      c2BResp: '“내일 동사 편만 지나면 일본 현지에서도 거침없이 대화할 수 있어!”',
      closeLine: `“어른의 밤답게 참 근사한 5일차였네. 「また あしたの 夜に」.”`,
    },
    6: {
      openNar: '[EP.06] 야경이 젖어 드는 호텔 라운지 스위트 테이블. 막차가 끊긴 밤, 드디어 동사 변신과 て형 허가 구문을 익힌다.',
      openLine: `“「終電(しゅうでん)、もう ない みたいですね…」 막차도 끊겼는데, 「~ても いいですか(있어도 될까요?)」 써서 나한테 물어볼래?”`,
      sceneBeat: '비가 내리는 통창 앞에서 동사 1·2·3그룹 ます형과 「行く→行って」 예외 음편을 귓속말처럼 맞춰본다.',
      q0: '“1·2·3그룹 동사 ます형과 존재 동사(います / あります)부터 돌파!”',
      c1Heading: '잔잔한 비 내리는 창가, 숨소리가 들릴 만큼 거리가 가까워졌다.',
      c1A: '“「今夜、そばに いても いい ですか？(오늘 밤, 곁에 있어도 될까요?)」” 낮게 묻는다',
      c1AResp: '“…그런 일본어를 이 밤에 들으면 대답은 하나뿐이지. 「いい ですよ、そばに いて」.”',
      c1B: '“「きみ と 東京へ 行きたい です(너와 도쿄에 가고 싶어)」” 희망 표현 ~たい를 건넨다',
      c1BResp: '“그 간절한 ~たい 말투에 마음이 다 녹아내릴 것 같아…”',
      jpSpotlight: `“「もう すこし だけ、て を つないで いても いい？」 (조금만 더, 손을 잡고 있어도 돼?)”`,
      q1: '“심박수 가다듬고! て형 음편과 「~ても いいですか / ~たいです」 완주하자!”',
      c2Heading: '새벽 공기가 잦아든 호텔 로비 앞, 내일 D-1만을 남겨두었다.',
      c2A: '“내일 하루만 더 버티면 우리 진짜 도쿄 무대야” 다정히 안아준다',
      c2AResp: '“응, 마지막 D-1도 내가 네 곁에서 완벽히 준비시켜 줄게.”',
      c2B: '동사 그룹별 변형 카드 사진을 저장하며 마지막 복습을 다짐한다',
      c2BResp: '“철저하고 섹시한 준비성이야. 내일 아파트 서재에서 보자.”',
      closeLine: `“오늘 밤 ‘いい ですよ’ 기억해. 내일 출국 전야 레슨에서 만나.”`,
    },
    7: {
      openNar: '[EP.07] 도쿄행 비행과 JLPT N5 최종 평가를 하루 앞둔 전야! 깔끔한 아파트 테이블 위에 여권과 N5 한자 카드가 나란히 놓였다.',
      openLine: `“「ついに あした が 本番(ほんばん) だね。」 오늘은 도쿄 숍 실전 「これ を ください」랑 필수 한자 「駅·安い」로 화려하게 끝내자.”`,
      sceneBeat: '두 잔의 와인과 함께 지난 7일간 히라가나도 못 읽던 첫날부터 지금 문장을 구사하는 모습까지를 되돌아본다.',
      q0: '“긴장 풀고 첫 문제! 한자 「駅(えき)」·「行く」와 부정 부사 「あまり」 체크!”',
      c1Heading: '여권 위에 항공권 보딩패스 모형을 올려두고 마지막 건배를 준비한다.',
      c1A: '“「これ を ください」 — 내일 합격도, 그 뒤의 너와 함께할 밤도 내가 다 가질게” 웃는다',
      c1AResp: '“후후, 그 대담한 자신감이 네 제일 치명적인 매력이야. 난 이미 네 편인걸.”',
      c1B: '「時間が もう ありません から」 이유 구문으로 “망설일 시간 없으니까 바로 시작하자” 말한다',
      c1BResp: '“이유 「から」까지 적재적소에 쓰는 센스! 내일 시험 100점 확정이지?”',
      jpSpotlight: `“「七日間(なのかかん)、ほんとうに よく がんばったね。あしたは わたしの もの だよ。」 (7일간 정말 열심히 했어. 내일은 내 거야.)”`,
      q1: '“마지막 확인! 이유 「から」와 일본 여행·비즈니스 실전 조합 풀어보자!”',
      c2Heading: '여권 케이스에 행운의 일본 부적을 조심스레 꽂아주는 손길.',
      c2A: '“일주일 전 왕초보였던 날 여기까지 끌어줘서 진심으로 고마워” 키스하듯 다가선다',
      c2AResp: '“내가 더 고마워. 내일 시험 끝나고 아오야마 샴페인 꼭 함께 터뜨리자.”',
      c2B: '최종 한자·회화 요약 카드를 가방에 넣으며 내일 승리를 다짐한다',
      c2BResp: '“약속! D-DAY에서 최고의 결과로 내 품에 안겨줘.”',
      closeLine: `“준비 완벽해. 「おやすみ、あした 試験場 で ね(잘 자, 내일 시험장에서 봐)」.”`,
    },
  };

  const tbl = m === 'adult' ? n5Adult : n5Youth;
  const base = tbl[day] || tbl[1];
  if (!isHanboneo()) return base;

  const hanN5Youth = {
    1: {
      openLine: `“오하요, ${playerName}! 「고레카라 잇쇼니 간바로우!(これから いっしょに がんばろう！)」 오늘은 첫날이니까 히라가나 「あ·い·う·え·お」부터 유쿠리(ゆっくり·천천히) 가보자!”`,
      q0: '“첫 실전 테스트야! 방금 본 히라가나 단어 🔊 발음 떠올리면서 스근하게 골라봐!”',
      c1AResp: '“어머, 첫날부터 「아이(あい·사랑)」 쓰면 나 혼토니(ほんとに) 도키도키(どきどき)하잖아…”',
      c1BResp: '“어깨 닿을 뻔했네… 히히, 이렇게 나란히 봐야 발음도 글씨도 이치방(いちばん) 잘 늘지!”',
      q1: '“요시(よし)! 작은 「っ(촉음)」이랑 장음 규칙(おう→오-)까지 깔끔하게 겟(ゲット)하자!”',
      c2AResp: '“모치론(もちろん)! 내일도 이 자리 꼭 비워둘게. 다른 사람 옆에 앉으면 다메(だめ)야?”',
      closeLine: `“오늘 히라가나 스타트 대성공! 「마타 아시타(また あした)」 — 내일 또 봐!”`,
    },
    2: {
      openLine: `“「이랏샤이마세!(いらっしゃいませ！)」 오늘은 카페 손님 놀이하면서 가타카나 메뉴랑 「오하요 고자이마스(おはようございます)」 입에 착 붙여보자!”`,
      c1AResp: '“발음 마지데(まじで) 일본 드라마 주인공 같은데?! 아침부터 그렇게 웃으면 반칙이야!”',
      c1BResp: '“푸훗, 연기 스고이(すごい)하잖아? 진짜 일본 여행 가면 통역 다 네가 해줘!”',
      c2AResp: '“「이타다키마스!(いただきます！)」 이렇게 챙겨주니까 혼토니 도쿄 카페 데이트 같아~”',
      closeLine: `“이틀 만에 히라가나·가타카나 다 읽다니 사스가(さすが)! 「오츠카레사마!(お疲れさま！)」”`,
    },
    3: {
      openLine: `“「이마 난지 데스카?(いま 何時 ですか？)」 7시는 나나지 아니라 「시치지(しちじ)」야! 미스 내면 오늘 디저트 캔슬~ 다이죠부(だいじょうぶ)?”`,
      c1AResp: '“시간 명사로 그렇게 설레게 말하면… 내일이 너무 기다려지잖아!”',
      c1BResp: '“「아리가토(ありがとう)…」 갑자기 매너까지 좋으니까 심장 쿵 하잖아!”',
      c2AResp: '“응, 너랑 같이 있으니까 하나도 안 춥네~ 손 촛토(ちょっと) 잡아도 이이(いい)?”',
      closeLine: `“내일 약속 「시치지(しちじ·7시)」 까먹으면 다메(だめ)야! 조심히 들어가!”`,
    },
    4: {
      openLine: `“조사 정복이 일본어 반이래! 자신 있지?” 긴장 도는 사이 라이벌 ${rName}이(가) 훅 치고 들어온다.`,
      rivalLine: `“야 ${playerName}, 아직도 ‘도서관에서 공부한다’가 「に」인지 「で」인지 헷갈린다며? 그걸로 도쿄 간다고? 혼토니(ほんとに)?”`,
      rivalRespond: `“소레(それ) 착각이야, ${rName}! 동작 장소는 「で」, 존재 장소는 「に」인 거 ${playerName}이(가) 방금 즈바리(ずばり) 정리 끝냈거든!”`,
      c1AResp: '“완전 멋졌어! 오늘 무슨 조사 문제 나와도 다메(だめ) 없이 백점각인데?”',
      c1BResp: '“야바이(やばい)… 방금 라이벌 보라고 일부러 손 잡은 거지?!”',
      c2AResp: '“아타리마에(あたりまえ)! 네 파트너는 나잖아. 내 옆자리만 지켜.”',
      closeLine: `“라이벌 앞에서 사스가(さすが) 완승! 내일은 감성 폭발 교토 등불 산책 편이야!”`,
    },
    5: {
      openLine: `“「고노 미치, 토테모 키레이 데스네(とても きれい ですね)。」 오늘 밤 진짜 예쁘고 조용하지(しずか)? い로 끝나도 な형용사인 거 까먹으면 다메!”`,
      c1AResp: '“갑자기 일본어로 「키레이」 직구 던지면… 어, 나 대답을 못 하겠잖아!”',
      c2AResp: '“그래~ 바람도 좋고 이 밤이 촛토(ちょっと) 더 천천히 갔으면 좋겠어.”',
      closeLine: `“등불보다 네 미소가 기억나네. 「오야스미나사이!(おやすみなさい！)」”`,
    },
    6: {
      openLine: `“「이쿠(いく)」는 1그룹인데 예외로 「잇테(いって)」! 그리고 허가 「~ても いいですか」까지 오늘 다 내 걸로 킵하자!”`,
      c1AResp: '“…지금 배운 문형 거기다 쓰는 거야? 응, 「이이 데스요(いい ですよ·좋아요)」.”',
      c1BResp: '“‘~たい’ 하고 싶다를 그렇게 말하면 나도 혼토니 기대되잖아!”',
      c2AResp: '“내일 하루만 더 버티면 드디어 D-DAY야! 끝까지 잇쇼니(いっしょに) 가자!”',
      closeLine: `“오늘 「이이 데스요」 답한 거 진짜였어! 내일 D-1 전야에 만나!”`,
    },
    7: {
      openLine: `“「이요이요 아시타 다네!(いよいよ あした だね！)」 오늘은 상점 「이쿠라 데스카」 회화랑 한자 「駅·安い·行く」로 완벽 피니시하자!”`,
      c1AResp: '“후후, 자신감 넘쳐서 스고이(すごい)! 난 네 옆자리 딱 지키고 있을게!”',
      c2AResp: '“응! 시험 끝나고 나오면 내가 제일 먼저 달려가서 안아줄게!”',
      closeLine: `“준비 100% 끝! 오늘 푹 자고 내일 「간바로우!(がんばろう！)」”`,
    },
  };

  const hanN5Adult = {
    1: {
      openLine: `“콘방와, ${playerName}. 「콘야카라 스타트 데스네(今夜から スタート ですね)。」 둘만의 시크릿 레슨이야! 히라가나 「あ·い·う·え·お」부터 나랑 유쿠리(ゆっくり) 스타트하자~”`,
      q0: '“첫 테스트야! 방금 익힌 히라가나 단어 발음 떠올리며 즈바리(ずばり) 맞춰봐.”',
      c1AResp: '“어머, 첫날부터 「아이(あい·사랑)」 쓰면 도쿄 가기 전에 내 마음부터 야바이(やばい)해지는데?”',
      c1BResp: '“이렇게 집중해서 따라오는 눈빛, 혼토니(ほんとに) 매력적인걸? 다음 주 출장 기대되네~”',
      c2AResp: '“모치론(もちろん)! 이 시간만큼은 온전히 우리 둘만의 일본어 레슨이니까.”',
      closeLine: `“첫날 밤 치고 텐션 최고였어! 「오야스미(おやすみ)」 — 이따 톡으로 봐.”`,
    },
    2: {
      openLine: `“「콘방와!(こんばんは！)」 오늘은 도쿄 VIP 바에서 칵테일·디저트 주문하는 가타카나 실전이랑 첫인사 레슨이야~”`,
      c1AResp: '“어머, 그 낮은 톤 일본어 발음 스고이(すごい)한데? 현지 바에서도 시선 싹쓸이하겠어!”',
      c2AResp: '“그 약속 꼭 지켜~ N5 합격한 날 밤으로 미리 예약 킵해 둘까?”',
      closeLine: `“이틀 만에 히라가나·가타카나 클리어라니 사스가(さすが)! 「마타 아시타!(また あした！)」”`,
    },
    3: {
      openLine: `“「오늘 약속 시치지(七時·しちじ) 데시타요네?」 4·7·9시 예외 틀리면 오늘 밤 테라스 입장 금지야~ 다이죠부(だいじょうぶ)?”`,
      c1AResp: '“시간 명사로 그렇게 나긋하게 말하면… 오늘 밤 그냥 보내기 싫어지잖아.”',
      c2AResp: '“응, 다른 일정은 다 패스하고 네 옆자리만 비워둘게.”',
      closeLine: `“시간 감각까지 퍼펙트했어~ 「오야스미, 이이 유메오(おやすみ、いい 夢を)」.”`,
    },
    4: {
      openLine: `“도쿄 출장 팀 들어갈 거면 조사 「に·で·を」 정돈 눈 감고 써야지?” 냉소하는 라이벌 앞에 ${cName}이(가) 차갑게 맞선다.`,
      rivalLine: `“${playerName}, 겨우 일주일 벼락치기로 「に」랑 「で」 차이도 모르면서 도쿄 VIP 상대할 수 있겠어? 촛토(ちょっと) 무리 아냐?”`,
      rivalRespond: `“걱정 다메(だめ)야, ${rName}. 동작 「で」랑 목적지 「へ/に」 구분은 어젯밤 나랑 ${playerName}이(가) 이미 깔끔히 마스터했거든.”`,
      c1AResp: '“방금 카리스마 마지데(まじで) 미쳤어… 역시 내 옆엔 네가 서야 딱 맞아.”',
      c1BResp: '“어머, 라이벌 앞에서 그렇게 대담하게 손 잡으면 오히려 내가 도키도키(どきどき)하잖아?”',
      c2AResp: '“내 파트너 건드리는 건 절대 용납 안 해. 내 뒤만 믿고 따라와.”',
      closeLine: `“사내 라이벌전 깔끔히 완승! 밤 톡에서 기분 좋게 한 잔 하듯 수다 떨자.”`,
    },
    5: {
      openLine: `“「콘야, 토테모 키레이 데스네(今夜、とても きれい ですね)。」 밤 풍경도, 그리고 네 눈빛도… 「きれい·静か」가 な형용사인 거 잊지 마~”`,
      c1AResp: '“이런 무드에서 일본어로 「키레이」까지 들으면… 오늘 밤 그냥 돌아가기 어렵잖아?”',
      c2AResp: '“이이요(いいよ·좋아). 나도 이 밤이 촛토(ちょっと) 더 느리게 갔으면 바랐거든.”',
      closeLine: `“어른의 밤답게 참 근사한 5일차였네. 「마타 아시타노 요루니(また あしたの 夜に)」.”`,
    },
    6: {
      openLine: `“「슈덴(終電·막차), 모우 나이 미타이데스네…」 막차도 끊겼는데, 「~ても いいですか(있어도 될까요?)」 써서 나한테 촛토(ちょっと) 물어볼래?”`,
      c1AResp: '“…그런 일본어를 이 밤에 들으면 대답은 하나뿐이지! 「이이 데스요(いい ですよ), 소바니 이테」.”',
      c2AResp: '“응, 마지막 D-1 밤도 내가 네 곁에서 완벽히 케어해 줄게.”',
      closeLine: `“오늘 밤 ‘이이 데스요(いい ですよ)’ 기억해! 내일 출국 전야 레슨에서 만나.”`,
    },
    7: {
      openLine: `“「츠이니 아시타가 혼방 다네(ついに あした が 本番 だね)。」 오늘은 「고레오 쿠다사이」랑 한자 「駅·安い」로 화려하게 피날레 치자!”`,
      c1AResp: '“후후, 그 대담한 자신감이 네 치명적인 매력이야! 난 이미 네 편이잖아~”',
      c2AResp: '“내가 더 아리가토(ありがとう). 내일 시험 끝나고 아오야마 샴페인 같이 터뜨리자!”',
      closeLine: `“준비 완벽 클리어! 「오야스미(おやすみ), 아시타 시켄죠우 데 네(試験場 で ね)」.”`,
    },
  };

  const hanTbl = m === 'adult' ? hanN5Adult : hanN5Youth;
  return { ...base, ...(hanTbl[day] || {}) };
}

export function getJapaneseNightChat({ theme, day = 1, totalDays = 14, mode = 'youth', char, todayEp, nextEp, playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const d = Math.max(1, Number(day || 1));
  const isN4 = theme === 'japanese_n4';
  const isN3 = theme === 'japanese_n3';
  const isTravel = theme === 'japanese_travel';
  const isPlainStage = isN4 || isN3;
  const han = isHanboneo();
  const fmtText = (txt) => String(txt || '').replaceAll('{name}', playerName);

  if (d >= 8 && d <= td) {
    const extNight = getExtendedJapaneseNightChat({
      theme,
      d,
      day: d,
      char,
      profile: { name: playerName, mode: m },
      hanboneo: han,
      isAdult: m === 'adult',
      formatDialogueText: fmtText,
      todayEp,
      nextEp,
      totalDays: td,
    });
    if (extNight) return extNight;
  }

  const actNum = Math.min(4, Math.max(1, Math.ceil((d * 4) / td)));
  const voice = getCharacterVoice(char, actNum, d, { playerName });
  const greeting = han
    ? (m === 'adult'
      ? (isTravel ? `「콘방와(こんばんは), ${playerName}。」 오늘 밤엔 도쿄·오사카 여행 핵심 한 마디만 더 복습하고 자자~` : isN3 ? `「콘방와(こんばんは), ${playerName}。」 오늘 밤엔 N3 표현 섞어서 둘만의 타메구치(ため口)로 톡하자~` : isN4 ? `「콘방와(こんばんは), ${playerName}。」 오늘 밤엔 둘만의 타메구치(ため口)로 편하게 톡하자~` : `「콘방와!(こんばんは！)」 오늘 ${todayEp?.epNum || ''} 레슨 여운이 아직 남아서 톡했어.`)
      : (isTravel ? `「오츠카레사마!(おつかれさま！)」 오늘 「${todayEp?.title || ''}」 여행 코스 진짜 재밌었지? 자기 전에 한 문장만 더!` : isPlainStage ? `「오츠카레사마!(おつかれさま！)」 오늘 「${todayEp?.title || ''}」 끝나고도 계속 네 생각만 나네~` : `「콘방와(こんばんは), ${playerName}！」 오늘 「${todayEp?.title || ''}」 같이 공부해서 혼토니(ほんとに) 좋았어!`))
    : (m === 'adult'
      ? (isTravel ? `「こんばんは、${playerName}。」 오늘 익힌 여행 표현, 잠들기 전에 딱 한 마디만 더 확인하고 자자.` : isPlainStage ? `「こんばんは、${playerName}。」 오늘 밤엔 둘만의 보통형으로 편하게 얘기하자.` : `「こんばんは！」 오늘 ${todayEp?.epNum || ''} 레슨 여운이 아직 남아있어서 톡했어.`)
      : (isTravel ? `「おつかれさま！」 오늘 「${todayEp?.title || ''}」 여행 연습 정말 즐거웠어! 자기 전에 한 문장만 더 복습하자!` : isPlainStage ? `「おつかれさま！」 오늘 「${todayEp?.title || ''}」 끝나고 나서도 계속 네 생각만 나네.` : `「こんばんは, ${playerName}！」 오늘 「${todayEp?.title || ''}」 같이 공부해서 너무 좋았어!`));

  const opener = voice?.nightOpener
    ? `${greeting} ${voice.nightOpener}`
    : han
      ? `${greeting} 자기 전에 일본어 감 잃지 않게 딱 한 마디만 더 나누자!`
      : `${greeting} 자기 전에 오늘 일본어 감각 잃지 않게 딱 한 마디만 더 나누자.`;

  const replyChoices = han
    ? (m === 'adult'
      ? [
          {
            label: isN4
              ? '“「오츠카레사마(おつかれさま)。」 방금까지 네 일본어 목소리가 계속 귀에 감돌아서 잠이 안 와.”'
              : '“「오카에리(おかえり)」 대신 말할게~ 네 발음 가르쳐주던 목소리가 계속 맴도네.”',
            replyText: isN4
              ? 'おつかれさま。방금까지 네 일본어 목소리가 계속 귓가에 맴돌아서 잠이 안 와~'
              : '방금까지 네 발음 가르쳐주던 목소리가 귓가에 맴돌아서 혼토니 잠이 안 와.',
            partnerReaction: isN4
              ? '「혼토우(ほんとう)?」 나도 아까 타메구치로 이름 불렸을 때부터 심장 도키도키(どきどき)했는걸.'
              : '「우레시이(うれしい·기뻐)…」 내일 밤 레슨 땐 더 가까이에서 발음 들어줄게.',
            affinityBonus: 4,
            bpmBonus: 6,
          },
          {
            label: '“「타다이마(ただいま)」 — 방금 복습 끝냈어! 내일도 나 책임지고 에스코트해 줄 거지?”',
            replyText: 'ただいま! 방금 복습 깔끔히 끝냈어. 내일도 나 책임지고 이끌어 줄 거지?',
            partnerReaction: '「모치론(もちろん·물론이지)!」 내일 일본어 코스도 내가 빈틈없이 에스코트할게.',
            affinityBonus: 3,
            bpmBonus: 4,
          },
        ]
      : [
          {
            label: '“「오야스미(おやすみ)」 전에 톡 왔네! 나도 방금 노트 보며 네 생각 중이었어~”',
            replyText: '방금까지 일본어 노트 보면서 오늘 네가 짚어준 포인트 떠올리고 있었어!',
            partnerReaction: '「혼토니(ほんとに)?!」 나도 오늘 너랑 공부해서 시간 가는 줄 몰랐잖아!',
            affinityBonus: 4,
            bpmBonus: 5,
          },
          {
            label: '“「간밧타(がんばった)！」 오늘 마지데(まじで) 재밌었어! 내일도 같이 완주하자!”',
            replyText: 'がんばった! 오늘 마지데 재밌었어. 내일 일본어 코스도 잇쇼니 완주하자!',
            partnerReaction: '「응, 잇쇼니 간바로우!(いっしょに がんばろう！)」 내일 내 옆자리 꼭 킵해 둬!',
            affinityBonus: 3,
            bpmBonus: 3,
          },
        ])
    : (m === 'adult'
      ? [
          {
            label: isN4
              ? '“「おつかれさま。」 방금까지 네 일본어 목소리가 계속 귓가에 맴돌았어.”'
              : '“「おかえり」 대신 말할래. 방금까지 네 발음 가르쳐주던 목소리가 귓가에 맴돌아.”',
            replyText: isN4
              ? 'おつかれさま。방금까지 네 일본어 목소리가 계속 귓가에 맴돌았어.'
              : '방금까지 네 발음 가르쳐주던 목소리가 귓가에 맴돌아서 잠이 안 와.',
            partnerReaction: isN4
              ? '「ほんとう？(정말?)」 나도 아까 보통형으로 이름 불렸을 때부터 심장 엄청 뛰었는걸.'
              : '「うれしい(기뻐)…」 내일 밤 레슨 땐 더 가까이에서 발음 들어줄게.',
            affinityBonus: 4,
            bpmBonus: 6,
          },
          {
            label: '“「ただいま」 — 방금 복습 끝냈어. 내일도 나 책임지고 이끌어 줄 거지?”',
            replyText: 'ただいま! 방금 복습 끝냈어. 내일도 나 책임지고 이끌어 줄 거지?',
            partnerReaction: '「もちろん(물론이지)!」 내일 일본어 코스도 내가 빈틈없이 에스코트할게.',
            affinityBonus: 3,
            bpmBonus: 4,
          },
        ]
      : [
          {
            label: '“「おやすみ」 전에 톡 왔네! 나도 방금 히라가나·일본어 노트 보며 네 생각 중이었어!”',
            replyText: '방금까지 일본어 노트 보면서 오늘 네가 짚어준 포인트 떠올리고 있었어!',
            partnerReaction: '「ほんとうに？(정말이야?)」 나도 오늘 너랑 같이 공부해서 시간 가는 줄 몰랐어!',
            affinityBonus: 4,
            bpmBonus: 5,
          },
          {
            label: '“「がんばった！」 오늘 진짜 재밌었어. 내일 일본어 코스도 함께 완주하자!”',
            replyText: 'がんばった! 오늘 진짜 재밌었어. 내일 일본어 코스도 같이 완주하자!',
            partnerReaction: '「うん、いっしょに がんばろう！(응, 같이 힘내자!)」 내일 내 옆자리 꼭 맡아둬!',
            affinityBonus: 3,
            bpmBonus: 3,
          },
        ]);

  const mistakeIntro = han
    ? (m === 'adult'
      ? '「촛토 맛테!(ちょっと 待って！)」 자기 전에 오늘 헷갈렸던 일본어 포인트, 딱 하나만 즈바리(ずばり) 맞춰보고 자자.'
      : '「네에네에!(ねえねえ！)」 까먹기 전에 오늘 핵심 일본어 문제 하나만 톡으로 클리어해 볼래?')
    : (m === 'adult'
      ? '「ちょっと 待って！(잠깐!)」 자기 전에 오늘 헷갈렸던 일본어 포인트, 내 앞에서 딱 하나만 맞춰보고 자자.'
      : '「ねえねえ！(있지!)」 까먹기 전에 오늘 꼭 알아야 할 일본어 문제 하나만 톡으로 맞혀보자!');

  const mistakePass = han
    ? (m === 'adult'
      ? '「스고이!(すごい！)」 발음도 뉘앙스도 완전히 네 걸로 겟(ゲット)했네~ 도쿄 가도 다이죠부!'
      : '「요쿠 데키마시타!(よく できました！)」 한 번 짚어주니까 바로 사스가(さすが)네!')
    : (m === 'adult'
      ? '「すごい！(대단해!)」 발음도 감각도 완전히 네 걸로 만들었네. 이젠 도쿄 가도 끄떡없겠어.'
      : '「よく できました！(참 잘했어!)」 한 번 짚어주니까 바로 완벽하게 맞히네!');

  const mistakeFail = han
    ? (m === 'adult'
      ? '「다이죠부(だいじょうぶ)야~」 아깝지만 해설 한 번만 눈으로 스캔하면 내일 절대 안 틀려.'
      : '「돈마이!(ドンマイ！)」 내일 나랑 만나서 한 번만 더 소리 내 읽으면 금방 외워질 거야!')
    : (m === 'adult'
      ? '「だいじょうぶ(괜찮아)。」 아깝지만 해설 한 번만 눈으로 다시 새겨두면 내일 절대 안 틀릴 거야.'
      : '「どんまい(괜찮아)！」 내일 나랑 만나서 한 번만 더 소리 내 읽으면 금방 외워져!');

  const episodeTease = han
    ? (d < td
      ? ` 내일 예고: ${nextEp?.epNum || ''} 「${nextEp?.title || ''}」에서 기다릴게~ 「오야스미!(おやすみ！)」`
      : ' 「이요이요 아시타가 혼방!(いよいよ あした が 本番！)」 드디어 내일 D-DAY야. 푹 자고 만나!')
    : (d < td
      ? ` 내일 예고: ${nextEp?.epNum || ''} 「${nextEp?.title || ''}」에서 기다리고 있을게. 「おやすみ！」`
      : ' 「いよいよ あした が 本番！」 드디어 내일 D-DAY 최종 시험이야. 푹 자고 만나자!');

  return {
    opener,
    replyChoices,
    mistakeIntro,
    mistakePass,
    mistakeFail,
    cliffhanger: `${char?.nightChat?.cliffhangers?.[0] ? char.nightChat.cliffhangers[0].replaceAll('{name}', playerName) : '내일 시험 끝나면 꼭 하고 싶은 말이 있어.'}${episodeTease}`,
  };
}

export function getJapaneseExamSceneData({ theme, totalDays = 14, mode = 'youth', char, bf, playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const levelLabel =
    theme === 'japanese_travel'
      ? '일본 여행 회화'
      : theme === 'japanese_n3'
        ? 'JLPT N3'
        : theme === 'japanese_n4'
          ? 'JLPT N4'
          : 'JLPT N5';
  const han = isHanboneo();

  return {
    title: `${levelLabel} D-DAY 최종 평가전`,
    introNar:
      m === 'adult'
        ? `[D-DAY · ${levelLabel} 아오야마 출국 평가] ${td}일 밤의 시크릿 레슨이 끝났다. 고요한 평가실 앞, 이제 실력과 마음을 동시에 증명할 순간이다.`
        : `[D-DAY · ${levelLabel} 도쿄·교토 선발전] 첫날 ‘あ·い·う·え·お’도 낯설던 순간을 지나 ${td}일간의 특훈 끝에 마침내 결전의 아침이 밝았다!`,
    bfLine: han
      ? (m === 'adult'
        ? `“「간밧테(がんばって), ${playerName}！」 여기까지 온 것만으로도 사스가(さすが)야! 도쿄 티켓 흔들리지 말고 겟(ゲット)하고 와!”`
        : `“「간밧테!(がんばって) ${playerName}！」 우리 마지데(まじで) 열심히 했잖아! 시험장 문 박차고 백점 찍고 와!”`)
      : (m === 'adult'
        ? `“「がんばって, ${playerName}！」 여기까지 온 것만으로도 충분해. 도쿄 프로젝트 티켓, 흔들리지 말고 가져와!”`
        : `“「がんばって, ${playerName}！」 우리가 얼마나 열심히 외웠는데! 시험장 문 박차고 100점 찍고 와!”`),
    partnerLine: han
      ? (m === 'adult'
        ? `“오마모리(お守り) 부적 하나 줄게. 시험 끝나고 아오야마 샴페인 같이 터뜨리고 싶다면… 「젠료쿠데(ぜんりょくで·전력으로)」 부탁해?”`
        : `“자, 합격 오마모리(お守り)! 시험 보는 동안 내 목소리랑 노트 떠올리면서 끝까지 파이팅이야, ${playerName}!”`)
      : (m === 'adult'
        ? `“작은 일본 부적(お守り) 하나 건네줄게. 시험 끝나고 아오야마 샴페인 함께 터뜨리고 싶다면… 「ぜんりょくで(전력으로)」 부탁해.”`
        : `“이거 합격 오마모리(お守り)! 시험 보는 동안 내 목소리랑 50음도 노트 떠올리면서 끝까지 파이팅이야, ${playerName}!”`),
    examPromptPrefix: m === 'adult'
      ? `「${levelLabel} 실전」`
      : `「${levelLabel} 최종」`,
    outroNar: `시험 종료 종이 울리고, 일본어 ${levelLabel} 일주일 완주 성적표와 운명의 답안이 공개된다….`,
  };
}

export function getJapaneseEndingData({ theme, totalDays = 14, mode = 'youth', char, endingType, pct, playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const td = Math.max(7, Number(totalDays || 14));
  const levelLabel =
    theme === 'japanese_travel'
      ? '일본 여행 회화'
      : theme === 'japanese_n3'
        ? 'JLPT N3'
        : theme === 'japanese_n4'
          ? 'JLPT N4'
          : 'JLPT N5';
  const cName = char?.name || '파트너';
  const han = isHanboneo();

  const titles = {
    true: `TRUE ENDING · ${levelLabel} 합격 & 도쿄 행의 고백`,
    jealousy: `JEALOUSY ENDING · ${levelLabel} 합격과 엇갈린 두 시선`,
    normal: `NORMAL ENDING · ${levelLabel} 당당한 합격 달성`,
    retake: `RETAKE ENDING · 다시 손잡고 도전할 일본어 여정`,
  };

  const openNars = {
    true: m === 'adult'
      ? `[TRUE ENDING · ${levelLabel} ${pct}%] 합격 인증 메일과 도쿄 아오야마 항공권이 동시에 도착한 밤. 테라스 촛불 아래 ${cName}과(와) 눈이 마주쳤다.`
      : `[TRUE ENDING · ${levelLabel} ${pct}%] 합격자 명단 맨 위 이름보다 먼저 눈에 들어온 건, 손에 벚꽃 티켓 두 장을 들고 웃는 ${cName}의 얼굴이었다.`,
    jealousy: `[JEALOUSY ENDING · ${levelLabel} ${pct}%] ${levelLabel} 시험은 당당히 통과했지만, ${td}일 내내 두 파트너에게 마음을 열어둔 대가가 시험장 앞에서 터졌다.`,
    normal: `[NORMAL ENDING · ${levelLabel} ${pct}%] ${td}일간의 일본어 특훈을 무사히 완주했다! 손에 쥔 ${levelLabel} 합격증이 지난 밤들의 노력을 증명한다.`,
    retake: `[RETAKE ENDING · ${levelLabel} ${pct}%] 합격선인 60%에 조금 모자랐지만 괜찮다. 옆에는 오답 노트를 다시 펴며 웃어주는 ${cName}이(가) 있다.`,
  };

  const extraLines = han
    ? {
        true: m === 'adult'
          ? `“「고우카쿠 오메데토우(合格 おめでとう), ${playerName}。」 첫 히라가나 적던 밤부터 지금 아오야마 티켓까지 전부 네 거야… 오늘 밤은 내 품에서 유쿠리(ゆっくり) 쉬어.”`
          : `“「고우카쿠 오메데토우!(ごうかく おめでとう！)」 티켓 두 장, 네 거랑 내 거! 도쿄 가면 첫날 배운 일본어로 이치방(いちばん) 맛있는 거 먹으러 가자!”`,
        jealousy: `“「촛토 맛테!(ちょっと 待って！)」 합격한 건 오메데토(おめでとう)지만… 도쿄 비행기 옆자리 누구랑 앉을 건지는 여기서 정해야지?”`,
        normal: `“「요쿠 간밧타네!(よく がんばったね！)」 ${td}일 만에 이 정도로 늘다니 혼토니 스고이(すごい)! 다음엔 진짜 도쿄 거리에서 수다 떨자!”`,
        retake: `“「다이죠부, 모우 이치도!(だいじょうぶ、もう 一度！)」 여기까지 온 실력 어디 안 가! 다음 시험까지 내가 1:1로 다시 지켜줄게!”`,
      }
    : {
        true: m === 'adult'
          ? `“「合格 おめでとう(합격 축하해), ${playerName}。」 첫 히라가나를 적던 밤부터, 지금 아오야마행 티켓까지 전부 네 거야… 오늘 밤은 내 품에서 쉬어.”`
          : `“「ごうかく おめでとう！(합격 축하해!)」 이 티켓 두 장, 네 거랑 내 거야! 도쿄 가면 첫날 배운 일본어로 제일 먼저 맛있는 거 먹으러 가자!”`,
        jealousy: `“「ちょっと 待って！(잠깐만!)」 합격한 건 축하하지만… 도쿄 비행기 옆자리 누구랑 앉을 건지는 여기서 정해야 하지 않겠어?”`,
        normal: `“「よく がんばったね！(정말 열심히 했어!)」 ${td}일 만에 이렇게까지 일본어가 늘다니 놀라워. 다음엔 진짜 일본 현지 거리에서 대화해 보자!”`,
        retake: `“「だいじょうぶ、もう 一度(괜찮아, 한 번 더)！」 첫걸음부터 여기까지 온 실력은 어디 안 가. 내가 다음 시험까지 1:1로 또 지켜줄게!”`,
      };

  const epilogueMap = {
    true: `${levelLabel} 합격을 달성하고 ${cName}와(과) 도쿄·교토의 약속을 나눈 완벽한 트루 로맨스 엔딩입니다.`,
    jealousy: `${levelLabel} 합격과 함께 두 파트너 사이에서 아찔한 긴장감이 폭발한 수라장 엔딩입니다.`,
    normal: `${cName}의 응원 속에 ${levelLabel} ${td}일 챌린지를 당당히 완주한 노말 엔딩입니다.`,
    retake: `아쉬움을 디딤돌 삼아 ${cName}와(과) 다시 일본어 마스터를 약속한 리테이크 엔딩입니다.`,
  };

  return {
    title: titles[endingType] || titles.normal,
    openNar: openNars[endingType] || openNars.normal,
    extraLine: extraLines[endingType] || extraLines.normal,
    epilogueSummary: epilogueMap[endingType] || epilogueMap.normal,
  };
}

export function getJapaneseReviewData({ kind = 'srs', mode = 'youth', char, tagLabel = '', playerName = '선배' }) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const han = isHanboneo();
  if (kind === 'weak') {
    return {
      title: `${char?.name || '파트너'} · [${tagLabel}] 일본어 취약 클리닉`,
      kicker: `JAPANESE CLINIC · ${tagLabel}`,
      bannerTitle: '일본어 취약 단원 집중 튜터링',
      intro: han
        ? (m === 'adult'
          ? `“${playerName}, 스캔해 보니까 [${tagLabel}] 파트가 촛토(ちょっと) 흔들리네? 「모우 이치도(もう 一度)」 내 앞에서 빈틈 지워버려.”`
          : `“${playerName}! [${tagLabel}]만 딱 잡으면 일본어 점수 떡상각이야! 나랑 단둘이 집중 클리닉 스타트하자!”`)
        : (m === 'adult'
          ? `“${playerName}, 분석해 보니 [${tagLabel}] 파트가 가장 흔들리더군. 「もう 一度(한 번 더)」 내 앞에서 빈틈을 지워버려.”`
          : `“${playerName}! [${tagLabel}] 영역만 확실히 잡으면 일본어 점수 수직 상승이야! 나랑 단둘이 집중 클리닉 시작하자!”`),
      promptPrefix: `「${tagLabel} 복습」`,
      outro: han
        ? (m === 'adult'
          ? `“「요쿠 데키마시타(よく できました)。」 이제 [${tagLabel}] 약점은 깔끔히 클리어했네.”`
          : `“「스고이!(すごい！)」 [${tagLabel}] 정복 완료! 이젠 마지데(まじで) 안 헷갈릴 거야, ${playerName}!”`)
        : (m === 'adult'
          ? `“「よく できました。」 이제 [${tagLabel}] 약점은 깔끔히 사라졌어.”`
          : `“「すごい！(대단해!)」 [${tagLabel}] 정복 완료! 이제 절대 안 헷갈릴 거야, ${playerName}!”`),
    };
  }
  return {
    title: `${char?.name || '파트너'} · 일본어 오답 복습 미니 데이트`,
    intro: han
      ? (m === 'adult'
        ? `“${playerName}, 「후쿠슈우노 지칸(復習 の 時間·복습의 시간)」이야! 아까 미스 난 오답들 내 시선 앞에서 전부 지워봐~”`
        : `“${playerName}! 아까 아쉽게 놓쳤던 일본어 오답들, 나랑 단둘이 미니 데이트하면서 싹 클리어하자!”`)
      : (m === 'adult'
        ? `“${playerName}, 「復習(ふくしゅう) の 時間(복습의 시간)」이야. 아까 놓쳤던 일본어 오답들, 내 시선 아래에서 전부 지워봐.”`
        : `“${playerName}! 지난번에 아쉽게 틀렸던 일본어 오답들, 나랑 단둘이 미니 데이트하면서 싹 정복하자!”`),
    promptPrefix: '「復習(복습)」',
    outro: han
      ? (m === 'adult'
        ? '“「오츠카레사마(おつかれさま)。」 미스 났던 감각까지 완벽히 리커버리했네!”'
        : `“「간밧타네!(がんばったね！)」 오답까지 챙기는 모습, 혼토니(ほんとに) 멋져 ${playerName}!”`)
      : (m === 'adult'
        ? '“「おつかれさま。」 틀렸던 일본어 감각까지 완벽히 되살아났네.”'
        : `“「がんばったね！(잘했어!)」 오답까지 챙기는 모습이 진짜 멋져, ${playerName}!”`),
  };
}

export function getJapaneseQuizReaction(passed, mode = 'youth', idx = 0) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const han = isHanboneo();
  if (passed) {
    const pool = han
      ? (m === 'adult'
        ? [
            '「혼토니 스고이!(ほんとに すごい！)」 지금 그 발음이랑 감각, 마지데 마음에 들어.',
            '「사스가 다네!(さすが だね！)」 한 번 알려주면 즈바리(ずばり) 꽂히네.',
            '「요쿠 데키마시타(よく できました)。」 이 텐션이면 도쿄 가서도 다이죠부(だいじょうぶ)야~',
          ]
        : [
            '「스고이!(すごい！)」 방금 마지데(まじで) 퍼펙트하게 맞혔어!',
            '「요쿠 데키마시타!(よく できました！)」 갈수록 일본어 실력이 스근하게 느는데?!',
            '「사스가!(さすが！)」 역시 소리 내어 읽으니까 머리에 콕(こく) 박히지!',
          ])
      : (m === 'adult'
        ? [
            '「すごい！(대단해!)」 지금 그 발음과 감각, 아주 마음에 들어.',
            '「さすが だね！(역시 대단해!)」 한 번 알려주면 찰떡같이 맞춰.',
            '「よく できました(참 잘했어)。」 이 페이스면 도쿄에서도 끄떡없겠는걸?',
          ]
        : [
            '「すごい！(대단해!)」 방금 완전 정확하게 맞혔어!',
            '「よく できました！(참 잘했어!)」 갈수록 일본어 실력이 느는 게 눈에 보여!',
            '「さすが！(역시!)」 소리 내어 읽으니까 훨씬 기억에 잘 남지?',
          ]);
    return pool[Math.abs(idx) % pool.length];
  }
  const failPool = han
    ? (m === 'adult'
      ? [
          '「다이죠부(だいじょうぶ)야~」 뉘앙스 차이만 해설로 한 번 스캔하고 가자.',
          '「돈마이(ドンマイ)。」 🔊 발음 듣기 눌러서 귀로 다시 킵해 둬.',
        ]
      : [
          '「다이죠부!(だいじょうぶ！)」 은근 헷갈리는 함정이었어~ 해설 보고 🔊 발음 한 번 들어보자!',
          '「오시이!(おしい！)」 아깝다! 다음 문제에서 바로 리벤지(リベンジ)하자!',
        ])
    : (m === 'adult'
      ? [
          '「だいじょうぶ(괜찮아)。」 방금 뉘앙스 차이만 해설로 한 번 짚고 넘어가자.',
          '「ドンマイ(괜찮아)。」 발음 듣기 버튼 눌러서 귀로 다시 익혀둬.',
        ]
      : [
          '「だいじょうぶ！(괜찮아!)」 헷갈리기 쉬운 함정이었어. 해설 보고 🔊 발음 한 번만 들어보자!',
          '「おしい！(아깝다!)」 금방 감 잡을 수 있어. 다음 문제에서 꼭 설욕하자!',
        ]);
  return failPool[Math.abs(idx) % failPool.length];
}
