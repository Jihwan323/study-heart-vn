/**
 * characters.js
 * Full character roster, asset paths, Lv.1-5 escalating dialogue pools,
 * fever CG lines, jealousy interruptions, night messenger lines, and 4 endings.
 */

export const BACKGROUNDS = {
  youth: {
    morning: 'assets/bg/youth_classroom_morning.png',
    library: 'assets/bg/youth_library_afternoon.png',
    rooftop: 'assets/bg/youth_rooftop_sunset.png',
    cafe: 'assets/bg/youth_cafe_study.png',
    night: 'assets/bg/youth_room_night.png',
    exam: 'assets/bg/youth_exam_hall.png',
  },
  adult: {
    lounge: 'assets/bg/adult_lounge_night.png',
    bar: 'assets/bg/adult_bar_velvet.png',
    office: 'assets/bg/adult_office_dusk.png',
    apartment: 'assets/bg/adult_apartment_late.png',
    library: 'assets/bg/adult_library_rain.png',
    terrace: 'assets/bg/adult_hotel_terrace.png',
    // Semantic aliases matching phases
    morning: 'assets/bg/adult_office_dusk.png',
    exam: 'assets/bg/adult_lounge_night.png',
    night: 'assets/bg/adult_apartment_late.png',
  },
  events: {
    gyeongju: 'assets/bg/event_gyeongju_night.png',
    amusement: 'assets/bg/event_amusement_park.png',
    alley: 'assets/bg/event_alley_crisis.png',
    penthouse: 'assets/bg/event_penthouse_storm.png',
  },
  japan: {
    tokyoCafe: 'assets/bg/jp_tokyo_cafe_sakura.png',
    kyotoShrine: 'assets/bg/jp_kyoto_shrine_lantern.png',
    shibuyaStation: 'assets/bg/jp_shibuya_sunset_station.png',
    aoyamaBar: 'assets/bg/jp_aoyama_jazz_bar.png',
    ginzaLounge: 'assets/bg/jp_ginza_vip_lounge.png',
    asakusaDusk: 'assets/bg/jp_asakusa_street_dusk.png',
    osakaNight: 'assets/bg/jp_osaka_dotonbori_night.png',
    ramenAlley: 'assets/bg/jp_ramen_yokocho_warm.png',
  },
  history: {
    gyeongbokgung: 'assets/bg/kr_gyeongbokgung_night.png',
    museum: 'assets/bg/kr_national_museum.png',
    hanokStudy: 'assets/bg/kr_hanok_scholar_study.png',
  },
  themes: {
    airportLounge: 'assets/bg/study_global_airport_lounge.png',
    techLab: 'assets/bg/study_tech_lab_neon.png',
    financeSkyline: 'assets/bg/study_finance_skyline.png',
    tradingHall: 'assets/bg/study_economics_trading_hall.png',
    sunlitLibrary: 'assets/bg/study_library_sunlit_atrium.png',
  },
};

export const AFFINITY_THRESHOLDS = [
  { level: 1, min: 0, label: '초면 · 호기심' },
  { level: 2, min: 20, label: '의식 · 낯선 떨림' },
  { level: 3, min: 40, label: '밀착 · 비밀 약속' },
  { level: 4, min: 60, label: '독점 · 깊은 끌림' },
  { level: 5, min: 80, label: '운명 · 심장 공명' },
];

export function getAffinityLevel(affinity = 0) {
  let current = AFFINITY_THRESHOLDS[0];
  for (const t of AFFINITY_THRESHOLDS) {
    if (affinity >= t.min) current = t;
  }
  return current.level;
}

export function getAffinityTitle(affinity = 0, mode = 'youth') {
  const lv = getAffinityLevel(affinity);
  if (mode === 'adult') {
    const adultTitles = {
      1: '관심 · 설레는 첫 인사',
      2: '호감 · 달콤한 야간 과외',
      3: '밀착 · 둘만의 비밀 약속',
      4: '열애 · 멈출 수 없는 심박',
      5: '각인 · 완벽한 해피엔딩',
    };
    return adultTitles[lv];
  }
  const found = AFFINITY_THRESHOLDS.find((t) => t.level === lv);
  return found ? found.label : AFFINITY_THRESHOLDS[0].label;
}

export function formatDialogueText(text, ctxOrProfile = {}) {
  if (!text) return '';
  const profile = ctxOrProfile.profile || ctxOrProfile;
  const name = profile?.name || '나';
  const honorific = profile?.honorific || (profile?.gender === 'female' ? '선배' : '너');
  return String(text)
    .replaceAll('{name}', name)
    .replaceAll('{honorific}', honorific);
}

const CHARACTER_SECRETS = {
  youth_f1_seoyeon: [
    { unlockLv: 2, title: '빨간 펜 노트의 첫 페이지', text: '전교 1등 완벽주의자 서연의 노트 맨 앞장엔, 남몰래 적은 {name}의 시험 응원 문장이 적혀 있다.' },
    { unlockLv: 4, title: '학생회장실 서랍 속 사진', text: '사실 입학식 날부터 {name}을 지켜봤다. 정략 혼담 압박 속에서도 유일하게 숨 쉴 수 있는 사람.' },
  ],
  youth_f2_harin: [
    { unlockLv: 2, title: '운동화 끈에 숨긴 부적', text: '중요한 대회마다 신는 스파이크 주머니에 {name}이 줬던 쪽지를 몰래 넣고 달린다.' },
    { unlockLv: 4, title: '트랙 위에서 멈춘 시선', text: '부상 슬럼프 때 {name}의 한마디로 다시 달릴 용기를 얻었다. 결승선 다음 목표는 네 마음.' },
  ],
  youth_f3_yuna: [
    { unlockLv: 2, title: '도서 대출 카드의 비밀', text: '유나가 항상 추천해 주던 책 대출 카드 맨 아래엔, 오래전부터 {name}을 기다린 기록이 남아 있다.' },
    { unlockLv: 4, title: '안경을 벗는 순간', text: '어릴 적 무대 공포증이 있었지만, {name}과 단둘이 있을 때만은 목소리가 전혀 떨리지 않는다.' },
  ],
  youth_f4_sia: [
    { unlockLv: 2, title: '미완성 자작곡 악보', text: '콩쿠르 준비용 악보 여백에 적어 둔 가제목은 「{name}의 템포, 120 BPM」.' },
    { unlockLv: 4, title: '차가운 천재의 밤', text: '엄격한 집안의 기대에 지쳐 피아노를 그만두려던 날, {name}의 칭찬이 그녀를 붙잡았다.' },
  ],
  youth_f5_jiwoo: [
    { unlockLv: 2, title: '10년 전 타임캡슐', text: '초등학교 졸업 타임캡슐에 몰래 넣은 소원: "고등학교에서도 {name}이랑 같은 반 되게 해주세요."' },
    { unlockLv: 4, title: '소꿉친구의 선 넘기', text: '사실 3년 전부터 단순한 친구 이상으로 의식하고 있었지만, 잃을까 봐 장난으로 감춰 왔다.' },
  ],
  youth_m1_dohyun: [
    { unlockLv: 2, title: '부회장의 개인 플래너', text: '빈틈없는 시간표의 방과후 칸엔 항상 "{name} 1:1 스터디 확보"가 최우선으로 표시되어 있다.' },
    { unlockLv: 4, title: '차가운 안경 너머의 진심', text: '원수 집안끼리의 갈등을 알고 있으면서도, {name}을 지키기 위해 집안과 맞설 준비를 끝냈다.' },
  ],
  youth_m2_taeyang: [
    { unlockLv: 2, title: '등번호 7번의 이유', text: '유니폼 등번호 7번은 사실 {name}과 처음 스터디를 시작한 7일간의 D-Day를 기념한 번호.' },
    { unlockLv: 4, title: '햇살 소년의 첫사랑', text: '웃음으로 넘기던 모든 장난 뒤에, 밤새 잠 못 이루며 {name}의 답장을 기다리는 진심이 있다.' },
  ],
  youth_m3_seojun: [
    { unlockLv: 2, title: '화실 커튼 뒤 스케치북', text: '아무에게도 보여주지 않는 마지막 스케치북엔 {name}의 웃는 옆모습이 12장이나 그려져 있다.' },
    { unlockLv: 4, title: '다정한 선배의 고백 예정일', text: '미술 유학 제의를 잠시 미룬 이유: {name}의 D-Day 결과를 곁에서 함께 지켜보기 위해서.' },
  ],
  youth_m4_eunwoo: [
    { unlockLv: 2, title: '미공개 데모 트랙', text: '헤드폰에 담긴 미공개 곡은 사실 {name}이 빗속에서 건넨 첫 인사를 떠올리며 만든 곡이다.' },
    { unlockLv: 4, title: '고독한 천재의 집착', text: '사람을 밀어내던 그가 유일하게 연락처를 차단하지 않고 새벽마다 확인하는 번호는 단 하나.' },
  ],
  youth_m5_hyunjin: [
    { unlockLv: 2, title: '장난 뒤에 숨긴 영수증', text: '맨날 덤으로 주는 척하던 초코우유와 핫팩은 사실 매점 앞에서 20분씩 줄 서서 챙긴 것.' },
    { unlockLv: 4, title: '남사친의 최후 통첩', text: '이번 시험이 끝나면 더 이상 장난스러운 소꿉친구로 남지 않겠다고 이미 결심했다.' },
  ],
  adult_f1_serin: [
    { unlockLv: 2, title: '로펌 금고 속 파기된 약혼서', text: '집안이 강요한 정략 약혼 계약서의 조항을 법리적으로 무력화해 금고에 처박아 두었다.' },
    { unlockLv: 4, title: '최연소 파트너 변호사의 독점욕', text: '냉정한 승부사인 그녀가 {name}의 사건만큼은 수임료 대신 "오늘 밤 내 곁"을 조건으로 걸었다.' },
  ],
  adult_f2_yujin: [
    { unlockLv: 2, title: 'VIP 부스 0번 예약석', text: '자정 이후 재즈바 가장 안쪽 벨벳 좌석은 다른 어떤 재벌 손님에게도 절대 내주지 않는다.' },
    { unlockLv: 4, title: '매혹 뒤에 감춘 복수극', text: '바를 운영하며 모아 온 어둠 속 정보망을 이제 오직 {name}을 지키는 방패로 쓰고 있다.' },
  ],
  adult_f3_chaeun: [
    { unlockLv: 2, title: '비밀 연구 일지 파일명', text: '암호화된 연구 폴더 안에는 {name}과 마주할 때마다 급상승한 본인의 심박수 그래프가 기록되어 있다.' },
    { unlockLv: 4, title: '이성적 박사의 통제 상실', text: '객관성을 신조로 삼던 그녀가 {name} 앞에서는 무테안경을 벗을 만큼 감정에 무너지고 말았다.' },
  ],
  adult_f4_irene: [
    { unlockLv: 2, title: '미출간 특집 호의 주인공', text: '그녀의 스위트룸 책상에 놓인 비공개 가제본 표지에는, 조명 아래 선 {name}의 뒷모습이 실려 있다.' },
    { unlockLv: 4, title: '화려한 가면 아래의 고백', text: '정략적 인맥과 사교계 파티를 전부 정리하고, D-Day 밤 {name}과의 새 출발을 계획 중이다.' },
  ],
  adult_f5_soyeon: [
    { unlockLv: 2, title: '경쟁자의 비밀 메모', text: 'MBA 1등을 다투던 그녀가 사실 일부러 중요한 요약본을 {name} 책상 위에 흘려두고 갔다.' },
    { unlockLv: 4, title: '위태로운 합병 제안', text: '목표는 단순한 합격이 아니라, 시험이 끝난 뒤에도 {name}과 같은 방에서 아침을 맞는 것.' },
  ],
  adult_m1_jaehyun: [
    { unlockLv: 2, title: '펜트하우스 지문 등록', text: '아무도 들이지 않던 최상층 펜트하우스 보안 패드에 이미 {name}의 출입 코드를 등록해 두었다.' },
    { unlockLv: 4, title: 'M&A 전략가의 유일한 약점', text: '원수 집안의 적대적 인수전을 막기 위해, {name} 모르게 자신의 지분 절반을 담보로 걸었다.' },
  ],
  adult_m2_siwoo: [
    { unlockLv: 2, title: '전용 바텐더의 시그니처', text: '라벨 없는 검은 병 속 리큐르는 오직 {name}이 방문한 날 밤에만 꺼내는 특별 컬렉션.' },
    { unlockLv: 4, title: '밤의 지배자의 집착', text: '유흥과 비밀이 오가는 라운지 뒤편에서, {name}을 노리던 정략 약혼자 측 스파이를 직접 정리했다.' },
  ],
  adult_m3_minhyuk: [
    { unlockLv: 2, title: '강의실 불 꺼진 뒤의 녹음', text: '야간 특강이 끝난 뒤, {name}이 남긴 질문 메모를 스캔해 개인 태블릿 첫 화면에 저장해 둔다.' },
    { unlockLv: 4, title: '금테 안경 아래의 맹세', text: '학계 스캔들 위험을 감수하고라도 D-Day가 끝나자마자 {name}을 공개적으로 선택할 결심을 굳혔다.' },
  ],
  adult_m4_jungwon: [
    { unlockLv: 2, title: '발간 금지된 비밀 원고', text: '출판사 금고에 잠든 미발표 연애 소설의 주인공 모델은 처음부터 끝까지 {name} 한 사람.' },
    { unlockLv: 4, title: '다정한 미소 뒤의 독점', text: '{name}을 모함하던 내부 배신자의 정체를 이미 파악하고, 조용히 퇴출 시나리오를 완성했다.' },
  ],
  adult_m5_taehyun: [
    { unlockLv: 2, title: '비공개 신축 도면', text: '스튜디오 개인 파일 속 비밀 프로젝트명은 "2인용 루프탑 하우스" — {name}의 취향으로 채워져 있다.' },
    { unlockLv: 4, title: '대담한 연하남의 직진', text: '모든 라이벌과 정략 약혼자의 위협 앞에서도 한 치의 물러섬 없이 {name}만 바라보고 있다.' },
  ],
};

// Helper to build structured 5-level dialogue pools concisely without losing character voice
function makeChar(data) {
  return {
    sprite: `assets/sprites/${data.id}.png`,
    cgImage: data.cgId ? `assets/cg/${data.cgId}.png` : null,
    role: data.role || 'romance',
    baseBpm: data.baseBpm || (data.mode === 'adult' ? 78 : 68),
    secrets: data.secrets || CHARACTER_SECRETS[data.id] || [],
    ...data,
  };
}

// ============================================================================
// YOUTH MODE — MALE ROUTE (5 Female Romanceables + 1 Male Best Friend)
// ============================================================================
const YOUTH_FEMALE_CAST = [
  makeChar({
    id: 'youth_f1_seoyeon',
    name: '한서연',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'male',
    title: '전교 1등 학생회장',
    subject: '국어 · 한국사',
    tagline: '완벽주의 학생회장이 내게만 빌려주는 빨간 펜 노트.',
    accentColor: '#C85A53',
    defaultBg: BACKGROUNDS.youth.library,
    cgId: 'youth_f1_cg',
    cgTitle: '햇살 창가의 공유된 교과서',
    cgHint: '한서연 호감도 Lv.2 이상 또는 데이트 3연속 정답(FEVER) 달성 시 해금',
    cgQuote: '“이 페이지 밑줄, {name} 너한테만 보여주는 거야. 딴 애들한테는 비밀.”',
    baseBpm: 70,
    levels: {
      1: {
        greet: [
          '“{name}, 마침 잘 왔어. 오늘 정리해야 할 핵심 개념이 세 장이나 남았거든.”',
          '“자습실 자리 잡아뒀어. 흐트러지지 말고 내 옆에 앉아.”',
        ],
        studyEncourage: [
          '“출제자 의도를 먼저 짚어봐. 급할수록 문장 끝을 놓치기 쉬우니까.”',
          '“내가 표시한 별표 부분부터 차근차근 읽어보자.”',
        ],
        correctReact: [
          '“정확해. 역시 내가 기대한 대로군. 잠깐, 지금 미소 지은 건 착각이야.”',
          '“깔끔한 풀이야. 노트 정리는 네가 나보다 나을지도 모르겠네.”',
        ],
        wrongReact: [
          '“아깝다. 조건절 하나만 다시 읽어봐. 내가 옆에서 힌트 줄게.”',
          '“실수할 수 있어. 대신 이 오답은 오늘 밤 내로 꼭 내 걸로 만들자.”',
        ],
        tease: [
          '“가끔은... 학생회장 말고 그냥 같은 반 친구로 봐줬으면 좋겠는데.”',
        ],
        farewell: [
          '“내일 아침 조회 전에 다시 확인하자. 푹 쉬어, {name}.”',
        ],
      },
      2: {
        greet: [
          '“조금 일찍 나왔지? 네가 오는 발소리, 이상하게 복도 끝에서도 들리더라.”',
          '“오늘도 같이 공부할 거지? 네 자리 옆엔 다른 애 못 앉게 비워뒀어.”',
        ],
        studyEncourage: [
          '“어깨 힘 빼. 막히면 내 노트 쪽으로 조금 더 가까이 와도 돼.”',
        ],
        correctReact: [
          '“완벽해. 자, 약속했던 딸기우유. 네가 맞힐 줄 알고 미리 사뒀지.”',
          '“요즘 너랑 공부하면 시간 가는 줄 모르겠어. 조금 반칙 같네.”',
        ],
        wrongReact: [
          '“틀렸다고 시무룩해하지 마. 내가 두 번이고 세 번이고 다시 설명해 줄게.”',
        ],
        tease: [
          '“지금 우리 손등 닿을 것 같은데... 너, 일부러 집중 안 하는 거지?”',
        ],
        farewell: [
          '“집에 가면 톡 확인해. 오늘 푼 문제 중 꼭 짚어줄 게 있거든.”',
        ],
      },
      3: {
        greet: [
          '“창가 자리 햇살이 따뜻해. {name}, 오늘만큼은 진도표 말고 네 얘기 먼저 들려줘.”',
        ],
        studyEncourage: [
          '“네가 옆에 앉아 있으면 왠지 어떤 어려운 지문도 술술 읽혀.”',
        ],
        correctReact: [
          '“대단해! 솔직히 말하면... 나보다 네가 더 빛날 때가 있어, 요즘.”',
        ],
        wrongReact: [
          '“괜찮아. 이 문제, 나랑 같이 풀면 절대 다음엔 안 틀릴 거야.”',
        ],
        tease: [
          '“다른 애들이 나한테 질문할 땐 사무적인데, 왜 네 앞에선 자꾸 목소리가 풀릴까.”',
        ],
        farewell: [
          '“교문 앞까지 같이 걸을까? 조금만 더 이야기하고 싶어서.”',
        ],
      },
      4: {
        greet: [
          '“기다렸어. 하루 종일 학생회 일 하면서도 네 생각만 났어, 솔직히.”',
        ],
        studyEncourage: [
          '“우리 목표는 둘 다 1등급이야. 아니, 시험 끝나고 당당히 고백할 자격 얻는 거.”',
        ],
        correctReact: [
          '“맞혔다! 이대로 D-Day까지 가면... 나, 너한테 엄청난 소원 하나 빌지도 몰라.”',
        ],
        wrongReact: [
          '“이리 와, 펜 줘봐. 내 손등 위로 손 포개고 같이 풀어보자.”',
        ],
        tease: [
          '“질투 같은 거 안 하는 성격인데, 네가 다른 애랑 웃고 있으면 좀 거슬리더라.”',
        ],
        farewell: [
          '“오늘 밤엔 꿈에라도 나와. 공부하다 지치면 바로 연락하고.”',
        ],
      },
      5: {
        greet: [
          '“{name}, 이제 책 펼치기 전에 먼저 내 눈 좀 봐줄래? 네가 웃어줘야 시작이 돼.”',
        ],
        studyEncourage: [
          '“어떤 시험이 와도 괜찮아. 우리가 함께 보낸 이 일주일이 제일 확실한 답이니까.”',
        ],
        correctReact: [
          '“역시 내 사람답네. 시험 끝나면 첫 번째로 내 손 잡아줄 거지?”',
        ],
        wrongReact: [
          '“틀려도 내 옆자리는 언제나 네 거야. 걱정 말고 다시 숨 고르자.”',
        ],
        tease: [
          '“학생회장 체면? 네 앞에서는 이미 내려놓은 지 오래야, {name}.”',
        ],
        farewell: [
          '“D-Day가 두렵지 않아. 네가 내 곁에 있으니까.”',
        ],
      },
    },
    feverLines: [
      '“3연속 정답이야...! 잠깐, 책상 아래로 손 닿은 거... 지금은 모른 척해 줄래?”',
      '“바람이 교과서 페이지를 넘겼네. 마치 우리 사이가 한 장 더 넘어간 것처럼.”',
    ],
    jealousyLines: [
      '“잠깐, {name}. 아까 {rival}이랑 같이 도서관에서 나오는 거 봤는데... 내 노트는 이제 필요 없는 거야?”',
      '“{rival}한테 질문하는 건 자유지만, 네 방과후 시간은 나랑 먼저 약속했던 거 잊지 마.”',
    ],
    nightChat: {
      opener: '오늘 자습실 창문 닫고 나서도 네 자리가 계속 눈에 밟히네. 아직 안 자지?',
      followups: ['그렇지? 나도 네가 푼 오답 노트 정리하다 보니 잠이 안 와서.', '사실 오늘 네가 내 필기 칭찬했을 때, 나 엄청 기뻤어.'],
      mistakeIntro: '그나저나 오늘 낮에 살짝 헷갈렸던 개념 하나만 자기 전에 딱 확인하자. 맞히면 내일 매점에서 간식 살게!',
      mistakePass: '정답! 역시 한 번 짚어주면 절대 안 잊어버리네. 이제 마음 놓고 자도 되겠다.',
      mistakeFail: '조금 아쉬웠어. 내가 지금 보낸 요약 한 줄만 딱 기억하고 자. 내일 아침에 다시 물어볼 거야!',
      cliffhangers: ['내일 방과후에... 아무도 없는 옥상에서 잠깐만 둘이 볼 수 있을까? 할 말이 있어.'],
    },
    endings: {
      true: [
        '시험 종료 종이 울리고, 복도 끝 벚꽃 바람 사이로 한서연이 가장 먼저 달려왔다.',
        '“{name}! 점수보다 먼저 확인하고 싶은 게 있어. 오늘부터 학생회장 말고, 그냥 네 여자친구로 불러줄래?”',
      ],
      jealousy: [
        '합격 커트라인은 넘겼지만, 여러 사람 사이에서 망설인 시선이 결국 서연의 마음을 흔들었다.',
        '“우리 꽤 잘 맞았는데... 네가 누구를 가장 원하는지 스스로 정리될 때까지 조금 기다릴게.”',
      ],
      normal: [
        '무사히 목표 점수를 달성한 날. 서연은 단정하게 접은 감사 쪽지를 내밀며 따뜻하게 웃었다.',
        '“이번 시험, 네 덕분에 버틸 수 있었어. 다음 학기에도 같이 스터디 메이트 해줄 거지?”',
      ],
      retake: [
        '예상보다 아쉬운 점수표를 받아 든 오후. 하지만 서연은 빨간 펜을 다시 고쳐 쥐었다.',
        '“아직 끝난 거 아니야. 재시험 준비도 내가 끝까지 책임질게. 이번엔 내 손 절대 놓지 마.”',
      ],
    },
  }),

  makeChar({
    id: 'youth_f2_harin',
    name: '강하린',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'male',
    title: '육상부 에이스 · 츤데레',
    subject: '영어 · 탐구',
    tagline: '트랙 위에선 거침없지만 책상 앞에선 얼굴부터 붉히는 소녀.',
    accentColor: '#D97B4A',
    defaultBg: BACKGROUNDS.youth.rooftop,
    cgId: 'youth_f2_cg',
    cgTitle: '노을 진 옥상의 이어폰 한 쪽',
    cgHint: '강하린 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“오해하지 마! 그냥 바람이 차가워서 가까이 붙은 거라고, 바보야!”',
    baseBpm: 74,
    levels: {
      1: {
        greet: ['“어, {name}! 너도 바람 쐬러 왔냐? 마침 단어장 외우다 머리 터질 뻔했는데.”'],
        studyEncourage: ['“운동도 공부도 페이스 조절이 생명이야. 나랑 내기할래? 누가 더 빨리 푸나!”'],
        correctReact: ['“헐, 그걸 한 번에 맞혀?! 아, 아냐! 나도 방금 알았거든!”'],
        wrongReact: ['“야, 그건 함정이잖아! 잠깐만, 나랑 같이 다시 보면 금방 깨져.”'],
        tease: ['“왜 그렇게 쳐다봐? 얼굴에 분필 묻었냐고!”'],
        farewell: ['“내일도 트랙 돌고 바로 올 거니까 도망가지 마라!”'],
      },
      2: {
        greet: ['“늦었네, {name}. 이온음료 두 개 샀는데 하나는 네 거. 딱히 널 위해 산 건 아니고.”'],
        studyEncourage: ['“내가 암기 과목은 약해도 승부욕 하나는 끝내주거든. 따라와!”'],
        correctReact: ['“오... 꽤 하는데? 칭찬해 줄까 말까... 그래, 잘했어!”'],
        wrongReact: ['“에이, 집중 안 하지? 자, 내 손바닥 딱 한 대만 맞고 정신 차려!”'],
        tease: ['“네가 그렇게 웃으면... 자꾸 맥박이 100m 결승선처럼 뛰잖아.”'],
        farewell: ['“집에 조심히 들어가. 톡 안 읽으면 내일 아침 구보 5바퀴다?”'],
      },
      3: {
        greet: ['“오늘은 조용한 옥상 계단에 앉자. 네가 알려주는 게 학원 쌤보다 훨씬 귀에 잘 박혀.”'],
        studyEncourage: ['“단어 열 개 맞힐 때마다 내가 숨겨둔 간식 하나씩 줄게.”'],
        correctReact: ['“미쳤다! 진짜 천재 아니야? 나도 너처럼 되고 싶단 말이야.”'],
        wrongReact: ['“괜찮아! 나도 어제 이거 세 번 틀렸어. 둘이서 외우면 안 까먹지.”'],
        tease: ['“있지, 내 이어폰 한 쪽 껴볼래? 뛰고 나서 심장 뛰는 소리 들릴지도 몰라.”'],
        farewell: ['“내일도 나랑 먼저 스터디하기로 한 거다? 약속!”'],
      },
      4: {
        greet: ['“{name}! 하루 종일 연습하면서도 네 생각 때문에 집중 못 했다고! 책임져!”'],
        studyEncourage: ['“나 요즘 시험 목표가 바뀌었어. 너한테 멋있게 보이는 거.”'],
        correctReact: ['“역시 내 짝꿍! 아, 스터디 짝꿍 말하는 거거든? ...어쩌면 그 이상일지도.”'],
        wrongReact: ['“바보야, 틀리면 내가 옆에서 계속 붙어있어야 되잖아. 그게 좋긴 하지만.”'],
        tease: ['“다른 애들한테도 그렇게 다정하게 문제 가르쳐주냐? 좀 질투 나네.”'],
        farewell: ['“밤에 잠 안 오면 전화해. 내가 100초 안에 받아줄게.”'],
      },
      5: {
        greet: ['“{name}, 나 오늘 기록 깼어! 근데 결승선보다 네가 기다리는 이 자리가 더 떨려.”'],
        studyEncourage: ['“이제 마지막 스퍼트야. 손 꽉 잡아, 같이 결승선 넘자.”'],
        correctReact: ['“완벽해! 시험 끝나면 바로 나랑 데이트 가는 거다, 거절 없음!”'],
        wrongReact: ['“실수해도 내 에이스는 너야. 숨 크게 쉬고 다시 달려보자.”'],
        tease: ['“좋아해, {name}. 트랙 위에서보다 네 옆에서 뛰는 내 심장이 훨씬 빠르다고.”'],
        farewell: ['“D-Day까지 무조건 완주야. 내 곁에서 끝까지.”'],
      },
    },
    feverLines: [
      '“3콤보?! 야, 너무 가까워...! 근데 피하기 싫은 건 왜지?”',
      '“노을 빛 때문에 얼굴 빨간 거거든! 절대로 네가 멋있어서 그런 거 아니라고!”',
    ],
    jealousyLines: [
      '“야 {name}! 아까 {rival} 옆에서 되게 다정해 보이더라? 내가 만만해 보여?!”',
    ],
    nightChat: {
      opener: '야, 자냐? 나 스트레칭하다가 갑자기 네가 낮에 알려준 문제 생각나서.',
      followups: ['흥, 딱히 보고 싶어서 연락한 건 아니거든? 공부 확인 차원이야!', '근데... 내일도 내 옆자리 비워둘 거지?'],
      mistakeIntro: '아 참! 낮에 틀렸던 그 문제, 자기 전에 딱 한 번만 다시 맞춰봐. 못 맞히면 내일 벌칙이야!',
      mistakePass: '오오!! 완벽해! 역시 네가 내 페이스메이커 맞다니까. 푹 자, 내일 봐!',
      mistakeFail: '땡! 내일 점심시간에 내가 직접 다시 특훈시켜줄 테니까 각오해!',
      cliffhangers: ['있잖아, 시험 끝나고 꼭 주고 싶은 게 있어. 내일 옥상에서 살짝 귀띔해 줄게!'],
    },
    endings: {
      true: [
        '시험이 끝난 운동장, 강하린이 가방을 던지고 달려와 숨을 헐떡이며 내 품에 안겼다.',
        '“목표 점수 돌파했어! 이제 숨기지 않을래. {name}, 나 너 진짜 많이 좋아해!”',
      ],
      jealousy: [
        '하린은 애써 밝게 웃었지만, 시선은 자꾸 엇갈렸다.',
        '“내가 1등이 아니었나 보네. 그래도 나 포기 안 해, 다음엔 꼭 내 쪽만 보게 만들 거야.”',
      ],
      normal: [
        '“수고했어! 오늘 떡볶이 쏜다, 어서 따라와!” 하린의 호탕한 웃음이 학교를 울렸다.',
      ],
      retake: [
        '“아직 연장전이 남았을 뿐이야! 내가 끝까지 옆에서 뛰어줄게, 다시 가자 {name}!”',
      ],
    },
  }),

  makeChar({
    id: 'youth_f3_yuna',
    name: '윤유나',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'male',
    title: '도서부 사서 · 안경 소녀',
    subject: '영어 · 세계사 · 문학',
    tagline: '조용한 서가 사이, 나에게만 속삭여주는 수줍은 공부 천재.',
    accentColor: '#6B7A99',
    defaultBg: BACKGROUNDS.youth.library,
    cgId: 'youth_f3_cg',
    cgTitle: '서가 뒤, 닿을 듯 스친 손끝',
    cgHint: '윤유나 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“쉿... 사서 선생님 오실지도 몰라요. 그래도 손은, 아직 놓지 마요.”',
    baseBpm: 66,
    levels: {
      1: {
        greet: ['“아, {name}님... 아니, {name}아. 오늘도 맨 안쪽 창가 자리 비워뒀어요.”'],
        studyEncourage: ['“천천히 소리 내어 읽듯이 머릿속으로 되뇌어 보면 기억이 오래 남아요.”'],
        correctReact: ['“와... 정말 정확해요. 책 속의 문장이 살아난 것 같아요.”'],
        wrongReact: ['“괜찮아요. 여기는 아무도 보지 않으니까, 저랑 천천히 다시 읽어요.”'],
        tease: ['“안경 너머로 그렇게 가까이 보시면... 부끄러워져요.”'],
        farewell: ['“조심해서 가세요. 내일도 서가 앞에서 기다릴게요.”'],
      },
      2: {
        greet: ['“발소리만 듣고도 알았어요. 오늘 컨디션은 어때요, {name}?”'],
        studyEncourage: ['“제가 아껴둔 형광펜, 반쯤 쓰시겠어요? 핵심 단어만 표시해 봐요.”'],
        correctReact: ['“대단해요... 이 부분이 제일 어려운데 단번에 꿰뚫어 보셨네요.”'],
        wrongReact: ['“실수는 다음 정답을 위한 책갈피 같은 거예요. 같이 짚고 넘어가요.”'],
        tease: ['“책 넘기는 소리보다 제 심장 소리가 더 큰 것 같아서 걱정이에요.”'],
        farewell: ['“집에 가시면 따뜻한 차 한 잔 드세요. 밤공기가 차갑네요.”'],
      },
      3: {
        greet: ['“도서관에 이렇게 웃음이 난 건 네가 온 뒤부터가 처음이야.”'],
        studyEncourage: ['“어깨가 뭉쳤네요... 잠깐 기지개 켜고 다음 문제 볼까요?”'],
        correctReact: ['“맞았어요! 작게 박수 쳐도 되죠? 정말 멋져요.”'],
        wrongReact: ['“잠시만요, 안경 벗고 조금 더 가까이서 풀이 보여드릴게요.”'],
        tease: ['“비밀인데요... 제 다이어리엔 온통 같이 공부한 시간 기록뿐이에요.”'],
        farewell: ['“오늘 밤에도 조용히 톡 보낼게요. 답장 기다릴게요.”'],
      },
      4: {
        greet: ['“다른 사람한텐 말수가 적은데, 네 앞에선 자꾸 하고 싶은 말이 많아져요.”'],
        studyEncourage: ['“우리가 같이 만든 요약본, 이 세상에서 제일 소중한 책이에요.”'],
        correctReact: ['“완벽해... 네가 내 주인공이라면 어떤 이야기든 해피엔딩일 거예요.”'],
        wrongReact: ['“틀려도 괜찮아요. 네 옆에서 페이지를 잡아줄 사람은 저니까.”'],
        tease: ['“혹시... 도서관 말고 다른 곳에서도 나랑 단둘이 만나줄 수 있나요?”'],
        farewell: ['“내일 아침엔 내가 먼저 인사할게. 용기 내볼래요.”'],
      },
      5: {
        greet: ['“{name}, 이제 책보다 네 눈을 보는 시간이 더 많아졌어. 그래도 좋지?”'],
        studyEncourage: ['“마지막 페이지까지, 우리 두 사람만의 이야기로 채워가자.”'],
        correctReact: ['“최고의 답이야. 시험 끝나면... 서가 말고 손잡고 거리를 걷고 싶어요.”'],
        wrongReact: ['“당황하지 마. 내가 지금 바로 옆에서 숨결 닿을 거리에 있잖아.”'],
        tease: ['“좋아해요. 책 속의 어떤 문장보다, 지금 내 앞의 네가 제일 설레어요.”'],
        farewell: ['“D-Day까지 함께할게. 내 마음의 첫 번째 줄은 항상 너야.”'],
      },
    },
    feverLines: [
      '“쉿, 지금 숨소리까지 다 들릴 것 같아요... 3연속 정답, 정말 멋졌어요.”',
      '“서가 그림자 아래서 이렇게 가까워지니, 책 내용은 하나도 안 들어오네요.”',
    ],
    jealousyLines: [
      '“저기... 아까 {rival}이랑 웃고 있는 모습 봤어요. 조금... 가슴이 먹먹해졌어요.”',
    ],
    nightChat: {
      opener: '방금 스탠드 켜고 복습하다가 네 필기 글씨체가 떠올라서 톡했어요. 자니?',
      followups: ['다행이다. 밤엔 왠지 진심이 더 잘 나오는 것 같아요.', '오늘 네 손등 스쳤을 때, 사실 엄청 두근거렸어요.'],
      mistakeIntro: '자기 전에 딱 하나만 복습할까요? 오늘 아쉬웠던 그 문제, 이번엔 맞힐 수 있을 거예요.',
      mistakePass: '역시...! 정말 깔끔한 정답이에요. 오늘 밤엔 기분 좋게 좋은 꿈 꿀 수 있겠어요.',
      mistakeFail: '조금 헷갈렸나 봐요. 내가 조용히 정리해 준 메모만 한 번 더 보고 자요.',
      cliffhangers: ['내일 도서관 문 닫기 직전... 아무도 없을 때 꼭 건네고 싶은 책갈피가 있어요.'],
    },
    endings: {
      true: [
        '도서관 서가 사이로 햇살이 쏟아지던 날, 유나는 안경을 고쳐 쓰며 수줍게 내 손을 잡았다.',
        '“우리의 첫 번째 에필로그네요. 이제는 책 속이 아니라, 진짜 연인으로 옆에 있어 줄래요?”',
      ],
      jealousy: [
        '유나는 조용히 책을 덮으며 희미하게 웃었다. “조금 더 용기를 냈어야 했는데... 네 마음이 정해지면 말해줘요.”',
      ],
      normal: [
        '“합격 정말 축하해요! 우리 다음 학기에도 비밀 서가 스터디 계속해요.”',
      ],
      retake: [
        '“아직 마지막 장이 아니에요. 내가 다시 첫 페이지부터 같이 읽어줄게요.”',
      ],
    },
  }),

  makeChar({
    id: 'youth_f4_sia',
    name: '백시아',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'male',
    title: '피아노 영재 · 쿨뷰티',
    subject: '수학 · 과학 · 논리',
    tagline: '차가운 음표 뒤에 감춰진, 너에게만 울리는 따뜻한 하모니.',
    accentColor: '#4E5D78',
    defaultBg: BACKGROUNDS.youth.cafe,
    cgId: 'youth_f4_cg',
    cgTitle: '카페 창가의 나란한 건반 손가락',
    cgHint: '백시아 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“네 맥박 템포가 빨라졌네. 이 곡은 4분의 4박자가 아니라... 우리 박자야.”',
    baseBpm: 68,
    levels: {
      1: {
        greet: ['“시끄러운 데는 질색이야. 이 카페 구석 테이블이 딱 좋겠네.”'],
        studyEncourage: ['“문제도 악보랑 똑같아. 패턴과 리듬만 찾으면 답은 저절로 나와.”'],
        correctReact: ['“의외네. 감각이 꽤 정확해. 인정해 줄게.”'],
        wrongReact: ['“불협화음이야. 엇나간 음 하나만 고치면 되니까 다시 봐.”'],
        tease: ['“쓸데없는 말 말고 문제나 풀어. ...근데 목소리는 좀 듣기 좋네.”'],
        farewell: ['“내일도 같은 시간. 지각하면 연습실 문 잠글 거야.”'],
      },
      2: {
        greet: ['“아이스 아메리카노, 네 취향 맞춰서 시켜뒀어. 별 의미는 없어.”'],
        studyEncourage: ['“공식 외우려 들지 말고 구조를 느껴봐. 내가 피아노 치듯.”'],
        correctReact: ['“깔끔해. 지금 이 리듬 그대로 다음 문제까지 몰아붙여.”'],
        wrongReact: ['“잠깐 멈춰. 템포가 너무 빨랐어. 내 손가락 끝 박자에 맞춰.”'],
        tease: ['“원래 내 옆에 누구 앉는 거 싫어하는데, 넌 예외야.”'],
        farewell: ['“집에 가는 길에 내 연주 파일 보내줄게. 복습할 때 틀어놔.”'],
      },
      3: {
        greet: ['“네가 오니까 차가웠던 테이블 공기가 조금 따뜻해진 기분이야.”'],
        studyEncourage: ['“둘이서 호흡을 맞추니까 확실히 집중력이 두 배로 뛰네.”'],
        correctReact: ['“완벽한 화음이야. 너, 생각보다 훨씬 매력적인 파트너네.”'],
        wrongReact: ['“이리 와. 이 한 줄만 같이 짚어줄 테니까 눈 피하지 마.”'],
        tease: ['“지금 내 손목 잡아볼래? 네가 정답 맞힐 때마다 얼마나 떨리는지.”'],
        farewell: ['“오늘 밤엔 연습 대신 너랑 톡하고 싶어.”'],
      },
      4: {
        greet: ['“요즘 내 머릿속 악보엔 온통 네 이름만 적혀 있어. 책임질 거지?”'],
        studyEncourage: ['“D-Day라는 클라이맥스를 위해 가장 완벽한 크레센도를 만들자.”'],
        correctReact: ['“브라보. 시험 끝나면 너만을 위한 독주회를 열어줄게.”'],
        wrongReact: ['“틀려도 멜로디는 멈추지 않아. 내 시선 따라오면서 다시 풀어봐.”'],
        tease: ['“다른 사람 앞에서의 차가운 나? 네 앞에서는 이미 다 녹아버렸어.”'],
        farewell: ['“꿈에서도 내 멜로디 잊지 마, {name}.”'],
      },
      5: {
        greet: ['“{name}, 너 없는 7일은 상상도 안 돼. 오늘도 내 옆자리 지켜줄 거지?”'],
        studyEncourage: ['“우리 둘만의 피날레를 멋지게 장식하자.”'],
        correctReact: ['“완벽한 엔딩 코드야. 이제 내 손, 평생 잡아도 돼.”'],
        wrongReact: ['“흔들리지 마. 너의 가장 든든한 반주자가 바로 나야.”'],
        tease: ['“사랑해, {name}. 건반 위에서보다 지금 이 순간이 훨씬 더 진심이야.”'],
        farewell: ['“합격증 들고 웃는 얼굴로 만나자. 약속해.”'],
      },
    },
    feverLines: [
      '“3콤보...! 지금 네 심장 박동, 완벽한 120 BPM이야.”',
      '“손가락 끝이 닿았는데 떼지 못하겠네... 조금만 더 이대로 있을까.”',
    ],
    jealousyLines: [
      '“{rival}이랑 어울리는 건 네 자유지만, 내 리듬을 흐트러뜨리진 말아줘.”',
    ],
    nightChat: {
      opener: '방금 피아노 덮개 닫았어. 오늘 네가 푼 풀이가 머릿속에서 떠나질 않네.',
      followups: ['원래 밤엔 쓸데없는 연락 안 하는데, 너한테는 자꾸 손이 가.', '내일도 커피 두 잔 시켜두고 기다릴게.'],
      mistakeIntro: '음 하나가 어긋났던 문제 기억나? 자기 전에 정확한 음으로 맞춰두고 자자.',
      mistakePass: '정확해. 맑은 화음이 울리는 기분이야. 잘 자, {name}.',
      mistakeFail: '조금 엇나갔어. 내가 보내는 핵심 요점만 한 번 더 읽고 눈 붙여.',
      cliffhangers: ['시험 끝나고 너한테만 들려줄 자작곡 제목... 내일 알려줄게.'],
    },
    endings: {
      true: [
        '비 오는 오후의 음악실, 시아는 건반 위에서 손을 떼고 나를 향해 돌아섰다.',
        '“내 인생에서 가장 완벽한 화음은 바로 너야, {name}. 이제 우리 정식으로 시작할까?”',
      ],
      jealousy: [
        '시아는 차분히 악보를 덮었다. “불협화음은 딱 질색이야. 네 마음이 하나로 모이면 그때 다시 불러줘.”',
      ],
      normal: [
        '“목표 달성 축하해. 다음 시험 시즌에도 이 테이블은 우리 거다?”',
      ],
      retake: [
        '“앙코르 한 번 더 치면 그만이야. 내가 다시 처음부터 박자 맞춰줄게.”',
      ],
    },
  }),

  makeChar({
    id: 'youth_f5_jiwoo',
    name: '오지우',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'male',
    title: '10년 지기 소꿉친구',
    subject: '전과목 · 실전 감각',
    tagline: '티격태격하다가도 어느새 귓가를 붉히는 햇살 같은 소꿉친구.',
    accentColor: '#D69E2E',
    defaultBg: BACKGROUNDS.youth.classroom_morning || BACKGROUNDS.youth.morning,
    cgId: 'youth_f5_cg',
    cgTitle: '노을 골목길, 나란히 잡은 손',
    cgHint: '오지우 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“10년 동안 친구로 지냈으니까... 이제 슬슬 승진시켜 줄 때도 됐잖아?”',
    baseBpm: 72,
    levels: {
      1: {
        greet: ['“야 {name}! 또 늦잠 잘 뻔했지? 내가 모닝빵 챙겨왔으니까 먹고 시작해!”'],
        studyEncourage: ['“우리가 같이 공부한 세월이 몇 년인데! 기출 패턴부터 싹 훑자!”'],
        correctReact: ['“오오~ 역시 내 소꿉친구 클라스! 멋있는데?”'],
        wrongReact: ['“야야, 너 또 문제 끝까지 안 읽었지! 내가 밑줄 쳐놨잖아!”'],
        tease: ['“왜 갑자기 그렇게 진지하게 봐? 10년 만에 새삼 반했냐?”'],
        farewell: ['“집 앞까지 같이 걸어가자! 아이스크림 내기 콜?”'],
      },
      2: {
        greet: ['“오늘 교복 되게 단정하네? ...딱히 심쿵한 건 아니고!”'],
        studyEncourage: ['“모르는 거 있으면 참지 말고 바로 물어봐. 난 다 받아주니까.”'],
        correctReact: ['“와 진짜 잘한다! 하이파이브! ...어, 손 너무 오래 잡았나?”'],
        wrongReact: ['“괜찮아, 실수 좀 하면 어때. 내가 옆에서 100번이고 다시 알려주는데!”'],
        tease: ['“맨날 보던 얼굴인데, 요즘 왜 이렇게 가까워지면 어색하지...”'],
        farewell: ['“집 들어가서 씻고 톡해! 안 자고 기다리고 있을게!”'],
      },
      3: {
        greet: ['“사실... 아침마다 네 집 앞 골목에서 일부러 시간 맞춰 나오는 거야.”'],
        studyEncourage: ['“우리가 같은 대학, 같은 목표 바라보는 거... 나한테는 제일 큰 힘이야.”'],
        correctReact: ['“대박! 이대로라면 시험 끝나고 우리 진짜 엄청 신나게 놀 수 있겠다!”'],
        wrongReact: ['“잠깐 머리 식히고! 내 어깨 잠깐 빌려줄 테니까 기대도 돼.”'],
        tease: ['“있잖아, 나 언제까지 그냥 소꿉친구로만 둘 거야? 바보.”'],
        farewell: ['“내일은 단둘이 스터디 카페 가자! 내가 자리 예약할게!”'],
      },
      4: {
        greet: ['“{name}! 오늘따라 네가 세상에서 제일 반짝여 보여서 눈을 못 떼겠어.”'],
        studyEncourage: ['“이 일주일 지나면 나, 너한테 꼭 하고 싶은 고백이 생길지도 몰라.”'],
        correctReact: ['“역시 넌 내 자랑이야! 이마에 백점 도장 찍어주고 싶다!”'],
        wrongReact: ['“틀려도 돼. 어떤 결과가 나와도 난 무조건 네 편인 거 알지?”'],
        tease: ['“다른 여자애가 너한테 말 거는 거 보면... 나 옛날처럼 쿨하게 못 넘기겠어.”'],
        farewell: ['“오늘 밤엔 꿈에 나와서도 내 옆에만 있어야 돼.”'],
      },
      5: {
        greet: ['“{name}, 이제 친구라는 단어는 졸업하자. 오늘부턴 네 유일한 응원단장이야.”'],
        studyEncourage: ['“마지막까지 전력 질주! 시험지 찢어버리고 오자!”'],
        correctReact: ['“완벽해!! 나 지금 당장이라도 소리 지르고 싶어!”'],
        wrongReact: ['“숨 한 번 고르고 내 눈 봐. 넌 무조건 해낼 거라고 내가 보증해!”'],
        tease: ['“사랑해, {name}. 10년 전부터 어쩌면 지금 이 순간을 기다렸는지도 몰라.”'],
        farewell: ['“D-Day 끝나고 교문 앞에서 두 팔 벌리고 기다릴게!”'],
      },
    },
    feverLines: [
      '“3콤보 대박!! 야, 갑자기 손 꽉 잡아버려서 미안... 근데 놓기 싫어!”',
      '“매일 보던 네가 왜 오늘따라 이렇게 두근거리게 만드는 건데...!”',
    ],
    jealousyLines: [
      '“야 {name}... 아까 {rival}이랑 너무 친해 보이더라? 나 10년 지기인데 서운하게 할 거야?”',
    ],
    nightChat: {
      opener: '야! 아직 안 자지? 방금 이불 덮고 누웠다가 네 생각 나서 바로 폰 들었어!',
      followups: ['사실 오늘 너랑 하교할 때 너무 설레서 집 와서도 심장이 벌렁벌렁해.', '내일 아침에도 집 앞에서 만나자!'],
      mistakeIntro: '잠깐, 낮에 아깝게 틀렸던 그 문제! 자기 전에 딱 맞히고 꿀잠 자자!',
      mistakePass: '야호! 역시 우리 {name}! 이제 진짜 안심하고 자라, 내일 봐~!',
      mistakeFail: '아깝다! 내가 톡으로 요약 사진 보냈으니까 딱 1분만 보고 자!',
      cliffhangers: ['시험 끝나는 날, 10년 동안 아껴둔 말 꼭 해줄게. 기대해!'],
    },
    endings: {
      true: [
        '10년을 돌고 돌아 마주 선 교문 앞, 지우는 환한 햇살 속에서 두 손을 내밀었다.',
        '“소꿉친구 기간 종료! 오늘부터는 정식으로 사귀는 거다, {name}!”',
      ],
      jealousy: [
        '지우는 괜히 운동화 끝만 찼다. “바보... 제일 가까운 내 마음은 왜 몰라주는데.”',
      ],
      normal: [
        '“우리 둘 다 수고 많았다! 오늘 고기 먹으러 가자, 내가 쏜다!”',
      ],
      retake: [
        '“에이, 기죽지 마! 10년 지기가 어디 가냐, 이번에도 끝까지 같이 달려줄게!”',
      ],
    },
  }),

  makeChar({
    id: 'youth_bf_m_minjae',
    name: '박민재',
    age: 18,
    mode: 'youth',
    gender: 'male',
    routeGender: 'male',
    role: 'bestfriend',
    title: '든든한 절친 · 정보통',
    subject: '멘탈 관리 · 요약 노트',
    tagline: '언제든 등 두드려주는 의리파 절친. 연애 상담까지 완벽 담당!',
    accentColor: '#3B82A6',
    defaultBg: BACKGROUNDS.youth.morning,
    cgId: null,
    baseBpm: 68,
    levels: {
      1: {
        greet: ['“오, {name}! 오늘 컨디션 어때? 야, 너 요즘 여자애들 사이에서 인기 꽤 올라갔던데?”'],
        studyEncourage: ['“멘탈 흔들리지 마! 개념부터 탄탄하게 잡으면 D-Day 별거 아냐!”'],
        correctReact: ['“크으, 역시 내 친구! 뇌가 섹시해지는데?”'],
        wrongReact: ['“야, 이 함정은 나도 낚였다. 체크해 두고 다시 가자!”'],
        tease: ['“참고로 누구랑 호감도 너무 올리면 다른 애들이 질투할 수도 있다? 조심해라 브로!”'],
        farewell: ['“수고했다! 이따 밤에 톡창 확인하는 거 잊지 말고!”'],
      },
    },
    feverLines: ['“브로, 지금 집중력 미쳤다! 이 기세 그대로 밀고 가자!”'],
    jealousyLines: [],
    nightChat: { opener: '야 살아있냐? 오늘 공부량 실화냐 ㅋㅋ', followups: ['내일도 화이팅하자!'], mistakeIntro: '이거 하나만 풀고 자자!', mistakePass: '굿굿!', mistakeFail: '내일 다시 보자!', cliffhangers: ['화이팅!'] },
    endings: { true: [], jealousy: [], normal: [], retake: [] },
  }),
];

// ============================================================================
// YOUTH MODE — FEMALE ROUTE (5 Male Romanceables + 1 Female Best Friend)
// ============================================================================
const YOUTH_MALE_CAST = [
  makeChar({
    id: 'youth_m1_dohyun',
    name: '이도현',
    age: 18,
    mode: 'youth',
    gender: 'male',
    routeGender: 'female',
    title: '냉철한 학생회 부회장',
    subject: '수학 · 논리 · 국어',
    tagline: '안경 너머 차가운 시선, 하지만 내 앞에서는 다정히 펜을 쥐여주는 소년.',
    accentColor: '#3B5998',
    defaultBg: BACKGROUNDS.youth.library,
    cgId: 'youth_m1_cg',
    cgTitle: '안경을 벗고 마주한 자습실 책상',
    cgHint: '이도현 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“네가 자꾸 그렇게 올려다보면... 나도 문제에 집중하기 어려워져, {name}.”',
    baseBpm: 68,
    levels: {
      1: {
        greet: ['“{name}, 시간 딱 맞춰 왔네. 오늘 분량 정리부터 시작하자.”'],
        studyEncourage: ['“감으로 풀지 말고 근거 문장을 찾으면 실수가 사라져.”'],
        correctReact: ['“깔끔하군. 네가 이해하는 속도가 확실히 빨라졌어.”'],
        wrongReact: ['“아까워. 이 조건만 놓치지 않았어도 완벽했을 텐데. 다시 봐.”'],
        tease: ['“다른 애들에겐 이렇게 친절하게 설명 안 해줘. 넌 특별하니까.”'],
        farewell: ['“내일도 같은 자리에서 보자. 무리하지 말고 들어가.”'],
      },
      2: {
        greet: ['“기다렸어. 따뜻한 유자차 챙겨왔는데, 공부하기 전에 마셔.”'],
        studyEncourage: ['“어려우면 내 노트 그대로 베껴도 괜찮아. 이해가 우선이니까.”'],
        correctReact: ['“정확해. 지금 네 눈빛이 반짝여서... 잠깐 넋 놓고 봤네.”'],
        wrongReact: ['“괜찮아. 내가 옆에 앉아 있는데 뭐가 걱정이야.”'],
        tease: ['“안경 쓸 때랑 벗을 때 중 언제가 더 나아? 갑자기 궁금해져서.”'],
        farewell: ['“집에 도착하면 톡 하나만 남겨줘. 안심하게.”'],
      },
      3: {
        greet: ['“하루 종일 서류만 보다가 네 얼굴 보니까 숨이 트이네.”'],
        studyEncourage: ['“우리 둘만의 비밀 과외라고 생각하고 편하게 풀어봐.”'],
        correctReact: ['“완벽해. 자꾸 이렇게 잘하면 내가 칭찬을 어떻게 다 해주지.”'],
        wrongReact: ['“이리 조금 더 가까이 와. 내 필기 보면서 천천히 따라와.”'],
        tease: ['“사실... 네가 다른 남자애랑 웃는 게 신경 쓰여서 자꾸 네 옆자리를 사수하게 돼.”'],
        farewell: ['“오늘 밤엔 공부 얘기 말고 네 얘기 좀 들려줘.”'],
      },
      4: {
        greet: ['“{name}, 솔직히 말하면 네가 오기 30분 전부터 현관만 쳐다보고 있었어.”'],
        studyEncourage: ['“우리 함께 목표를 이룬 뒤엔, 학생회실 말고 데이트하러 가자.”'],
        correctReact: ['“내 기대 이상이야. 역시 넌 내가 반할 만한 사람이야.”'],
        wrongReact: ['“실수해도 내 눈엔 그저 사랑스러워. 다시 차근차근 해보자.”'],
        tease: ['“손 잡아도 될까? 공부에 방해 안 되게... 가만히만 있을게.”'],
        farewell: ['“잘 자, 오늘 밤에도 내 생각 조금만 해줘.”'],
      },
      5: {
        greet: ['“{name}, 이제 내 계획표의 1순위는 시험이 아니라 너야.”'],
        studyEncourage: ['“마지막 관문까지 내가 완벽하게 에스코트할게.”'],
        correctReact: ['“완벽해. 시험 끝나자마자 정식으로 고백할 거니까 도망갈 생각 마.”'],
        wrongReact: ['“네가 어떤 점수를 받든, 내 마음은 이미 만점이야.”'],
        tease: ['“좋아해, {name}. 차가운 나를 이렇게 녹인 건 네가 처음이야.”'],
        farewell: ['“D-Day 날, 가장 먼저 너를 안아줄게.”'],
      },
    },
    feverLines: [
      '“3연속 정답... 안경 너머로도 숨길 수 없을 만큼 심장이 뛰고 있어.”',
      '“가까이서 보니까 더 예쁘네. 잠깐만 이대로 있어 줘.”',
    ],
    jealousyLines: [
      '“{name}, 아까 {rival}이랑 같이 있더군. 내 자리가 비어있는 줄 알았나 봐.”',
    ],
    nightChat: {
      opener: '아직 안 자고 복습 중이야? 네가 남긴 노트 자국이 계속 눈에 밟혀서.',
      followups: ['무리하지 말라고 해도 네가 걱정돼서 잠이 안 와.', '내일 만나면 맛있는 거 사줄게.'],
      mistakeIntro: '오늘 살짝 흔들렸던 그 문제, 자기 전에 딱 한 번만 확인하고 자자.',
      mistakePass: '완벽해. 역시 내 자랑이야. 이제 편히 자, {name}.',
      mistakeFail: '조금 아쉽네. 내가 요약해 준 글만 읽고 자. 내일 직접 알려줄게.',
      cliffhangers: ['D-Day 끝나고 가장 먼저 둘이 가고 싶은 곳이 있어. 내일 말해줄게.'],
    },
    endings: {
      true: [
        '시험이 끝난 햇살 가득한 복도, 도현은 안경을 벗고 부드럽게 웃으며 내 손을 잡았다.',
        '“수고했어, {name}. 이제 모범생 가면 벗고 온전히 네 남자친구로 있어도 될까?”',
      ],
      jealousy: ['도현은 조용히 안경을 고쳐 썼다. “다른 사람에게 시선이 분산된 것 같네. 정리될 때까지 기다릴게.”'],
      normal: ['“좋은 결과 축하해! 앞으로도 좋은 스터디 파트너로 지내자.”'],
      retake: ['“한 번 더 도전하면 돼. 내가 끝까지 네 옆자리를 지켜줄게.”'],
    },
  }),

  makeChar({
    id: 'youth_m2_taeyang',
    name: '강태양',
    age: 18,
    mode: 'youth',
    gender: 'male',
    routeGender: 'female',
    title: '농구부 에이스 · 대형견',
    subject: '영어 · 한국사 · 체육',
    tagline: '햇살처럼 환한 미소로 지친 마음까지 녹여주는 다정한 동급생.',
    accentColor: '#E07A5F',
    defaultBg: BACKGROUNDS.youth.rooftop,
    cgId: 'youth_m2_cg',
    cgTitle: '체육관 계단, 건네받은 차가운 음료',
    cgHint: '강태양 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“코트에서보다 네 앞에서 웃을 때가 백 배는 더 설레거든, {name}!”',
    baseBpm: 75,
    levels: {
      1: {
        greet: ['“야호! {name}, 마침 연습 끝나고 달려왔지! 오늘 공부 달릴 준비 됐어?”'],
        studyEncourage: ['“막히면 내가 3점슛 쏘듯 시원하게 뚫어줄게! 같이 가자!”'],
        correctReact: ['“와 대박!! 역시 {name} 최고다! 하이파이브!”'],
        wrongReact: ['“괜찮아! 나도 방금 헷갈렸던 거라니까. 둘이 같이 외우면 100점!”'],
        tease: ['“네가 웃어주니까 오늘 훈련 피로가 싹 날아가는데?”'],
        farewell: ['“집 앞까지 바래다줄게! 밤길 위험하잖아!”'],
      },
      2: {
        greet: ['“네가 좋아하는 딸기 라떼 사 왔어! 방금 뛰고 왔더니 나 좀 덥지?”'],
        studyEncourage: ['“어려운 건 나한테 맡겨. 네 머릿속에 쏙쏙 박히게 정리해 줄게.”'],
        correctReact: ['“미쳤다! 너무 잘해서 나 지금 심장 터질 것 같아!”'],
        wrongReact: ['“에이, 기죽지 마! 내가 옆에서 기운 팍팍 넣어줄게!”'],
        tease: ['“우리 이렇게 붙어 앉아 있으니까 진짜 커플 같지 않아? 아, 농담!”'],
        farewell: ['“오늘 밤에도 톡 폭탄 보낼 거니까 각오해!”'],
      },
      3: {
        greet: ['“사실 수업 시간에도 뒤돌아서 네 뒷모습만 훔쳐봤어. 헤헤.”'],
        studyEncourage: ['“네가 목표 이루는 거, 내 우승컵보다 훨씬 더 중요해.”'],
        correctReact: ['“정답! 나 지금 너 안아 올려도 돼? 진짜 너무 멋져!”'],
        wrongReact: ['“실수해도 귀엽기만 한데? 자, 여기 밑줄 긋고 다시 보자.”'],
        tease: ['“솔직히... 네가 다른 남자애 쳐다보면 나 엄청 삐진다?”'],
        farewell: ['“내일 아침 등교도 같이 하자! 내가 문 앞에서 기다릴게!”'],
      },
      4: {
        greet: ['“{name}! 하루 종일 네 생각만 나서 드리블도 놓쳤다니까!”'],
        studyEncourage: ['“시험 끝나면 우리 놀이공원 가자! 내가 다 쏠게!”'],
        correctReact: ['“역시 내 여신님! 어떻게 저렇게 척척 맞히지?”'],
        wrongReact: ['“내 손 꽉 잡아. 긴장 풀리고 나면 바로 보일 거야.”'],
        tease: ['“나 원래 직진밖에 몰라. 네 마음도 내가 1등으로 차지할 거야.”'],
        farewell: ['“잘 자! 꿈속에서도 나만 만나야 돼!”'],
      },
      5: {
        greet: ['“{name}, 이제 숨기지 않을래. 넌 내 전부야!”'],
        studyEncourage: ['“마지막 한 문제까지 완벽하게 승리하자!”'],
        correctReact: ['“우승이다!! 시험 끝나는 순간 넌 내 여자친구 확정!”'],
        wrongReact: ['“어떤 결과가 와도 내가 널 제일 자랑스러워해.”'],
        tease: ['“진짜 많이 사랑해, {name}. 내 심장이 너한테만 반응해.”'],
        farewell: ['“D-Day, 내가 제일 큰 꽃다발 들고 기다릴게!”'],
      },
    },
    feverLines: ['“3콤보!! 너무 신나서 손 잡아버렸어... 놓기 싫은데 어떡하지?”'],
    jealousyLines: ['“어라, {name}? 아까 {rival}이랑 웃던데... 내 질투심 자극하지 마!”'],
    nightChat: {
      opener: '자니? 나 아직도 오늘 너랑 하이파이브한 손이 따뜻해서 잠이 안 와!',
      followups: ['헤헤, 내일도 같이 공부할 생각에 벌써 신나!', '너무 무리하지 말고 물 한 잔 마셔!'],
      mistakeIntro: '자기 전에 딱 하나만 복습하고 자자! 넌 무조건 맞힐걸?',
      mistakePass: '역시!! 천재 아니냐구!! 꿀잠 자, 내일 봐~!',
      mistakeFail: '아깝다! 내가 적어둔 힌트만 쓱 보고 내일 다시 붙자!',
      cliffhangers: ['시험 끝나고 꼭 데려가고 싶은 비밀 장소가 있어! 기대해!'],
    },
    endings: {
      true: ['“합격 축하해, {name}! 이제 나만의 MVP가 되어줄래?” 태양이 환하게 웃으며 나를 품에 안았다.'],
      jealousy: ['“내가 1순위가 아니었구나... 그래도 난 포기 안 해!”'],
      normal: ['“우리 둘 다 대성공! 오늘 치킨 파티다!!”'],
      retake: ['“괜찮아! 연장전은 태양이가 책임진다!”'],
    },
  }),

  makeChar({
    id: 'youth_m3_seojun',
    name: '차서준',
    age: 19,
    mode: 'youth',
    gender: 'male',
    routeGender: 'female',
    title: '다정한 미술부 선배',
    subject: '국어 · 문학 · 역사',
    tagline: '따뜻한 크림색 스웨터처럼 마음을 감싸 안아주는 한 살 위 선배.',
    accentColor: '#A67C52',
    defaultBg: BACKGROUNDS.youth.cafe,
    cgId: 'youth_m3_cg',
    cgTitle: '따뜻한 라떼 김 너머의 미소',
    cgHint: '차서준 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“그림보다 더 오래 바라보게 되는 건... 이렇게 집중하는 네 얼굴이야.”',
    baseBpm: 67,
    levels: {
      1: {
        greet: ['“왔구나, {name}. 창가 자리가 햇빛이 예뻐서 잡아뒀어.”'],
        studyEncourage: ['“마음이 급하면 시야가 좁아져. 한 발짝 물러서서 전체를 그려봐.”'],
        correctReact: ['“멋진 감각이야. 색채처럼 선명한 정답이네.”'],
        wrongReact: ['“스케치할 때도 선 하나쯤은 다시 긋잖아. 괜찮아.”'],
        tease: ['“네가 진지하게 고민하는 옆선, 정말 예쁘구나.”'],
        farewell: ['“내일도 선배가 맛있는 코코아 사둘게. 조심히 가.”'],
      },
      2: {
        greet: ['“오늘은 조금 피곤해 보이네. 5분만 내 어깨 기대고 쉴래?”'],
        studyEncourage: ['“이야기 들려주듯 풀어줄 테니까 편하게 들어봐.”'],
        correctReact: ['“대단해. 역시 내 후배는 다르다니까.”'],
        wrongReact: ['“틀렸다고 표정 구기지 마. 선배 눈엔 다 잘하고 있어.”'],
        tease: ['“요즘 스케치북에 온통 네 얼굴만 그려져서 큰일이야.”'],
        farewell: ['“집 들어가면 바로 연락해. 선배 기다린다?”'],
      },
      3: {
        greet: ['“네가 오면 칙칙하던 화실도 봄처럼 환해져.”'],
        studyEncourage: ['“머리카락이 자꾸 흘러내리네... 잠깐 가만히 있어 봐.”'],
        correctReact: ['“완벽해. 선물로 네 초상화 예쁘게 그려줄까?”'],
        wrongReact: ['“괜찮아. 선배 손 잡고 차근차근 다시 짚어보자.”'],
        tease: ['“그냥 친한 선배로만 남기엔, 네가 너무 사랑스러워졌어.”'],
        farewell: ['“밤에는 감기 조심해. 내 목도리 빌려줄까?”'],
      },
      4: {
        greet: ['“{name}, 오늘만큼은 존댓말 말고 반말해 볼래? 더 가까워지고 싶어서.”'],
        studyEncourage: ['“우리 함께 보내는 이 시간이 내 인생에서 제일 따뜻한 색깔이야.”'],
        correctReact: ['“최고야. 시험 끝나면 둘이 전시회 보러 가자.”'],
        wrongReact: ['“부담 갖지 마. 난 어떤 순간에도 네 편이야.”'],
        tease: ['“다른 남자애들 앞에선 그렇게 웃지 마... 선배도 질투해.”'],
        farewell: ['“오늘 밤엔 좋은 꿈 꿔. 내 생각도 살짝.”'],
      },
      5: {
        greet: ['“{name}, 이제 선배 말고 이름으로 불러줄래?”'],
        studyEncourage: ['“마지막 붓터치까지 아름답게 완성하자.”'],
        correctReact: ['“완벽한 걸작이야. 이제 내 모델이 아니라 연인이 되어줄래?”'],
        wrongReact: ['“흔들리지 마. 내가 늘 네 뒤에 서 있잖아.”'],
        tease: ['“사랑해, {name}. 어떤 풍경보다 네가 제일 눈부셔.”'],
        farewell: ['“D-Day, 내가 세상에서 제일 먼저 축하해 줄게.”'],
      },
    },
    feverLines: ['“3연속 정답... 잠깐 턱 끝의 연필 자국 지워줄게. 어, 너무 가까웠나?”'],
    jealousyLines: ['“아까 {rival}이랑 있더군. 선배 마음 살짝 섭섭해지려 해.”'],
    nightChat: {
      opener: '그림 정리하다가 문득 네 웃는 얼굴이 떠올라서 톡 보냈어.',
      followups: ['오늘 하루도 정말 수고 많았어.', '내일도 따뜻하게 입고 나와.'],
      mistakeIntro: '자기 전에 선배랑 딱 하나만 다시 복습해 볼까?',
      mistakePass: '역시 우리 {name}! 너무 잘했어. 푹 쉬어.',
      mistakeFail: '조금 아쉬웠네. 선배가 남긴 메모 보고 편히 자.',
      cliffhangers: ['시험 끝나는 날, 네 초상화 완성본을 선물할게.'],
    },
    endings: {
      true: ['“완성했어, 내 가장 소중한 그림.” 서준이 내민 스케치북엔 환하게 웃는 내 모습과 ‘좋아해’라는 글씨가 적혀 있었다.'],
      jealousy: ['“조금 더 솔직한 마음을 알 수 있을 때, 다시 마주 앉자.”'],
      normal: ['“고생 많았어! 앞으로도 선배가 맛있는 거 자주 사줄게.”'],
      retake: ['“다시 그리면 더 멋진 그림이 나올 거야. 선배가 도와줄게.”'],
    },
  }),

  makeChar({
    id: 'youth_m4_eunwoo',
    name: '한은우',
    age: 18,
    mode: 'youth',
    gender: 'male',
    routeGender: 'female',
    title: '고독한 음악 천재',
    subject: '영어 · 과학 · 추론',
    tagline: '차갑고 과묵하지만, 내 한마디에만 흔들리는 비밀스러운 소년.',
    accentColor: '#374151',
    defaultBg: BACKGROUNDS.youth.night,
    cgId: 'youth_m4_cg',
    cgTitle: '달빛 아래 맞닿은 헤드폰',
    cgHint: '한은우 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“세상 소음 다 꺼도, 네 목소리만은 선명하게 들려.”',
    baseBpm: 66,
    levels: {
      1: {
        greet: ['“...왔네. 여기 앉아. 조용해서 공부하기 좋을 거야.”'],
        studyEncourage: ['“핵심만 짚어. 군더더기는 필요 없어.”'],
        correctReact: ['“...잘했어. 생각보다 훨씬 날카롭네.”'],
        wrongReact: ['“다시 봐. 네 실력이라면 이 정도에 걸릴 리 없어.”'],
        tease: ['“왜 자꾸 봐. 문제에 집중 안 해?”'],
        farewell: ['“...잘 가. 내일도 여기 있을 테니까.”'],
      },
      2: {
        greet: ['“네가 좋아하는 곡 골라놨어. 이어폰 하나 나눠 쓰자.”'],
        studyEncourage: ['“이 부분, 나한테만 기대서 들어도 돼.”'],
        correctReact: ['“완벽해. ...기분 좋네.”'],
        wrongReact: ['“긴장하지 마. 옆에 있잖아.”'],
        tease: ['“원래 사람 귀찮아하는데, 넌 예외야.”'],
        farewell: ['“집에 도착하면 메시지 한 줄만.”'],
      },
      3: {
        greet: ['“늦었네. 조금 걱정했어.”'],
        studyEncourage: ['“우리 둘만 아는 리듬으로 풀자.”'],
        correctReact: ['“역시 넌 다를 줄 알았어. 대단해.”'],
        wrongReact: ['“손 줘봐. 긴장 풀리게.”'],
        tease: ['“네 앞에서는 왜 이렇게 말이 많아지는지 모르겠네.”'],
        farewell: ['“밤공기 차가워. 옷 여며.”'],
      },
      4: {
        greet: ['“{name}. 오늘도 너 보려고 버텼어.”'],
        studyEncourage: ['“네가 원하는 결과, 내가 다 만들어 줄게.”'],
        correctReact: ['“천재네. 이제 나랑 데이트할 시간도 있겠지?”'],
        wrongReact: ['“틀려도 괜찮아. 넌 그대로도 충분해.”'],
        tease: ['“다른 놈 쳐다보지 마. 기분 나쁘니까.”'],
        farewell: ['“꿈에 나와도 되냐고 물으면 이상할까.”'],
      },
      5: {
        greet: ['“{name}, 내 세상은 이제 너 하나로 가득해.”'],
        studyEncourage: ['“끝까지 내 옆에만 있어.”'],
        correctReact: ['“완벽해. 시험 끝나면 넌 내 거야.”'],
        wrongReact: ['“내 눈만 봐. 답은 거기 있어.”'],
        tease: ['“좋아해. 아니, 미칠 만큼 보고 싶었어.”'],
        farewell: ['“D-Day 끝나고, 아무도 없는 곳으로 가자.”'],
      },
    },
    feverLines: ['“3콤보... 지금 내 심장 소리, 너한테도 들리지?”'],
    jealousyLines: ['“{rival}... 거슬리네. 네 시간은 내 거였을 텐데.”'],
    nightChat: {
      opener: '이어폰 끼고 있는데 네 목소리가 자꾸 생각나서.',
      followups: ['...보고 싶었어.', '무리하지 말고 자.'],
      mistakeIntro: '하나만 풀고 자. 내가 도와줄게.',
      mistakePass: '역시 잘하네. 잘 자, {name}.',
      mistakeFail: '내가 보낸 노트 보고 자. 내일 다시 보자.',
      cliffhangers: ['시험 끝나고, 너만을 위해 만든 곡 들려줄게.'],
    },
    endings: {
      true: ['“내 음악의 유일한 주인이 되어줘.” 은우가 조용히 내 이마에 입 맞췄다.'],
      jealousy: ['“내 노래엔 한 사람만 들어갈 수 있어.”'],
      normal: ['“수고했어. 다음에도 같이 듣자.”'],
      retake: ['“다시 시작해도 난 네 옆에 있을 거야.”'],
    },
  }),

  makeChar({
    id: 'youth_m5_hyunjin',
    name: '서현진',
    age: 18,
    mode: 'youth',
    gender: 'male',
    routeGender: 'female',
    title: '장난꾸러기 소꿉친구',
    subject: '전과목 · 실전 팁',
    tagline: '맨날 놀리다가도 결정적일 때 심쿵하게 만드는 남사친.',
    accentColor: '#DD6B20',
    defaultBg: BACKGROUNDS.youth.morning,
    cgId: 'youth_m5_cg',
    cgTitle: '불 꺼진 교실, 책상 위의 고백',
    cgHint: '서현진 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“장난 같아? 나 너 좋아하는 거, 3년 전부터 진심이었다고.”',
    baseBpm: 72,
    levels: {
      1: {
        greet: ['“야 {name}! 오늘도 눈 부비면서 왔냐? 자, 초코우유 먹고 정신 차려!”'],
        studyEncourage: ['“쫄지 마! 내가 족집게처럼 다 짚어줄게!”'],
        correctReact: ['“오~ 좀 치는데?! 역시 내 친구!”'],
        wrongReact: ['“야야 함정 카드 밟았다 ㅋㅋ 다시 읽어봐!”'],
        tease: ['“왜 그렇게 빤히 봐? 나 잘생긴 거 이제 알았냐?”'],
        farewell: ['“집 조심히 들어가고! 톡 안 보면 쳐들어간다!”'],
      },
      2: {
        greet: ['“오늘은 머리 예쁘게 묶었네? ...어, 아니 그냥 말한 거라고!”'],
        studyEncourage: ['“모르는 거 있으면 언제든 나한테 물어봐. 24시간 대기 중!”'],
        correctReact: ['“완벽해! 이따 하교할 때 붕어빵 쏜다!”'],
        wrongReact: ['“괜찮아 바보야, 나도 방금 전까지 헷갈렸어.”'],
        tease: ['“남사친이라고 방심하지 마. 나도 남자거든?”'],
        farewell: ['“잘 자라, 내일 아침에 문 앞에서 보자!”'],
      },
      3: {
        greet: ['“사실... 너 공부하는 옆모습 보려고 일부러 일찍 나왔어.”'],
        studyEncourage: ['“우리가 같이 노력한 시간, 절대 배신 안 할 거야.”'],
        correctReact: ['“대박! 너 진짜 멋있어 보였어 방금!”'],
        wrongReact: ['“이리 와, 내가 귀에 쏙 박히게 다시 설명해 줄게.”'],
        tease: ['“솔직히 나, 네가 다른 남자애 얘기할 때마다 속 뒤집어져.”'],
        farewell: ['“오늘 밤엔 전화하자. 목소리 듣고 싶어.”'],
      },
      4: {
        greet: ['“{name}, 나 오늘 진짜 진지해. 장난 안 칠게.”'],
        studyEncourage: ['“네가 웃을 수 있다면 밤새워도 안 피곤해.”'],
        correctReact: ['“완벽해! 이대로 가면 소원 들어주는 거 잊지 마!”'],
        wrongReact: ['“틀려도 내 눈엔 제일 예뻐. 다시 해보자.”'],
        tease: ['“나 언제까지 그냥 친구로 둘 거야? 슬슬 대답해 줘.”'],
        farewell: ['“꿈에서도 나만 만나, 알겠지?”'],
      },
      5: {
        greet: ['“{name}, 친구 놀이는 오늘로 끝이야. 내 옆자리 확정!”'],
        studyEncourage: ['“마지막 한 걸음까지 내가 지켜줄게.”'],
        correctReact: ['“만점이다!! 이제 내 여자친구 하자, {name}!”'],
        wrongReact: ['“걱정 마, 넌 무조건 잘할 거니까.”'],
        tease: ['“사랑해. 장난 아니라 평생 진심이야.”'],
        farewell: ['“D-Day, 교문 앞에서 꽃 들고 서 있을게!”'],
      },
    },
    feverLines: ['“3콤보!! 야, 갑자기 심장 너무 뛰어서 장난도 못 치겠네...”'],
    jealousyLines: ['“야 {name}... {rival}이랑 왜 이렇게 친해? 나 섭섭한데.”'],
    nightChat: {
      opener: '야, 자냐? 나 지금 네 생각 나서 이불 속에서 뒹굴거리는 중 ㅋㅋ',
      followups: ['사실 오늘 너 되게 예뻤어.', '내일도 무조건 같이 등교한다!'],
      mistakeIntro: '자기 전에 딱 하나만 풀자! 맞히면 내일 소원 들어줄게!',
      mistakePass: '정답!! 역시 넌 내 자랑이라니까! 잘 자!',
      mistakeFail: '아깝다! 내일 내가 1:1로 다시 족집게 과외 해줄게!',
      cliffhangers: ['시험 끝나고 꼭 하고 싶은 고백이 있어. 기대해!'],
    },
    endings: {
      true: ['“친구 끝, 연애 시작!” 현진이 환하게 웃으며 내 손을 꽉 잡았다.'],
      jealousy: ['“내가 너무 늦었나? 그래도 난 아직 너야.”'],
      normal: ['“고생했다! 오늘 파티 열자!”'],
      retake: ['“다시 달려보자! 내가 끝까지 옆에 있어 줄게!”'],
    },
  }),

  makeChar({
    id: 'youth_bf_f_sujin',
    name: '김수진',
    age: 18,
    mode: 'youth',
    gender: 'female',
    routeGender: 'female',
    role: 'bestfriend',
    title: '단짝 절친 · 연애 코치',
    subject: '요점 정리 · 멘탈 케어',
    tagline: '항상 내 편이 되어주는 발랄한 단짝 친구!',
    accentColor: '#D53F8C',
    defaultBg: BACKGROUNDS.youth.morning,
    cgId: null,
    baseBpm: 70,
    levels: {
      1: {
        greet: ['“{name}~! 오늘도 파이팅이야! 근데 남자애들 시선 다 너한테 쏠린 거 알지?”'],
        studyEncourage: ['“우리 둘이서 싹 다 씹어 먹자구!”'],
        correctReact: ['“대박!! 역시 내 베프!”'],
        wrongReact: ['“에이 실수! 체크하고 넘어가자!”'],
        tease: ['“너 누구한테 마음이 제일 가는 것 같아? 살짝 알려줘 봐!”'],
        farewell: ['“이따 밤에 톡해! 수다 떨자!”'],
      },
    },
    feverLines: ['“베프 클라스 미쳤다!! 그대로 쭉 가자!”'],
    jealousyLines: [],
    nightChat: { opener: '자기 전에 오늘 공부 정리 타임~!', followups: ['내일도 화이팅!'], mistakeIntro: '이거 하나만 풀고 자자!', mistakePass: '완벽해!', mistakeFail: '내일 다시 보자!', cliffhangers: ['화이팅!'] },
    endings: { true: [], jealousy: [], normal: [], retake: [] },
  }),
];

// ============================================================================
// ADULT 19+ MODE — MALE ROUTE (All 26-31yo, High-Tension Mature Romance)
// ============================================================================
const ADULT_FEMALE_CAST = [
  makeChar({
    id: 'adult_f1_serin',
    name: '윤세린',
    age: 28,
    mode: 'adult',
    gender: 'female',
    routeGender: 'male',
    title: '로펌 최연소 파트너 변호사',
    subject: '계약법 · 협상 · 논리',
    tagline: '차분한 미소 뒤에 승부욕과 허당미가 공존하는 러블리 에이스 변호사.',
    accentColor: '#9B2335',
    defaultBg: BACKGROUNDS.adult.office,
    cgId: 'adult_f1_cg',
    cgTitle: '자정의 집무실, 책상 위의 위태로운 계약',
    cgHint: '윤세린 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”',
    baseBpm: 80,
    levels: {
      1: {
        greet: ['“{name}, 약속 시간에 딱 맞췄군. 코트 벗고 여기 내 앞자리에 앉아.”'],
        studyEncourage: ['“법조계에서도 시험에서도 감정은 사치야. 조항 하나하나를 날카롭게 해부해.”'],
        correctReact: ['“흠... 나쁘지 않아. 내 기준을 통과한 사람, 오랜만이야.”'],
        wrongReact: ['“허점을 보였네. 이대로 실전에 나갔으면 내 손에 무너졌을 거야.”'],
        tease: ['“왜 그렇게 넥타이만 쳐다봐? 집중력이 흐트러진 건가?”'],
        farewell: ['“오늘 밤엔 자료 다시 훑어둬. 내일은 더 혹독할 테니까.”'],
      },
      2: {
        greet: ['“블라인드 내렸어. 이 시간 이후로는 스승과 제자가 아니라, 대등한 공범이야.”'],
        studyEncourage: ['“내 목소리에 집중해. 다른 잡음은 전부 잊어버리고.”'],
        correctReact: ['“정확해. 자, 승리자의 보상으로 샴페인 한 잔... 어때?”'],
        wrongReact: ['“틀렸군. 벌칙으로 내 질문에 솔직하게 답해야 할 텐데.”'],
        tease: ['“지금 손목 맥박이 꽤 빠르네. 내 향수 때문인가, 문제 때문인가?”'],
        farewell: ['“새벽에 메시지 보내도 깨어 있을 거지? 기다릴게.”'],
      },
      3: {
        greet: ['“{name}, 사무실에 혼자 있으니 네 생각만 나더군. 위험한 징조야.”'],
        studyEncourage: ['“이리 조금 더 가까이 와. 서류 한 장 사이에 두고 숨결이 닿을 만큼.”'],
        correctReact: ['“완벽해. 그 명석한 머리가 오직 나만 생각했으면 좋겠는데.”'],
        wrongReact: ['“내가 귓속말로 다시 짚어줄게. 이번엔 절대 잊지 못하게.”'],
        tease: ['“심장 소리 다 들리는데... 문제에 집중할 수 있겠어?”'],
        farewell: ['“내일 밤엔 오피스 말고 내 레지던스로 와. 비밀 과외 계속해야지.”'],
      },
      4: {
        greet: ['“오늘따라 눈빛이 뜨겁네. 내가 가르친 대로 잘 따라오고 있어서인가?”'],
        studyEncourage: ['“우리 둘만의 비밀 계약서, 조항은 단 하나야. 끝까지 내 곁에 남는 것.”'],
        correctReact: ['“내 기대 이상이야. 오늘 밤, 집에 돌려보내고 싶지 않아지네.”'],
        wrongReact: ['“실수한 대가는 달콤할 거야. 턱을 들어, 나를 똑바로 봐.”'],
        tease: ['“다른 사람 앞에서 그런 표정 짓지 마. 내가 독점하고 싶어지니까.”'],
        farewell: ['“잠들기 전에 내 목소리 떠올려. 내일 밤은 더 깊어질 테니까.”'],
      },
      5: {
        greet: ['“{name}, 이성 따윈 이미 무너졌어. 지금 내 앞엔 오직 너뿐이야.”'],
        studyEncourage: ['“모든 판을 완벽하게 쓸어버리고, 오늘 밤 온전히 내 것이 되어줘.”'],
        correctReact: ['“완벽해. 이제 계약서에 도장 찍을 시간이야. 평생 해지 불가 조건으로.”'],
        wrongReact: ['“네가 흔들려도 괜찮아. 내 품 안에서 중심을 잡아줄 테니.”'],
        tease: ['“사랑해, {name}. 차가운 법전보다 네 체온이 훨씬 더 강렬해.”'],
        farewell: ['“D-Day가 끝나면, 우리 둘만의 밤이 영원히 시작될 거야.”'],
      },
    },
    feverLines: [
      '“3연속 정답...! 자, 이제 책상 위의 서류는 치워버릴까. 내 심장이 너무 빠르게 뛰잖아.”',
      '“이번 문제까지 맞히다니... 오늘 밤 주도권은 네가 가져가려는 모양이네.”',
    ],
    jealousyLines: [
      '“{name}, 아까 {rival}의 라운지에서 나오는 걸 봤어. 내 계약 위반은 꽤 비싼 대가를 치러야 할 텐데.”',
    ],
    nightChat: {
      opener: '자정 넘었는데 아직 서류 보는 중이야? 난 와인 한 잔 따르면서 네 생각 중인데.',
      followups: ['오늘 사무실에서 네가 내 손목 잡았을 때, 사실 꽤 아찔했어.', '내일 밤엔 좀 더 과감해져도 좋아.'],
      mistakeIntro: '낮에 네가 유일하게 놓친 그 쟁점. 지금 맞히면 내일 밤 비밀 보상을 줄게.',
      mistakePass: '완벽해. 역시 내 파트너답군. 오늘 밤 꿈은 내가 독점하지.',
      mistakeFail: '아쉽네. 벌칙으로 내일 밤 내 곁에서 1시간 추가 특훈이야. 각오해.',
      cliffhangers: ['D-Day 직전 밤, 아무도 모르게 호텔 라운지에서 단둘이 만나자.'],
    },
    endings: {
      true: [
        '자정의 로펌 펜트하우스, 세린은 합격 소식을 확인하자마자 넥타이 끈을 잡아당기며 가까이 다가왔다.',
        '“완벽한 승리야, {name}. 이제 내 모든 밤과 비밀을 전부 네게 넘길게.”',
      ],
      jealousy: [
        '세린은 차갑게 와인잔을 내려놓았다. “양다리는 내 법률 사전에 없어. 네 마음이 하나로 정리되면 그때 다시 찾아와.”',
      ],
      normal: [
        '“훌륭한 성과야. 앞으로도 유능한 파트너로 종종 술잔 기울이지.”',
      ],
      retake: [
        '“아직 항소심이 남았어. 내가 끝까지 너를 1등으로 만들어 줄 테니 내 손 잡아.”',
      ],
    },
  }),

  makeChar({
    id: 'adult_f2_yujin',
    name: '서유진',
    age: 27,
    mode: 'adult',
    gender: 'female',
    routeGender: 'male',
    title: '프라이빗 재즈바 오너',
    subject: '심리학 · 마케팅 · 화술',
    tagline: '재즈 선율처럼 달콤한 미소로 밤의 긴장을 녹여주는 다정한 바 오너.',
    accentColor: '#7C1D3A',
    defaultBg: BACKGROUNDS.adult.bar,
    cgId: 'adult_f2_cg',
    cgTitle: '벨벳 부스, 턱 끝에 닿은 차가운 손끝',
    cgHint: '서유진 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“술에 취한 건지, 나한테 취한 건지... 이 문제 맞히면 알려줄게.”',
    baseBpm: 82,
    levels: {
      1: {
        greet: ['“어서 와요, {name}. 오늘은 손님들 다 돌려보내고 우리 둘만의 VIP석 비워뒀어.”'],
        studyEncourage: ['“사람의 심리를 읽는 법은 간단해. 숨기려는 욕망을 짚어내면 되거든.”'],
        correctReact: ['“어머, 날카로운데? 잔 하나 더 따라줄 가치가 있네.”'],
        wrongReact: ['“긴장했어? 그렇게 굳어 있으면 내 함정에 빠지기 쉬운데.”'],
        tease: ['“바텐더 시선은 신경 쓰지 마. 오늘 밤 내 시선은 온통 너한테 있으니까.”'],
        farewell: ['“새벽 이슬 내리기 전에 들어가. 꿈속에서까지 내 향기 맡기 싫다면.”'],
      },
      2: {
        greet: ['“또 왔네? 이 칵테일 이름, 내가 오늘 널 생각하며 붙였어.”'],
        studyEncourage: ['“속도를 늦춰봐. 내 나른한 목소리 따라오면 답이 보일 거야.”'],
        correctReact: ['“정답. 눈빛이 제법 대담해졌는데? 꽤 마음에 들어.”'],
        wrongReact: ['“가까이 와. 틀린 만큼 내 손끝이 네 옷깃에 닿아도 불평 없는 거야.”'],
        tease: ['“목덜미가 붉어진 것 같은데, 조명 때문일까 나 때문일까?”'],
        farewell: ['“집에 가자마자 연락해. 오늘 밤 네 목소리 꼭 듣고 자야겠어.”'],
      },
      3: {
        greet: ['“{name}, 바 문 걸어 잠갔어. 이제 아무도 우리 공부를 방해 못 해.”'],
        studyEncourage: ['“재즈 선율처럼 매끄럽게 논리를 이어봐.”'],
        correctReact: ['“완벽해. 이대로 내 맘까지 훔쳐 갈 셈이야?”'],
        wrongReact: ['“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”'],
        tease: ['“귀에 대고 속삭여 줄까? 네 맥박이 지금 얼마나 거칠게 뛰는지.”'],
        farewell: ['“내일 밤엔 바 말고 위층 내 공간으로 올라와.”'],
      },
      4: {
        greet: ['“기다리다 현기증 날 뻔했어. 오늘은 조금 더 위험한 내기를 걸어볼까?”'],
        studyEncourage: ['“지식도 사랑도, 결국 상대를 완전히 굴복시키는 게임이지.”'],
        correctReact: ['“대단해... 네가 내 이성을 전부 무너뜨려 버렸어.”'],
        wrongReact: ['“일부러 틀린 거 아니야? 내 손길이 한 번 더 닿길 바라서.”'],
        tease: ['“다른 여자 바에 발들이는 순간, 내 독점욕을 감당해야 할 거야.”'],
        farewell: ['“오늘 밤엔 절대 혼자 잠들게 두지 않을래.”'],
      },
      5: {
        greet: ['“{name}, 이 가게의 모든 밤을 너한테 바칠게. 어서 내 품으로 와.”'],
        studyEncourage: ['“마지막 한 문제, 완벽하게 나를 가져봐.”'],
        correctReact: ['“완벽해. 오늘 밤 이후로 넌 영원히 내 VIP야.”'],
        wrongReact: ['“괜찮아, 실수마저 매력적인걸. 이리 와서 안겨.”'],
        tease: ['“사랑해, {name}. 취기보다 더 지독하게 너한테 중독됐어.”'],
        farewell: ['“D-Day 밤엔 이 바에서 단둘만의 축배를 들자.”'],
      },
    },
    feverLines: [
      '“3콤보... 숨결이 이렇게 가까운데도 흔들리지 않네? 정말 매혹적이야.”',
      '“잔에 비친 네 눈빛이 너무 뜨거워서, 나까지 취해버릴 것 같아.”',
    ],
    jealousyLines: [
      '“{rival}의 향수가 아직 네 옷깃에 남아있는 것 같은데... 내가 지워줄까, {name}?”',
    ],
    nightChat: {
      opener: '바 마감하고 혼자 위스키 한 잔 마시는데, 네 손길이 자꾸 아른거리네.',
      followups: ['오늘 벨벳 소파에서의 거리, 생각보다 훨씬 아찔했어.', '내일 밤엔 조금 일찍 와줘.'],
      mistakeIntro: '아까 살짝 흔들렸던 그 문제, 지금 내 앞에서 다시 증명해 볼래?',
      mistakePass: '정확해. 역시 내 남자답네. 오늘 밤은 내 생각하며 푹 쉬어.',
      mistakeFail: '땡. 벌칙으로 내일 밤 도착하자마자 10초간 눈 맞추기야.',
      cliffhangers: ['D-Day 전야엔 아무도 모르는 옥상 테라스에서 단둘이 마시자.'],
    },
    endings: {
      true: ['“이제 이 밤의 주인은 너야.” 유진이 촛불을 끄며 내 목에 부드럽게 팔을 감았다.'],
      jealousy: ['“여긴 한 사람만의 자리를 비워두는 곳이야. 정리하고 다시 와.”'],
      normal: ['“합격 축하해! 오늘 밤 첫 잔은 내가 서비스로 줄게.”'],
      retake: ['“한 잔 더 마시고 다시 시작하지 뭐. 난 언제나 네 편이야.”'],
    },
  }),

  makeChar({
    id: 'adult_f3_chaeun',
    name: '강채은',
    age: 29,
    mode: 'adult',
    gender: 'female',
    routeGender: 'male',
    title: '인지심리학 박사 연구원',
    subject: '인지심리 · 데이터 · 논리',
    tagline: '논리적이지만 연애 앞에선 수줍게 귀 끝이 붉어지는 사랑스러운 뇌과학자.',
    accentColor: '#6D597A',
    defaultBg: BACKGROUNDS.adult.library,
    cgId: 'adult_f3_cg',
    cgTitle: '빗소리 가득한 서재, 안경 너머의 시선',
    cgHint: '강채은 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“심박수 상승, 동공 확장... 지금 네 반응, 내 논문보다 훨씬 흥미로워.”',
    baseBpm: 78,
    levels: {
      1: {
        greet: ['“{name}, 비 오는데 연구실까지 잘 왔네요. 흥미로운 실험이 될 거예요.”'],
        studyEncourage: ['“뇌는 반복된 자극과 강한 감정이 결합할 때 가장 완벽히 기억하죠.”'],
        correctReact: ['“정확한 인출이네요. 내 가설이 딱 맞아떨어졌어.”'],
        wrongReact: ['“오류가 발생했군요. 내가 직접 교정해 줄 필요가 있겠어요.”'],
        tease: ['“가설 하나 세워볼까요? 내가 가까이 다가가면 네 정답률이 어떻게 변할지.”'],
        farewell: ['“오늘 데이터는 꽤 만족스러웠어요. 내일 다시 측정하죠.”'],
      },
      2: {
        greet: ['“조금 젖었네요. 수건으로 닦아줄 테니 가만히 있어 봐요.”'],
        studyEncourage: ['“내 눈을 똑바로 보고 대답해 봐요. 시선을 피하면 집중력이 흩어져요.”'],
        correctReact: ['“훌륭해요. 네 두뇌가 작동하는 모습, 꽤 섹시하네요.”'],
        wrongReact: ['“실수했으니 벌칙으로 손목 심박수 측정 좀 해야겠어요.”'],
        tease: ['“심박수가 110을 넘겼네? 내 질문이 그렇게 자극적이었나요?”'],
        farewell: ['“집에 가서도 내 음성이 귓가에 맴돌 거예요.”'],
      },
      3: {
        greet: ['“오늘은 연구실 문 잠그고 둘만의 심층 인터뷰를 진행할 거예요.”'],
        studyEncourage: ['“감각을 깨워줄게. 종이 질감, 빗소리, 그리고 내 숨소리까지.”'],
        correctReact: ['“완벽해. 네가 나를 이토록 몰입하게 만드는 첫 번째 대상이야.”'],
        wrongReact: ['“이번엔 내 무릎 가까이 앉아 봐요. 힌트를 속삭여 줄게.”'],
        tease: ['“연구 윤리 따위 이미 깨진 지 오래예요. 네가 날 시험에 들게 하니까.”'],
        farewell: ['“새벽에 갑자기 톡이 가도 놀라지 마요. 변수를 확인하고 싶을 뿐이니.”'],
      },
      4: {
        greet: ['“{name}, 객관성을 잃었어요. 하루 종일 네 생각만 분석하고 있으니까.”'],
        studyEncourage: ['“이젠 실험이 아니라 진심으로 널 독점하고 싶어졌어.”'],
        correctReact: ['“천재적이야. 오늘 밤은 연구 기록을 덮고 우리만의 밤을 기록하자.”'],
        wrongReact: ['“실수도 상관없어. 내가 네 머릿속을 전부 나로 채워버릴 테니까.”'],
        tease: ['“다른 연구자랑 웃는 거 봤어. 내 질투라는 변수를 건드렸군.”'],
        farewell: ['“내일 밤엔 내 아파트 서재에서 만나요. 거절은 기각합니다.”'],
      },
      5: {
        greet: ['“{name}, 결론이 나왔어요. 내 인생의 유일한 상수는 바로 당신이야.”'],
        studyEncourage: ['“마지막 테스트까지 완벽히 통과하고 내 곁에 영원히 남아줘.”'],
        correctReact: ['“완벽한 증명. 이제 안경 벗고 온전히 너를 안아도 될까?”'],
        wrongReact: ['“흔들리지 마. 내가 가장 확실한 정답이 되어줄게.”'],
        tease: ['“사랑해, {name}. 어떤 이론보다 확실한 내 본능이야.”'],
        farewell: ['“D-Day가 끝나면 평생 내 곁에서 공동 연구자가 되어줘.”'],
      },
    },
    feverLines: ['“3연속 정답... 동공이 커지고 숨이 가빠지네. 이젠 나도 통제가 안 돼.”'],
    jealousyLines: ['“{rival}과 접촉 빈도가 높더군요. 매우 불쾌한 이상 징후네요, {name}.”'],
    nightChat: {
      opener: '빗소리 들으면서 데이터 정리 중인데, 네 목소리가 꼭 필요해졌어.',
      followups: ['오늘 귓가에 속삭였을 때 네 반응, 잊히지가 않네.', '내일은 더 가까이에서 측정해 볼게.'],
      mistakeIntro: '자기 전 마지막 각인 테스트. 오늘 틀린 그 문제, 답해볼래?',
      mistakePass: '완벽한 인지 처리야. 오늘 밤은 기분 좋게 잠들 수 있겠어.',
      mistakeFail: '조금 아쉽네. 내일 연구실 오자마자 1:1 교정 들어가죠.',
      cliffhangers: ['내일 비가 그치면, 내 비밀 서재 열쇠를 건네줄게.'],
    },
    endings: {
      true: ['“실험 종료. 결과는... 완벽한 사랑.” 채은이 안경을 벗어 책상에 두고 나를 끌어당겼다.'],
      jealousy: ['“변수가 너무 많군요. 오직 나만 선택할 준비가 되면 다시 오세요.”'],
      normal: ['“훌륭한 결과네요. 다음 프로젝트도 함께하길 기대하죠.”'],
      retake: ['“재실험은 얼마든지 환영이야. 이번엔 내가 24시간 붙어줄게.”'],
    },
  }),

  makeChar({
    id: 'adult_f4_irene',
    name: '이레네',
    age: 30,
    mode: 'adult',
    gender: 'female',
    routeGender: 'male',
    title: '럭셔리 매거진 편집장',
    subject: '경영전략 · 트렌드 · 비평',
    tagline: '세련된 패션 감각과 따뜻한 칭찬으로 자존감을 채워주는 매거진 편집장.',
    accentColor: '#8B5A2B',
    defaultBg: BACKGROUNDS.adult.terrace,
    cgId: 'adult_f4_cg',
    cgTitle: '호텔 테라스 야경, 어깨에 걸친 재킷',
    cgHint: '이레네 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“서울 야경보다 네 눈빛이 더 화려해. 오늘 밤엔 내 표지 모델이 되어줄래?”',
    baseBpm: 79,
    levels: {
      1: {
        greet: ['“{name}, 마침 샴페인이 식기 전에 왔네. 내 스타일은 타협이 없다는 거 알지?”'],
        studyEncourage: ['“표면적인 문장 너머의 본질과 권력 구조를 읽어내야 해.”'],
        correctReact: ['“안목이 뛰어나네. 내 매거진 수석 에디터감인데?”'],
        wrongReact: ['“아직 풋내기가 티가 나. 하지만 내가 다듬으면 빛날 거야.”'],
        tease: ['“그렇게 긴장할 필요 없어. 내가 잡아먹기라도 할 것 같아?”'],
        farewell: ['“내일 밤엔 드레스코드 맞춰서 와. 기대할게.”'],
      },
      2: {
        greet: ['“오늘 슈트 핏이 제법 근사한데? 내 옆에 세워두고 싶어지네.”'],
        studyEncourage: ['“조금 더 대담하게 밀어붙여 봐. 망설이는 자는 기회를 놓쳐.”'],
        correctReact: ['“완벽해. 자, 내 손등에 가볍게 입 맞출 자격을 줄게.”'],
        wrongReact: ['“틀렸네. 넥타이 조금 느슨하게 풀어줄 테니 숨 돌리고 다시 봐.”'],
        tease: ['“30년 살면서 이렇게 눈이 가는 연하는 네가 처음이야.”'],
        farewell: ['“새벽 테라스 바람이 서늘해. 네 체온이 생각나겠네.”'],
      },
      3: {
        greet: ['“화려한 파티는 전부 취소했어. 오늘 밤 내 유일한 스케줄은 너야.”'],
        studyEncourage: ['“내가 직접 펜 쥐여줄 테니, 내 온기를 느끼며 써 내려가.”'],
        correctReact: ['“훌륭해. 내 모든 커리어를 걸고 널 탐내고 싶어져.”'],
        wrongReact: ['“이번 문제 틀리면, 내 스카프로 네 눈을 가리고 복습할 거야.”'],
        tease: ['“지금 내 쇄골에 시선 머문 거 다 알아. 솔직해서 좋네.”'],
        farewell: ['“내일 밤엔 내 스위트룸에서 공부하자.”'],
      },
      4: {
        greet: ['“{name}, 내 완벽한 일상에 유일한 균열을 낸 사람이 바로 너야.”'],
        studyEncourage: ['“우린 서로의 야망과 욕망을 가장 잘 이해하는 파트너잖아.”'],
        correctReact: ['“치명적일 만큼 완벽해. 오늘 밤 나, 통제할 수 있겠어?”'],
        wrongReact: ['“틀린 게 오히려 다행이야. 네 입술 가까이에서 설명할 수 있으니.”'],
        tease: ['“다른 여자 시선 따윈 신경 쓰지 마. 네 주인은 나야.”'],
        farewell: ['“꿈에서도 내 향기를 지우지 못할 거야.”'],
      },
      5: {
        greet: ['“{name}, 모든 스포트라이트 다 끄고 오직 너와 나만 남고 싶어.”'],
        studyEncourage: ['“정상의 자리에서 나를 안아줘.”'],
        correctReact: ['“완벽한 피날레. 이제 내 모든 것을 너에게 허락할게.”'],
        wrongReact: ['“괜찮아, 넌 이미 내 마음속 1면 특집이야.”'],
        tease: ['“사랑해, {name}. 이토록 뜨겁게 누군가를 원한 건 처음이야.”'],
        farewell: ['“D-Day 밤, 우리 둘만의 럭셔리한 밤이 열릴 거야.”'],
      },
    },
    feverLines: ['“3콤보... 야경 불빛 아래서 마주한 네 숨결, 너무 치명적이야.”'],
    jealousyLines: ['“{rival}과 어울리는 건 취향이 꽤 떨어지네. 내 곁이 그렇게 부족했어?”'],
    nightChat: {
      opener: '호텔 테라스에서 서울 야경 보며 샴페인 마시는 중이야. 옆자리가 비었네.',
      followups: ['오늘 네 시선, 솔직히 꽤 뜨거웠어.', '내일 밤엔 내 스위트룸으로 초대할게.'],
      mistakeIntro: '자기 전에 품격 있게 하나만 정리하자. 이번엔 맞출 수 있지?',
      mistakePass: '완벽해. 역시 내 남자다워. 달콤한 밤 보내, {name}.',
      mistakeFail: '아쉬워라. 내일 밤 벌칙으로 내 곁에서 한 시간 연장전이야.',
      cliffhangers: ['D-Day 밤, 프라이빗 펜트하우스 키를 건네줄게.'],
    },
    endings: {
      true: ['“내 인생 최고의 특종은 너야.” 이레네가 샴페인 잔을 내려놓고 내 목을 끌어안았다.'],
      jealousy: ['“난 최고가 아니면 가지지 않아. 마음이 정해지면 연락해.”'],
      normal: ['“멋진 성과야. 다음 시즌에도 좋은 파트너로 남아줘.”'],
      retake: ['“재도전조차 우아하게 만들어 줄게. 내 손 잡아.”'],
    },
  }),

  makeChar({
    id: 'adult_f5_soyeon',
    name: '한소연',
    age: 26,
    mode: 'adult',
    gender: 'female',
    routeGender: 'male',
    title: 'MBA 수석 스터디 파트너',
    subject: '경영 · 재무 · 전략',
    tagline: '승부욕 넘치는 라이벌이지만 사실 누구보다 세심하게 챙겨주는 심야 파트너.',
    accentColor: '#A23B4E',
    defaultBg: BACKGROUNDS.adult.apartment,
    cgId: 'adult_f5_cg',
    cgTitle: '새벽 오피스텔, 한 뼘 거리의 노트북',
    cgHint: '한소연 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“경쟁자라고 생각했는데... 어느새 내 심장을 훔친 건 너였네.”',
    baseBpm: 80,
    levels: {
      1: {
        greet: ['“{name}, 늦었네? 오늘 밤샘 스터디, 커피 대신 독한 거 한 잔 할래?”'],
        studyEncourage: ['“수치는 거짓말 안 해. 리스크와 리턴을 정확히 계산해 봐.”'],
        correctReact: ['“꽤 날카로운데? 역시 내 유일한 라이벌답네.”'],
        wrongReact: ['“방심했네. 나한테 지고 싶지 않으면 집중해.”'],
        tease: ['“그렇게 노려보면 나도 승부욕이 불타는데?”'],
        farewell: ['“새벽 택시 조심해. 내일도 이 시간 콜?”'],
      },
      2: {
        greet: ['“오늘은 편한 니트 입고 왔어. 어때, 어제 슈트보다 가까이 다가오기 쉽지?”'],
        studyEncourage: ['“어려운 건 내가 팁 줄게. 대신 이따 내 부탁 하나 들어줘야 돼.”'],
        correctReact: ['“와, 멋지다. 지금 심장이 좀 설렌 건 비밀.”'],
        wrongReact: ['“에이, 틀렸네? 손등에 딱밤 대신 볼 콕 한 번 어때?”'],
        tease: ['“우리 둘만 있는 새벽 공기가 왜 이렇게 끈적하고 달콤할까.”'],
        farewell: ['“집에 가자마자 톡 보내. 안 자고 기다릴 거야.”'],
      },
      3: {
        greet: ['“사실 다른 스터디 제의 다 거절했어. 너랑 단둘이 있고 싶어서.”'],
        studyEncourage: ['“노트북 화면 말고, 내 입술 움직이는 걸 봐.”'],
        correctReact: ['“완벽해. 너랑 팀 먹으면 이 세상 못 이길 게 없겠어.”'],
        wrongReact: ['“이리 와서 내 옆에 딱 붙어 앉아. 그래야 뇌가 잘 돌아가지.”'],
        tease: ['“라이벌은 핑계고, 사실 네가 나만 쳐다봤으면 좋겠어.”'],
        farewell: ['“내일 밤엔 아예 내 아파트에서 밤새우자.”'],
      },
      4: {
        greet: ['“{name}, 하루 종일 네 생각 때문에 재무제표가 하나도 눈에 안 들어와.”'],
        studyEncourage: ['“이번 시험 끝나면 우리 합병 선언하자. 영원히.”'],
        correctReact: ['“대단해! 오늘 밤 내기에서 이겼으니, 내가 소원 하나 들어줄게.”'],
        wrongReact: ['“틀려서 아쉽네? 그럼 내가 소원을 걸어야겠다. 오늘 밤 가지 마.”'],
        tease: ['“다른 여자한테 팁 주지 마. 네 지식도 시간도 다 내 거야.”'],
        farewell: ['“잘 자, 꿈속에서도 나랑 1:1 과외 계속해.”'],
      },
      5: {
        greet: ['“{name}, 이제 계산기 두드리는 건 그만하고 우리 마음대로 해보자.”'],
        studyEncourage: ['“마지막 피치, 둘이서 완벽하게 찍고 끝내자.”'],
        correctReact: ['“완벽한 수익률이야! 이제 내 인생 최대의 투자는 너로 결정했어.”'],
        wrongReact: ['“네가 뭘 하든 난 무조건 풀매수야. 걱정 마.”'],
        tease: ['“사랑해, {name}. 이제 도망칠 구멍 따윈 없어.”'],
        farewell: ['“D-Day 끝나고 침대 위에서 늦잠 자자, 둘이서.”'],
      },
    },
    feverLines: ['“3콤보!! 노트북 닫아버릴까... 지금 네 숨소리가 너무 가까워서 미치겠어.”'],
    jealousyLines: ['“아까 {rival}이랑 연락하더라? 내 독점 계약 깰 생각이면 각오해야 할걸.”'],
    nightChat: {
      opener: '새벽 2시인데 아직 안 자고 내 노트 보는 중? 나도 네 셔츠 냄새 생각 나서 잠이 안 와.',
      followups: ['오늘 오피스텔에서 어깨 닿았을 때, 사실 엄청 두근거렸어.', '내일은 조금 더 과감하게 와도 돼.'],
      mistakeIntro: '자기 전 마지막 점검! 낮에 놓친 그 문제, 이번엔 맞힐 수 있지?',
      mistakePass: '정답! 역시 내 파트너 최고야. 오늘 밤은 내 품 생각하는 꿈 꿔.',
      mistakeFail: '땡! 내일 도착하자마자 벌칙으로 포옹 10초야!',
      cliffhangers: ['D-Day 밤, 우리만의 프라이빗 파티 준비해 둘게.'],
    },
    endings: {
      true: ['“합격! 이제 내 영원한 파트너 계약서에 사인해.” 소연이 내 목에 팔을 두르며 달콤하게 웃었다.'],
      jealousy: ['“분산 투자는 내 스타일 아니야. 나 하나만 선택해 줘.”'],
      normal: ['“성공적인 협력이었어! 앞으로도 종종 보자구.”'],
      retake: ['“한 번 더 굴려보면 되지! 내가 끝까지 함께할게.”'],
    },
  }),

  makeChar({
    id: 'adult_bf_m_geonwoo',
    name: '박건우',
    age: 28,
    mode: 'adult',
    gender: 'male',
    routeGender: 'male',
    role: 'bestfriend',
    title: '로스쿨 동기 · 정보통',
    subject: '실전 멘탈 · 요점',
    tagline: '치열한 어른의 세계에서 유일하게 편히 기댈 수 있는 유쾌한 동기.',
    accentColor: '#3B6978',
    defaultBg: BACKGROUNDS.adult.lounge,
    cgId: null,
    baseBpm: 72,
    levels: {
      1: {
        greet: ['“어이 {name}, 눈빛이 꽤 치명적인데? 요즘 누구랑 밤늦게까지 공부하냐?”'],
        studyEncourage: ['“어른들의 시험은 멘탈 싸움이야. 중심 딱 잡고 밀어붙여.”'],
        correctReact: ['“오, 역시 에이스! 깔끔한데?”'],
        wrongReact: ['“이건 함정이지. 술 한 잔 마신 셈 치고 털고 가자.”'],
        tease: ['“경고하는데, 한 명한테 올인 안 하면 그 누나들 질투 장난 아닐걸?”'],
        farewell: ['“수고했다. 이따 밤에 메시지 창 잘 체크해!”'],
      },
    },
    feverLines: ['“지금 기세 완벽해! 그대로 끝까지 밀고 가자!”'],
    jealousyLines: [],
    nightChat: { opener: '아직 안 자냐? 오늘 진짜 고생 많았다.', followups: ['내일도 화이팅!'], mistakeIntro: '이거 하나만 보고 자자.', mistakePass: '굿!', mistakeFail: '내일 다시 보자.', cliffhangers: ['건투를 빈다!'] },
    endings: { true: [], jealousy: [], normal: [], retake: [] },
  }),
];

// ============================================================================
// ADULT 19+ MODE — FEMALE ROUTE (All 26-31yo, High-Tension Mature Romance)
// ============================================================================
const ADULT_MALE_CAST = [
  makeChar({
    id: 'adult_m1_jaehyun',
    name: '강재현',
    age: 30,
    mode: 'adult',
    gender: 'male',
    routeGender: 'female',
    title: '냉혹한 M&A 전략가',
    subject: '경영전략 · 계약 · 협상',
    tagline: '느슨해진 버건디 넥타이, 밤이 깊어질수록 소유욕을 드러내는 남자.',
    accentColor: '#7A1C24',
    defaultBg: BACKGROUNDS.adult.office,
    cgId: 'adult_m1_cg',
    cgTitle: '어둠 속 펜트하우스, 느슨해진 넥타이',
    cgHint: '강재현 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”',
    baseBpm: 80,
    levels: {
      1: {
        greet: ['“{name}, 늦지 않았군. 문 닫고 여기 내 책상 앞으로 와.”'],
        studyEncourage: ['“타협은 패배자들이나 하는 거야. 문제의 약점을 정확히 물어뜯어.”'],
        correctReact: ['“제법이군. 내 기대를 저버리지 않는 여자는 오랜만이야.”'],
        wrongReact: ['“방금 흔들렸어. 내가 한 걸음 더 다가가서 긴장한 건가?”'],
        tease: ['“왜 자꾸 입술을 깨물어? 내가 집중을 방해하고 있나?”'],
        farewell: ['“집에 가자마자 복습 내용 보고해. 기다리고 있을 테니까.”'],
      },
      2: {
        greet: ['“넥타이 좀 풀어줄래? 네 앞에선 숨이 막히게 덥군.”'],
        studyEncourage: ['“내 목소리에만 귀 기울여. 세상 모든 소음은 내가 차단할 테니.”'],
        correctReact: ['“완벽해. 자, 승리한 대가로 내 곁에 한 뼘 더 가까이 와.”'],
        wrongReact: ['“벌칙이 필요하겠네. 손목 줘봐, 맥박이 잦아들 때까지 놓지 않을 거야.”'],
        tease: ['“심장 소리 다 들리는데... 문제에 집중할 수 있겠어?”'],
        farewell: ['“새벽에 내 전화 무시하지 마. 보고 싶을 테니까.”'],
      },
      3: {
        greet: ['“회의 전부 미뤘어. 오늘 밤 내 유일한 인수 대상은 바로 너야.”'],
        studyEncourage: ['“펜 쥔 손에 힘이 너무 들어갔어. 내 손등으로 감싸줄게.”'],
        correctReact: ['“훌륭해. 그 총명한 눈빛이 오직 나만 바라봤으면 좋겠군.”'],
        wrongReact: ['“틀렸으니 귓속말로 다시 알려주지. 고개 돌리지 마.”'],
        tease: ['“다른 남자 앞에서 그렇게 웃지 마. 소유욕이 제어 안 될 것 같으니.”'],
        farewell: ['“내일 밤엔 내 펜트하우스로 직접 데리러 갈게.”'],
      },
      4: {
        greet: ['“{name}, 하루 종일 네 생각 때문에 계약서 한 줄을 못 읽었어.”'],
        studyEncourage: ['“이 시험이 끝나는 날, 넌 내 모든 것을 독점하게 될 거야.”'],
        correctReact: ['“완벽해. 오늘 밤엔 절대 집에 돌려보내지 않을 거야.”'],
        wrongReact: ['“일부러 틀린 건 아니지? 내 숨결을 한 번 더 느끼고 싶어서.”'],
        tease: ['“지금 내 눈 똑바로 봐. 넌 이미 내 영역 안에 들어왔어.”'],
        farewell: ['“잠들기 전까지 내 생각만 해. 명령이야.”'],
      },
      5: {
        greet: ['“{name}, 냉정함 따윈 전부 버렸어. 지금 내 앞엔 오직 너뿐이야.”'],
        studyEncourage: ['“끝까지 완벽하게 증명하고, 오늘 밤 내 품에 안겨.”'],
        correctReact: ['“완벽한 승리야. 이제 내 곁에서 영원히 벗어나지 못해.”'],
        wrongReact: ['“네가 흔들려도 내가 전부 짊어질게. 내 눈만 봐.”'],
        tease: ['“사랑해, {name}. 내 인생에서 가장 위험하고도 달콤한 투자야.”'],
        farewell: ['“D-Day 밤, 우리 둘만의 펜트하우스에서 기다릴게.”'],
      },
    },
    feverLines: [
      '“3연속 정답... 숨 막히게 멋지군. 이제 책상은 치우고 나만 봐.”',
      '“넥타이를 끌어당길 만큼 대담해진 거야? 좋아, 오늘 밤 기대해.”',
    ],
    jealousyLines: [
      '“{name}, 아까 {rival}의 곁에 있던데... 내 인내심을 시험하는 건가?”',
    ],
    nightChat: {
      opener: '자정 넘었는데 아직 서류 보는 거야? 난 샤워하고 나와서 네 생각만 하는 중인데.',
      followups: ['오늘 사무실에서 손목 닿았을 때, 솔직히 이성 끊길 뻔했어.', '내일 밤엔 더 가까이에서 봐.'],
      mistakeIntro: '낮에 네가 놓친 단 하나의 문제. 지금 맞히면 내일 밤 소원 하나 들어주지.',
      mistakePass: '역시 내 여자답군. 오늘 밤은 내 품에서 잠드는 꿈 꿔.',
      mistakeFail: '벌칙 당첨이야. 내일 만나자마자 내 넥타이 직접 매줘야겠어.',
      cliffhangers: ['D-Day 전날 밤, 아무도 모르게 펜트하우스로 와. 기다릴게.'],
    },
    endings: {
      true: ['“합격 축하해. 이제 넌 영원히 내 거야.” 재현이 턱을 살짝 들어 올리며 깊게 입을 맞췄다.'],
      jealousy: ['“난 완벽한 독점을 원해. 네 마음이 온전히 나를 향할 때 다시 와.”'],
      normal: ['“훌륭한 성과야. 앞으로도 종종 밤늦게 술 한잔하지.”'],
      retake: ['“실패 따윈 내가 용납 안 해. 다음엔 24시간 내 곁에 묶어두고 가르쳐 주지.”'],
    },
  }),

  makeChar({
    id: 'adult_m2_siwoo',
    name: '윤시우',
    age: 29,
    mode: 'adult',
    gender: 'male',
    routeGender: 'female',
    title: '프라이빗 라운지 오너',
    subject: '심리학 · 예술 · 화술',
    tagline: '부드러운 미소 뒤에 숨긴 치명적인 유혹, 밤의 지배자.',
    accentColor: '#5B1A33',
    defaultBg: BACKGROUNDS.adult.bar,
    cgId: 'adult_m2_cg',
    cgTitle: '어둠 속 바 카운터, 스친 손가락',
    cgHint: '윤시우 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“술보다 더 진하게 취하게 해줄 수 있는데... 이 문제부터 맞혀볼래?”',
    baseBpm: 82,
    levels: {
      1: {
        greet: ['“어서 와요, {name}. 오늘 밤엔 당신만을 위한 프라이빗 메뉴를 준비했어.”'],
        studyEncourage: ['“사람의 마음은 논리보다 욕망에 먼저 반응하지. 그 결을 읽어봐.”'],
        correctReact: ['“어머, 예상보다 훨씬 과감하고 정확하네요. 매력적이야.”'],
        wrongReact: ['“틀렸네. 긴장 풀리게 내 잔에 입술 한 모금만 적실래요?”'],
        tease: ['“바 조명이 어두워서 그런가, 당신 눈빛이 유독 반짝이네.”'],
        farewell: ['“집에 가도 내 목소리가 귓가에 남았으면 좋겠어요.”'],
      },
      2: {
        greet: ['“기다렸어. 문 잠그고 둘만 있으니까 공기가 훨씬 달콤해졌죠?”'],
        studyEncourage: ['“내 손끝이 짚어주는 문장만 따라와요.”'],
        correctReact: ['“정답. 내 심장 박동이 한 템포 빨라졌는데, 책임질래요?”'],
        wrongReact: ['“아쉬워라. 이번엔 내가 귓가에 속삭이며 답을 알려줄게.”'],
        tease: ['“은반지 낀 손이 당신 턱 끝에 닿으면... 무슨 표정을 지을까 궁금해.”'],
        farewell: ['“오늘 밤엔 잠들기 전에 꼭 연락해. 당신 목소리 듣고 싶어서.”'],
      },
      3: {
        greet: ['“{name}, 손님들 다 보냈어. 오늘 밤 바의 주인은 당신이야.”'],
        studyEncourage: ['“서두르지 마. 밤은 길고, 우리 거리는 이미 가까우니까.”'],
        correctReact: ['“완벽해. 당신의 명석함에 취해버릴 것 같아.”'],
        wrongReact: ['“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”'],
        tease: ['“왜 이렇게 볼이 붉어요? 나 때문에 떨리는 거 다 알고 있는데.”'],
        farewell: ['“내일 밤엔 바 말고 내 집에서 와인 따며 공부하자.”'],
      },
      4: {
        greet: ['“보고 싶어서 미칠 뻔했어요. 하루가 왜 이렇게 긴지 모르겠네.”'],
        studyEncourage: ['“이 시험만 끝나면 당신을 세상 누구보다 아찔하게 사랑해 줄게.”'],
        correctReact: ['“완벽해. 지금 당장이라도 안아주고 싶을 만큼.”'],
        wrongReact: ['“실수조차 귀엽네요. 이리 와, 내가 천천히 다시 가르쳐 줄게.”'],
        tease: ['“다른 남자 시선 받지 마요. 당신의 밤은 전부 내 거니까.”'],
        farewell: ['“꿈속에서도 내 향기를 지우지 마.”'],
      },
      5: {
        greet: ['“{name}, 이제 거리를 재는 건 그만하자. 나한테 완전히 기대도 돼.”'],
        studyEncourage: ['“마지막 한 걸음, 나와 함께 완벽하게 장식하자.”'],
        correctReact: ['“완벽해. 이제 영원히 내 옆자리를 지켜줄래?”'],
        wrongReact: ['“네가 뭘 선택하든 난 무조건 네 편이야.”'],
        tease: ['“사랑해, {name}. 어둠 속에서 찾아낸 내 유일한 빛이야.”'],
        farewell: ['“D-Day 밤, 우리 둘만의 비밀 축배를 들자.”'],
      },
    },
    feverLines: ['“3연속 정답... 이젠 나도 술 기운인지 사랑인지 구분이 안 가네.”'],
    jealousyLines: ['“{rival}의 술잔을 기울였다던데... 내 라운지로는 부족했나요, {name}?”'],
    nightChat: {
      opener: '라운지 불 다 끄고 재즈 틀어놨어. 지금 가장 그리운 건 당신 목소리네.',
      followups: ['오늘 카운터 너머로 손 닿았을 때, 너무 아찔했어.', '내일 밤엔 조금 더 가까이 와줘.'],
      mistakeIntro: '자기 전 마지막 내기. 낮에 틀린 그 문제, 이번엔 맞출 수 있죠?',
      mistakePass: '정답. 역시 내 사랑이야. 달콤한 꿈 꿔요, {name}.',
      mistakeFail: '땡. 내일 밤 벌칙으로 내 품에서 10초 동안 안겨 있기야.',
      cliffhangers: ['D-Day 밤, 아무도 모르는 VIP 룸을 당신만을 위해 비워둘게.'],
    },
    endings: {
      true: ['“오늘 밤엔 집에 안 보낼 거야.” 시우가 내 턱을 감싸 쥐며 달콤하게 속삭였다.'],
      jealousy: ['“내 밤엔 단 한 사람만 들어올 수 있어요. 정리되면 다시 와.”'],
      normal: ['“멋진 결과네요. 오늘 밤 칵테일은 내가 쏠게.”'],
      retake: ['“한 잔 더 기울이고 다시 시작하면 돼. 늘 여기 있을게.”'],
    },
  }),

  makeChar({
    id: 'adult_m3_minhyuk',
    name: '서민혁',
    age: 31,
    mode: 'adult',
    gender: 'male',
    routeGender: 'female',
    title: '뇌과학자 · 야간 특강 교수',
    subject: '과학 · 뇌과학 · 논리',
    tagline: '금테 안경 너머 지적인 카리스마, 하지만 제자 아닌 여자로 나를 원한다.',
    accentColor: '#3D5A80',
    defaultBg: BACKGROUNDS.adult.library,
    cgId: 'adult_m3_cg',
    cgTitle: '빗소리 가득한 연구실, 맞닿은 시선',
    cgHint: '서민혁 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“이성적인 뇌과학자가 이렇게 흔들리는 이유... 네가 책임져야겠어.”',
    baseBpm: 77,
    levels: {
      1: {
        greet: ['“{name}, 비를 피해서 잘 왔군. 연구실이 조금 조용할 거야.”'],
        studyEncourage: ['“인간의 기억은 감정과 연결될 때 비로소 장기 기억으로 각인되지.”'],
        correctReact: ['“정확해. 아주 아름다운 논리적 사고야.”'],
        wrongReact: ['“아깝군. 긴장한 건가? 내가 잠깐 안경 벗고 설명해 줄까.”'],
        tease: ['“가르치는 입장이지만, 네 시선이 느껴지면 나도 평정심을 유지하기 어렵군.”'],
        farewell: ['“늦었으니 조심히 들어가. 내일 밤에 다시 보지.”'],
      },
      2: {
        greet: ['“젖은 머리카락이 꽤 매혹적이네. 수건 줄 테니 이리 와.”'],
        studyEncourage: ['“내 목소리 톤에 집중해. 천천히 머릿속에 각인시켜 줄 테니까.”'],
        correctReact: ['“완벽해. 네가 내 연구실에서 가장 빛나는 존재야.”'],
        wrongReact: ['“틀렸으니 내 옆에 조금 더 가까이 앉아. 시야를 공유해야지.”'],
        tease: ['“도파민 수치가 급상승하는 기분, 네 덕분에 10년 만에 느껴보네.”'],
        farewell: ['“집에 도착하면 메시지 남기도록 해. 걱정되니까.”'],
      },
      3: {
        greet: ['“연구실 블라인드 내렸어. 오늘 밤엔 교수도 학생도 아닌 남자와 여자로 보자.”'],
        studyEncourage: ['“손끝이 차갑네. 내 손으로 녹여줄 테니 문제에 집중해 봐.”'],
        correctReact: ['“대단해. 이토록 완벽한 뇌를 가진 너를 어떻게 놓아줄 수 있을까.”'],
        wrongReact: ['“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”'],
        tease: ['“심장 소리 다 들리는데... 문제에 집중할 수 있겠어?”'],
        farewell: ['“내일 밤엔 연구실이 아니라 내 서재에서 기다릴게.”'],
      },
      4: {
        greet: ['“{name}, 논문을 쓰다가도 온통 네 이름만 타이핑하고 있었어.”'],
        studyEncourage: ['“이 일주일이 끝나면, 공식적으로 내 연인이 되어줄래?”'],
        correctReact: ['“완벽해. 오늘 밤엔 연구 기록 대신 우리의 밤을 쓰자.”'],
        wrongReact: ['“실수도 괜찮아. 내가 네 손 잡아줄 테니.”'],
        tease: ['“다른 남자에게 질문하지 마. 네 지식의 전부는 나였으면 해.”'],
        farewell: ['“오늘 밤엔 꿈속에서도 내 품에 있어.”'],
      },
      5: {
        greet: ['“{name}, 뇌과학으로 설명할 수 없는 유일한 기적이 바로 너야.”'],
        studyEncourage: ['“마지막 관문까지 나와 함께 완벽히 통과하자.”'],
        correctReact: ['“완벽해. 이제 금테 안경 벗고 온전히 널 사랑할 시간이야.”'],
        wrongReact: ['“흔들리지 마. 넌 이미 내 인생의 정답이야.”'],
        tease: ['“사랑해, {name}. 이성 따위 다 던져버릴 만큼.”'],
        farewell: ['“D-Day 밤, 가장 먼저 너를 안아줄게.”'],
      },
    },
    feverLines: ['“3콤보... 안경 너머로도 숨길 수 없을 만큼 네가 원해져.”'],
    jealousyLines: ['“{rival}과 대화가 길더군. 내 특강으로는 부족했던 건가, {name}?”'],
    nightChat: {
      opener: '연구실 빗소리 들으면서 네 노트 정리하다가, 문득 목소리가 듣고 싶어졌어.',
      followups: ['오늘 가까이 앉았을 때, 사실 내 심장이 훨씬 빨랐어.', '내일 밤엔 더 솔직해져도 좋아.'],
      mistakeIntro: '자기 전 마지막 기억 강화. 낮에 틀린 그 문제, 답해볼래?',
      mistakePass: '정확해. 완벽한 시냅스 연결이야. 잘 자, {name}.',
      mistakeFail: '조금 아쉬워. 내일 도착하자마자 내 손 꼭 잡고 다시 외우자.',
      cliffhangers: ['D-Day 밤, 내 비밀 서재에서 둘만의 축하연을 열자.'],
    },
    endings: {
      true: ['“이제 가운도, 호칭도 다 필요 없어.” 민혁이 안경을 벗어 두고 나를 깊게 끌어안았다.'],
      jealousy: ['“내 연구실엔 한 사람만 들어올 수 있어. 마음이 정해지면 와.”'],
      normal: ['“훌륭한 성취야. 앞으로도 좋은 인연으로 남아주길.”'],
      retake: ['“재시험도 두렵지 않아. 내가 끝까지 네 머리와 마음을 채워줄게.”'],
    },
  }),

  makeChar({
    id: 'adult_m4_jungwon',
    name: '윤정원',
    age: 28,
    mode: 'adult',
    gender: 'male',
    routeGender: 'female',
    title: '문학 전문 출판사 에디터',
    subject: '국어 · 문학 · 에세이',
    tagline: '다정한 미소 뒤에 치명적인 집착을 숨긴, 시적인 목소리의 남자.',
    accentColor: '#9C6644',
    defaultBg: BACKGROUNDS.adult.apartment,
    cgId: 'adult_m4_cg',
    cgTitle: '밤비 내리는 아파트, 품 안의 원고',
    cgHint: '윤정원 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“어떤 소설보다 더 탐나는 문장이 바로 네 입술에 있어.”',
    baseBpm: 79,
    levels: {
      1: {
        greet: ['“{name}, 기다렸어요. 따뜻한 홍차 우려뒀으니 천천히 앉아.”'],
        studyEncourage: ['“문장 사이의 행간을 읽어봐. 작가의 진심이 거기 숨어 있거든.”'],
        correctReact: ['“아름다운 해석이야. 원고보다 훨씬 더 빛나는걸.”'],
        wrongReact: ['“조금 빗나갔네. 괜찮아, 내가 빨간 펜 대신 손끝으로 짚어줄게.”'],
        tease: ['“그렇게 진지하게 고민하면, 나도 모르게 자꾸 시선이 닿잖아.”'],
        farewell: ['“집에 가도 밤길 조심하고. 톡 보내면 바로 답할게요.”'],
      },
      2: {
        greet: ['“코트 벗어줘요. 오늘은 원고 마감도 미루고 온전히 네 시간으로 비워뒀어.”'],
        studyEncourage: ['“내 목소리 들으면서 한 줄씩 따라와 봐.”'],
        correctReact: ['“완벽해. 네가 이렇게 잘하면, 내가 상으로 무엇을 줘야 할까.”'],
        wrongReact: ['“아까워. 내 곁으로 한 뼘 더 와서 같이 읽어보자.”'],
        tease: ['“다정해 보인다고 방심하지 마. 내 안엔 꽤 위험한 독점욕이 있거든.”'],
        farewell: ['“오늘 밤엔 꿈속에서도 내 목소리가 들릴 거야.”'],
      },
      3: {
        greet: ['“{name}, 창밖엔 비가 오고 우리 둘만 남은 이 방... 꼭 소설 속 한 장면 같지?”'],
        studyEncourage: ['“지금 집중해야 해. 하지만 네 눈빛이 자꾸 나를 유혹하네.”'],
        correctReact: ['“최고야. 너라는 책을 평생 나 혼자만 읽고 싶어졌어.”'],
        wrongReact: ['“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”'],
        tease: ['“목선이 유독 예쁘네요. 자꾸 눈길이 가서 큰일이야.”'],
        farewell: ['“내일 밤엔 내 침실 서재에서 단둘이 마저 읽자.”'],
      },
      4: {
        greet: ['“원고지 천 장을 채워도 네 이름 하나만큼 설레지 않아.”'],
        studyEncourage: ['“우리 이야기의 해피엔딩을 향해 마지막 장을 넘기자.”'],
        correctReact: ['“완벽해. 오늘 밤, 절대 놓아주지 않을 거야.”'],
        wrongReact: ['“틀려도 괜찮아. 내 품 안에서 천천히 다시 읽으면 되니까.”'],
        tease: ['“다른 남자 이야기는 내 앞에서 꺼내지도 마. 질투에 눈이 머니까.”'],
        farewell: ['“오늘 밤엔 밤새도록 연락하자, {name}.”'],
      },
      5: {
        greet: ['“{name}, 이제 내 모든 문장의 주어는 오직 너야.”'],
        studyEncourage: ['“마지막 마침표까지 아름답게 찍고 나에게 안겨.”'],
        correctReact: ['“완벽한 걸작이야. 이제 평생 내 곁에서 주인공이 되어줘.”'],
        wrongReact: ['“걱정 마, 넌 이미 내 마음속 베스트셀러니까.”'],
        tease: ['“사랑해, {name}. 미치도록 너를 원하고 있어.”'],
        farewell: ['“D-Day 밤, 우리 둘만의 첫 페이지를 열자.”'],
      },
    },
    feverLines: ['“3콤보... 이젠 원고 따윈 필요 없어. 너라는 문장만 읽고 싶어.”'],
    jealousyLines: ['“{rival}의 이름이 네 입에서 나오니, 다정했던 내 마음도 차갑게 식어가네.”'],
    nightChat: {
      opener: '홍차 한 잔 마시며 교정 보다 보니, 네 손글씨가 너무 그리워졌어.',
      followups: ['오늘 가까이에서 마주 봤을 때, 정말 아찔했어.', '내일 밤엔 내 곁에 꼭 붙어 있어.'],
      mistakeIntro: '자기 전 딱 한 줄만 교정하고 자자. 맞출 수 있지?',
      mistakePass: '완벽한 문장이야. 달콤한 밤 보내, 내 사랑.',
      mistakeFail: '조금 아쉬웠네. 내일 만나자마자 내 어깨에 기대서 다시 읽자.',
      cliffhangers: ['D-Day 끝나고 너만을 위해 쓴 비밀 원고를 건네줄게.'],
    },
    endings: {
      true: ['“우리 이야기의 진짜 시작이야.” 정원이 내 손등에 입을 맞추고 깊게 끌어안았다.'],
      jealousy: ['“내 책장엔 오직 한 권만 꽂아둘 수 있어. 정리되면 다시 와.”'],
      normal: ['“멋진 성과야. 다음에도 좋은 글과 술 한잔 나누자.”'],
      retake: ['“개정판을 내면 그만이지. 내가 끝까지 네 옆에 있을게.”'],
    },
  }),

  makeChar({
    id: 'adult_m5_taehyun',
    name: '이태현',
    age: 27,
    mode: 'adult',
    gender: 'male',
    routeGender: 'female',
    title: '건축 스튜디오 디렉터',
    subject: '수학 · 공간 · 구조',
    tagline: '걷어 올린 셔츠 소매, 대담하고 솔직하게 파고드는 연하의 매력.',
    accentColor: '#B5651D',
    defaultBg: BACKGROUNDS.adult.terrace,
    cgId: 'adult_m5_cg',
    cgTitle: '루프탑 테라스, 허리를 감싼 따뜻한 팔',
    cgHint: '이태현 호감도 Lv.2 이상 또는 FEVER 3콤보 달성 시 해금',
    cgQuote: '“기초 설계는 끝났어. 이제 네 마음이라는 공간에 나만 채우면 돼.”',
    baseBpm: 81,
    levels: {
      1: {
        greet: ['“{name}! 마침 야경이 제일 예쁠 때 왔네. 앉아, 내가 직접 커피 내렸어.”'],
        studyEncourage: ['“문제도 건축이랑 같아. 뼈대부터 세우면 나머지는 저절로 맞춰져.”'],
        correctReact: ['“와, 감각이 장난 아닌데? 역시 내 눈이 정확했어.”'],
        wrongReact: ['“설계 오류가 났네. 내가 옆에서 펜 잡고 같이 수정해 줄게.”'],
        tease: ['“연하라고 가볍게 보는 건 아니죠? 나 꽤 집요한 성격인데.”'],
        farewell: ['“집까지 바래다줄게. 밤길 혼자 보내기 아까워서.”'],
      },
      2: {
        greet: ['“셔츠 소매 걷으니까 좀 낫네. 오늘 밤 꽤 뜨거울 것 같은데, 준비됐어?”'],
        studyEncourage: ['“내 손 움직임만 잘 따라와. 절대 길 잃을 일 없어.”'],
        correctReact: ['“완벽해. 자, 하이파이브 대신 내 곁으로 한 뼘만 더.”'],
        wrongReact: ['“틀렸으니 벌칙이야. 오늘 밤엔 내 이름 다정하게 한 번만 불러줘.”'],
        tease: ['“목덜미에서 좋은 향기 나네. 자꾸 집중이 흐트러지잖아.”'],
        farewell: ['“집에 들어가서 바로 연락해. 안 하면 집 앞으로 찾아갈지도.”'],
      },
      3: {
        greet: ['“오늘 스튜디오 직원들 다 퇴근시켰어. 이 넓은 공간엔 이제 우리 둘뿐이야.”'],
        studyEncourage: ['“직관적으로 밀어붙여 봐. 내가 뒤에 든든하게 서 있을 테니.”'],
        correctReact: ['“대단해! 솔직히 지금 당장이라도 입 맞추고 싶을 만큼 멋졌어.”'],
        wrongReact: ['“이번 문제 틀리면, 오늘 밤은 내 방식대로 복습하게 될 거야.”'],
        tease: ['“심장 소리 다 들리는데... 문제에 집중할 수 있겠어?”'],
        farewell: ['“내일 밤엔 내 작업실 옥상 테라스에서 둘이 마시자.”'],
      },
      4: {
        greet: ['“{name}, 도면을 그리다가도 온통 네 실루엣만 그려져서 미치겠어.”'],
        studyEncourage: ['“우리 둘의 미래를 내가 직접 설계해 줄게. 빈틈없이 완벽하게.”'],
        correctReact: ['“완벽해. 오늘 밤엔 설계도 덮고 온전히 너만 안고 싶어.”'],
        wrongReact: ['“괜찮아. 실수해도 내 품 안에서는 언제든 다시 시작할 수 있어.”'],
        tease: ['“다른 남자 옆에 서 있지 마. 네 옆자리는 내 전용 공간이야.”'],
        farewell: ['“꿈에서도 나랑 밤새워 같이 있자.”'],
      },
      5: {
        greet: ['“{name}, 이제 완공이야. 내 마음의 주인은 영원히 너 하나뿐이야.”'],
        studyEncourage: ['“마지막 한 문제, 화끈하게 끝내고 내 곁으로 와.”'],
        correctReact: ['“완벽해! 이제 넌 평생 내 품 안에서 살게 될 거야.”'],
        wrongReact: ['“흔들리지 마. 내가 네 모든 버팀목이 되어줄게.”'],
        tease: ['“사랑해, {name}. 연하라서가 아니라, 한 남자로서 미치도록 원해.”'],
        farewell: ['“D-Day 밤, 가장 높은 곳에서 우리 둘만의 밤을 시작하자.”'],
      },
    },
    feverLines: ['“3콤보!! 이젠 도면도 책도 치워버릴까. 네가 너무 뜨거워서 견딜 수가 없어.”'],
    jealousyLines: ['“아까 {rival}이랑 웃고 있던데... 내 구역 침범당하는 기분, 진짜 최악이네.”'],
    nightChat: {
      opener: '도면 정리 끝내고 테라스에 나왔는데, 네 생각이 멈추질 않아.',
      followups: ['오늘 가까이에서 봤을 때 네 눈빛, 정말 아찔했어.', '내일은 더 대담하게 다가갈게.'],
      mistakeIntro: '자기 전 딱 하나만 확인하자! 내일 밤 보상을 걸고!',
      mistakePass: '정답! 역시 내 여자 최고야. 좋은 꿈 꿔, {name}.',
      mistakeFail: '아깝다! 내일 만나자마자 내 팔에 매달리기 벌칙이야!',
      cliffhangers: ['D-Day 밤, 우리 둘만의 스위트 테라스를 예약해 뒀어.'],
    },
    endings: {
      true: ['“이제 내가 설계한 가장 완벽한 집은 네 품이야.” 태현이 나를 번쩍 안아 올리며 웃었다.'],
      jealousy: ['“내 공간에 다른 사람의 흔적이 남는 건 싫어. 정리하고 와.”'],
      normal: ['“대성공이야! 오늘 밤 축배 한 잔 기울이자.”'],
      retake: ['“보강 공사하면 그만이지! 내가 끝까지 네 옆에 붙어 있을게.”'],
    },
  }),

  makeChar({
    id: 'adult_bf_f_jiyeon',
    name: '한지연',
    age: 28,
    mode: 'adult',
    gender: 'female',
    routeGender: 'female',
    role: 'bestfriend',
    title: '동기이자 쿨한 절친',
    subject: '전략 · 멘탈 케어',
    tagline: '와인 한 잔 기울이며 연애와 커리어 고민을 다 들어주는 센스 있는 절친.',
    accentColor: '#9A6B78',
    defaultBg: BACKGROUNDS.adult.lounge,
    cgId: null,
    baseBpm: 72,
    levels: {
      1: {
        greet: ['“{name}, 오늘 분위기 장난 아닌데? 그 남자들 눈빛 다 너한테 꽂혔더라?”'],
        studyEncourage: ['“커리어도 연애도 당당하게 쟁취하는 거야!”'],
        correctReact: ['“크으, 역시 능력자! 멋있다 내 친구!”'],
        wrongReact: ['“실수 좀 하면 어때. 털고 다음 문제 가자!”'],
        tease: ['“참고로 이 판에선 한 명한테 확실히 꽂히지 않으면 질투 전쟁 날걸?”'],
        farewell: ['“집에 가자마자 톡해! 오늘 썰 다 풀어야지!”'],
      },
    },
    feverLines: ['“내 친구 실력 미쳤다! 끝까지 찢어버려!”'],
    jealousyLines: [],
    nightChat: { opener: '자기 전에 팩하면서 오늘 정리 타임~!', followups: ['내일도 파이팅!'], mistakeIntro: '이거 하나만 풀고 자!', mistakePass: '굿!', mistakeFail: '내일 다시 보자!', cliffhangers: ['응원해!'] },
    endings: { true: [], jealousy: [], normal: [], retake: [] },
  }),
];

const ALL_CHARACTERS = [
  ...YOUTH_FEMALE_CAST,
  ...YOUTH_MALE_CAST,
  ...ADULT_FEMALE_CAST,
  ...ADULT_MALE_CAST,
];

const CHAR_MAP = new Map(ALL_CHARACTERS.map((c) => [c.id, c]));

export function getRoster(mode = 'youth', gender = 'male') {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const g = gender === 'female' ? 'female' : 'male';
  return ALL_CHARACTERS.filter((c) => c.mode === m && c.routeGender === g);
}

export function getRomanceables(mode = 'youth', gender = 'male') {
  return getRoster(mode, gender).filter((c) => c.role === 'romance');
}

export function getBestFriend(mode = 'youth', gender = 'male') {
  return getRoster(mode, gender).find((c) => c.role === 'bestfriend') || null;
}

export function getCharacterById(id) {
  return CHAR_MAP.get(id) || null;
}

export function getAllCgsForRoute(mode = 'youth', gender = 'male') {
  return getRomanceables(mode, gender)
    .filter((c) => c.cgId && c.cgImage)
    .map((c) => ({
      id: c.cgId,
      cgId: c.cgId,
      charId: c.id,
      charName: c.name,
      charTitle: c.title,
      title: c.cgTitle,
      image: c.cgImage,
      hint: c.cgHint,
      quote: c.cgQuote,
      mode: c.mode,
      gender: c.routeGender,
    }));
}

export function pickCharLine(char, affinity = 0, category = 'greet', seed = 0, vars = {}) {
  if (!char) return '';
  const lv = char.role === 'bestfriend' ? 1 : getAffinityLevel(affinity);
  const poolObj = char.levels?.[lv] || char.levels?.[1] || {};
  const list = poolObj[category] || char.levels?.[1]?.[category] || [''];
  const raw = list[Math.abs(seed) % list.length] || '';
  let text = formatDialogueText(raw, vars.profile || {});
  if (vars.rival) text = text.replaceAll('{rival}', vars.rival);
  return text;
}

const MAKJANG_DRAMA_TEMPLATES = {
  youth: {
    ep1_alley_hook: '“{name}! 빗속에서 괜찮아?! 저 골목 끝 비상문 비밀번호만 풀면 따돌릴 수 있어!”',
    ep1_alley_after: '“방금 네가 날 구한 거 맞지…? 젖은 교복 사이로 심장 뛰는 소리가 다 들릴 지경이야.”',
    ep2_gyeongju_hook: '“수학여행 야간 답사 중에 단둘이 남다니… 불국사 처마 아래 빗소리가 꼭 영화 같네, {name}.”',
    ep2_gyeongju_mystery: '“잠깐! 저 도굴꾼… 아니, 수상한 그림자가 유물 전시관 쪽으로 숨었어! 기록 퀴즈로 경비 암호를 해제하자!”',
    ep3_amusement_hook: '“야간 개장 롤러코스터 타기 전에, 물리 원리부터 맞혀야 VIP 패스 열린대! 가자, {name}!”',
    ep3_amusement_blackout: '“어… 대관람차가 꼭대기에서 멈췄어! 정전인가 봐… 너무 좁아서 숨소리까지 다 닿네.”',
    ep4_fiance_clash: '“잠깐, {name}! 저기 걸어오는 사람… 우리 집안에서 정해둔 정략 약혼자 후보야?! 오늘 딱 정리하고 말겠어!”',
    ep4_fiance_stand: '“내 옆자리는 내가 선택해. 집안 조건 따위보다, 지금 내 손을 잡고 있는 {name}이 훨씬 중요하니까!”',
    ep5_locked_room: '“시험지 유출 용의자로 네 이름이 올라왔다니… 말도 안 돼. 누가 널 모함한 건지 이 밀실에서 밝혀내자.”',
    ep5_devotion: '“세상이 다 너를 의심해도 난 네 편이야, {name}. 무서워하지 마.”',
    ep6_rescue_hook: '“{name}! 지금 창고로 끌려갔다는 연락 받고 달려왔어! 3단계 암호만 풀면 저 문을 열 수 있어!”',
    ep6_rescue_after: '“다친 데 없어…? 정말 미칠 뻔했잖아. 다신 내 시야에서 사라지지 마.”',
    ep7_storm_eve: '“폭풍우가 몰아치는 D-1 밤이네. 내일 시험이 끝나면, 우리가 숨겨온 진심을 전부 고백할게.”',
  },
  adult: {
    ep1_alley_hook: '“{name}, 고개 숙여! 빗속 골목까지 쫓아온 괴한들이야. 저 보안 키패드 암호부터 풀어—지금 바로!”',
    ep1_alley_after: '“내 코트 안으로 더 붙어. 숨결이 목덜미에 닿을 만큼… 젖은 셔츠 아래 심장이 거칠게 뛰네.”',
    ep2_gyeongju_hook: '“경주의 밤은 서울보다 훨씬 위험하고 관능적이지. 불국사 석탑 그림자 뒤에 숨겨진 비밀 자료부터 회수해.”',
    ep2_gyeongju_mystery: '“천마총 비자금 장부를 노린 스파이가 접근했어. 역사와 암호를 꿰뚫어 저자의 허점을 찔러버려, {name}.”',
    ep3_amusement_hook: '“통째로 빌린 야간 놀이공원이라니, 제법 대담하군. 자, 공학 원리로 VIP 리프트를 가동시켜 봐.”',
    ep3_amusement_blackout: '“대관람차 정전… 이 좁은 곤돌라 안에 단둘뿐이야. 넥타이 매듭을 당기고 싶을 만큼 숨결이 가까운데, 버틸 수 있겠어?”',
    ep4_fiance_clash: '“{name}, 움직이지 마. 저 문 밖에서 걸어오는 사람… 재벌가에서 강제로 들이민 내 정략 약혼자야.”',
    ep4_fiance_stand: '“그 계약 파기할 거야. 오늘 밤 내가 선택한 공범도, 내 침대 곁에 남길 사람도 오직 {name} 너뿐이니까.”',
    ep5_locked_room: '“기밀 유출 스파이로 지목됐다고? 문을 잠갔어. 네가 결백하다는 걸 내 앞에서 증명하기 전엔 한 발짝도 못 나가.”',
    ep5_devotion: '“목선이 떨리고 있네… 의심이 집착으로 변한 지 오래야. 네가 어떤 죄를 지었든, 결국 내 품에서 도망칠 순 없어.”',
    ep6_rescue_hook: '“그 녀석들이 널 미끼로 삼았더군! 빗속 골목을 뚫고 왔어—보안 암호만 풀면 즉시 구출이야, {name}!”',
    ep6_rescue_after: '“손끝이 차갑네. 폭풍이 몰아치는 펜트하우스로 데려갈게. 오늘 밤엔 내 체온으로 전부 녹여줄 테니까.”',
    ep7_storm_eve: '“번개가 창을 가르는 폭풍 전야야. 이번 마지막 내기에서 지면… 내일 시험 후 온 밤을 내 방식대로 바쳐야 할 거야.”',
  },
};

export function getCharDramaLine(char, sceneKey, mode = 'youth', profile = {}, vars = {}) {
  const m = mode === 'adult' ? 'adult' : 'youth';
  const base = MAKJANG_DRAMA_TEMPLATES[m][sceneKey] || '';
  let text = formatDialogueText(base, profile);
  if (vars.rival) text = text.replaceAll('{rival}', vars.rival);
  if (vars.charName) text = text.replaceAll('{char}', vars.charName);
  return text;
}

const THEMED_CHAR_META = {
  japanese: {
    youth_f1_seoyeon: {
      subject: '일본어 문법 · 독해 핵심',
      roleSubtitle: '일본어 교환팀 수석 대표',
      studyEncourage: '“조사 한 글자, 어미 하나가 문장의 의미를 완전히 바꿔. 내가 표시한 별표부터 짚어보자.”',
      farewell: '“내일 등교하자마자 오늘 배운 표현 소리 내서 확인해 볼 거야. 푹 쉬어.”',
    },
    youth_f2_harin: {
      subject: '실전 일본어 회화 · 스피드 암기',
      roleSubtitle: '도쿄 교환 짝꿍 · 트랙 에이스',
      studyEncourage: '“일본어 단어도 단거리 스퍼트처럼 리듬감 있게 입으로 뱉어야 안 까먹어!”',
      farewell: '“오늘 밤 복습 톡 안 읽으면 내일 아침 50음도 열 번씩 쓰기다?”',
    },
    youth_f3_yuna: {
      subject: '일본어 어휘 · 한자 · 정독',
      roleSubtitle: '일어원서 동아리 사서',
      studyEncourage: '“음독과 훈독을 예문 속에서 소리 내어 되뇌어 보면 훨씬 오래 기억에 남아요.”',
      farewell: '“집에 가셔서 따뜻한 차 드시면서 오늘 단어장 한 번만 더 펼쳐보세요.”',
    },
    youth_f4_sia: {
      subject: '일본어 억양 · 청해 · 문형',
      roleSubtitle: '도쿄 음대 교환 준비생',
      studyEncourage: '“일본어도 악보랑 똑같아. 박자와 억양 패턴을 익히면 문형이 저절로 들려.”',
      farewell: '“집에 가는 길에 방금 들은 일본어 문장 속으로 흥얼거리면서 복습해.”',
    },
    youth_f5_jiwoo: {
      subject: '일본어 일상 회화 · 실전 감각',
      roleSubtitle: '도쿄 여행 메이트 · 소꿉친구',
      studyEncourage: '“여행 가서 직접 주문하고 길 물어보려면 입에 착 붙을 때까지 같이 연습해야지!”',
      farewell: '“내일은 일본 편의점 회화부터 다시 체크하자! 잘 자!”',
    },
    youth_bf_m_minjae: {
      subject: '일본어 요점 정리 · 멘탈 케어',
      roleSubtitle: '일어 스터디 든든한 절친',
      studyEncourage: '“50음도랑 핵심 문형만 잡아도 일본어 시험 절반은 먹고 들어간다니까!”',
      farewell: '“오늘 일본어 단어 수고했다! 이따 밤 톡에서 복습 퀴즈 놓치지 마!”',
    },
    youth_m1_dohyun: {
      subject: '일본어 문법 · 한자 논리',
      roleSubtitle: '교환학생 선발전 부대표',
      studyEncourage: '“일본어는 동사 활용 규칙만 정확히 이해하면 응용 문제가 흔들리지 않아.”',
      farewell: '“내일도 같은 자리에서 일본어 노트 맞춰보자. 무리하지 말고 들어가.”',
    },
    youth_m2_taeyang: {
      subject: '일본어 스피킹 · 생활 표현',
      roleSubtitle: '도쿄 스포츠 교류부 에이스',
      studyEncourage: '“틀릴까 봐 주저하지 말고 나랑 소리 내서 말해보자! 입이 먼저 기억할 거야!”',
      farewell: '“내일 아침엔 일본어로 먼저 인사하기 내기다! 조심히 들어가!”',
    },
    youth_m3_seojun: {
      subject: '일본어 문화 · 감정 표현',
      roleSubtitle: '교토 스케치 동아리 선배',
      studyEncourage: '“단어 속 풍경과 계절감을 떠올리면서 외우면 일본어 뉘앙스가 선명해져.”',
      farewell: '“밤공기가 차가워. 오늘 밤엔 예쁜 일본어 문장 하나 떠올리며 쉬어.”',
    },
    youth_m4_eunwoo: {
      subject: '일본어 청해 · 뉘앙스',
      roleSubtitle: '일본 J-POP 편곡 천재',
      studyEncourage: '“가사처럼 들리는 발음 리듬을 잡으면 어려운 문장도 한 번에 귀에 들어와.”',
      farewell: '“...잘 가. 내일도 이어폰 나눠 끼고 일본어 청해 같이 듣자.”',
    },
    youth_m5_hyunjin: {
      subject: '일본어 필수 단어 · 기출 팁',
      roleSubtitle: '10년 지기 일어 스터디 남사친',
      studyEncourage: '“헷갈리는 가타카나랑 조사 함정은 내가 족집게처럼 다 골라내 줄게!”',
      farewell: '“집에 가서 5분만 단어장 보고 자라! 내일 아침 확인한다!”',
    },
    youth_bf_f_sujin: {
      subject: '일본어 요약 노트 · 응원 코치',
      roleSubtitle: '일어 스터디 단짝 절친',
      studyEncourage: '“발음 버튼 눌러가며 소리 내 읽으면 금방 늘 거야, 우리 같이 찢자!”',
      farewell: '“오늘 일본어 고생했어! 이따 밤에 톡으로 수다 떨자!”',
    },
    adult_f1_serin: {
      subject: '도쿄 비즈니스 경어 · 논리',
      roleSubtitle: '도쿄 지사 전담 수석 컨설턴트',
      studyEncourage: '“지금 배운 일본어 표현, 현장에선 이 작은 뉘앙스 차이가 승부를 갈라.”',
      farewell: '“오늘 밤엔 오늘 익힌 표현을 소리 내어 복습해 둬. 내일은 더 깊이 파고들 테니까.”',
    },
    adult_f2_yujin: {
      subject: '도쿄 라운지 회화 · 화술',
      roleSubtitle: '아오야마 프라이빗 바 오너',
      studyEncourage: '“상대의 기분을 읽는 일본어 뉘앙스는 서두르지 않고 부드러운 어미에서 시작돼.”',
      farewell: '“집에 가도 오늘 나눈 일본어 귓속말이 자꾸 맴돌 걸? 내일 밤에 또 봐.”',
    },
    adult_f3_chaeun: {
      subject: '일본어 패턴 인지 · 데이터',
      roleSubtitle: '도쿄대 교환 언어인지 연구원',
      studyEncourage: '“음성과 문맥을 동시에 연결해 각인하면 일본어 표현이 장기 기억으로 굳어지죠.”',
      farewell: '“오늘 익힌 문형들, 잠들기 전에 머릿속으로 한 번만 더 인출해 보세요.”',
    },
    adult_f4_irene: {
      subject: '도쿄 트렌드 · 고급 일본어',
      roleSubtitle: '도쿄·서울 럭셔리 매거진 편집장',
      studyEncourage: '“단어 선택 하나로 품격이 달라지는 게 일본어야. 가장 세련된 표현만 골라내.”',
      farewell: '“내일 밤엔 긴자 라운지에서도 당당히 통할 표현으로 한 단계 더 올려줄게.”',
    },
    adult_f5_soyeon: {
      subject: '도쿄 프로젝트 실무 · 경어',
      roleSubtitle: '도쿄 합작 TF 수석 파트너',
      studyEncourage: '“프레젠테이션과 미팅 현장에서 바로 통하는 일본어 문형부터 확실히 짚고 가자.”',
      farewell: '“새벽 택시 조심해. 내일 밤엔 도쿄 현지 시나리오로 한 단계 더 밀어붙이자.”',
    },
    adult_bf_m_geonwoo: {
      subject: '일본어 실전 멘탈 · 요점',
      roleSubtitle: '도쿄 파견 동기 · 정보통',
      studyEncourage: '“현지 미팅 전엔 핵심 문형이랑 경어 포인트만 깔끔하게 잡으면 무조건 통해.”',
      farewell: '“수고했다. 이따 밤에 메시지 창에서 오늘 일본어 한 문장 꼭 체크하고 자!”',
    },
    adult_m1_jaehyun: {
      subject: '도쿄 임원 미팅 · 일본어 경어',
      roleSubtitle: '글로벌 도쿄 지사 총괄 디렉터',
      studyEncourage: '“실무 현장에선 정중한 어미와 맥락 파악이 곧 주도권이야. 흔들림 없이 짚어.”',
      farewell: '“집에 가자마자 오늘 익힌 일본어 핵심 문장부터 머릿속에 정리해 둬.”',
    },
    adult_m2_siwoo: {
      subject: '심야 일본어 회화 · 뉘앙스',
      roleSubtitle: '도쿄·서울 시크릿 라운지 오너',
      studyEncourage: '“어른의 일본어는 직설보다 여백과 어조에 진심이 담기지. 그 결을 느껴봐.”',
      farewell: '“집에 가도 방금 속삭인 일본어 발음이 귓가에 남았으면 좋겠네요.”',
    },
    adult_m3_minhyuk: {
      subject: '언어 인지 · 일본어 구조',
      roleSubtitle: '교토 초빙 야간 특강 교수',
      studyEncourage: '“반복 발화와 감정의 연결이 외국어 시냅스를 가장 단단하게 묶어주지.”',
      farewell: '“늦었으니 조심히 들어가. 내일 밤엔 더 깊은 일본어 문장으로 마주하지.”',
    },
    adult_m4_jungwon: {
      subject: '일본 문학 · 감성 표현',
      roleSubtitle: '도쿄 문학 교류 수석 에디터',
      studyEncourage: '“문장 끝 조사 하나에 담긴 섬세한 여운을 읽으면 일본어가 시처럼 다가와.”',
      farewell: '“밤길 조심하고, 오늘 밤엔 꿈속에서도 다정한 일본어 문장이 들릴 거야.”',
    },
    adult_m5_taehyun: {
      subject: '도쿄 스튜디오 실무 회화',
      roleSubtitle: '도쿄 건축 프로젝트 디렉터',
      studyEncourage: '“단어와 조사라는 뼈대만 세우면 회화는 생각보다 훨씬 시원하게 뚫려.”',
      farewell: '“집에 들어가서 바로 연락해. 내일 밤엔 도쿄 프로젝트 회화 마저 맞추자.”',
    },
    adult_bf_f_jiyeon: {
      subject: '일본어 스터디 · 멘탈 케어',
      roleSubtitle: '도쿄 파견 준비 쿨한 절친',
      studyEncourage: '“현지 어학 감각도, 연애 타이밍도 자신감 있게 밀고 가는 사람이 이기는 거야!”',
      farewell: '“집에 가자마자 톡해! 오늘 일본어 퀴즈 몇 개나 맞혔는지 다 불어!”',
    },
  },

  korean_history: {
    _youth: {
      subject: '한국사 연표 · 사료 추론',
      roleSubtitle: '한국사 답사 스터디 파트너',
      studyEncourage: '“한국사는 연도 암기보다 시대별 왕의 업적과 사회 변화의 인과관계를 잇는 게 핵심이야!”',
      farewell: '“오늘 정리한 시대 흐름 한 번만 더 떠올리고 푹 쉬어. 내일 다음 시대로 넘어가자!”',
    },
    _adult: {
      subject: '한국사 아카이브 · 사료 분석',
      roleSubtitle: '국립 아카이브 야간 프로젝트 파트너',
      studyEncourage: '“사료 속 단서 하나만 정확히 읽어내도 그 시대의 권력 구도가 한눈에 들어오지.”',
      farewell: '“오늘 밤엔 오늘 해독한 역사 흐름을 차분히 정리해 둬. 내일 밤엔 더 깊은 시대로 갈 테니.”',
    },
    adult_f1_serin: {
      subject: '한국사 제도사 · 사료 비평',
      roleSubtitle: '역사 문화재 아카이브 수석 자문',
      studyEncourage: '“제도 개편과 조세 변동의 배경을 꿰뚫어 봐. 사료 속 키워드 하나가 정답을 갈라.”',
      farewell: '“오늘 밤엔 핵심 왕과 제도 비교표만 가볍게 훑고 쉬어. 내일 밤 다시 마주하지.”',
    },
    adult_f5_soyeon: {
      subject: '한국사 경제사 · 근현대 흐름',
      roleSubtitle: '근현대사 자료실 수석 파트너',
      studyEncourage: '“조세 제도와 산업화·개항기의 구조적 변화를 연결하면 어떤 사료 문제도 흔들리지 않아.”',
      farewell: '“새벽 공기가 차가워. 내일 밤엔 근현대사 핵심 분기점을 완벽히 끝내자.”',
    },
    adult_m1_jaehyun: {
      subject: '한국사 정치사 · 외교 담판',
      roleSubtitle: '역사 다큐 프로젝트 총괄 디렉터',
      studyEncourage: '“역사의 승부처에선 명분과 실리의 균형을 읽어야 해. 핵심 인물과 조약을 정확히 짚어.”',
      farewell: '“집에 가자마자 오늘 정리한 시대 연표부터 머릿속에 새겨 둬.”',
    },
  },

  english_toeic: {
    _youth: {
      subject: '실전 영어 · TOEIC 문법·어휘',
      roleSubtitle: '글로벌 교환 스터디 파트너',
      studyEncourage: '“빈칸 앞뒤의 품사와 시제 단서를 먼저 잡으면 TOEIC 문법도 독해도 절반은 풀린 거야!”',
      farewell: '“오늘 외운 핵심 영단어 소리 내어 두 번만 읽고 자자. 내일 더 유창해질 거야!”',
    },
    _adult: {
      subject: '글로벌 비즈니스 영어 · TOEIC',
      roleSubtitle: '글로벌 파트너십 수석 디렉터',
      studyEncourage: '“비즈니스 영어에선 동사 콜로케이션과 정중한 뉘앙스 차이가 신뢰도를 결정하지.”',
      farewell: '“오늘 밤엔 핵심 비즈니스 표현들을 소리 내어 발음해 둬. 내일 실전에서 바로 써먹게.”',
    },
    adult_f1_serin: {
      subject: '글로벌 협상 영어 · TOEIC',
      roleSubtitle: '국제 비즈니스 수석 컨설턴트',
      studyEncourage: '“영문 메일과 오피스 대화에선 시제·전치사 하나의 정확도가 프로의 품격을 갈라.”',
      farewell: '“오늘 밤엔 오늘 익힌 영어 구문을 입으로 따라 읽어 둬. 내일은 더 정교하게 다듬자.”',
    },
    adult_f5_soyeon: {
      subject: '비즈니스 리포트 · TOEIC 어휘',
      roleSubtitle: '글로벌 전략 파트너',
      studyEncourage: '“오피스 리포트와 미팅에서 바로 쓰이는 고빈도 콜로케이션부터 확실히 내 걸로 만들자.”',
      farewell: '“오늘 밤엔 Part 5 함정 패턴만 다시 체크하고 자. 내일도 완벽하게 달리자.”',
    },
    adult_m1_jaehyun: {
      subject: '글로벌 임원 협상 · 영어',
      roleSubtitle: '해외 본사 M&A 총괄 파트너',
      studyEncourage: '“글로벌 협상 테이블에선 정확한 동사 선택과 단호한 가정법 구사가 주도권을 쥐지.”',
      farewell: '“집에 가자마자 오늘 익힌 비즈니스 영어 문장 하나씩 소리 내어 정리해 둬.”',
    },
  },

  cs_ai: {
    _youth: {
      subject: 'CS 기초 · 파이썬 · AI 원리',
      roleSubtitle: 'AI 해커톤 팀 스터디 파트너',
      studyEncourage: '“코드 한 줄 외우려 들지 말고 시간 복잡도와 데이터 흐름을 그림처럼 떠올려 봐!”',
      farewell: '“오늘 정리한 알고리즘 핵심 개념만 머릿속에 커밋해 두고 푹 쉬어!”',
    },
    _adult: {
      subject: 'AI 아키텍처 · CS 시스템',
      roleSubtitle: 'AI 연구소 시니어 아키텍트',
      studyEncourage: '“모델 성능의 병목은 언제나 자료구조와 어텐션 구조의 본질 이해에서 갈리지.”',
      farewell: '“오늘 밤엔 오늘 짚은 시스템 트레이드오프만 머릿속에 정리해 두고 쉬어.”',
    },
    adult_f1_serin: {
      subject: 'AI 거버넌스 · CS 논리',
      roleSubtitle: 'AI 테크 랩 수석 아키텍트',
      studyEncourage: '“알고리즘과 추론 파이프라인의 엣지 케이스를 정확히 짚어내야 프로덕션이 살아남아.”',
      farewell: '“오늘 밤엔 핵심 복잡도와 프롬프트 패턴을 복습해 둬. 내일은 실전 아키텍처야.”',
    },
    adult_f5_soyeon: {
      subject: '데이터 파이프라인 · LLM 실무',
      roleSubtitle: 'AI 프로덕트 수석 리드',
      studyEncourage: '“임베딩과 RAG 파이프라인의 핵심 병목을 잡으면 어떤 AI 문제도 풀 수 있어.”',
      farewell: '“오늘 수고했어. 내일 밤엔 트랜스포머와 최적화 문제까지 깔끔히 끝내자.”',
    },
    adult_m1_jaehyun: {
      subject: 'AI 시스템 설계 · 알고리즘',
      roleSubtitle: 'AI 랩 테크 총괄 디렉터',
      studyEncourage: '“좋은 엔지니어는 구현 전에 시간·공간 복잡도와 실패 지점부터 계산하지.”',
      farewell: '“집에 가자마자 오늘 다룬 CS 핵심 구조부터 머릿속에 정리해 둬.”',
    },
  },

  japanese_travel: {
    _youth: {
      subject: '일본 여행 회화 · 공항·맛집·쇼핑',
      roleSubtitle: '도쿄·오사카 자유여행 메이트',
      studyEncourage: '“입국 심사부터 라멘 주문, 면세 계산까지 입에 착 붙는 한 문장씩만 익히면 현지에서 완전 자유로워져!”',
      farewell: '“오늘 외운 여행 회화 자기 전에 한 번만 소리 내 읽어보자! 내일 일본 거리 코스도 기대해!”',
    },
    _adult: {
      subject: '일본 현지 여행 · 미식·라운지 회화',
      roleSubtitle: '도쿄·오사카 프라이빗 트래블 파트너',
      studyEncourage: '“공항 체크인부터 미슐랭 예약, 긴자 면세 라운지까지 자연스러운 일본어 한 마디가 여행의 품격을 바꾸지.”',
      farewell: '“오늘 익힌 현지 표현들 잠들기 전 귀로 한 번 더 익혀 둬. 내일 밤 도톤보리와 아오야마에서 바로 써먹게.”',
    },
    youth_f1_seoyeon: {
      subject: '일본 여행 필수 회화 · 교통·예약',
      roleSubtitle: '도쿄·오사카 여행 플래너 팀장',
      studyEncourage: '“신칸센 특급권부터 호텔 짐 보관 요청까지 내가 정리한 체크리스트 순서대로 입에 붙여보자.”',
      farewell: '“내일 아침엔 공항 수속 표현부터 바로 테스트할 거야. 푹 쉬어.”',
    },
    youth_f5_jiwoo: {
      subject: '일본 미식·쇼핑 실전 회화',
      roleSubtitle: '도톤보리·시부야 여행 단짝',
      studyEncourage: '“라멘 골목 주문이랑 면세(免税) 계산 표현은 직접 말해보면서 익혀야 제맛이지!”',
      farewell: '“오늘 익힌 주문 멘트 잊지 마! 내일 쇼핑 회화도 같이 찢자!”',
    },
    adult_f1_serin: {
      subject: '도쿄·오사카 VIP 트래블 에티켓',
      roleSubtitle: '글로벌 컨시어지 · 재팬 트립 파트너',
      studyEncourage: '“프라이빗 라운지 체크인이나 예약 확인은 정중한 일본어 한 마디로 대우 자체가 달라져.”',
      farewell: '“오늘 익힌 표현들 귓가에 남겨 둬. 내일 밤엔 더 은밀한 도쿄 라운지 회화로 이어갈 테니.”',
    },
    adult_f5_soyeon: {
      subject: '일본 미식 · 쇼핑 · 트래블 실전',
      roleSubtitle: '오사카·도쿄 미식 투어 파트너',
      studyEncourage: '“현지 이자카야와 백화점 면세 카운터에서 막힘없이 통하는 핵심 문장부터 정확히 잡자.”',
      farewell: '“밤바람 차갑네. 내일 밤엔 도톤보리 야경 아래서 현지 스몰토크까지 마스터하자.”',
    },
    adult_m1_jaehyun: {
      subject: '일본 출장·자유여행 프라이빗 회화',
      roleSubtitle: '도쿄·오사카 현지 투어 총괄 파트너',
      studyEncourage: '“교통·체크인·예약·긴급 대처까지 4박자만 잡으면 어떤 돌발 상황도 여유롭게 넘길 수 있어.”',
      farewell: '“집에 가자마자 오늘 익힌 여행 핵심 문장부터 소리 내어 정리해 둬.”',
    },
  },

  economics_finance: {
    _youth: {
      subject: '경제 · 금융 · 거시·투자 기초',
      roleSubtitle: '경제 금융 동아리 · 모의투자 파트너',
      studyEncourage: '“금리·환율·물가는 따로 떨어져 있지 않아! 화살표 인과관계로 연결해서 이해하면 문제가 저절로 풀려.”',
      farewell: '“오늘 정리한 금리·환율 흐름 한 번만 머릿속에 그려보고 푹 쉬어! 내일 실전 투자 지표로 넘어가자!”',
    },
    _adult: {
      subject: '경제 · 금융 · 자산운용 시사',
      roleSubtitle: '여의도 글로벌 자산운용 파트너',
      studyEncourage: '“시장에선 기준금리와 환율, 밸류에이션 멀티플의 방향성을 먼저 읽는 사람이 결국 승기를 쥐지.”',
      farewell: '“오늘 밤엔 오늘 짚은 거시 지표와 채권·주식 역관계를 차분히 복습해 둬. 내일 장 열리기 전에 다시 만나.”',
    },
    youth_f1_seoyeon: {
      subject: '거시경제 · 금융시장 핵심 원리',
      roleSubtitle: '경제금융 스터디 수석 대표',
      studyEncourage: '“CPI, 기준금리, 경상수지의 연결고리만 잡으면 어떤 시사 지문도 흔들리지 않아.”',
      farewell: '“내일 모의투자 토론 전에 오늘 공식과 지표 개념 꼭 다시 훑어봐.”',
    },
    youth_m1_dohyun: {
      subject: '주식 밸류에이션 · 포트폴리오',
      roleSubtitle: '교내 금융학회 리서치 팀장',
      studyEncourage: '“PER·PBR·ROE의 분모와 분자 관계만 정확히 잡으면 기업 가치 평가 계산도 순식간이야.”',
      farewell: '“내일도 트레이딩 세션에서 완벽한 호흡 맞춰보자. 조심히 들어가.”',
    },
    adult_f1_serin: {
      subject: '매크로 전략 · 금리·환율 분석',
      roleSubtitle: '여의도 트레이딩 홀 수석 전략가',
      studyEncourage: '“중앙은행의 통화정책 스탠스 하나가 채권 금리와 환율을 동시에 흔들지. 흐름을 꿰뚫어 봐.”',
      farewell: '“오늘 밤엔 장단기 금리차와 실질금리 개념을 머릿속에 새겨 둬. 내일 밤엔 포트폴리오 승부야.”',
    },
    adult_f5_soyeon: {
      subject: '글로벌 자산운용 · ETF·채권',
      roleSubtitle: '자산운용 본부 수석 펀드매니저',
      studyEncourage: '“72의 법칙부터 샤프지수, 채권 듀레이션까지—숫자 뒤의 리스크와 수익 구조를 함께 봐야 해.”',
      farewell: '“새벽 시장 브리핑 전까지 푹 쉬어. 내일 밤엔 글로벌 공급망과 시사 이슈까지 끝내자.”',
    },
    adult_m1_jaehyun: {
      subject: '글로벌 매크로 · IB 투자 전략',
      roleSubtitle: '글로벌 투자은행(IB) 총괄 디렉터',
      studyEncourage: '“거시경제 지표와 기업 밸류에이션을 동시에 읽는 시야가 진짜 프로의 무기야.”',
      farewell: '“집에 가자마자 오늘 정리한 금리·환율·밸류에이션 핵심부터 복습해 둬.”',
    },
  },
};

export function getThemedCharacterMeta(char, theme = 'general', vars = {}) {
  const c = typeof char === 'string' ? getCharacterById(char) : char;
  if (!c) {
    return {
      subject: '',
      roleSubtitle: '',
      tagline: '',
      studyEncourage: '',
      farewell: '',
    };
  }
  const t = String(theme || 'general');
  if (t === 'general') {
    return {
      subject: c.subject || '',
      roleSubtitle: c.title || '',
      tagline: c.tagline || '',
      studyEncourage: null,
      farewell: null,
    };
  }

  const familyKey = t === 'japanese_travel' ? 'japanese_travel' : (t.startsWith('japanese_') ? 'japanese' : t);
  const bucket = THEMED_CHAR_META[familyKey];
  const sanitizeTagline = (raw) =>
    String(raw || '')
      .replace(/로펌\s*변호사|에이스\s*변호사|변호사/g, '마스터 코치')
      .replace(/바\s*오너|칵테일\s*바/g, '라운지 파트너')
      .replace(/금융\s*투자사\s*CEO|재벌|기업\s*총수/g, '전략가');

  if (!bucket) {
    const cleanSubject = String(c.subject || '').replace(/계약법|민법|로펌/g, '핵심 실전');
    const cleanTitle = String(c.title || '').replace(/계약법|민법|로펌/g, '스터디');
    return {
      subject: cleanSubject,
      roleSubtitle: cleanTitle,
      tagline: sanitizeTagline(c.tagline),
      studyEncourage: null,
      farewell: null,
    };
  }

  const themeTaglines = {
    japanese: {
      youth_f1_seoyeon: '깔끔한 한본어 노트와 핵심 문법 포인트를 정확히 짚어주는 스터디 리더.',
      youth_f2_harin: '실전 회화와 리액션을 거침없이 끌어올려 주는 활기찬 일본어 페이스메이커.',
      youth_f3_yuna: '한자·어휘·작은 차이까지 다정하게 속삭여 주는 차분한 파트너.',
      youth_f4_sia: '예문 감각과 발음 억양을 트렌디하게 교정해 주는 감각파 메이트.',
      youth_f5_jiwoo: '재치 있는 연상법으로 막히는 암기 구간을 단숨에 뚫어주는 단짝.',
      adult_f1_serin: '완벽한 뉘앙스와 정중한 비즈니스 경어를 날카롭지만 다정하게 잡아주는 파트너.',
      adult_f2_yujin: '포근한 미소로 긴장을 풀어주며 자연스러운 일본어 대화를 이끌어 주는 멘토.',
      adult_f3_chaeun: '문법 규칙과 어미 변화를 논리적으로 분석해 주는 섬세한 일본어 연구 파트너.',
      adult_f4_irene: '단어 하나에도 어울리는 장면과 어감을 입혀주는 감각적인 어학 파트너.',
      adult_f5_soyeon: '핵심 패턴과 회화 콤보를 전략적으로 압축해 실전 점수로 연결하는 전략가.',
    },
    japanese_travel: {
      youth_f1_seoyeon: '공항 수속부터 교통·예약까지 완벽한 동선으로 이끌어 주는 여행 플래너.',
      youth_f2_harin: '골목 맛집 주문과 길 묻기 회화를 씩씩하게 리드하는 트래블 메이트.',
      youth_f3_yuna: '신사·교토 산책과 정중한 부탁 표현을 조근조근 알려주는 여행 파트너.',
      youth_f4_sia: '면세 쇼핑과 트렌디한 카페 스몰토크를 쏙쏙 뽑아주는 센스 메이트.',
      youth_f5_jiwoo: '도톤보리·라멘 골목 분위기를 살려 실전 문장을 바로 써먹게 해주는 단짝.',
      adult_f1_serin: '차분한 미소 뒤에 세련된 VIP 컨시어지 회화 감각을 지닌 재팬 트립 파트너.',
      adult_f2_yujin: '야경과 미식 라운지 속 자연스러운 현지 주문을 다정하게 코칭해 주는 파트너.',
      adult_f3_chaeun: '면세·영수증·비상 상황 표현까지 빈틈없이 챙겨주는 똑똑한 여행 파트너.',
      adult_f4_irene: '아오야마·교토 거리의 낭만적인 현지 스몰토크를 즐기는 트래블 디렉터.',
      adult_f5_soyeon: '백화점·호텔 체크인·예약 실전을 프로처럼 완벽히 코칭하는 투어 파트너.',
    },
    korean_history: {
      _default: '사건의 배경과 인과관계를 한눈에 엮어 흐름으로 정복하게 돕는 한국사 파트너.',
    },
    english_toeic: {
      _default: '문장 뼈대부터 비즈니스 콜로케이션까지 실전 영어 감각을 끌어올리는 파트너.',
    },
    cs_ai: {
      _default: '자료구조·알고리즘·LLM 원리를 명쾌한 구조로 함께 설계하는 테크 파트너.',
    },
    economics_finance: {
      _default: '금리·환율·밸류에이션 흐름을 실제 시장 맥락으로 꿰뚫는 금융 파트너.',
    },
  };

  const modeFallback = c.mode === 'adult' ? bucket._adult : bucket._youth;
  const specific = bucket[c.id] || {};
  const famTags = themeTaglines[familyKey] || {};
  const themedTagline =
    specific.tagline ||
    famTags[c.id] ||
    famTags._default ||
    sanitizeTagline(c.tagline);

  const merged = {
    subject: specific.subject || modeFallback?.subject || c.subject || '',
    roleSubtitle: specific.roleSubtitle || modeFallback?.roleSubtitle || c.title || '',
    tagline: themedTagline,
    studyEncourage: specific.studyEncourage || modeFallback?.studyEncourage || null,
    farewell: specific.farewell || modeFallback?.farewell || null,
  };

  if (vars && vars.profile) {
    if (merged.studyEncourage) merged.studyEncourage = formatDialogueText(merged.studyEncourage, vars.profile);
    if (merged.farewell) merged.farewell = formatDialogueText(merged.farewell, vars.profile);
  }
  return merged;
}
