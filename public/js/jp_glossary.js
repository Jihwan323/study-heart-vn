/**
 * jp_glossary.js
 * Duolingo-style Tap-to-Translate dictionary, pack glossary indexer,
 * inline tokenizer, and floating definition + TTS popover for 한본어 & Japanese expressions.
 */

import { audio } from './audio.js';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normKey(str) {
  return String(str ?? '')
    .replace(/[\s~～〜・。「」『』!?！？.,]+/g, '')
    .trim();
}

/**
 * Curated dictionary for all 한본어 & core JLPT/Travel expressions.
 * Format: raw expression -> { r: reading (hiragana/korean), m: meaning, n?: usage note }
 */
export const JP_GLOSSARY = {
  // 인사 · 기본 리액션 (N5 / 일상)
  'おはよう': { r: '오하요 (おはよう)', m: '좋은 아침! (반말 인사)', n: '친한 친구·연인·동기 사이에 쓰는 편한 아침 인사' },
  'おはようございます': { r: '오하요 고자이마스', m: '안녕하세요 (정중한 아침 인사)', n: '선배·직장·처음 본 사람에게 쓰는 높임말' },
  'こんばんは': { r: '콘방와', m: '안녕하세요 (저녁·밤 인사)', n: '은(は) 조사지만 인사말이라 [와]로 발음해요' },
  'ありがとう': { r: '아리가토', m: '고마워! (반말 감사)', n: '정중하게는 ありがとうございます' },
  'おやすみ': { r: '오야스미', m: '잘 자! (밤 작별 인사)', n: '정중하게는 おやすみなさい' },
  'おかえり': { r: '오카에리', m: '잘 다녀왔어! / 어서 와', n: '외출 후 돌아온 상대에게 건네는 다정한 말' },
  'ただいま': { r: '타다이마', m: '다녀왔습니다 / 지금 막 도착!', n: '집·모임 장소에 도착했을 때 쓰는 인사' },
  'いって': { r: '잇테', m: '다녀와 / 가다 (て형 연결)', n: 'いってきます(다녀올게) · いってらっしゃい(다녀와)' },
  'おつかれ': { r: '오츠카레', m: '수고했어!', n: '공부·업무 뒤 파트너에게 건네는 가벼운 격려' },
  'おつかれさま': { r: '오츠카레사마', m: '정말 수고 많았어요', n: '따뜻한 위로·격려가 담긴 감사 표현' },
  '今夜は本当におつかれさま': { r: '콘야와 혼토니 오츠카레사마', m: '오늘 밤 정말 수고 많았어', n: '하루 일과를 함께 마친 뒤 건네는 말' },
  'おめでとう': { r: '오메데토', m: '축하해!', n: '합격·기념일에 쓰는 축하 인사' },
  '合格おめでとう': { r: '고카쿠 오메데토', m: '합격 축하해!', n: '시험·자격증 합격 축하 표현' },
  'よろしくおねがいいたします': { r: '요로시쿠 오네가이 이타시마스', m: '잘 부탁드립니다 (극존칭)', n: '정중한 겸양어 いたします 사용' },
  'ようこそいらっしゃいました': { r: '요코소 이랏샤이마시타', m: '어서 오십시오 / 오신 걸 환영합니다', n: '라운지·호텔·매장 환대 인사' },

  // 한본어 감정 · 감탄 · 추임새
  'すごい': { r: '스고이', m: '대단해! / 굉장하다!', n: '칭찬·감탄할 때 가장 자주 쓰는 형용사' },
  'まじで': { r: '마지데', m: '진짜로! / 정말로!', n: '회화에서 강조할 때 쓰는 캐주얼한 표현' },
  'ほんとに': { r: '혼토니', m: '정말로 / 진짜로', n: '정말 정말! 공감·놀람을 전할 때' },
  'ほんとう': { r: '혼토', m: '정말 / 진짜 (사실)', n: 'ほんとうですか？(정말인가요?)' },
  'ゲット': { r: '겟토 (GET)', m: '겟하다 / 손에 넣다', n: '외래어 가타카나(GET)' },
  'リベンジ': { r: '리벤지 (REVENGE)', m: '설욕 / 재도전', n: '오답·패배를 딛고 다시 이기는 것' },
  'ドンマイ': { r: '돈마이 (Don\'t mind)', m: '괜찮아, 신경 쓰지 마!', n: '실수한 친구를 다정하게 위로할 때' },
  'ニュアンス': { r: '뉴안스 (Nuance)', m: '뉘앙스 · 말투의 미묘한 느낌', n: '외래어 가타카나 표현' },
  'ゼロ': { r: '제로 (ZERO)', m: '0 · 하나도 없음', n: '가타카나 숫자 표현' },
  'カタカナ': { r: '카타카나', m: '가타카나 (외래어 표기 문자)', n: '커피(コーヒー)·케이크(ケーキ) 등 외래어에 사용' },
  'ひらがな': { r: '히라가나', m: '히라가나 (일본어 기본 음절 문자)', n: '조사·동사 어미·고유어 표기의 기본' },
  'やばい': { r: '야바이', m: '큰일이다! / 대박이다!', n: '위기·긴장 또는 너무 좋을 때 다 쓰는 회화어' },
  'だいじょうぶ': { r: '다이죠부', m: '괜찮아 / 문제없어', n: '상대를 안심시키거나 괜찮냐고 물을 때(大丈夫)' },
  'だめ': { r: '다메', m: '안 돼 / 금지', n: '거절·주의를 줄 때 쓰는 형용동사' },
  'もちろん': { r: '모치론', m: '물론이지! / 당연하지!', n: '망설임 없는 긍정 리액션' },
  'さすが': { r: '사스가', m: '역시! / 과연 대단하네!', n: '상대의 실력을 높이 칭찬할 때' },
  'どきどき': { r: '도키도키', m: '두근두근 (심장 뛰는 의태어)', n: '설렘이나 긴장으로 심장이 뛸 때' },
  'こく': { r: '코쿠 (こく)', m: '콕! (마음에 새기는 느낌)', n: '부사·강조 어감' },
  'よし': { r: '요시!', m: '좋았어! / 간다!', n: '각오를 다질 때 내뱉는 추임새' },
  'ちょっと': { r: '촛토', m: '잠깐 / 조금', n: '부탁할 때 쿠션어로도 자주 쓰여요' },
  'ゆっくり': { r: '유쿠리', m: '천천히 / 여유롭게', n: 'ゆっくり やすんで (푹 쉬어)' },
  'ゆっくりやすんで': { r: '유쿠리 야슨데', m: '푹 쉬어!', n: '배려하며 작별할 때 쓰는 말' },
  'やさしい': { r: '야사시이', m: '다정하다 · (문제가) 쉽다', n: '사람에겐 "다정하다", 시험엔 "쉽다" 두 가지 뜻' },
  'きれい': { r: '키레이', m: '예쁘다 · 깨끗하다', n: 'い로 끝나지만 대표적인 な형용사! (きれいだ / きれいな)' },
  '静か': { r: '시즈카', m: '조용하다 (な형용사)', n: 'しずかな 場所(조용한 장소)' },
  'しずか': { r: '시즈카', m: '조용하다 (な형용사)', n: 'しずかだ / しずかです' },
  'まさか': { r: '마사카', m: '설마! / 설마 ~일 리가', n: '의외의 반전이 일어났을 때' },
  'せっかく': { r: '셋카쿠', m: '모처럼 · 애써', n: '좋은 기회나 성의를 강조하는 핵심 부사 (N3)' },
  'せっかく来たのに': { r: '셋카쿠 키타노니', m: '모처럼 왔는데도', n: '~のに는 아쉬움·역접 표현' },
  'まるで': { r: '마루데', m: '마치 (~인 것처럼)', n: 'まるで 映画の ようだ(마치 영화 같다)' },
  'あいにく': { r: '아이니쿠', m: '공교롭게도 · 아쉽게도', n: '날씨·재고 등이 뜻대로 안 맞을 때 정중한 유감 표현' },
  'あたりまえ': { r: '아타리마에', m: '당연하다 / 마땅하다', n: '상식이나 당연한 결과를 말할 때' },
  'つまり': { r: '츠마리', m: '즉 / 요컨대 / 결론적으로', n: '앞 내용을 한 줄로 요약할 때' },
  'すなわち': { r: '스나와치', m: '즉 / 다시 말해', n: '앞뒤 내용을 동격으로 정리하는 격식어' },
  'ただし': { r: '타다시', m: '단 / 다만 (예외 조건)', n: '규칙·조건 뒤에 예외를 덧붙일 때' },
  'ところが': { r: '토코로가', m: '그런데 (예상 밖 역접)', n: '기대와 정반대 결과가 이어질 때' },
  'ずばり': { r: '즈바리', m: '딱! / 정곡을 찔러', n: '핵심을 정확히 짚어 맞힐 때' },
  'いちばん': { r: '이치방', m: '가장 · 제일 · 1등', n: '최상급 표현 (一番)' },
  'いっしょに': { r: '잇쇼니', m: '함께 / 같이', n: '一緒(いっしょ)に + 동사' },
  '一緒に行こう': { r: '잇쇼니 이코', m: '같이 가자!', n: '동사 의지형(~よう) 청유' },
  'もう一度': { r: '모 이치도', m: '한 번 더 / 다시 한 번', n: '復習·재확인할 때 필수 표현' },
  'がんばろう': { r: '간바로우', m: '힘내자! / 열심히 하자!', n: 'がんばる의 의지·청유형' },
  'がんばって': { r: '간밧테', m: '힘내! / 파이팅!', n: '응원할 때 대표 표현' },
  'がんばった': { r: '간밧타', m: '열심히 했다 / 잘 버텼어!', n: '과거형 칭찬' },
  'いいね': { r: '이이네', m: '좋네! / 그거 좋은데!', n: '공감·찬성 리액션' },
  'いいよ': { r: '이이요', m: '좋아 / 괜찮아 (허락)', n: '상대 제안을 흔쾌히 수락할 때' },
  'いいですよ': { r: '이이 데스요', m: '좋습니다 / 괜찮아요', n: '정중한 수락 표현' },
  'いてもいい': { r: '이테모 이이', m: '있어도 괜찮아 / 있어도 돼', n: '~てもいい (허가 문형)' },
  'よくできました': { r: '요쿠 데키마시타', m: '참 잘했어요!', n: '정답을 완벽히 맞혔을 때 칭찬' },
  'できそう': { r: '데키소', m: '할 수 있을 것 같아!', n: '어간 + そうだ (겉보기·기대 양태)' },
  'おいしそう': { r: '오이시소', m: '맛있어 보인다!', n: 'おいしい → おいしそうだ (い 탈락 주의!)' },
  'おいしくない': { r: '오이시쿠 나이', m: '맛없다 / 맛있지 않다', n: 'い형용사 부정 (~く ない)' },
  'うれしそう': { r: '우레시소', m: '기뻐 보인다', n: 'うれしい → うれしそうだ' },
  'きみは楽しそうだ': { r: '키미와 타노시소다', m: '넌 즐거워 보이네', n: '3인칭·상대 감정을 양태 そうだ로 표현' },
  '気をつけて': { r: '키오 츠케테', m: '조심해! / 조심해서 가!', n: '작별·위험 주의 표현' },
  '気をつけて帰ってね': { r: '키오 츠케테 카엣테네', m: '조심히 들어가!', n: '밤길 배웅 인사' },
  'いい夢を': { r: '이이 유메오', m: '좋은 꿈 꿔!', n: '자기 전 로맨틱 인사' },
  'とてもきれいですね': { r: '토테모 키레이 데스네', m: '정말 예쁘네요', n: '야경·풍경·상대를 칭찬할 때' },
  '今夜からスタートですね': { r: '콘야카라 스타토 데스네', m: '오늘 밤부터 시작이네요', n: '새로운 챌린지 시작 멘트' },
  'またあした': { r: '마타 아시타', m: '내일 또 봐!', n: 'あした = 내일' },
  'またあしたね': { r: '마타 아시타네', m: '내일 또 보자!', n: '부드러운 종조사 ね' },
  'またあしたの夜': { r: '마타 아시타노 요루', m: '내일 밤에 또 봐', n: '夜(よる) = 밤' },
  'またあしたの夜に': { r: '마타 아시타노 요루니', m: '내일 밤에 만나자', n: '특정 시간 조사 に' },
  'あした': { r: '아시타', m: '내일', n: '공손하게는 あす' },
  'きょう': { r: '쿄우', m: '오늘', n: '今日(きょう)' },
  'いま': { r: '이마', m: '지금', n: '今(いま)' },
  '二人': { r: '후타리', m: '두 사람 · 단둘', n: '1명 ひとり · 2명 ふたり · 3명 さんにん' },
  'それ': { r: '소레', m: '그것', n: '지시대명사 (これ 이것 · それ 그것 · あれ 저것)' },
  'これ': { r: '코레', m: '이것', n: '화자 가까운 사물 지칭' },
  'あれ': { r: '아레', m: '저것 / 어라?', n: '먼 사물 또는 놀람 감탄사' },
  'はい': { r: '하이', m: '네 (정중한 긍정 대답)', n: '대답·호명 응답' },
  'ええ': { r: '에에', m: '응 / 네 (부드러운 동의)', n: '부드러운 회화 긍정' },
  'しちじ': { r: '시치지 (7時)', m: '7시', n: '4시 よじ, 7시 しちじ, 9시 くじ 특수 읽기!' },
  'いちにさん': { r: '이치 니 산', m: '하나, 둘, 셋! (1·2·3)', n: '박자·사진 찍을 때 구호' },
  '試験場でね': { r: '시켄조 데 네', m: '시험장에서 봐!', n: '행동 장소 조사 で' },
  'ついがあした本番': { r: '츠이니 아시타가 혼방다네', m: '드디어 내일이 실전이네', n: 'ついに = 마침내, 本番 = 실전' },
  'ついにあしたが本番だね': { r: '츠이니 아시타가 혼방다네', m: '드디어 내일이 실전이네', n: 'ついに = 드디어, 本番 = 실전 무대' },

  // JLPT N4 · N3 핵심 문법 용어
  'ため口': { r: '타메구치', m: '보통형 · 편한 반말', n: '친한 사이에서 ~だ/원형으로 말하는 톤' },
  '今夜からはため口': { r: '콘야카라와 타메구치', m: '오늘 밤부터는 반말(보통형)이야', n: 'N4 보통형 전환 선언' },
  '普通形': { r: '후츠케이 (보통형)', m: '보통형 (반말 및 접속 기본형)', n: '사전형 · ない형 · た형 · なかった형' },
  '敬語': { r: '케이고 (경어)', m: '경어 (존경어 · 겸양어 · 정중어)', n: '비즈니스·어른 일본어의 핵심' },
  '受身': { r: '우케미 (수동/피동)', m: '피동형 (~당하다 / 피해를 입다)', n: '1그룹 あ단+れる, 2그룹 られる' },
  '使役': { r: '시에키 (사역)', m: '사역형 (~시키다 / ~하게 하다)', n: '1그룹 あ단+せる, 2그룹 させる' },
  'させる': { r: '사세루', m: '~하게 하다 / 시키다 (사역)', n: '相手에게 행동하도록 허용·지시' },
  'させられる': { r: '사세라레루', m: '억지로 ~하게 되다 (사역수동)', n: '상사·규정에 의해 마지못해 할 때!' },
  '残業させられる': { r: '잔교 사세라레루', m: '억지로 야근당하다', n: '사역수동 대표 예문' },
  '書ける': { r: '카케루', m: '쓸 수 있다 (가능형)', n: '1그룹 동사 う→え단+る' },
  '話せる': { r: '하나세루', m: '말할 수 있다 (가능형)', n: '가능형 앞 조사는 보통 が!' },
  'あげる': { r: '아게루', m: '남에게 주다 (수수동사)', n: '내가 남에게 줄 때 (아랫사람에겐 やる)' },
  '作ったげた': { r: '츠쿳테 아게타', m: '만들어 주었다', n: '~て あげる (~해 주다)' },
  '作ってあげた': { r: '츠쿳테 아게타', m: '만들어 주었다', n: '~て あげる(~해 주다) 과거형' },
  'くれる': { r: '쿠레루', m: '남이 나(우리 편)에게 주다', n: '항상 수혜자가 나/내 가족 쪽!' },
  'かばってくれて': { r: '카밧테 쿠레테', m: '감싸 주어서', n: 'かばう(감싸다) + てくれる' },
  '味方してくれて': { r: '미카타 시테 쿠레테', m: '내 편 들어 주어서', n: '味方する = 편들다, 지지하다' },
  'きてくれて': { r: '키테 쿠레테', m: '와 주어서', n: '来る(오다) + てくれる' },
  'もらう': { r: '모라우', m: '받다 (남에게서 얻다)', n: '선생님 등 윗사람에겐 いただく' },
  'てもらった': { r: '~테 모랏타', m: '~해 받았다 / 도움받았다', n: '누군가의 호의로 동작을 받았을 때' },
  '召し上がる': { r: '메시아가루', m: '드시다 · 잡수시다 (먹다/마시다 존경어)', n: '겸양어는 いただく' },
  '参る': { r: '마이루', m: '가다 · 오다 (겸양어)', n: '존경어는 いらっしゃる' },
  '降られる': { r: '후라레루', m: '비(눈)를 맞다 (피해 수동)', n: '雨に 降られる (갑자기 비를 맞아 난처함)' },
  '雨に降られる': { r: '아메니 후라레루', m: '비를 맞다 (피해 피동)', n: '내가 원치 않은 비로 곤란해짐을 표현' },
  '雨に降られた': { r: '아메니 후라레타', m: '비를 맞았다', n: '과거 피해 수동형' },
  '急に雨に降られて': { r: '큐니 아메니 후라레테', m: '갑자기 비를 맞아서', n: '일본어 특유의 감정 피동 표현' },
  '雨が降ってきたね': { r: '아메가 훗테 키타네', m: '비가 내리기 시작했네', n: '~てくる (새로운 현상의 출현/다가옴)' },
  '降るそうだ': { r: '후루 소우다', m: '비 온다고 하더라 (전문)', n: '동사 기본형 + そうだ (~라고 들었어)' },
  'きびしいそうだ': { r: '키비시이 소우다', m: '엄격하다고 하네 (전문)', n: '형용사 기본형 + そうだ = 소문/전달' },
  'ておく': { r: '~테 오쿠', m: '미리 ~해 두다 (준비·유지)', n: '준비를 끝내 상태를 남겨 둘 때 (줄이면 とく)' },
  '準備しておく': { r: '준비 시테 오쿠', m: '미리 준비해 두다', n: '~ておく 필수 예문' },
  '後悔してしまう': { r: '코카이 시테 시마우', m: '후회해 버리다 (아쉬움/완료)', n: '~てしまう = 완료 또는 유감(줄이면 ちゃう)' },
  'はず': { r: '~하즈', m: '객관적 근거에 따른 확신 (~일 것이다)', n: '틀림없이 ~할 예정이다 (부정: はずがない)' },
  'わけ': { r: '~와케', m: '상황상 당연한 이치 · 까닭', n: 'そんな わけが ない (그럴 리가 없다!)' },
  'そんなわけがない': { r: '손나 와케가 나이', m: '그럴 리가 전혀 없다', n: '단호한 전면 부정 N3 문형' },
  'ものの': { r: '~모노노', m: '~하기는 하지만 (역접)', n: '앞 사실을 인정하면서도 뒤가 기대와 다를 때' },
  '忙しいものの': { r: '이소가시이 모노노', m: '바쁘기는 하지만', n: '정중하고 어른스러운 역접 연결' },
  'くせに': { r: '~쿠세니', m: '~주제에 / ~하면서도 (비난)', n: '불만·비꼬는 뉘앙스가 들어가므로 존댓말·윗사람 사용 주의' },
  'うちに': { r: '~우치니', m: '~하는 동안에 / 상태가 변하기 전에', n: '忘れない うちに(잊기 전에) · 温かいうちに(따뜻할 때)' },
  'あいだに': { r: '~아이다니', m: '~하는 사이에 (단순 시간 범위)', n: '딱 한 시점에 발생한 일에 사용' },
  'てからでないと': { r: '~테카라데나이토', m: '먼저 ~한 뒤가 아니면 (불가)', n: '뒤절에 반드시 부정 표현이 따라옵니다!' },
  'たとたん': { r: '~타 토탄(니)', m: '~하자마자 바로 (의외·돌발)', n: '뒤에 명령·의지 표현 불가!' },
  'ながら': { r: '~나가라', m: '~하면서(동시) / ~인데도(역접)', n: '知りながら(알면서도)처럼 역접으로도 쓰여요' },
  'だめだと知りながら': { r: '다메다토 시리나가라', m: '안 된다는 걸 알면서도', n: '마음속 갈등을 표현하는 N3 역접' },
  '一方': { r: '~잇포우(다)', m: '한편으로는 / 점점 ~해질 뿐이다', n: '深まる 一方だ(점점 깊어지기만 한다)' },
  '深まる一方だね': { r: '후카마루 잇포다네', m: '점점 더 깊어지기만 하네', n: '일방향 변화 지속 문형 ~一方だ' },
  '行くなら': { r: '이쿠나라', m: '간다면 (화제·전제 조건)', n: '~なら: 상대 말을 받아 조건으로 걸 때' },
  '残るなら': { r: '노코루나라', m: '남는다면', n: '동사 기본형 + なら' },
  'きみがのぞむなら': { r: '키미가 노조무나라', m: '네가 원한다면', n: 'ロ맨틱 조건문 표현' },
  'もし時間があったら': { r: '모시 지칸가 앗타라', m: '만약 시간이 있다면', n: 'たら: 가장 범용적인 가정 조건' },
  'そろそろ中級のニュアンス': { r: '소로소로 추큐노 뉴안스', m: '슬슬 중급 뉘앙스', n: 'そろそろ = 이제 곧 / 슬슬' },

  // 실전 일본 여행 회화 (Travel)
  'チェックインおねがいします': { r: '쳇쿠인 오네가이 시마스', m: '체크인 부탁드립니다', n: '호텔 프런트 필수 첫마디' },
  '荷物預かってもらえますか': { r: '니모츠 아즈캇테 모라에마스카', m: '짐 좀 맡아 주실 수 있나요?', n: '체크인 전·체크아웃 후 호텔 보관 요청' },
  '預かってもらえますか': { r: '아즈캇테 모라에마스카', m: '맡아 주실 수 있나요?', n: '預かる(맡다) + てもらえますか(해주실래요?)' },
  'お会計': { r: '오카이케이', m: '계산 (체크해주세요)', n: '손가락 X자 표시 대신 손 들어 말하면 깔끔!' },
  'お会計おねがいします': { r: '오카이케이 오네가이 시마스', m: '계산 부탁드립니다', n: '식당·카페 계산대/자리 결제 시 사용' },
  '領収書': { r: '료슈쇼', m: '영수증 (경비 처리용)', n: '일반 영수증은 レシート(레시토), 정식 간이영수증은 領収書' },
  '免税': { r: '멘제이', m: '세금 면세 (Tax-Free)', n: '免税 できますか (면세 되나요?) · 여권 실물 지참 필수!' },
  '試着': { r: '시챠쿠', m: '입어 보기 / 피팅', n: '試着 しても いいですか (입어 봐도 될까요?)' },
  '袋': { r: '후쿠로', m: '봉투 / 쇼핑백', n: '일본 편의점 袋 いりますか (봉투 필요하신가요?)' },
  '温め': { r: '아타타메', m: '데우기 (전자레인지)', n: '温めますか (데워 드릴까요?) → はい, おねがいします!' },
  'おすすめ': { r: '오스스메', m: '추천 (메뉴/상품)', n: 'おすすめは 何ですか (추천 메뉴가 뭔가요?)' },
  'おまかせ': { r: '오마카세', m: '맡기기 · 셰프 추천 코스', n: '전문가에게 전적으로 맡길 때' },
  'お水': { r: '오미즈', m: '찬물 (식당 물 요청)', n: 'お水 おねがいします (물 좀 주세요)' },
  '二名': { r: '니메이', m: '두 분 · 2명', n: '식당 입장 시 인원 수 말할 때 (二名 です)' },
  '名': { r: '~메이', m: '~명 · ~분 (인원 단위)', n: '一人 ひとり/1名 いちめい · 二名 にめい' },
  '出口': { r: '데구치', m: '출구 (역 출구 안내)', n: '入口(이리구치 입구) ↔ 出口(데구치 출구)' },
  '乗り換え': { r: '노리카에', m: '환승 · 갈아타기', n: '지하철·JR 갈아탈 때 이정표 표지판 키워드' },
  '撮っていただけますか': { r: '톳테 이타다케마스카', m: '사진 좀 찍어 주실 수 있나요?', n: '관광지에서 사진 부탁할 때 공손한 표현' },
  'お守り': { r: '오마모리', m: '부적 (행운·합격 기원 부적)', n: '신사·절에서 합격이나 건강을 기원해 주는 선물' },
  'ラーメン横丁': { r: '라멘 요코초', m: '라멘 골목 (향토 라멘 거리)', n: '밤에 활기찬 일본 뒷골목 먹자거리' },
  '観光です': { r: '칸코 데스', m: '관광 목적입니다', n: '입국 심사 「何の 目的ですか」 필수 답변!' },
  '一括払い': { r: '잇카츠바라이', m: '일시불 결제', n: '카드 결제 시 점원 질문에 일시불 대답!' },
  'いく': { r: '이쿠', m: '가다 · 앞으로 나아가다', n: '~ていく: 현재에서 미래로 계속 진행·멀어짐' },
  '촉음': { r: '소쿠온 (っ)', m: '작은 つ(っ) — 앞 받침 소리', n: '예: きって(킷테·우표) · がっこう(갓코·학교)' },
  'っ': { r: '소쿠온 (작은 츠)', m: '뒤 자음을 겹쳐 끊어 발음하는 받침', n: '예: いっしょに (잇쇼니)' },

  // v13 Days 8-14 심화 · N5~N3 & 일본 여행 필수 표현
  '家族': { r: '카조쿠', m: '가족', n: '내 가족은 父·母, 남의 가족은 お父さん·お母さん' },
  'お父さん': { r: '오토산', m: '아버지 (남의 아버지·부르는 호칭)', n: '남에게 내 아버지를 말할 땐 父(ちち)' },
  'お母さん': { r: '오카산', m: '어머니 (남의 어머니·부르는 호칭)', n: '남에게 내 어머니를 말할 땐 母(はは)' },
  'いつも': { r: '이츠모', m: '항상 · 언제나', n: '빈도 최상 부사 (항상 100%)' },
  'ときどき': { r: '토키도키', m: '가끔 · 때때로', n: '時々(ときどき)' },
  'ぜんぜん': { r: '젠젠', m: '전혀 (~않다)', n: '뒤에 반드시 부정형(~ない/~ません)과 호응!' },
  'あまり': { r: '아마리', m: '그다지 · 별로 (~않다)', n: '뒤에 반드시 부정형(~ない/~ません)과 호응!' },
  'ています': { r: '~테 이마스', m: '~하고 있다 (진행 · 상태 지속)', n: '食べている(먹는 중) · 住んでいる(살고 있다)' },
  'てください': { r: '~테 쿠다사이', m: '~해 주세요 (정중한 요청)', n: '동사 て형 + ください' },
  'ないでください': { r: '~나이데 쿠다사이', m: '~하지 말아 주세요 (정중한 금지)', n: '동사 ない형 + でください' },
  'のほうが': { r: '~노 호가', m: '~쪽이 (더 ~하다)', n: 'Aより Bの ほうが ~(A보다 B가 더 ~)' },
  '上手': { r: '죠즈', m: '능숙하다 · 잘하다 (な형용사)', n: '남을 칭찬할 때 쓰고, 내 자신에겐 보통 得意(とくい) 사용' },
  'てから': { r: '~테카라', m: '~하고 나서', n: '동작의 순서를 명확히 이어주는 연결' },
  'たり': { r: '~타리 ~타리', m: '~하기도 하고 ~하기도 하다', n: '문장 끝은 반드시 する(~たり ~たり する)' },
  'ことがある': { r: '~타 코토가 아루', m: '~한 적이 있다 (경험)', n: '동사 た형 + ことがある' },
  'そして': { r: '소시테', m: '그리고 · 그런 다음', n: '순접·나열 대표 접속사' },
  'しかし': { r: '시카시', m: '그러나 · 하지만', n: '역접 대표 접속사' },
  'だから': { r: '다카라', m: '그러니까 · 그래서', n: '원인·결과 인과 접속사' },
  'てある': { r: '~테 아루', m: '~해 두었다 (의도적 결과 상태)', n: '타동사 + てある (예: 窓が 開けてある)' },
  'やすい': { r: '~야스이', m: '~하기 쉽다 (동작 용이성)', n: '동사 ます어간 + やすい (예: わかりやすい)' },
  'にくい': { r: '~니쿠이', m: '~하기 어렵다', n: '동사 ます어간 + にくい (예: 読みにくい)' },
  'すぎる': { r: '~스기루', m: '너무 ~하다 · 지나치다', n: '食べすぎる(과식하다) · 高すぎる(너무 비싸다)' },
  'てみる': { r: '~테 미루', m: '~해 보다 (시도)', n: '食べてみる(먹어 보다) · やってみる(해 보다)' },
  '始める': { r: '~하지메루', m: '~하기 시작하다', n: '동사 ます어간 + 始める (합성동사)' },
  '続ける': { r: '~츠즈케루', m: '계속 ~하다', n: '読み続ける(계속 읽다)' },
  'ようになる': { r: '~요니 나루', m: '~하게 되다 (능력·상황 변화)', n: '話せるようになった(말할 수 있게 되었다)' },
  'ようにする': { r: '~요니 스루', m: '~하도록 노력하다 (습관·다짐)', n: '毎日 運動するようにしている' },
  'ので': { r: '~노데', m: '~하므로 · ~여서 (객관·완곡 이유)', n: '명사·な형용사는 なので 접속!' },
  'ために': { r: '~타메니', m: '~을 위해서 / ~ 때문에', n: '의지동사 = 목적, 상태/명사 = 원인' },
  'でしょう': { r: '~데쇼', m: '~일 것이다 (추측 · 확인)', n: '정중하고 부드러운 추측' },
  'らしい': { r: '~라시이', m: '~인 것 같다 (~답다 / 들은 근거)', n: '天気予報によると 雨が 降るらしい' },
  'ざるを得ない': { r: '~자루오 에나이', m: '어쩔 수 없이 ~해야 한다', n: 'ない형 어간 + ざるを得ない (する→せざるを得ない!)' },
  'かねない': { r: '~카네나이', m: '~할지도 모른다 (나쁜 결과 우려)', n: '事故を 起こしかねない(사고를 낼 우려가 있다)' },
  'に対して': { r: '~니 타이시테', m: '~에 대하여 · ~에 반해', n: '대상 또는 대조를 나타냄' },
  'にとって': { r: '~니 톳테', m: '~에게 있어서 (평가·관점 주체)', n: '私にとって 大切な 人(나에게 소중한 사람)' },
  'だけでなく': { r: '~다케데 나쿠', m: '~뿐만 아니라', n: '앞 항목에 뒤 항목을 추가 강조' },
  'ばかりか': { r: '~바카리카', m: '~뿐만 아니라 (~까지도)', n: '예상을 넘는 추가 강조 (N3)' },
  '反面': { r: '한멘', m: '반면 (동전의 양면 같은 장단점)', n: '便利な 反面(편리한 반면에)' },
  '居酒屋': { r: '이자카야', m: '일본식 선술집', n: '입장 시 기본 안주 お通し(오토오시)가 나오는 문화가 많음' },
  'お通し': { r: '오토오시', m: '이자카야 기본 자리세 겸 첫 안주', n: '관동에서는 お通し, 관서에서는 突き出し(つきだし)' },
  '飲み放題': { r: '노미호다이', m: '주류·음료 무제한 플랜', n: '食べ放題(타베호다이) = 뷔페/무제한 식사' },
  '指定席': { r: '시테이세키', m: '지정석 (좌석 번호 지정)', n: '반대말은 自由席(지유세키·자유석)' },
  '自由席': { r: '지유세키', m: '자유석 (선착순 착석)', n: '特急(특급)·신칸센 자유석 칸 확인 필수' },
  '旅館': { r: '료칸', m: '일본 전통 숙소 (료칸)', n: '다다미 객실 + 온천 + 가이세키 식사 포함이 많음' },
  '温泉': { r: '온센', m: '온천', n: '목욕탕 입장 전 몸을 씻고, 수건은 탕 안에 넣지 않기!' },
  '露天風呂': { r: '로텐부로', m: '노천탕 (야외 온천)', n: '貸切風呂(카시키리부로) = 프라이빗 대절탕' },
  '浴衣': { r: '유카타', m: '유카타 (전통 면 가운/기모노)', n: '반드시 왼쪽 옷깃이 위로 올라오게(오른손이 안으로 들어가게) 입기!' },
  '懐石料理': { r: '카이세키 료리', m: '가이세키 코스 요리', n: '계절 제철 재료를 순서대로 내어주는 일본 정찬' },
  '病院': { r: '뵤인', m: '병원', n: '熱が あります(열이 있어요) · お腹が 痛いです(배가 아파요)' },
  '薬局': { r: '약쿄쿠', m: '약국 · 드러그스토어 조제실', n: '처방전(処方箋) 또는 증상 설명 후 일반의약품 구입' },
  '新幹線': { r: '신칸센', m: '신칸센 (일본 고속철도)', n: '창가 좌석은 窓側(まどがわ), 복도 쪽은 通路側(つうろがわ)' },
  '窓側': { r: '마도가와', m: '창가 좌석', n: '후지산 뷰를 보려면 도쿄→교토 하행 E석(2인석 창가) 추천!' },
  'レンタカー': { r: '렌타카', m: '렌터카', n: '일본 운전 시 한국 면허증 + 국제운전면허증(IDP) + 여권 실물 3종 필수!' },
  '満タン': { r: '만탄', m: '가득 주유 (풀 탱크)', n: '렌터카 반납 전 満タンで お願いします (가득 채워주세요)' },
};

/**
 * Extracts clickable study terms & Korean meanings from an active Study Pack.
 */
export function buildPackGlossaryIndex(pack) {
  const entries = [];
  const seen = new Set();

  const addEntry = (jpExpr, meaning, reading = '', note = '') => {
    const cleanExpr = String(jpExpr || '').trim();
    const cleanMeaning = String(meaning || '').trim();
    if (!cleanExpr || !cleanMeaning) return;
    if (!/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(cleanExpr)) return;
    const k = normKey(cleanExpr);
    if (!k || seen.has(k)) return;
    seen.add(k);
    entries.push({ key: k, jp: cleanExpr, reading, meaning: cleanMeaning, note });
  };

  const concepts = Array.isArray(pack?.concepts) ? pack.concepts : [];
  for (const c of concepts) {
    if (!c || typeof c !== 'object') continue;
    const examples = Array.isArray(c.examples) ? c.examples : [];
    for (const ex of examples) {
      if (ex && typeof ex === 'object') {
        addEntry(ex.expr, ex.meaning, '', c.title || '');
      }
    }
    if (c.title) {
      const m = String(c.title).match(/([~\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]+)\s*\(([^)]{2,36})\)/);
      if (m) {
        addEntry(m[1], m[2], '', c.tldr || c.summary?.slice(0, 48) || '');
      }
    }
    if (Array.isArray(c.keywords)) {
      for (const kw of c.keywords) {
        const km = String(kw || '').match(/([~\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー]+)\s*\(([^)]+)\)/);
        if (km) addEntry(km[1], km[2], '', c.tldr || '');
      }
    }
  }

  // Longer phrases first for substring matching
  entries.sort((a, b) => b.key.length - a.key.length);
  return entries;
}

/**
 * Looks up a Japanese/한본어 phrase in JP_GLOSSARY and packGlossaryIndex.
 */
export function lookupJapaneseTerm(jpRaw, koHint = '', packIndex = null) {
  const jp = String(jpRaw || '').trim();
  const ko = String(koHint || '').trim();
  const key = normKey(jp);

  // 1. Direct exact glossary match
  if (JP_GLOSSARY[key]) {
    const g = JP_GLOSSARY[key];
    return { jp, reading: g.r || jp, meaning: g.m, note: g.n || '' };
  }

  // 2. Pack example/concept exact or substring match
  if (Array.isArray(packIndex)) {
    const exactPack = packIndex.find((e) => e.key === key || (key.length >= 2 && e.key.includes(key) && e.key.length <= key.length + 10));
    if (exactPack) {
      return {
        jp,
        reading: exactPack.reading || (ko && !/[\u3040-\u30FF]/.test(ko) ? `${ko} · ${jp}` : jp),
        meaning: exactPack.meaning,
        note: exactPack.note || '현재 팩 예문에서 가져온 뜻이에요',
      };
    }
  }

  // 3. Longest glossary entry contained in key (for compound phrases like "雨に降られた")
  if (key.length >= 2) {
    const glossaryKeys = Object.keys(JP_GLOSSARY).sort((a, b) => b.length - a.length);
    for (const gk of glossaryKeys) {
      if (gk.length >= 2 && (key.includes(gk) || gk.includes(key))) {
        const g = JP_GLOSSARY[gk];
        return {
          jp,
          reading: g.r || jp,
          meaning: g.m,
          note: g.n || `핵심 표현「${gk}」연관 뜻`,
        };
      }
    }
  }

  // 4. Smart fallback from 한본어 reading + Korean hint
  const fallbackMeaning = ko
    ? `「${ko}」의 일본어 원문 표현`
    : '원어민 발음을 들으며 문맥으로 익히는 핵심 일본어 표현';
  return {
    jp,
    reading: ko ? `${ko} (${jp})` : jp,
    meaning: fallbackMeaning,
    note: '🔊 아래 버튼으로 원어민 발음을 천천히 들어보세요',
  };
}

/**
 * Renders text with Duolingo-style tappable 한본어/Japanese tokens.
 */
export function renderTappableJapaneseHtml(rawText, packIndex = null, opts = {}) {
  const raw = String(rawText ?? '');
  if (!raw) return '';

  const hasAnyKana = /[\u3040-\u309F\u30A0-\u30FF]/.test(raw);
  const forceJapanese = Boolean(opts.isJapanese);
  if (!hasAnyKana && !forceJapanese) {
    return esc(raw);
  }

  // Tokenize in order: parenthesized 한본어 pairs first, then remaining JP segments
  const PAIR_RE = /([가-힣A-Za-z0-9~]+(?:\s+[가-힣A-Za-z0-9~]+)?)\(([ぁ-んァ-ヶー一-龯々～〜・\s]+)\)/g;
  const JP_RUN_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー〜・]+(?:[\s、。！？]+[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー〜・]+)*/g;

  const makeTokenBtn = (displayHtml, jpVal, koVal = '') => {
    const cleanJp = String(jpVal || '').trim();
    const cleanKo = String(koVal || '').trim();
    return `<button type="button" class="jp-inline jp-tap-token" data-jp="${esc(cleanJp)}" data-ko="${esc(cleanKo)}" aria-label="${esc(cleanJp)} 뜻 보기">${displayHtml}</button>`;
  };

  const renderStandaloneRuns = (plainSegment) => {
    if (!plainSegment) return '';
    let out = '';
    let last = 0;
    JP_RUN_RE.lastIndex = 0;
    let m;
    while ((m = JP_RUN_RE.exec(plainSegment)) !== null) {
      if (m.index > last) {
        out += esc(plainSegment.slice(last, m.index));
      }
      const chunk = m[0];
      const hasKana = /[\u3040-\u309F\u30A0-\u30FF]/.test(chunk);
      const nk = normKey(chunk);
      const inGlossary = Boolean(JP_GLOSSARY[nk]);
      const inPack = Array.isArray(packIndex) && packIndex.some((e) => e.key === nk);
      if (nk && (hasKana || inGlossary || inPack)) {
        out += makeTokenBtn(esc(chunk), chunk, '');
      } else {
        out += esc(chunk);
      }
      last = m.index + chunk.length;
    }
    if (last < plainSegment.length) {
      out += esc(plainSegment.slice(last));
    }
    return out;
  };

  let html = '';
  let cursor = 0;
  PAIR_RE.lastIndex = 0;
  let pair;
  while ((pair = PAIR_RE.exec(raw)) !== null) {
    if (pair.index > cursor) {
      html += renderStandaloneRuns(raw.slice(cursor, pair.index));
    }
    const koWord = pair[1].trim();
    const jpWord = pair[2].trim();
    const nk = normKey(jpWord);
    const hasKana = /[\u3040-\u309F\u30A0-\u30FF]/.test(jpWord);
    const inGlossary = Boolean(JP_GLOSSARY[nk]);
    const inPack = Array.isArray(packIndex) && packIndex.some((e) => e.key === nk);

    if (nk && (hasKana || inGlossary || inPack || forceJapanese)) {
      const inner = `<span class="jp-tap-ko">${esc(koWord)}</span><span class="jp-tap-paren">(${esc(jpWord)})</span>`;
      html += makeTokenBtn(inner, jpWord, koWord);
    } else {
      html += esc(pair[0]);
    }
    cursor = pair.index + pair[0].length;
  }
  if (cursor < raw.length) {
    html += renderStandaloneRuns(raw.slice(cursor));
  }
  return html;
}

// Singleton active popover tracker
let activePopoverEl = null;
let activeTriggerEl = null;

export function closeJapanesePopover() {
  if (activePopoverEl) {
    activePopoverEl.remove();
    activePopoverEl = null;
  }
  if (activeTriggerEl) {
    activeTriggerEl.classList.remove('is-open');
    activeTriggerEl = null;
  }
}

function positionPopover(pop, triggerRect) {
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  const rect = pop.getBoundingClientRect();
  const pw = rect.width || 270;
  const ph = rect.height || 130;

  let left = triggerRect.left + triggerRect.width / 2 - pw / 2;
  left = Math.max(12, Math.min(vw - pw - 12, left));

  let top = triggerRect.top - ph - 10;
  let placement = 'above';
  if (top < 12) {
    top = Math.min(vh - ph - 12, triggerRect.bottom + 10);
    placement = 'below';
  }

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
  pop.dataset.placement = placement;
}

export function openJapanesePopover(triggerEl, packIndex = null) {
  if (!triggerEl) return;
  if (activeTriggerEl === triggerEl && activePopoverEl) {
    closeJapanesePopover();
    return;
  }
  closeJapanesePopover();

  const jp = triggerEl.dataset.jp || triggerEl.textContent || '';
  const ko = triggerEl.dataset.ko || '';
  const entry = lookupJapaneseTerm(jp, ko, packIndex);

  const isAdult = document.documentElement.getAttribute('data-theme') === 'adult';
  const pop = document.createElement('div');
  pop.className = `jp-duo-popover ${isAdult ? 'is-adult' : ''}`;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', `${entry.jp} 단어 뜻`);
  pop.innerHTML = `
    <div class="jp-duo-head">
      <div class="jp-duo-word-wrap">
        <strong class="jp-duo-jp">${esc(entry.jp)}</strong>
        ${entry.reading && entry.reading !== entry.jp ? `<span class="jp-duo-reading">${esc(entry.reading)}</span>` : ''}
      </div>
      <button type="button" class="jp-duo-close" aria-label="닫기">×</button>
    </div>
    <div class="jp-duo-meaning">${esc(entry.meaning)}</div>
    ${entry.note ? `<div class="jp-duo-note">${esc(entry.note)}</div>` : ''}
    <div class="jp-duo-actions">
      <button type="button" class="jp-duo-tts" data-rate="0.92">🔊 발음 듣기</button>
      <button type="button" class="jp-duo-tts is-slow" data-rate="0.7">0.7× 천천히</button>
    </div>
  `;

  document.body.appendChild(pop);
  activePopoverEl = pop;
  activeTriggerEl = triggerEl;
  triggerEl.classList.add('is-open');

  positionPopover(pop, triggerEl.getBoundingClientRect());

  pop.addEventListener('click', (e) => {
    e.stopPropagation();
  });
  pop.querySelector('.jp-duo-close')?.addEventListener('click', () => {
    closeJapanesePopover();
  });
  pop.querySelectorAll('.jp-duo-tts').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rate = Number.parseFloat(btn.dataset.rate || '0.92') || 0.92;
      audio.speakJapanese(entry.jp, rate);
    });
  });

  // Auto-play mild pronunciation feedback? Let user press speaker or speak subtly? Keep instant click clean; play light sfx.
  audio.playSfx?.('click');
}

/**
 * Attaches delegated click handling for `.jp-tap-token` buttons inside `rootEl`.
 * Returns a cleanup function removing all document/root listeners.
 */
export function attachJapanesePopover(rootEl, { getPack } = {}) {
  if (!rootEl || typeof document === 'undefined') return () => {};

  const onRootClick = (e) => {
    const tokenBtn = e.target?.closest?.('.jp-tap-token');
    if (!tokenBtn || !rootEl.contains(tokenBtn)) return;
    e.preventDefault();
    e.stopPropagation();
    const pack = typeof getPack === 'function' ? getPack() : null;
    const idx = pack ? buildPackGlossaryIndex(pack) : null;
    openJapanesePopover(tokenBtn, idx);
  };

  const onDocClick = (e) => {
    if (!activePopoverEl) return;
    if (activePopoverEl.contains(e.target) || e.target?.closest?.('.jp-tap-token')) return;
    closeJapanesePopover();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && activePopoverEl) {
      closeJapanesePopover();
    }
  };

  rootEl.addEventListener('click', onRootClick);
  document.addEventListener('click', onDocClick);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    closeJapanesePopover();
    rootEl.removeEventListener('click', onRootClick);
    document.removeEventListener('click', onDocClick);
    window.removeEventListener('keydown', onKeyDown);
  };
}
