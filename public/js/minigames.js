/**
 * minigames.js
 * Four study-linked, romantic mini-games woven into 1:1 Date episodes and
 * playable anytime from the Calendar Hub Arcade:
 * 1. heartbeat   — 심박 리듬 터치 (timing-bar tap with PERFECT / GOOD / MISS)
 * 2. memory      — 카드 짝맞추기 (6 concept/kana pairs with optional Japanese/English TTS)
 * 3. speed_catch — 스피드 단어 캐치 (20s time-attack 5-round quiz bubbles)
 * 4. ox_blitz    — O/X 15초 번개 서바이벌 (15s rapid 6-statement O/X survival)
 */

import { audio } from './audio.js';
import { getJapaneseSpeechStyle } from './japanese_story.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function shuffle(arr) {
  const copy = [...(Array.isArray(arr) ? arr : [])];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MINIGAME_CATALOG = [
  {
    id: 'heartbeat',
    icon: '💓',
    title: '심박 리듬 터치',
    subtitle: '타이밍 맞춰 하트존 탭!',
  },
  {
    id: 'memory',
    icon: '🃏',
    title: '카드 짝맞추기',
    subtitle: '6쌍 핵심 개념 페어 매칭',
  },
  {
    id: 'speed_catch',
    icon: '⚡',
    title: '스피드 단어 캐치',
    subtitle: '20초 타임어택 5연속 캐치',
  },
  {
    id: 'ox_blitz',
    icon: '🔥',
    title: 'O/X 15초 번개 서바이벌',
    subtitle: '제한시간 내 O/X 연속 정답!',
  },
  {
    id: 'word_order',
    icon: '🧩',
    title: '문장·키워드 조립',
    subtitle: '듀오식 어순/핵심 구문 타일 조립',
  },
];

export function pickMinigameForDay(day = 1) {
  const d = Math.max(1, Number(day || 1));
  const cycle = ['memory', 'speed_catch', 'heartbeat', 'ox_blitz', 'word_order'];
  return cycle[(d - 1) % cycle.length];
}

const FALLBACK_MEMORY = [
  { a: '능동 회상', b: '직접 떠올리며 학습' },
  { a: '간격 반복', b: '오답 주기적 복습' },
  { a: '핵심 키워드', b: '문장 핵심 단서' },
  { a: '메타인지', b: '아는 것과 모르는 것 구분' },
  { a: '집중 루틴', b: '7일 꾸준한 완주' },
  { a: '피버 콤보', b: '3연속 정답 달성' },
];

export function buildMinigameData({ kind = 'memory', theme = 'general', day = 1, pack = null, mode = 'youth' }) {
  const isN5 = theme === 'japanese_n5';
  const isN4 = theme === 'japanese_n4';
  const isN3 = theme === 'japanese_n3';
  const isTravel = theme === 'japanese_travel';
  const isHistory = theme === 'korean_history';
  const isEnglish = theme === 'english_toeic';
  const isCsAi = theme === 'cs_ai';
  const isEcon = theme === 'economics_finance';
  const han = getJapaneseSpeechStyle() === 'hanboneo';
  const d = Math.min(14, Math.max(1, Number(day || 1)));

  if (kind === 'memory') {
    if (isN5) {
      if (d > 7) {
        return {
          pairs: [
            { a: 'ています', b: '~하고 있다 (진행·상태)', speak: 'ています' },
            { a: 'のほうが', b: '~쪽이 더 (비교)', speak: 'のほうが' },
            { a: 'てから', b: '~하고 나서 (순서)', speak: 'てから' },
            { a: 'ことがあります', b: '~한 적이 있다 (경험)', speak: 'ことがあります' },
            { a: 'ください', b: '~해 주세요 (요청)', speak: 'ください' },
            { a: '上手です', b: '능숙하다 · 잘하다', speak: 'じょうずです' },
          ],
        };
      }
      if (d === 1) {
        return {
          pairs: [
            { a: 'あ', b: '아 (a)', speak: 'あ' },
            { a: 'い', b: '이 (i)', speak: 'い' },
            { a: 'う', b: '우 (u)', speak: 'う' },
            { a: 'え', b: '에 (e)', speak: 'え' },
            { a: 'お', b: '오 (o)', speak: 'お' },
            { a: 'あい', b: '사랑 · 아이', speak: 'あい' },
          ],
        };
      }
      if (d === 2) {
        return {
          pairs: [
            { a: 'コーヒー', b: '커피 (코-히-)', speak: 'コーヒー' },
            { a: 'ケーキ', b: '케이크 (케-키)', speak: 'ケーキ' },
            { a: 'シ', b: '시 (아래→위)', speak: 'し' },
            { a: 'ツ', b: '츠 (위→아래)', speak: 'つ' },
            { a: 'ソ', b: '소 (위→아래)', speak: 'そ' },
            { a: 'ン', b: '응 (아래→위)', speak: 'ん' },
          ],
        };
      }
      return {
        pairs: [
          { a: 'おはよう', b: han ? '오하요 · 아침인사' : '좋은 아침', speak: 'おはよう' },
          { a: 'ありがとう', b: han ? '아리가토 · 고마워' : '감사합니다', speak: 'ありがとう' },
          { a: 'きれい', b: han ? '키레이 · 예쁘다(な)' : '예쁘다 (な형용사)', speak: 'きれい' },
          { a: 'だいじょうぶ', b: han ? '다이죠부 · 괜찮아' : '괜찮습니다', speak: 'だいじょうぶ' },
          { a: 'すごい', b: han ? '스고이 · 대단해' : '대단하다', speak: 'すごい' },
          { a: 'おやすみ', b: han ? '오야스미 · 잘 자' : '안녕히 주무세요', speak: 'おやすみ' },
        ],
      };
    }

    if (isN4) {
      if (d > 7) {
        return {
          pairs: [
            { a: 'てある', b: '~해 두었다 (의도 상태)', speak: 'てある' },
            { a: '〜やすい', b: '~하기 쉽다', speak: 'やすい' },
            { a: '〜にくい', b: '~하기 어렵다', speak: 'にくい' },
            { a: 'ようになる', b: '~하게 되다 (변화)', speak: 'ようになる' },
            { a: 'ようにする', b: '~하도록 노력하다', speak: 'ようにする' },
            { a: '〜ので', b: '~하므로 (완곡한 이유)', speak: 'ので' },
          ],
        };
      }
      return {
        pairs: [
          { a: 'ため口', b: han ? '타메구치 · 보통형 반말' : '보통형 반말', speak: 'ためぐち' },
          { a: '話せる', b: '말할 수 있다 (가능형)', speak: 'はなせる' },
          { a: 'あげる', b: '남에게 주다', speak: 'あげる' },
          { a: 'くれる', b: '나에게 주다', speak: 'くれる' },
          { a: '降られる', b: '비를 맞다 (피해 수동)', speak: 'ふられる' },
          { a: '召し上がる', b: '드시다 (존경어)', speak: 'めしあがる' },
        ],
      };
    }

    if (isN3) {
      if (d > 7) {
        return {
          pairs: [
            { a: '〜に対して', b: '~에 대하여 · 대조', speak: 'にたいして' },
            { a: '〜にとって', b: '~에게 있어서', speak: 'にとって' },
            { a: '〜ばかりか', b: '~뿐만 아니라', speak: 'ばかりか' },
            { a: '〜ざるを得ない', b: '어쩔 수 없이 ~하다', speak: 'ざるをえない' },
            { a: '〜かねない', b: '~할 우려가 있다', speak: 'かねない' },
            { a: '反面', b: '반면에 (양면성)', speak: 'はんめん' },
          ],
        };
      }
      return {
        pairs: [
          { a: '〜はずだ', b: '객관적 확신 (~일 것이다)', speak: 'はずだ' },
          { a: '〜わけがない', b: '절대 ~할 리가 없다', speak: 'わけがない' },
          { a: '〜ものの', b: '~하기는 하지만 (역접)', speak: 'ものの' },
          { a: '〜ていく', b: '앞으로 계속/멀어짐', speak: 'ていく' },
          { a: '〜つつある', b: '점점 ~해가고 있다', speak: 'つつある' },
          { a: 'せっかく', b: '모처럼 · 애써', speak: 'せっかく' },
        ],
      };
    }

    if (isTravel) {
      if (d > 7) {
        return {
          pairs: [
            { a: '居酒屋 · お通し', b: '이자카야 기본 안주', speak: 'おとおし' },
            { a: '露天風呂', b: '료칸 야외 노천탕', speak: 'ろてんぶろ' },
            { a: '窓側 · 指定席', b: '신칸센 창가 지정석', speak: 'まどがわしていせき' },
            { a: '熱があります', b: '열이 있어요 (병원)', speak: 'ねつがあります' },
            { a: '満タンでお願いします', b: '가득 주유해 주세요', speak: 'まんたんでおねがいします' },
            { a: '飲み放題', b: '음료·주류 무제한', speak: 'のみほうだい' },
          ],
        };
      }
      return {
        pairs: [
          { a: '預かってもらえますか', b: '짐을 맡아주시겠어요?', speak: 'にもつをあずかってもらえますか' },
          { a: 'お会計おねがいします', b: '계산 부탁드립니다', speak: 'おかいけいおねがいします' },
          { a: '免税できますか', b: '면세(Tax-Free) 되나요?', speak: 'めんぜいできますか' },
          { a: '試着してもいいですか', b: '입어봐도 될까요?', speak: 'しちゃくしてもいいですか' },
          { a: '撮っていただけますか', b: '사진 찍어주실 수 있나요?', speak: 'とっていただけますか' },
          { a: '温めますか', b: '도시락 데워드릴까요?', speak: 'あたためますか' },
        ],
      };
    }

    if (isEcon) {
      return {
        pairs: [
          { a: '실질금리', b: '명목금리 − 기대 인플레이션' },
          { a: 'PER (주가수익비율)', b: '주가 ÷ 주당순이익(EPS)' },
          { a: '채권 금리 상승', b: '기존 채권 가격 하락' },
          { a: '72의 법칙', b: '72 ÷ 수익률 = 원금 2배 기간' },
          { a: '제조업 PMI 50 이상', b: '경기 확장 국면 신호' },
          { a: '장단기 금리차 역전', b: '전통적 경기 침체 선행 신호' },
        ],
      };
    }

    if (isEnglish) {
      return {
        pairs: [
          { a: 'despite + 명사', b: '~에도 불구하고 (전치사)', speak: 'despite the schedule' },
          { a: 'although + S+V', b: '비록 ~일지라도 (접속사)', speak: 'although it rained' },
          { a: 'comply with', b: '규정·규칙을 준수하다', speak: 'comply with regulations' },
          { a: 'meet the deadline', b: '마감 기한을 맞추다', speak: 'meet the deadline' },
          { a: 'look forward to -ing', b: '~하기를 고대하다', speak: 'look forward to seeing you' },
          { a: 'call off', b: '취소하다 (cancel)', speak: 'call off the meeting' },
        ],
      };
    }

    if (isCsAi) {
      return {
        pairs: [
          { a: 'Hash Table', b: '평균 O(1) 키-값 탐색' },
          { a: 'BFS (너비 우선)', b: '큐 기반 최단 경로 탐색' },
          { a: 'ACID 트랜잭션', b: '원자성·일관성·고립·지속' },
          { a: 'Cross-Entropy', b: '분류 모델 대표 손실함수' },
          { a: 'Self-Attention', b: 'Q·K·V 문맥 가중치 계산' },
          { a: 'RAG 파이프라인', b: '검색 기반 환각 억제 생성' },
        ],
      };
    }

    if (isHistory) {
      return {
        pairs: [
          { a: '세종 대왕', b: '훈민정음 창제' },
          { a: '고려 광종', b: '노비안검법·과거제' },
          { a: '서희', b: '외교 담판 강동 6주' },
          { a: '이순신', b: '한산도·명량 대첩' },
          { a: '정약용', b: '거중기·목민심서' },
          { a: '김구', b: '대한민국 임시정부' },
        ],
      };
    }

    // Dynamic extraction from custom/general pack concepts
    const concepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
    const dynamicPairs = [];
    for (const c of concepts) {
      if (dynamicPairs.length >= 6) break;
      const title = String(c?.title || '').trim();
      const kw = Array.isArray(c?.keywords) && c.keywords.length > 0 ? String(c.keywords[0]).trim() : '';
      const sumShort = String(c?.summary || '').trim().slice(0, 18);
      if (title && (kw || sumShort)) {
        const shortTitle = title.length > 16 ? `${title.slice(0, 15)}…` : title;
        const bText = kw && kw !== title ? kw : sumShort;
        dynamicPairs.push({ a: shortTitle, b: bText });
      }
    }
    while (dynamicPairs.length < 6) {
      dynamicPairs.push(FALLBACK_MEMORY[dynamicPairs.length % FALLBACK_MEMORY.length]);
    }
    return { pairs: dynamicPairs.slice(0, 6) };
  }

  if (kind === 'speed_catch') {
    if (isN5) {
      return {
        rounds: [
          { prompt: '「おはよう」의 뜻은?', answer: '좋은 아침 (오하요)', distractors: ['잘 자요', '잠깐만요', '죄송합니다'], speak: 'おはよう' },
          { prompt: '히라가나 「つ」의 발음은?', answer: '츠 (tsu)', distractors: ['시 (shi)', '소 (so)', '응 (n)'], speak: 'つ' },
          { prompt: '「きれい」는 어떤 품사?', answer: 'な형용사 (예쁘다)', distractors: ['い형용사', '3그룹 동사', '목적격 조사'], speak: 'きれい' },
          { prompt: '7시(7時)의 올바른 읽기는?', answer: '시치지 (しちじ)', distractors: ['나나지', '요지', '쿠지'], speak: 'しちじ' },
          { prompt: '「いっしょに がんばろう」 뜻은?', answer: '같이 힘내자!', distractors: ['조심히 들어가', '먼저 갈게', '다음에 보자'], speak: 'いっしょにがんばろう' },
        ],
      };
    }

    if (isN4) {
      if (d > 7) {
        return {
          pairs: [
            { a: 'てある', b: '~해 두었다 (의도 상태)', speak: 'てある' },
            { a: '〜やすい', b: '~하기 쉽다', speak: 'やすい' },
            { a: '〜にくい', b: '~하기 어렵다', speak: 'にくい' },
            { a: 'ようになる', b: '~하게 되다 (변화)', speak: 'ようになる' },
            { a: 'ようにする', b: '~하도록 노력하다', speak: 'ようにする' },
            { a: '〜ので', b: '~하므로 (완곡한 이유)', speak: 'ので' },
          ],
        };
      }
      return {
        rounds: [
          { prompt: '친근한 반말을 뜻하는 말은?', answer: '보통형 (ため口)', distractors: ['극존칭 겸양어', '피해 수동태', '사역 명령형'], speak: 'ためぐち' },
          { prompt: '남이 나에게 줄 때 쓰는 동사는?', answer: 'くれる', distractors: ['あげる', 'もらう', 'さしあげる'], speak: 'くれる' },
          { prompt: '「あした 雨が 降る そうだ」는?', answer: '전문 (~라고 한다)', distractors: ['양태 (~인 듯)', '의지 (~하자)', '완료 (~해버렸다)'], speak: 'あしたあめがふるそうだ' },
          { prompt: '「먹다」의 존경어 표현은?', answer: '召し上がる (메시아가루)', distractors: ['いただく', 'まいる', 'はいけんする'], speak: 'めしあがる' },
          { prompt: '미리 준비해 두는 보조동사는?', answer: '~て おく', distractors: ['~て しまう', '~て ばかり', '~ように なる'], speak: 'ておく' },
        ],
      };
    }

    if (isN3) {
      if (d > 7) {
        return {
          pairs: [
            { a: '〜に対して', b: '~에 대하여 · 대조', speak: 'にたいして' },
            { a: '〜にとって', b: '~에게 있어서', speak: 'にとって' },
            { a: '〜ばかりか', b: '~뿐만 아니라', speak: 'ばかりか' },
            { a: '〜ざるを得ない', b: '어쩔 수 없이 ~하다', speak: 'ざるをえない' },
            { a: '〜かねない', b: '~할 우려가 있다', speak: 'かねない' },
            { a: '反面', b: '반면에 (양면성)', speak: 'はんめん' },
          ],
        };
      }
      return {
        rounds: [
          { prompt: '객관적 근거에 따른 확신 「~일 것이다」는?', answer: '~はずだ', distractors: ['~わけがない', '~くせに', '~つつある'], speak: 'はずだ' },
          { prompt: '‘~하기는 하지만’ 역접을 나타내는 N3 문형은?', answer: '~ものの', distractors: ['~たびに', '~ばかりに', '~せいで'], speak: 'ものの' },
          { prompt: '‘모처럼’을 뜻하며 뒤에 긍정/아쉬움이 오는 부사는?', answer: 'せっかく', distractors: ['まるで', 'あいにく', 'けっして'], speak: 'せっかく' },
          { prompt: '「雨が 降って きた」처럼 내 쪽으로 다가오는 변화는?', answer: '~て くる', distractors: ['~て いく', '~て おく', '~て みる'], speak: 'ふってきた' },
          { prompt: '‘~하기 어렵습니다’ 정중한 비즈니스 거절 겸양어는?', answer: 'いたしかねます', distractors: ['おっしゃいます', 'いらっしゃいます', 'ごぞんじです'], speak: 'いたしかねます' },
        ],
      };
    }

    if (isTravel) {
      if (d > 7) {
        return {
          pairs: [
            { a: '居酒屋 · お通し', b: '이자카야 기본 안주', speak: 'おとおし' },
            { a: '露天風呂', b: '료칸 야외 노천탕', speak: 'ろてんぶろ' },
            { a: '窓側 · 指定席', b: '신칸센 창가 지정석', speak: 'まどがわしていせき' },
            { a: '熱があります', b: '열이 있어요 (병원)', speak: 'ねつがあります' },
            { a: '満タンでお願いします', b: '가득 주유해 주세요', speak: 'まんたんでおねがいします' },
            { a: '飲み放題', b: '음료·주류 무제한', speak: 'のみほうだい' },
          ],
        };
      }
      return {
        rounds: [
          { prompt: '호텔 체크인 전 짐 보관을 부탁하는 표현은?', answer: '預かってもらえますか', distractors: ['お会計おねがいします', '試着してもいいですか', '温めますか'], speak: 'にもつをあずかってもらえますか' },
          { prompt: '식당에서 계산을 요청할 때 쓰는 표현은?', answer: 'お会計おねがいします', distractors: ['何名様ですか', '袋はいりません', '乗り換えはどこですか'], speak: 'おかいけいおねがいします' },
          { prompt: '쇼핑 중 ‘면세(Tax-Free) 가능한가요?’는?', answer: '免税できますか', distractors: ['試着できますか', '予約したいです', '温めますか'], speak: 'めんぜいできますか' },
          { prompt: '관광지에서 ‘사진 찍어주실 수 있나요?’는?', answer: '撮っていただけますか', distractors: ['歩いて行けますか', '書いていただけますか', '預かっていただけますか'], speak: 'しゃしんをとっていただけますか' },
          { prompt: '편의점 점원이 “레지부쿠로(袋) 고리요우 데스카?” 물으면?', answer: '봉투 필요하세요?', distractors: ['데워드릴까요?', '영수증 버릴까요?', '카드 일시불인가요?'], speak: 'レジぶくろごりようですか' },
        ],
      };
    }

    if (isEcon) {
      return {
        rounds: [
          { prompt: '명목금리에서 기대 인플레이션을 뺀 금리는?', answer: '실질금리', distractors: ['기준금리', '콜금리', '쿠폰금리'] },
          { prompt: '시장 금리가 상승할 때 기존 채권의 가격은?', answer: '하락한다', distractors: ['상승한다', '항상 고정된다', '두 배가 된다'] },
          { prompt: '주가를 주당순이익(EPS)으로 나눈 가치평가 지표는?', answer: 'PER', distractors: ['PBR', 'ROE', 'CPI'] },
          { prompt: '연 6% 복리일 때 72의 법칙상 원금 2배 소요 기간은?', answer: '약 12년', distractors: ['약 6년', '약 18년', '약 24년'] },
          { prompt: '제조업 구매관리자지수(PMI)가 경기 확장을 뜻하는 기준선은?', answer: '50 이상', distractors: ['10 이상', '30 이상', '100 이상'] },
        ],
      };
    }

    if (isEnglish) {
      return {
        rounds: [
          { prompt: '명사구 앞에서 ‘~에도 불구하고’를 뜻하는 전치사는?', answer: 'despite', distractors: ['although', 'though', 'even if'], speak: 'despite' },
          { prompt: '‘규정을 준수하다’를 뜻하는 비즈니스 숙어는?', answer: 'comply with', distractors: ['look forward', 'call off', 'put off'], speak: 'comply with' },
          { prompt: '‘look forward to’ 뒤에 와야 할 올바른 형태는?', answer: '동명사 (-ing)', distractors: ['동사원형', '과거분사 (-ed)', 'to부정사'], speak: 'look forward to' },
          { prompt: '‘cancel(취소하다)’의 Part 7 패러프레이징 표현은?', answer: 'call off', distractors: ['carry out', 'take over', 'bring up'], speak: 'call off' },
          { prompt: '비교급을 강조할 수 없는 부사는?', answer: 'very', distractors: ['much', 'even', 'far'], speak: 'much better' },
        ],
      };
    }

    if (isCsAi) {
      return {
        rounds: [
          { prompt: '파이썬 dict/set 해시 탐색의 평균 시간 복잡도는?', answer: 'O(1)', distractors: ['O(N)', 'O(N²)', 'O(log N)'] },
          { prompt: '동일 가중치 그래프 최단 거리에 적합한 탐색은?', answer: 'BFS (너비 우선 탐색)', distractors: ['DFS (깊이 우선)', 'Bubble Sort', 'Quick Sort'] },
          { prompt: '트랜잭션 4대 속성(ACID)에 포함되지 않는 것은?', answer: 'Availability (가용성)', distractors: ['Atomicity (원자성)', 'Consistency (일관성)', 'Isolation (고립성)'] },
          { prompt: '다중 클래스 분류에서 주로 쓰는 손실함수는?', answer: 'Cross-Entropy', distractors: ['MSE', 'L1 Norm', 'Cosine Margin'] },
          { prompt: 'LLM의 최신 사실 검색 및 환각 억제 기법은?', answer: 'RAG (검색 증강 생성)', distractors: ['Dropout', 'BatchNorm', 'Gradient Clip'] },
        ],
      };
    }

    if (isHistory) {
      return {
        rounds: [
          { prompt: '집현전을 설치하고 훈민정음을 반포한 왕은?', answer: '세종 대왕', distractors: ['고려 광종', '조선 영조', '신라 법흥왕'] },
          { prompt: '고려 광종이 왕권 강화를 위해 실시한 법은?', answer: '노비안검법', distractors: ['대동법', '균역법', '전시과'] },
          { prompt: '거란 1차 침입 때 외교 담판으로 강동 6주를 얻은 인물은?', answer: '서희', distractors: ['강감찬', '윤관', '김윤후'] },
          { prompt: '정조가 개혁 정치를 펼치며 축조한 신도시는?', answer: '수원 화성', distractors: ['남한산성', '행주산성', '강화산성'] },
          { prompt: '1919년 3·1 운동 직후 상하이에 세워진 기관은?', answer: '대한민국 임시정부', distractors: ['독립협회', '신민회', '조선총독부'] },
        ],
      };
    }

    // Build from pack MCQ questions if available
    const qs = Array.isArray(pack?.questions) ? pack.questions : [];
    const customRounds = [];
    for (const q of qs) {
      if (customRounds.length >= 5) break;
      const opts = Array.isArray(q?.options) ? q.options.map(String) : [];
      const ans = String(q?.answer || '').trim();
      const dist = opts.filter((o) => o && o !== ans);
      if (q?.prompt && ans && dist.length >= 2) {
        const promptShort = String(q.prompt).length > 56 ? `${String(q.prompt).slice(0, 54)}…` : String(q.prompt);
        const ansShort = ans.length > 26 ? `${ans.slice(0, 24)}…` : ans;
        const distShorts = dist.slice(0, 3).map((x) => (x.length > 26 ? `${x.slice(0, 24)}…` : x));
        while (distShorts.length < 3) distShorts.push(`선택지 ${distShorts.length + 1}`);
        customRounds.push({ prompt: promptShort, answer: ansShort, distractors: distShorts });
      }
    }
    const defaultCatch = [
      { prompt: '기억이 가장 오래 남는 학습 방식은?', answer: '능동 회상 퀴즈', distractors: ['단순 눈팅 읽기', '벼락치기 무작정 암기', '복습 건너뛰기'] },
      { prompt: '오답을 망각 직전에 다시 푸는 시스템은?', answer: 'SRS 간격 반복', distractors: ['랜덤 찍기', '일회성 필기', '답지 먼저 보기'] },
      { prompt: '3연속 정답 시 발동되는 스테이지 연출은?', answer: 'FEVER 이벤트 CG', distractors: ['게임 오버', '일차 초기화', '호감도 하락'] },
      { prompt: '트루 엔딩 달성을 위한 핵심 조건은?', answer: 'D-DAY 합격 + Lv.5 호감도', distractors: ['단어장 비우기', '시험 결석하기', '파트너 방치하기'] },
      { prompt: '학습 효율을 높이는 짧은 루틴은?', answer: '개념→퀴즈→심야 복습', distractors: ['무작정 밤새기', '오답 무시하기', '한 번 보고 덮기'] },
    ];
    while (customRounds.length < 5) {
      customRounds.push(defaultCatch[customRounds.length % defaultCatch.length]);
    }
    return { rounds: customRounds.slice(0, 5) };
  }

  if (kind === 'ox_blitz') {
    if (isN5) {
      return {
        rounds: [
          { statement: '히라가나 「つ」와 가타카나 「ツ」는 둘 다 [츠(tsu)]로 읽는다.', answer: 'O', explain: '「つ」와 「ツ」 모두 츠(tsu)입니다!', speak: 'つ' },
          { statement: '일본어 형용사 「きれい(예쁘다)」는 い로 끝나므로 い형용사이다.', answer: 'X', explain: '「きれい」는 대표적인 な형용사(예외)입니다.', speak: 'きれい' },
          { statement: '시각 표현에서 7시는 「ななじ」가 아니라 「しちじ」라고 읽는다.', answer: 'O', explain: '4時(よじ)·7時(しちじ)·9時(くじ)는 예외 읽기입니다.', speak: 'しちじ' },
          { statement: '「図書館(としょかん) に 勉強(べんきょう) します」처럼 동작 장소에는 に를 쓴다.', answer: 'X', explain: '동작이 일어나는 장소에는 「で」를 씁니다.', speak: 'としょかんでべんきょうします' },
          { statement: '동사 「行く(가다)」의 て형은 「行いて」가 아니라 「行って」이다.', answer: 'O', explain: '「行く」는 1그룹 동사 중 유일한 촉음편 예외(行って)입니다.', speak: 'いって' },
          { statement: '「~ても いい ですか」는 상대방에게 금지·명령을 내리는 표현이다.', answer: 'X', explain: '「~ても いい ですか」는 허가(~해도 될까요?)를 구하는 표현입니다.', speak: 'てもいいですか' },
        ],
      };
    }

    if (isN4) {
      if (d > 7) {
        return {
          pairs: [
            { a: 'てある', b: '~해 두었다 (의도 상태)', speak: 'てある' },
            { a: '〜やすい', b: '~하기 쉽다', speak: 'やすい' },
            { a: '〜にくい', b: '~하기 어렵다', speak: 'にくい' },
            { a: 'ようになる', b: '~하게 되다 (변화)', speak: 'ようになる' },
            { a: 'ようにする', b: '~하도록 노력하다', speak: 'ようにする' },
            { a: '〜ので', b: '~하므로 (완곡한 이유)', speak: 'ので' },
          ],
        };
      }
      return {
        rounds: [
          { statement: '명사·な형용사의 현재 긍정 보통형 반말은 어간 뒤에 「だ」를 붙인다.', answer: 'O', explain: '예: 明日だ(내일이다), 静かだ(조용하다).', speak: 'しずかだ' },
          { statement: '남이 나(또는 우리 편)에게 줄 때는 「あげる」가 아니라 「くれる」를 쓴다.', answer: 'O', explain: '나 쪽으로 들어오는 방향은 「くれる」입니다.', speak: 'くれる' },
          { statement: '「あした 雨が 降る そうだ」처럼 동사 기본형 뒤의 そうだ는 양태(~인 듯)이다.', answer: 'X', explain: '보통형 + そうだ는 전문(~라고 한다), 어간 + そうだ가 양태입니다.', speak: 'あめがふるそうだ' },
          { statement: '「食べる(먹다)」의 존경어는 「いただく」이고 겸양어는 「召し上がる」이다.', answer: 'X', explain: '「召し上がる」가 존경어, 「いただく」가 겸양어입니다.', speak: 'めしあがる' },
          { statement: '피해 수동 「雨に 降られた」는 비를 맞아 곤란했다는 뉘앙스를 담는다.', answer: 'O', explain: '간접(피해) 수동은 본인의 의도와 무관하게 입은 손해/당혹감을 나타냅니다.', speak: 'あめにふられた' },
          { statement: '사전 준비를 뜻하는 보조동사는 「~て しまう」이다.', answer: 'X', explain: '사전 준비는 「~て おく」, 완료/후회는 「~て しまう」입니다.', speak: 'ておく' },
        ],
      };
    }

    if (isN3) {
      if (d > 7) {
        return {
          pairs: [
            { a: '〜に対して', b: '~에 대하여 · 대조', speak: 'にたいして' },
            { a: '〜にとって', b: '~에게 있어서', speak: 'にとって' },
            { a: '〜ばかりか', b: '~뿐만 아니라', speak: 'ばかりか' },
            { a: '〜ざるを得ない', b: '어쩔 수 없이 ~하다', speak: 'ざるをえない' },
            { a: '〜かねない', b: '~할 우려가 있다', speak: 'かねない' },
            { a: '反面', b: '반면에 (양면성)', speak: 'はんめん' },
          ],
        };
      }
      return {
        rounds: [
          { statement: '「~はずだ」는 객관적 근거를 바탕으로 한 확신(~일 것이다)을 나타낸다.', answer: 'O', explain: '시간표·약속 등 명확한 근거가 있을 때 「~はずだ」를 씁니다.', speak: 'はずだ' },
          { statement: '「~わけではない」는 100% 전면 부정을 뜻하는 표현이다.', answer: 'X', explain: '「~わけではない」는 ‘반드시 ~인 것은 아니다’라는 부분 부정입니다.', speak: 'わけではない' },
          { statement: '「~ものの」는 앞뒤 내용이 순접으로 자연스럽게 이어질 때 사용한다.', answer: 'X', explain: '「~ものの」는 ‘~하기는 하지만’이라는 역접 문형입니다.', speak: 'ものの' },
          { statement: '「雨が 降って きた」처럼 시간 흐름이 현재/나에게 다가올 때는 「~て くる」를 쓴다.', answer: 'O', explain: '화자 쪽으로 다가오거나 시작되는 변화는 「~て くる」입니다.', speak: 'ふってきた' },
          { statement: '부사 「せっかく」는 ‘모처럼·애써’라는 뜻으로 긍정이나 아쉬움과 호응한다.', answer: 'O', explain: '「せっかく 来たのに…」처럼 아쉬움이나 감사 맥락에 자주 씁니다.', speak: 'せっかく' },
          { statement: '「おっしゃられる」는 가장 정중하고 올바른 비즈니스 존경어 표현이다.', answer: 'X', explain: '「おっしゃる」에 「られる」를 겹친 이중경어 오류입니다.', speak: 'おっしゃる' },
        ],
      };
    }

    if (isTravel) {
      if (d > 7) {
        return {
          pairs: [
            { a: '居酒屋 · お通し', b: '이자카야 기본 안주', speak: 'おとおし' },
            { a: '露天風呂', b: '료칸 야외 노천탕', speak: 'ろてんぶろ' },
            { a: '窓側 · 指定席', b: '신칸센 창가 지정석', speak: 'まどがわしていせき' },
            { a: '熱があります', b: '열이 있어요 (병원)', speak: 'ねつがあります' },
            { a: '満タンでお願いします', b: '가득 주유해 주세요', speak: 'まんたんでおねがいします' },
            { a: '飲み放題', b: '음료·주류 무제한', speak: 'のみほうだい' },
          ],
        };
      }
      return {
        rounds: [
          { statement: '호텔 체크인 전 짐 보관을 부탁할 때는 「預かって もらえますか」를 쓴다.', answer: 'O', explain: '荷物(にもつ)를 맡아 달라고 할 때 가장 많이 쓰는 실전 표현입니다.', speak: 'あずかってもらえますか' },
          { statement: '일본 식당에서 2명이라고 말할 때는 「ににん」보다 「ふたり(二名)」를 쓴다.', answer: 'O', explain: '1명(ひとり), 2명(ふたり)은 고유어 읽기를 사용합니다.', speak: 'ふたり' },
          { statement: '면세(Tax-Free) 쇼핑으로 밀봉 포장된 소모품은 일본 현지에서 바로 뜯어 써도 된다.', answer: 'X', explain: '면세 소모품 밀봉 봉투는 출국 전까지 개봉하면 안 됩니다.', speak: 'めんぜい' },
          { statement: '편의점에서 「温めますか(아타타메마스카)?」는 “데워드릴까요?”라는 뜻이다.', answer: 'O', explain: '도시락이나 삼각김밥을 전자레인지에 데워줄지 묻는 말입니다.', speak: 'あたためますか' },
          { statement: '일본 식당에서는 식사 후 테이블에 10~15% 팁(Tip)을 두고 나오는 것이 기본 예절이다.', answer: 'X', explain: '일본은 팁 문화가 없으며 계산대에서 정액만 결제합니다.', speak: 'おかいけい' },
          { statement: '지나가는 사람에게 사진 부탁할 땐 「写真 を 撮って いただけませんか」가 정중하다.', answer: 'O', explain: '정중한 의뢰 「~て いただけませんか」가 가장 자연스럽습니다.', speak: 'しゃしんをとっていただけますか' },
        ],
      };
    }

    if (isHistory) {
      return {
        rounds: [
          { statement: '신석기 시대 대표 토기는 빗살무늬토기이며 농경과 정착 생활이 시작되었다.', answer: 'O', explain: '구석기(뗀석기·이동)와 신석기(간석기·빗살무늬토기·정착)를 구분하세요.' },
          { statement: '고려 광종은 호족 세력을 견제하기 위해 노비안검법과 과거제를 실시했다.', answer: 'O', explain: '광종은 노비안검법·과거제로 왕권을 크게 강화했습니다.' },
          { statement: '태종 이방원은 왕권 강화를 위해 의정부서사제를, 세종은 6조직계제를 채택했다.', answer: 'X', explain: '반대입니다! 태종은 6조직계제, 세종은 의정부서사제를 운영했습니다.' },
          { statement: '광해군 시기 공납의 폐단을 시정하기 위해 경기도에서 대동법이 처음 시행되었다.', answer: 'O', explain: '대동법(특산물→쌀·베·동전)은 광해군 때 처음 시작되어 공인 성장을 이끌었습니다.' },
          { statement: '1919년 3·1 운동의 영향으로 상하이에 대한민국 임시정부가 수립되었다.', answer: 'O', explain: '3·1 운동은 국내외 독립운동 세력을 결집해 임시정부 수립의 계기가 되었습니다.' },
          { statement: '1987년 6월 민주 항쟁의 결과로 대통령 간선제 유지가 결정되었다.', answer: 'X', explain: '6·29 선언과 9차 개헌을 통해 5년 단임 대통령 직선제가 쟁취되었습니다.' },
        ],
      };
    }

    if (isEnglish) {
      return {
        rounds: [
          { statement: '‘despite’ 뒤에는 주어+동사 절이 아니라 명사(구)가 와야 한다.', answer: 'O', explain: 'despite/in spite of는 전치사, although/though는 접속사입니다.', speak: 'despite the rain' },
          { statement: '‘information’과 ‘equipment’는 복수형 -s를 붙여 equipments로 쓸 수 있다.', answer: 'X', explain: 'information, equipment, advice는 대표적인 불가산 명사입니다.', speak: 'important information' },
          { statement: '‘look forward to’ 뒤에는 동사원형이 아니라 동명사(-ing) 또는 명사가 온다.', answer: 'O', explain: '여기서 to는 전치사이므로 seeing/meeting 등 -ing가 와야 합니다.', speak: 'look forward to seeing you' },
          { statement: '자동사 ‘occur / happen / arrive’는 수동태(be p.p.) 형태로 자주 쓰인다.', answer: 'X', explain: '자동사는 목적어가 없으므로 수동태로 쓸 수 없습니다.', speak: 'the problem occurred' },
          { statement: '‘friendly’와 ‘costly’는 -ly로 끝나지만 부사가 아니라 형용사이다.', answer: 'O', explain: '명사 + -ly 형태(friendly, costly, timely)는 형용사입니다.', speak: 'a friendly partner' },
          { statement: '비교급 수식 강조 부사로 ‘very’를 써서 ‘very better’라고 표현할 수 있다.', answer: 'X', explain: '비교급 강조는 much, even, still, far, a lot을 쓰며 very는 불가합니다.', speak: 'much better' },
        ],
      };
    }

    if (isCsAi) {
      return {
        rounds: [
          { statement: '파이썬 dict와 set의 평균 키 조회 시간 복잡도는 O(1)이다.', answer: 'O', explain: '해시 테이블(Hash Table) 구조 덕분에 평균 상수 시간 O(1) 조회가 가능합니다.' },
          { statement: '가중치가 없는 그래프의 최단 거리 탐색에는 DFS보다 BFS가 적합하다.', answer: 'O', explain: '큐(Queue) 기반 너비 우선 탐색(BFS)이 레벨 순으로 탐색해 최단 거리를 보장합니다.' },
          { statement: '동일 프로세스 내 스레드들은 Stack 메모리까지 전부 공유하고 Heap만 분리한다.', answer: 'X', explain: '스레드는 Code·Data·Heap을 공유하고, 실행 흐름별 Stack만 각자 독립적으로 가집니다.' },
          { statement: 'HTTP 상태 코드 401은 인증 실패(Unauthorized), 403은 권한 없음(Forbidden)을 뜻한다.', answer: 'O', explain: '401은 미인증(로그인 필요), 403은 인증되었으나 접근 권한이 없는 경우입니다.' },
          { statement: '트랜스포머 Self-Attention은 Q·K·V 벡터 연산으로 문맥 가중치를 계산한다.', answer: 'O', explain: 'Attention(Q,K,V) = softmax(QK^T / √d_k)V로 토큰 간 관계를 반영합니다.' },
          { statement: 'RAG(검색 증강 생성)는 모델 가중치를 매번 재학습해 최신 지식을 반영한다.', answer: 'X', explain: 'RAG는 외부 벡터 DB 검색 결과를 프롬프트 컨텍스트로 주입해 환각을 줄입니다.' },
        ],
      };
    }

    if (isEcon) {
      return {
        rounds: [
          { statement: '실질금리는 명목금리에서 기대 인플레이션율을 뺀 값이다.', answer: 'O', explain: '피셔 방정식에 따라 실질금리 ≈ 명목금리 − 기대 인플레이션율입니다.' },
          { statement: '시중 채권 금리가 상승하면 기존에 발행된 채권의 시장 가격은 하락한다.', answer: 'O', explain: '채권 금리와 채권 가격은 서로 역(-)의 관계를 가집니다.' },
          { statement: '원/달러 환율이 상승(원화 약세)하면 일반적으로 수입 원자재 원가 부담은 줄어든다.', answer: 'X', explain: '환율이 오르면 같은 달러 수입에 더 많은 원화가 필요하므로 수입 물가 부담이 커집니다.' },
          { statement: 'PER(주가수익비율)은 주가를 주당순자산(BPS)으로 나눈 지표이다.', answer: 'X', explain: '주가를 BPS로 나눈 것은 PBR이며, PER은 주가 ÷ 주당순이익(EPS)입니다.' },
          { statement: '분산투자는 개별 기업의 비체계적 위험을 줄여주지만 시장 전체의 체계적 위험까지 없애지는 못한다.', answer: 'O', explain: '체계적 위험(시장 위험)은 분산투자로 완전히 제거할 수 없습니다.' },
          { statement: '제조업 PMI 지수가 50을 밑돌면 일반적으로 경기 위축 신호로 해석된다.', answer: 'O', explain: 'PMI 50 이상은 경기 확장, 50 미만은 경기 위축 국면을 의미합니다.' },
        ],
      };
    }

    // Dynamic fallback from pack ox questions + concept quick_checks
    const dynamicOx = [];
    const qs = Array.isArray(pack?.questions) ? pack.questions : [];
    for (const q of qs) {
      if (dynamicOx.length >= 6) break;
      const ans = String(q?.answer || '').trim().toUpperCase();
      if ((q?.type || '').toLowerCase() === 'ox' && q?.prompt && (ans === 'O' || ans === 'X')) {
        dynamicOx.push({
          statement: String(q.prompt).trim(),
          answer: ans,
          explain: String(q.explanation || '').trim(),
          speak: q.prompt,
        });
      }
    }
    const cs = Array.isArray(pack?.concepts) ? pack.concepts : [];
    for (let i = 0; i < cs.length && dynamicOx.length < 6; i += 1) {
      const qc = cs[i]?.quick_check;
      if (qc && qc.q && qc.a) {
        const useTrue = i % 2 === 0 || !qc.wrong;
        dynamicOx.push({
          statement: useTrue ? `${qc.q} → ${qc.a}` : `${qc.q} → ${qc.wrong}`,
          answer: useTrue ? 'O' : 'X',
          explain: useTrue ? `정답: ${qc.a}` : `올바른 답은 "${qc.a}"입니다.`,
          speak: qc.a,
        });
      }
    }
    const fallbackOx = [
      { statement: '능동 회상 퀴즈는 단순 재독보다 장기 기억 인출 효과가 훨씬 높다.', answer: 'O', explain: '직접 떠올려 답하는 인출 연습이 기억을 단단히 고정합니다.' },
      { statement: 'SRS 간격 반복은 이미 틀린 문제를 망각 직전에 다시 출제하는 원리다.', answer: 'O', explain: '취약한 항목을 최적 주기로 재노출해 암기 효율을 극대화합니다.' },
      { statement: '3연속 정답 시 발동되는 피버 타임은 호감도 보너스를 주지 않는다.', answer: 'X', explain: '피버 CG 이벤트가 발동되며 추가 호감도와 심박 보너스를 얻습니다.' },
      { statement: '트루 엔딩 달성을 위해서는 시험 성적과 최고 호감도가 모두 필요하다.', answer: 'O', explain: '합격률 60% 이상과 높은 호감도가 트루 엔딩 조건입니다.' },
      { statement: '단기 벼락치기는 7일 분산 학습보다 실전 기억 유지에 더 유리하다.', answer: 'X', explain: '7일간 매일 개념+퀴즈+야간 복습을 반복하는 편이 기억 유지에 훨씬 좋습니다.' },
      { statement: '핵심 개념 카드의 TL;DR와 오답 함정을 먼저 읽으면 문제 풀이가 빨라진다.', answer: 'O', explain: '출제 포인트를 먼저 잡고 문제에 들어가면 함정을 쉽게 피할 수 있습니다.' },
    ];
    while (dynamicOx.length < 6) {
      dynamicOx.push(fallbackOx[dynamicOx.length % fallbackOx.length]);
    }
    return { rounds: dynamicOx.slice(0, 6) };
  }

  if (kind === 'word_order') {
    if (isN5) {
      return {
        rounds: [
          { prompt: '내일 같이 일본어를 공부합시다.', tokens: ['あした', 'いっしょに', '日本語を', '勉強しましょう'], explain: '시간(あした) + 부사(いっしょに) + 목적어(を) + 권유(~ましょう)', speak: 'あした いっしょに にほんごを べんきょうしましょう' },
          { prompt: '여기는 조용하고 깨끗한 도서관입니다.', tokens: ['ここは', '静かで', 'きれいな', '図書館です'], explain: 'な형용사 연결은 ~で, 명사 수식은 ~な 형태로 이어집니다.', speak: 'ここは しずかで きれいな としょかんです' },
          { prompt: '잠시 여기에 앉아도 될까요?', tokens: ['ちょっと', 'ここに', '座っても', 'いいですか'], explain: '허가 표현 「동사 て형 + も いいですか」 구문입니다.', speak: 'ちょっと ここに すわっても いいですか' },
          { prompt: '도쿄에 가 본 적이 있습니다.', tokens: ['東京へ', '行った', 'ことが', 'あります'], explain: '경험 표현 「동사 た형 + ことが あります」 구문입니다.', speak: 'とうきょうへ いった ことが あります' },
        ],
      };
    }
    if (isN4) {
      return {
        rounds: [
          { prompt: '선배 덕분에 일본어를 말할 수 있게 되었어요.', tokens: ['先輩の', 'おかげで', '日本語が', '話せるように なりました'], explain: '변화 표현 「가능형 + ように なりました」 구문입니다.', speak: 'せんぱいの おかげで にほんごが はなせるように なりました' },
          { prompt: '미리 핵심 노트를 읽어 두겠습니다.', tokens: ['あらかじめ', '大事な', 'ノートを', '読んで おきます'], explain: '사전 준비 보조동사 「동사 て형 + おきます」 구문입니다.', speak: 'あらかじめ だいじな ノートを よんで おきます' },
          { prompt: '갑자기 비가 내려서 정말 곤란했어요.', tokens: ['急に', '雨に', '降られて', '困りました'], explain: '피해 수동 「자연현상(雨) + に + 동사 수동형」 구문입니다.', speak: 'きゅうに あめに ふられて こまりました' },
          { prompt: '시간이 있다면 꼭 참여해 주세요.', tokens: ['時間が', 'あれば', 'ぜひ', '参加して ください'], explain: '가정·조건 「ば형 + ぜひ ~て ください」 호응 구문입니다.', speak: 'じかんが あれば ぜひ さんかして ください' },
        ],
      };
    }
    if (isN3) {
      return {
        rounds: [
          { prompt: '이 자료에 근거하여 발표를 준비할 수밖에 없다.', tokens: ['この', '資料を もとに', '発表を', '準備せざるを 得ない'], explain: '기준 「~をもとに」와 불가피 「~ざるを得ない」의 결합입니다.', speak: 'この しりょうを もとに はっぴょうを じゅんびせざるを えない' },
          { prompt: '어려운 시험이긴 하지만 너와 함께라면 괜찮아.', tokens: ['難しい', '試験な', 'ものの', 'きみと なら 合格できる'], explain: '「~ものの」는 앞 사실을 인정하면서도 뒤로 역접을 이끕니다.', speak: 'むずかしい しけんな ものの きみと なら ごうかくできる' },
          { prompt: '매일 연습하는 만큼 실력이 늘고 있는 중이다.', tokens: ['練習する', 'わりに', '実力が', '伸びつつ ある'], explain: '비교 대비 「~わりに」와 진행 변화 「~つつある」 구문입니다.', speak: 'れんしゅうする わりに じつりょくが のびつつ ある' },
          { prompt: '실례지만 다시 한 번 확인해 주시겠습니까?', tokens: ['恐れ', '入りますが', 'もう一度', 'ご確認 いただけますか'], explain: '비즈니스 쿠션어 「恐れ入りますが」 + 정중 의뢰 「ご確認いただけますか」.', speak: 'おそれ いりますが もういちど ごかくにん いただけますか' },
        ],
      };
    }
    if (isTravel) {
      return {
        rounds: [
          { prompt: '체크인 전까지 짐을 맡아주실 수 있나요?', tokens: ['チェックイン', 'まで', '荷物を', '預かってもらえますか'], explain: '호텔 필수 회화: 荷物(짐)를 預かって(맡아) もらえますか?', speak: 'チェックイン まで にもつを あずかってもらえますか' },
          { prompt: '죄송하지만 면세 수속을 부탁드립니다.', tokens: ['すみません、', '免税', '手続きを', 'お願いします'], explain: '쇼핑 필수 회화: 免税手続き(면세 수속) + お願いします.', speak: 'すみません、めんぜい てつづきを おねがいします' },
          { prompt: '도쿄역으로 가는 환승 승강장이 어디인가요?', tokens: ['東京駅への', '乗り換え', 'ホームは', 'どこですか'], explain: '교통 필수 회화: 乗り換え ホーム(환승 승강장) 위치 묻기.', speak: 'とうきょうえきへの のりかえ ホームは どこですか' },
          { prompt: '여기 계산을 따로따로 부탁해도 될까요?', tokens: ['お会計は', '別々で', 'お願い', 'できますか'], explain: '더치페이 계산 요청: お会計は 別々で(계산은 따로따로).', speak: 'おかいけいは べつべつで おねがい できますか' },
        ],
      };
    }
    if (isEnglish) {
      return {
        rounds: [
          { prompt: '악천후에도 불구하고 회의는 예정대로 시작되었다.', tokens: ['Despite', 'the bad weather,', 'the meeting', 'started on time.'], explain: 'Despite + 명사구(the bad weather) / 주어 + 동사 순입니다.', speak: 'Despite the bad weather, the meeting started on time.' },
          { prompt: '다음 주에 파트너와 다시 만나기를 고대하고 있다.', tokens: ['I look', 'forward to', 'meeting you', 'next week.'], explain: 'look forward to + 동명사(-ing) 관용 표현입니다.', speak: 'I look forward to meeting you next week.' },
          { prompt: '계약서 검토를 맡은 담당 부서에 연락하세요.', tokens: ['Please contact', 'the department', 'responsible for', 'reviewing proposals.'], explain: 'be/명사 + responsible for + 동명사 후치수식 구조입니다.', speak: 'Please contact the department responsible for reviewing proposals.' },
          { prompt: '그 보고서가 제출되자마자 분석을 시작하겠습니다.', tokens: ['As soon as', 'the report', 'is submitted,', 'we will analyze it.'], explain: '시간 접속사절(As soon as) 안에서는 현재형(is submitted)이 미래를 대신합니다.', speak: 'As soon as the report is submitted, we will analyze it.' },
        ],
      };
    }
    if (isHistory) {
      return {
        rounds: [
          { prompt: '삼국 시대 → 통일신라·발해 → 고려 → 조선 왕조 순서', tokens: ['삼국 시대', '남북국 시대', '고려(왕건)', '조선(이성계)'], explain: '한국사 기본 왕조 변천 순서를 차례대로 연결했습니다.' },
          { prompt: '조선 후기 실학 발전과 세도 정치→개항 흐름', tokens: ['영·정조 탕평', '실학 융성', '세도 정치', '강화도 조약'], explain: '18세기 중흥기 → 19세기 세도정치 → 1876년 개항 순입니다.' },
          { prompt: '일제강점기 민족 운동의 핵심 전환 연표', tokens: ['3·1 운동', '대한민국 임시정부', '봉오동·청산리', '광복(1945)'], explain: '1919년 3·1 운동 직후 임시정부가 수립되고 무장 투쟁이 이어졌습니다.' },
          { prompt: '현대 대한민국 민주화 운동의 역사적 순서', tokens: ['4·19 혁명', '부마 민주 항쟁', '5·18 민주화운동', '6월 민주 항쟁'], explain: '1960(4·19) → 1979(부마) → 1980(5·18) → 1987(6월) 순서입니다.' },
        ],
      };
    }
    if (isCsAi) {
      return {
        rounds: [
          { prompt: 'TCP 연결 수립 3-Way Handshake 패킷 순서', tokens: ['SYN 전송', 'SYN + ACK 응답', 'ACK 확정', 'ESTABLISHED'], explain: '클라이언트 SYN → 서버 SYN-ACK → 클라이언트 ACK 순으로 연결됩니다.' },
          { prompt: 'SQL SELECT 쿼리의 실제 논리 실행 순서', tokens: ['FROM / JOIN', 'WHERE 필터링', 'GROUP BY', 'SELECT / ORDER BY'], explain: '작성은 SELECT 먼저지만 실행은 FROM → WHERE → GROUP BY → SELECT 순입니다.' },
          { prompt: '딥러닝 역전파 학습의 1스텝 루프 순서', tokens: ['Forward Pass', 'Loss 계산', 'Backward 경사 계산', 'Optimizer Step'], explain: '순전파 → 손실 계산 → 역전파 미분 → 가중치 업데이트 순서로 학습합니다.' },
          { prompt: 'RAG 검색 증강 생성 파이프라인 처리 흐름', tokens: ['질의 임베딩', '벡터 DB Top-K 검색', '프롬프트 컨텍스트 주입', 'LLM 근거 응답 생성'], explain: '외부 지식을 먼저 검색해 컨텍스트로 주입함으로써 환각을 줄입니다.' },
        ],
      };
    }
    if (isEcon) {
      return {
        rounds: [
          { prompt: '피셔 방정식(실질금리) 핵심 산출 순서', tokens: ['명목금리', '마이너스(−)', '기대 인플레이션율', '= 실질금리'], explain: '실질금리 ≈ 명목금리 − 기대 인플레이션율 공식입니다.' },
          { prompt: '중앙은행 긴축 통화정책의 경기 파급 경로', tokens: ['기준금리 인상', '시중 대출금리 상승', '소비·투자 둔화', '물가 상승 압력 완화'], explain: '긴축 정책은 이자 비용을 높여 총수요와 인플레이션을 진정시킵니다.' },
          { prompt: '채권 금리 상승 시 채권 시장 가격 반응 흐름', tokens: ['시중 금리 상승', '기존 저금리 채권 매력 하락', '채권 매도 증가', '기존 채권 가격 하락'], explain: '채권 금리와 채권 가격은 역(-)의 관계를 가집니다.' },
          { prompt: '장단기 금리차 역전 시 시장이 읽는 거시 신호', tokens: ['단기금리 > 장기금리', '미래 경기 둔화 예상', '안전 자산 선호', '경기 침체 선행 경고'], explain: '10년물보다 2년물 금리가 높아지는 역전 현상은 대표적 침체 선행 신호입니다.' },
        ],
      };
    }

    const cs = Array.isArray(pack?.concepts) ? pack.concepts : [];
    const dynamicWo = [];
    for (let i = 0; i < cs.length && dynamicWo.length < 4; i += 1) {
      const c = cs[i];
      const rawTitle = String(c?.title || '').trim();
      const firstBullet = Array.isArray(c?.bullets) && c.bullets[0] ? String(c.bullets[0]).trim() : String(c?.key_point || c?.summary || '').trim();
      if (rawTitle && firstBullet) {
        const words = firstBullet.replace(/[.。]+$/, '').split(/\s+/).filter(Boolean);
        if (words.length >= 4) {
          const step = Math.max(1, Math.floor(words.length / 4));
          const t1 = words.slice(0, step).join(' ');
          const t2 = words.slice(step, step * 2).join(' ');
          const t3 = words.slice(step * 2, step * 3).join(' ');
          const t4 = words.slice(step * 3).join(' ');
          if (t1 && t2 && t3 && t4) {
            dynamicWo.push({
              prompt: `개념 「${rawTitle}」의 핵심 요점을 순서대로 조립하세요.`,
              tokens: [t1, t2, t3, t4],
              explain: firstBullet,
            });
          }
        }
      }
    }
    const fallbackWo = [
      { prompt: '장기 기억을 가장 단단하게 만드는 4단계 학습 루프', tokens: ['4단계 개념 요약', '즉각 능동 퀴즈', '오답 노트 등록', '심야 SRS 복습'], explain: '이해 → 회상 → 오답 추출 → 간격 반복 순으로 장기 기억이 정착됩니다.' },
      { prompt: '1일 스터디 로맨스 챕터 표준 진행 순서', tokens: ['오전 핵심 개념', '1:1 메인 에피소드', '심야 메신저 복습', '다음 날 전환 커튼'], explain: '오전 이해 → 낮 현장 응용 → 밤 확인 순의 입체 커리큘럼입니다.' },
      { prompt: '고난도 시험 함정을 피하는 4단 실전 독해 절차', tokens: ['핵심 조건 밑줄', '오답 함정 소거', '비교표 대조', '최종 정답 확정'], explain: '성급히 찍지 않고 조건·함정을 소거해야 80% 이상 고득점이 가능합니다.' },
      { prompt: '트루 엔딩을 향한 스터디 & 파트너십 성장 공식', tokens: ['매일 개념 완독', '3연속 피버 콤보', '진심 선택지 공감', 'D-DAY 최종 합격'], explain: '실력과 호감도를 함께 쌓아야 트루 엔딩 조건이 열립니다.' },
    ];
    while (dynamicWo.length < 4) {
      dynamicWo.push(fallbackWo[dynamicWo.length % fallbackWo.length]);
    }
    return { rounds: dynamicWo.slice(0, 4) };
  }

  // Heartbeat timing rounds (3 escalating cues)
  if (isN3) {
    return {
      rounds: [
        { cue: '「きっと 合格する はずだ！」', sub: 'N3 확신의 박자에 맞춰 탭! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: '「君への 気持ちは 変わらない ものの…」', sub: '두근거리는 N3 역접 리듬! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: '「これからも ずっと そばに いて くる？」', sub: '피버 하트존 정중앙을 노려라! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  if (isTravel) {
    return {
      rounds: [
        { cue: han ? '「스이카 겟!(Suica ゲット！)」' : '「空港 到着！(공항 도착!)」', sub: '여행 출발의 설렘을 담아 탭! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: han ? '「멘제이 데키마스카?(免税 できますか？)」' : '「お会計 おねがい します！」', sub: '라멘·면세 쇼핑 리듬 캐치! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: han ? '「샤신 톳테!(写真 撮って！)♡」' : '「また いっしょに 旅行 しようね」', sub: '도톤보리 야경 피버 하트존! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  if (isEnglish) {
    return {
      rounds: [
        { cue: '“Spot on! Subject-Verb Agreement!”', sub: '문법 리듬 캐치! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: '“Despite the deadline, stay with me.”', sub: '라운지 심박 타이밍 탭! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: '“Look forward to meeting you ♡”', sub: '보딩 게이트 피버 하트존! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  if (isCsAi) {
    return {
      rounds: [
        { cue: 'HashMap Lookup · O(1) Hit!', sub: '상수 시간 반응속도로 탭! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: 'Attention(Q, K, V) Synced!', sub: '네온 랩실 심박 동기화! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: 'Clean Deploy · 100% Green ♡', sub: '프로덕션 피버 하트존! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  if (isEcon) {
    return {
      rounds: [
        { cue: '기준금리 동결 · 시장 안정!', sub: '매크로 박자에 맞춰 탭! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: 'PER 저평가 · Alpha 포착!', sub: '트레이딩 홀 심박 타이밍! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: '포트폴리오 72의 법칙 달성 ♡', sub: '피버 하트존 정중앙을 노려라! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  if (isN5 || isN4) {
    return {
      rounds: [
        {
          cue: han ? '「오하요(おはよう)!」' : '「おはようございます」',
          sub: isN4 ? '보통형 첫 시선 맞추기 · 1박자' : '아침 인사에 리듬 맞춰 탭!',
          speed: 0.92,
          zoneWidth: 24,
        },
        {
          cue: han ? '「혼토니 스고이(ほんとに すごい)!」' : '「本当に すごいですね」',
          sub: mode === 'adult' ? '심박 110 BPM · 두근거림 캐치!' : '두근두근 타이밍 캐치! · 2박자',
          speed: 1.15,
          zoneWidth: 20,
        },
        {
          cue: han ? '「마타 아시타(また あした)♡」' : '「また あした、約束だよ」',
          sub: '피버 하트존 정중앙을 노려라! · 파이널',
          speed: 1.38,
          zoneWidth: 17,
        },
      ],
    };
  }

  if (isHistory) {
    return {
      rounds: [
        { cue: '1446년 훈민정음 반포', sub: '역사의 맥박을 느껴봐! · 1박자', speed: 0.92, zoneWidth: 24 },
        { cue: '한산도 대첩 · 학익진', sub: '긴박한 승부처에서 타이밍 탭! · 2박자', speed: 1.15, zoneWidth: 20 },
        { cue: '3·1 운동 → 임시정부 수립', sub: '결정적 순간을 정확히 캐치! · 파이널', speed: 1.38, zoneWidth: 17 },
      ],
    };
  }

  const cs = Array.isArray(pack?.concepts) ? pack.concepts : [];
  const cue0 = cs[0]?.title ? String(cs[0].title).slice(0, 22) : '핵심 개념 리듬 캐치';
  const cue1 = cs[1]?.title ? String(cs[1].title).slice(0, 22) : '집중력 MAX 타이밍!';
  return {
    rounds: [
      { cue: cue0, sub: '하트존 중앙에 바늘이 올 때 탭!', speed: 0.92, zoneWidth: 24 },
      { cue: cue1, sub: mode === 'adult' ? '긴장감 높아지는 심박 체크! · 2박자' : '두근거리는 스터디 시너지! · 2박자', speed: 1.15, zoneWidth: 20 },
      { cue: mode === 'adult' ? '단둘만의 피버 모먼트 ♡' : '완벽한 호흡! 파이널 터치!', speed: 1.38, zoneWidth: 17 },
    ],
  };
}

export function mountMinigame(hostEl, options = {}) {
  const {
    kind = 'memory',
    theme = 'general',
    day = 1,
    pack = null,
    mode = 'youth',
    charName = '파트너',
    isInStory = true,
    onComplete,
    onSkip,
  } = options;

  const meta = MINIGAME_CATALOG.find((m) => m.id === kind) || MINIGAME_CATALOG[0];
  const data = buildMinigameData({ kind: meta.id, theme, day, pack, mode });

  let destroyed = false;
  let rafId = null;
  let intervalId = null;
  let timeoutIds = [];
  let keyHandler = () => false;

  function scheduleTimeout(fn, ms) {
    const id = setTimeout(() => {
      if (!destroyed) fn();
    }, ms);
    timeoutIds.push(id);
    return id;
  }

  function cleanup() {
    destroyed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    timeoutIds.forEach((id) => clearTimeout(id));
    timeoutIds = [];
    audio.stopSpeech();
  }

  function finishWithResult({ passed, rank, score, summaryText, affinityBonus, bpmBonus }) {
    if (destroyed) return;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }

    const bodyEl = hostEl.querySelector('#mg-stage-body');
    if (!bodyEl) return;
    audio.playSfx(passed ? 'unlock' : 'click');

    bodyEl.innerHTML = `
      <div class="mg-result-box">
        <div class="mg-rank-pill is-rank-${esc(rank.toLowerCase())}">RANK ${esc(rank)}</div>
        <h4 style="margin:6px 0 4px;font-family:var(--font-serif);font-size:19px;">
          ${passed ? `${esc(meta.title)} 클리어!` : `${esc(meta.title)} 완료!`}
        </h4>
        <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-muted);line-height:1.5;">
          ${esc(summaryText)}
        </p>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <span class="badge badge-accent">${esc(charName)} 호감도 +${affinityBonus}</span>
          <span class="badge badge-gold">심박 BPM +${bpmBonus}</span>
          <span class="badge">점수 ${score}pt</span>
        </div>
        <button type="button" class="btn btn-primary" id="mg-finish-btn">계속하기 →</button>
      </div>
    `;

    keyHandler = (k) => {
      if (k === 'Enter' || k === ' ') {
        bodyEl.querySelector('#mg-finish-btn')?.click();
        return true;
      }
      return false;
    };

    bodyEl.querySelector('#mg-finish-btn')?.addEventListener('click', () => {
      audio.playSfx('click');
      cleanup();
      onComplete?.({ kind: meta.id, passed, skipped: false, rank, score, affinityBonus, bpmBonus });
    });
  }

  hostEl.innerHTML = `
    <div class="vn-quiz-card mg-card">
      <div class="vn-quiz-head mg-head">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
          <span class="badge badge-accent">MINI-GAME</span>
          <strong style="font-size:14.5px;white-space:nowrap;">${esc(meta.icon)} ${esc(meta.title)}</strong>
          <span style="font-size:12px;color:var(--ink-muted);">${esc(meta.subtitle)}</span>
        </div>
        ${
          isInStory
            ? `<button type="button" class="btn btn-sm btn-ghost" id="mg-skip-btn" style="white-space:nowrap;flex-shrink:0;">건너뛰기</button>`
            : ''
        }
      </div>
      <div id="mg-stage-body"></div>
    </div>
  `;

  hostEl.querySelector('#mg-skip-btn')?.addEventListener('click', () => {
    audio.playSfx('click');
    cleanup();
    const res = { kind: meta.id, passed: false, skipped: true, rank: 'SKIP', score: 0, affinityBonus: 0, bpmBonus: 0 };
    if (typeof onSkip === 'function') onSkip(res);
    else onComplete?.(res);
  });

  const bodyEl = hostEl.querySelector('#mg-stage-body');

  // ==================== 1. HEARTBEAT RHYTHM TOUCH ====================
  if (meta.id === 'heartbeat') {
    const rounds = data.rounds;
    let roundIdx = 0;
    let totalScore = 0;
    let cursorPos = 10;
    let direction = 1;
    let lastTs = 0;
    let awaitingNext = false;

    const renderRound = () => {
      if (destroyed) return;
      const r = rounds[roundIdx];
      awaitingNext = false;
      cursorPos = roundIdx % 2 === 0 ? 8 : 92;
      direction = roundIdx % 2 === 0 ? 1 : -1;
      lastTs = 0;

      const perfectHalf = Math.max(4, r.zoneWidth * 0.28);
      const goodLeft = 50 - r.zoneWidth / 2;
      const perfectLeft = 50 - perfectHalf;

      bodyEl.innerHTML = `
        <div class="mg-beat-wrap">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--ink-muted);">
            <span>라운드 ${roundIdx + 1} / ${rounds.length}</span>
            <strong style="color:var(--accent);">현재 점수 ${totalScore}pt</strong>
          </div>
          <div class="mg-beat-cue-box">
            <div class="mg-beat-cue-main">${esc(r.cue)}</div>
            <div class="mg-beat-cue-sub">${esc(r.sub)}</div>
          </div>
          <div class="mg-beat-track" aria-label="심박 타이밍 게이지">
            <div class="mg-beat-good-zone" style="left:${goodLeft}%;width:${r.zoneWidth}%;"></div>
            <div class="mg-beat-perfect-zone" style="left:${perfectLeft}%;width:${perfectHalf * 2}%;"></div>
            <div class="mg-beat-cursor" id="mg-beat-cursor" style="left:${cursorPos}%;"></div>
          </div>
          <div id="mg-beat-feedback" class="mg-beat-feedback">중앙 하트존에 들어올 때 터치하세요!</div>
          <button type="button" class="btn btn-primary mg-beat-tap-btn" id="mg-beat-tap">
            💓 지금 탭! [Space]
          </button>
        </div>
      `;

      const cursorEl = bodyEl.querySelector('#mg-beat-cursor');
      const fbEl = bodyEl.querySelector('#mg-beat-feedback');
      const tapBtn = bodyEl.querySelector('#mg-beat-tap');

      const stepRaf = (ts) => {
        if (destroyed || awaitingNext) return;
        if (!lastTs) lastTs = ts;
        const dt = Math.min(48, ts - lastTs);
        lastTs = ts;
        cursorPos += direction * (dt * 0.088 * r.speed);
        if (cursorPos >= 98) {
          cursorPos = 98;
          direction = -1;
        } else if (cursorPos <= 2) {
          cursorPos = 2;
          direction = 1;
        }
        if (cursorEl) cursorEl.style.left = `${cursorPos.toFixed(2)}%`;
        rafId = requestAnimationFrame(stepRaf);
      };
      rafId = requestAnimationFrame(stepRaf);

      const handleTap = () => {
        if (destroyed || awaitingNext) return;
        awaitingNext = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        const dist = Math.abs(cursorPos - 50);
        let judge = 'MISS';
        let gained = 5;
        if (dist <= perfectHalf) {
          judge = 'PERFECT!';
          gained = 35;
          audio.playSfx('fever');
          audio.vibrate?.([22, 18, 30]);
        } else if (dist <= r.zoneWidth / 2) {
          judge = 'GOOD!';
          gained = 20;
          audio.playSfx('correct');
          audio.vibrate?.([16]);
        } else {
          audio.playSfx('wrong');
        }
        totalScore += gained;
        if (fbEl) {
          fbEl.textContent = `${judge} (+${gained}pt)`;
          fbEl.className = `mg-beat-feedback is-${judge.replace('!', '').toLowerCase()}`;
        }
        if (tapBtn) tapBtn.disabled = true;

        scheduleTimeout(() => {
          roundIdx += 1;
          if (roundIdx >= rounds.length) {
            const passed = totalScore >= 45;
            const rank = totalScore >= 75 ? 'S' : totalScore >= 45 ? 'A' : 'B';
            const affinityBonus = rank === 'S' ? 6 : rank === 'A' ? 4 : 2;
            const bpmBonus = rank === 'S' ? 9 : rank === 'A' ? 6 : 3;
            finishWithResult({
              passed,
              rank,
              score: totalScore,
              summaryText:
                rank === 'S'
                  ? `${charName}의 심박과 완벽하게 겹쳐진 리듬! 짜릿한 콤보를 달성했습니다.`
                  : rank === 'A'
                    ? `안정적인 리듬 감각으로 ${charName}와 호흡을 맞췄습니다!`
                    : '아슬아슬했지만 끝까지 완주해 호감도를 얻었습니다.',
              affinityBonus,
              bpmBonus,
            });
          } else {
            renderRound();
          }
        }, 620);
      };

      tapBtn?.addEventListener('click', handleTap);
      keyHandler = (k) => {
        if (k === ' ' || k === 'Enter') {
          handleTap();
          return true;
        }
        return false;
      };
    };

    renderRound();
  }

  // ==================== 2. MEMORY PAIR MATCHING ====================
  else if (meta.id === 'memory') {
    const cards = shuffle(
      data.pairs.flatMap((pair, idx) => [
        { uid: `${idx}-a`, pairId: idx, label: pair.a, speak: pair.speak || (audio.hasJapanese(pair.a) ? pair.a : ''), side: 'A' },
        { uid: `${idx}-b`, pairId: idx, label: pair.b, speak: pair.speak || '', side: 'B' },
      ])
    );
    const flippedIndices = new Set();
    const matchedPairIds = new Set();
    let firstIdx = null;
    let secondIdx = null;
    let lockBoard = false;
    let moves = 0;

    const renderGrid = () => {
      if (destroyed) return;
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--ink-muted);margin-bottom:8px;">
          <span>매칭 성공 <strong id="mg-mem-pairs" style="color:var(--accent);">${matchedPairIds.size}</strong> / ${data.pairs.length}</span>
          <span>시도 <strong id="mg-mem-moves">${moves}</strong>회</span>
        </div>
        <div class="mg-mem-grid" id="mg-mem-grid">
          ${cards
            .map((c, idx) => {
              const isMatched = matchedPairIds.has(c.pairId);
              const isOpen = isMatched || flippedIndices.has(idx);
              return `
                <button
                  type="button"
                  class="mg-mem-card ${isOpen ? 'is-open' : ''} ${isMatched ? 'is-matched' : ''}"
                  data-card-idx="${idx}"
                  ${isMatched ? 'disabled' : ''}
                  aria-label="${isOpen ? esc(c.label) : '뒤집힌 카드'}"
                >
                  ${isOpen ? `<span class="mg-mem-card-text">${esc(c.label)}</span>` : '<span class="mg-mem-card-back">?</span>'}
                </button>
              `;
            })
            .join('')}
        </div>
      `;

      bodyEl.querySelectorAll('[data-card-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (destroyed || lockBoard) return;
          const idx = Number(btn.dataset.cardIdx);
          const card = cards[idx];
          if (!card || matchedPairIds.has(card.pairId) || flippedIndices.has(idx)) return;

          audio.playSfx('page');
          if (card.speak && card.side === 'A') {
            if (audio.hasJapanese(card.speak)) audio.speakJapanese(card.speak, 0.92);
            else if (audio.hasEnglishStudyPhrase?.(card.speak)) audio.speakEnglish(card.speak, 0.94);
          }

          flippedIndices.add(idx);
          if (firstIdx === null) {
            firstIdx = idx;
            renderGrid();
            return;
          }

          secondIdx = idx;
          moves += 1;
          lockBoard = true;
          renderGrid();

          const firstCard = cards[firstIdx];
          if (firstCard && firstCard.pairId === card.pairId) {
            matchedPairIds.add(card.pairId);
            flippedIndices.delete(firstIdx);
            flippedIndices.delete(secondIdx);
            firstIdx = null;
            secondIdx = null;
            lockBoard = false;
            audio.playSfx('correct');

            if (matchedPairIds.size >= data.pairs.length) {
              const rank = moves <= 9 ? 'S' : moves <= 13 ? 'A' : 'B';
              const score = Math.max(40, 120 - (moves - 6) * 8);
              const affinityBonus = rank === 'S' ? 7 : rank === 'A' ? 5 : 3;
              const bpmBonus = rank === 'S' ? 8 : rank === 'A' ? 6 : 4;
              scheduleTimeout(() => {
                finishWithResult({
                  passed: moves <= 13,
                  rank,
                  score,
                  summaryText: `${moves}회 시도로 6쌍 핵심 개념을 모두 연결했습니다!`,
                  affinityBonus,
                  bpmBonus,
                });
              }, 340);
            } else {
              renderGrid();
            }
          } else {
            audio.playSfx('wrong');
            const fIdx = firstIdx;
            const sIdx = secondIdx;
            scheduleTimeout(() => {
              flippedIndices.delete(fIdx);
              flippedIndices.delete(sIdx);
              firstIdx = null;
              secondIdx = null;
              lockBoard = false;
              renderGrid();
            }, 560);
          }
        });
      });
    };

    renderGrid();
  }

  // ==================== 3. SPEED WORD CATCH (20s) ====================
  else if (meta.id === 'speed_catch') {
    const rounds = data.rounds;
    let roundIdx = 0;
    let correct = 0;
    let streak = 0;
    let timeLeftMs = 20000;
    let locked = false;

    const finishCatch = (timedOut = false) => {
      const passed = correct >= 3;
      const rank = correct >= 4 ? 'S' : correct >= 3 ? 'A' : 'B';
      const score = correct * 25 + Math.round(timeLeftMs / 1000) * 2;
      const affinityBonus = rank === 'S' ? 6 : rank === 'A' ? 4 : 2;
      const bpmBonus = rank === 'S' ? 8 : rank === 'A' ? 5 : 3;
      finishWithResult({
        passed,
        rank,
        score,
        summaryText: timedOut
          ? `시간 종료! ${rounds.length}문제 중 ${correct}문제를 빠르게 캐치했습니다.`
          : `${(20 - timeLeftMs / 1000).toFixed(1)}초 만에 ${rounds.length}문제 중 ${correct}문제 캐치 성공!`,
        affinityBonus,
        bpmBonus,
      });
    };

    const renderCatchRound = () => {
      if (destroyed) return;
      locked = false;
      const r = rounds[roundIdx];
      const opts = shuffle([r.answer, ...r.distractors.slice(0, 3)]);
      const pct = Math.max(0, Math.min(100, (timeLeftMs / 20000) * 100));

      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--ink-muted);margin-bottom:6px;">
          <span>라운드 ${roundIdx + 1}/${rounds.length} · 연속 <strong style="color:var(--accent);">${streak}</strong></span>
          <strong id="mg-catch-time" style="color:var(--accent);">${(timeLeftMs / 1000).toFixed(1)}s</strong>
        </div>
        <div class="mg-catch-timer-bar">
          <div class="mg-catch-timer-fill" id="mg-catch-fill" style="width:${pct}%;"></div>
        </div>
        <div class="mg-catch-prompt">
          <span>${esc(r.prompt)}</span>
          ${
            r.speak && (audio.hasJapanese(r.speak) || audio.hasEnglishStudyPhrase?.(r.speak))
              ? `<button type="button" class="vn-dialogue-tts-btn" id="mg-catch-tts" title="발음 듣기">🔊 듣기</button>`
              : ''
          }
        </div>
        <div class="mg-catch-arena">
          ${opts
            .map(
              (opt, idx) => `
              <button type="button" class="mg-catch-bubble" data-catch-idx="${idx}" data-catch-val="${esc(opt)}" style="animation-delay:${idx * 0.14}s;">
                <span class="vn-quiz-opt-key">${idx + 1}</span>
                <span>${esc(opt)}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;

      bodyEl.querySelector('#mg-catch-tts')?.addEventListener('click', () => {
        if (audio.hasJapanese(r.speak)) audio.speakJapanese(r.speak, 0.92);
        else audio.speakEnglish?.(r.speak, 0.94);
      });

      const pickOption = (btn) => {
        if (destroyed || locked || !btn) return;
        locked = true;
        const val = btn.dataset.catchVal;
        const ok = val === r.answer;
        if (ok) {
          correct += 1;
          streak += 1;
          btn.classList.add('is-correct');
          audio.playSfx('correct');
        } else {
          streak = 0;
          btn.classList.add('is-wrong');
          bodyEl.querySelectorAll('.mg-catch-bubble').forEach((b) => {
            if (b.dataset.catchVal === r.answer) b.classList.add('is-correct');
          });
          audio.playSfx('wrong');
        }
        scheduleTimeout(() => {
          roundIdx += 1;
          if (roundIdx >= rounds.length) {
            finishCatch(false);
          } else {
            renderCatchRound();
          }
        }, 340);
      };

      bodyEl.querySelectorAll('[data-catch-idx]').forEach((btn) => {
        btn.addEventListener('click', () => pickOption(btn));
      });

      keyHandler = (k) => {
        if (['1', '2', '3', '4'].includes(k)) {
          const btn = bodyEl.querySelector(`[data-catch-idx="${Number(k) - 1}"]`);
          if (btn) {
            pickOption(btn);
            return true;
          }
        }
        return false;
      };
    };

    intervalId = setInterval(() => {
      if (destroyed) return;
      timeLeftMs = Math.max(0, timeLeftMs - 100);
      const tEl = bodyEl.querySelector('#mg-catch-time');
      const fillEl = bodyEl.querySelector('#mg-catch-fill');
      if (tEl) tEl.textContent = `${(timeLeftMs / 1000).toFixed(1)}s`;
      if (fillEl) fillEl.style.width = `${(timeLeftMs / 20000) * 100}%`;
      if (timeLeftMs <= 0) {
        finishCatch(true);
      }
    }, 100);

    renderCatchRound();
  }

  // ==================== 4. O/X 15s BLITZ SURVIVAL ====================
  else if (meta.id === 'ox_blitz') {
    const rounds = data.rounds;
    let roundIdx = 0;
    let correct = 0;
    let combo = 0;
    let maxCombo = 0;
    let timeLeftMs = 15000;
    let locked = false;

    const finishOx = (timedOut = false) => {
      const passed = correct >= 4;
      const rank = correct >= 5 ? 'S' : correct >= 4 ? 'A' : 'B';
      const score = correct * 20 + maxCombo * 5 + Math.round(timeLeftMs / 1000) * 2;
      const affinityBonus = rank === 'S' ? 7 : rank === 'A' ? 5 : 2;
      const bpmBonus = rank === 'S' ? 9 : rank === 'A' ? 6 : 3;
      finishWithResult({
        passed,
        rank,
        score,
        summaryText: timedOut
          ? `15초 타임아웃! ${rounds.length}문제 중 ${correct}문제 정답 (최고 ${maxCombo}콤보).`
          : `${(15 - timeLeftMs / 1000).toFixed(1)}초 만에 ${rounds.length}문제 중 ${correct}문제 돌파! (최고 ${maxCombo}콤보)`,
        affinityBonus,
        bpmBonus,
      });
    };

    const renderOxRound = () => {
      if (destroyed) return;
      locked = false;
      const r = rounds[roundIdx];
      const pct = Math.max(0, Math.min(100, (timeLeftMs / 15000) * 100));
      const canSpeak = Boolean(r.speak && (audio.hasJapanese(r.speak) || audio.hasEnglishStudyPhrase?.(r.speak)));

      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--ink-muted);margin-bottom:6px;">
          <span>문항 ${roundIdx + 1}/${rounds.length} · 콤보 <strong id="mg-ox-combo" style="color:var(--accent);">${combo}🔥</strong></span>
          <strong id="mg-ox-time" style="color:var(--accent);">${(timeLeftMs / 1000).toFixed(1)}s</strong>
        </div>
        <div class="mg-catch-timer-bar">
          <div class="mg-catch-timer-fill" id="mg-ox-fill" style="width:${pct}%;"></div>
        </div>
        <div class="mg-ox-stage">
          <div class="mg-ox-statement">
            <span>${esc(r.statement)}</span>
            ${canSpeak ? `<button type="button" class="vn-dialogue-tts-btn" id="mg-ox-tts" title="발음 듣기">🔊 듣기</button>` : ''}
          </div>
          <div class="mg-ox-actions">
            <button type="button" class="mg-ox-btn is-o" data-ox-val="O">
              <strong>⭕ O</strong>
              <span>맞다 [1 / O]</span>
            </button>
            <button type="button" class="mg-ox-btn is-x" data-ox-val="X">
              <strong>❌ X</strong>
              <span>아니다 [2 / X]</span>
            </button>
          </div>
          <div id="mg-ox-fb" class="mg-beat-feedback" style="min-height:20px;font-size:12px;">15초 안에 O 또는 X를 빠르게 선택하세요!</div>
        </div>
      `;

      bodyEl.querySelector('#mg-ox-tts')?.addEventListener('click', () => {
        if (audio.hasJapanese(r.speak)) audio.speakJapanese(r.speak, 0.92);
        else audio.speakEnglish?.(r.speak, 0.94);
      });

      const pickOx = (val) => {
        if (destroyed || locked) return;
        locked = true;
        const ok = val === r.answer;
        const fbEl = bodyEl.querySelector('#mg-ox-fb');
        bodyEl.querySelectorAll('.mg-ox-btn').forEach((b) => {
          b.disabled = true;
          if (b.dataset.oxVal === r.answer) b.classList.add('is-correct');
          else if (b.dataset.oxVal === val && !ok) b.classList.add('is-wrong');
        });
        if (ok) {
          correct += 1;
          combo += 1;
          if (combo > maxCombo) maxCombo = combo;
          audio.playSfx(combo >= 3 ? 'fever' : 'correct');
          if (fbEl) {
            fbEl.textContent = `정답! (${combo}연속 콤보) ${r.explain || ''}`;
            fbEl.className = 'mg-beat-feedback is-perfect';
          }
        } else {
          combo = 0;
          audio.playSfx('wrong');
          if (fbEl) {
            fbEl.textContent = `아쉬워요! 정답은 ${r.answer} — ${r.explain || ''}`;
            fbEl.className = 'mg-beat-feedback is-miss';
          }
        }
        scheduleTimeout(() => {
          roundIdx += 1;
          if (roundIdx >= rounds.length) {
            finishOx(false);
          } else {
            renderOxRound();
          }
        }, 380);
      };

      bodyEl.querySelectorAll('[data-ox-val]').forEach((btn) => {
        btn.addEventListener('click', () => pickOx(btn.dataset.oxVal));
      });

      keyHandler = (k) => {
        const lower = String(k || '').toLowerCase();
        if (lower === '1' || lower === 'o') {
          pickOx('O');
          return true;
        }
        if (lower === '2' || lower === 'x') {
          pickOx('X');
          return true;
        }
        return false;
      };
    };

    intervalId = setInterval(() => {
      if (destroyed) return;
      timeLeftMs = Math.max(0, timeLeftMs - 100);
      const tEl = bodyEl.querySelector('#mg-ox-time');
      const fillEl = bodyEl.querySelector('#mg-ox-fill');
      if (tEl) tEl.textContent = `${(timeLeftMs / 1000).toFixed(1)}s`;
      if (fillEl) fillEl.style.width = `${(timeLeftMs / 15000) * 100}%`;
      if (timeLeftMs <= 0) {
        finishOx(true);
      }
    }, 100);

    renderOxRound();
  }

  // ==================== 5. DUO-STYLE WORD / CLAUSE ORDER ASSEMBLY ====================
  else if (meta.id === 'word_order') {
    const rounds = data.rounds;
    let roundIdx = 0;
    let correct = 0;
    let combo = 0;
    let maxCombo = 0;
    let locked = false;

    const finishWo = () => {
      const passed = correct >= Math.max(2, rounds.length - 1);
      const rank = correct >= rounds.length ? 'S' : passed ? 'A' : 'B';
      const score = correct * 30 + maxCombo * 8;
      const affinityBonus = rank === 'S' ? 7 : rank === 'A' ? 5 : 2;
      const bpmBonus = rank === 'S' ? 9 : rank === 'A' ? 6 : 3;
      finishWithResult({
        passed,
        rank,
        score,
        summaryText: `${rounds.length}문제 중 ${correct}문제를 정확히 조립했습니다! (최고 ${maxCombo}연속 콤보)`,
        affinityBonus,
        bpmBonus,
      });
    };

    const renderWoRound = () => {
      if (destroyed) return;
      locked = false;
      const r = rounds[roundIdx];
      const answerTokens = [...r.tokens];
      const pool = shuffle(answerTokens.map((text, origIdx) => ({ id: origIdx, text })));
      let pickedIds = [];

      const renderBoard = () => {
        if (destroyed) return;
        const bodyEl = hostEl.querySelector('#mg-stage-body');
        if (!bodyEl) return;
        const canSpeak = Boolean(r.speak && (audio.hasJapanese(r.speak) || /[A-Za-z]{2,}/.test(r.speak)));
        const placedObjs = pickedIds.map((id) => pool.find((p) => p.id === id)).filter(Boolean);
        const isReady = placedObjs.length === answerTokens.length;

        bodyEl.innerHTML = `
          <div class="mg-wo-stage">
            <div class="mg-stats-row">
              <span>라운드 <strong>${roundIdx + 1}/${rounds.length}</strong></span>
              <span>정답 <strong>${correct}</strong></span>
              <span>콤보 <strong>${combo}</strong></span>
            </div>
            <div class="mg-wo-prompt-card">
              <div class="mg-wo-prompt">${esc(r.prompt)}</div>
              ${canSpeak ? '<button type="button" class="btn btn-sm btn-ghost" id="mg-wo-tts">🔊 발음 힌트</button>' : ''}
            </div>
            <div class="mg-wo-tray ${placedObjs.length === 0 ? 'is-empty' : ''}" id="mg-wo-tray" aria-label="조립된 순서">
              ${
                placedObjs.length === 0
                  ? '<span class="mg-wo-placeholder">아래 타일을 순서대로 눌러 문장/흐름을 완성하세요</span>'
                  : placedObjs
                      .map(
                        (item) => `<button type="button" class="mg-wo-tile is-placed" data-wo-unpick="${item.id}">${esc(item.text)}</button>`
                      )
                      .join('')
              }
            </div>
            <div class="mg-wo-pool" id="mg-wo-pool">
              ${pool
                .map((item, idx) => {
                  const used = pickedIds.includes(item.id);
                  return `<button type="button" class="mg-wo-tile ${used ? 'is-used' : ''}" data-wo-pick="${item.id}" ${used || locked ? 'disabled' : ''}>
                    <span class="mg-wo-idx">${idx + 1}</span> ${esc(item.text)}
                  </button>`;
                })
                .join('')}
            </div>
            <div class="mg-wo-actions">
              <button type="button" class="btn btn-sm btn-ghost" id="mg-wo-reset" ${pickedIds.length === 0 || locked ? 'disabled' : ''}>↺ 초기화</button>
              <button type="button" class="btn btn-sm btn-primary" id="mg-wo-check" ${!isReady || locked ? 'disabled' : ''}>정답 확인 (Enter)</button>
            </div>
            <div class="mg-beat-feedback" id="mg-wo-fb" style="min-height:22px;">타일을 클릭하거나 숫자키 1~${pool.length}로 조립하세요</div>
          </div>
        `;

        bodyEl.querySelector('#mg-wo-tts')?.addEventListener('click', () => {
          if (audio.hasJapanese(r.speak)) audio.speakJapanese(r.speak, 0.88);
          else if (typeof audio.speakEnglish === 'function') audio.speakEnglish(r.speak, 0.9);
        });

        bodyEl.querySelectorAll('[data-wo-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (locked || destroyed) return;
            const id = Number(btn.dataset.woPick);
            if (!pickedIds.includes(id)) {
              audio.playSfx('click');
              pickedIds.push(id);
              renderBoard();
            }
          });
        });

        bodyEl.querySelectorAll('[data-wo-unpick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (locked || destroyed) return;
            const id = Number(btn.dataset.woUnpick);
            pickedIds = pickedIds.filter((x) => x !== id);
            audio.playSfx('click');
            renderBoard();
          });
        });

        bodyEl.querySelector('#mg-wo-reset')?.addEventListener('click', () => {
          if (locked || destroyed) return;
          pickedIds = [];
          audio.playSfx('click');
          renderBoard();
        });

        const checkOrder = () => {
          if (locked || destroyed || pickedIds.length !== answerTokens.length) return;
          locked = true;
          const userStr = pickedIds.map((id) => pool.find((p) => p.id === id)?.text || '').join('|');
          const expectedStr = answerTokens.join('|');
          const ok = userStr === expectedStr;
          const fbEl = bodyEl.querySelector('#mg-wo-fb');
          if (ok) {
            correct += 1;
            combo += 1;
            if (combo > maxCombo) maxCombo = combo;
            audio.playSfx(combo >= 3 ? 'fever' : 'correct');
            if (r.speak && audio.hasJapanese(r.speak)) audio.speakJapanese(r.speak, 0.92);
            else if (r.speak && typeof audio.speakEnglish === 'function' && /[A-Za-z]{2,}/.test(r.speak)) audio.speakEnglish(r.speak, 0.94);
            if (fbEl) {
              fbEl.textContent = `완벽 조립! (${combo}연속 콤보) · ${r.explain || ''}`;
              fbEl.className = 'mg-beat-feedback is-perfect';
            }
          } else {
            combo = 0;
            audio.playSfx('wrong');
            if (fbEl) {
              fbEl.textContent = `아쉬워요! 정답: ${answerTokens.join(' → ')} (${r.explain || ''})`;
              fbEl.className = 'mg-beat-feedback is-miss';
            }
          }
          scheduleTimeout(() => {
            roundIdx += 1;
            if (roundIdx >= rounds.length) finishWo();
            else renderWoRound();
          }, 950);
        };

        bodyEl.querySelector('#mg-wo-check')?.addEventListener('click', checkOrder);

        keyHandler = (k) => {
          if (locked || destroyed) return false;
          if (/^[1-9]$/.test(k)) {
            const idx = Number(k) - 1;
            const target = pool[idx];
            if (target && !pickedIds.includes(target.id)) {
              pickedIds.push(target.id);
              audio.playSfx('click');
              renderBoard();
              return true;
            }
          }
          if (k === 'Backspace' && pickedIds.length > 0) {
            pickedIds.pop();
            audio.playSfx('click');
            renderBoard();
            return true;
          }
          if (k === 'Enter' && pickedIds.length === answerTokens.length) {
            checkOrder();
            return true;
          }
          return false;
        };
      };

      renderBoard();
    };

    renderWoRound();
  }

  return {
    cleanup,
    handleKey: (k) => keyHandler(k),
  };
}
