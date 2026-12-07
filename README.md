# STUDY // HEART — 14일(8시간) 학습 & 연애 비주얼 노벨

**PDF · DOCX · TXT/MD · 이미지** 학습 자료 또는 **8대 내장 교과 풀코스**를 **14일(ACT I~IV + D-DAY) 약 8시간 분량의 한국어 연애 시뮬레이션 비주얼 노벨**로 즐기는 풀스택 학습 게임입니다.

- **라이브 서비스 (Cloudflare Workers + D1)**: https://study-heart-vn.asc11383.workers.dev/

---

## 1. 주요 특징 (v17)

1. **8대 핵심 과목 · 18종 내장 팩 · 14일(8시간) 풀코스**
   - `왕초보~JLPT N5`, `JLPT N4`, `JLPT N3`, `실전 일본 여행 회화`, `한국사 필수 범위`, `TOEIC & 실전 영어`, `CS·AI·파이썬`, `경제·금융·시사` 각 Youth / Adult 19+ 버전을 포함해 총 18개 내장 팩을 제공합니다.
   - 16개 플래그십 14일 팩은 각 **56개 핵심 개념 · 140문항**으로 구성되며, 모든 개념에 `TL;DR` · 핵심 포인트 · 비교표(`comparison`) · 심화 해설(`deep_notes`) · 예문 3종(`examples`) · 암기 치트키(`mnemonic`) · 함정 경고(`pitfall`) · 2단 실전 체크(`quick_check`, `quick_check_2`)를 제공합니다.
2. **자연스러운 20인 캐릭터 화법 & 28화 확장 일본어 스토리**
   - Youth 10명 · Adult 10명 공략 파트너 전원에게 성격별 고유 말투·시그니처 행동·ACT I~IV 성장 대사(`public/js/character_voices.js`)를 적용했습니다.
   - 일본어 Day 8~14 전 28화(`japanese_story_ext.js`)와 비-일본어 14일 선형 아크(`story_arcs.js`)를 시간순 교차 진행(`<= 1` 선택지/에피소드)과 시네마틱 페이즈/데이 전환 커튼(`day_transition.js`)으로 연결했습니다.
3. **듀오링고식 한본어 터치 팝오버 & 양방향 TTS**
   - 대사창·4-Step 개념 워크숍·심야 메신저·대사 로그·명대사 북마크 속 한본어·일본어 단어(`.jp-tap-token`)를 누르면 뜻·읽기·뉘앙스·`🔊 발음 듣기`/`0.7×` 팝오버가 즉시 열립니다. `한본어 ON / 표준 말투` 실시간 전환도 지원합니다.
4. **6장르 12종 스페셜 시나리오 극장 (`public/js/scenarios.js`)**
   - 로맨스 · 미스터리 · 라이벌 · 코미디 · 트래블 · 에필로그 12편의 외전 에피소드를 허브에서 5명 파트너 중 원하는 주연으로 즉시 재생할 수 있으며, Day 3·6·9·12 마일스톤에서도 자동 해금됩니다.
5. **5종 학습·로맨스 미니게임 아케이드 (`public/js/minigames.js`)**
   - 💓 심박 리듬 터치 · 🃏 카드 짝맞추기 · ⚡ 스피드 단어 캐치 · 🔥 O/X 15초 번개 서바이벌 · 🧩 **문장·키워드 어순 조립(`word_order`)** 5종을 에피소드 및 허브에서 즐길 수 있습니다.
6. **VN 편의 기능 · 포모도로 집중 & 선물 부티크 · 3탭 아카이브**
   - 대사 타이핑 속도 4단계 설정(느리게/보통/빠르게/즉시 표시), `☆ 저장` 원클릭 명대사 북마크, 인터랙티브 `LOG`(TTS·북마크·한본어 터치)를 지원합니다.
   - **포모도로 집중 스튜디오(`pomodoro.js` · `audio.js`)**: 4종 집중 타이머 프리셋(1/15/25/50분)과 절차적 Web Audio **4종 백색소음 사운드스케이프**(끄기/빗소리/카페/심야)를 제공하며 완료 시 스터디 스타·호감도·BPM 보너스를 지급합니다.
   - **파트너 선물 부티크(`gifts.js`) & 연속 출석(`calendar_hub.js`)**: 스터디 스타로 20명 전 캐릭터 취향 선물을 증정할 수 있으며, **이벤트 CG · 20종 업적 도감(`achievements.js`) · 저장한 명대사** 3탭 아카이브를 제공합니다.
7. **그랜드 UI/UX 폴리싱 (v17) · 연령 게이트 · 78종 비주얼 에셋**
   - 스티키 프로스트 글래스 `.top-bar` 단일 행 정렬, 다크 글래스 히어로 스텝퍼(`.hub-stepper`), 인물 스튜디오 조명 & 2행 액션 버튼, 2단 툴킷 커맨드 도크, 전 모달 세그먼티드 필 탭, 여유 있는 `180px` 포모도로 링, `390px` 모바일 스크롤·터치 타겟 최적화를 적용했습니다.
   - 한국 만 19세 DOB 기준 및 DB/API(`HTTP 403`) 레벨에서 Youth / Adult 19+를 완전 격리하며, 2 UI + 32 BG + 24 RGBA 스탠딩 + 20 CG = **78종 PNG 에셋**을 구비했습니다.

---

## 2. 로컬 실행 (Windows / Python 3.11+)

```bash
cd study_romance_vn
python server.py
```
- 또는 `start_app.bat` 더블 클릭 시 `http://127.0.0.1:8765/` 와 같은 Wi-Fi 모바일 접속 URL이 자동 표시됩니다.
- 로컬 환경은 Python 표준 라이브러리 + SQLite(`data/study_romance.db`)로 동작하며 PDF/DOCX/이미지 업로드 및 선택적 Gemini API(`gemini-2.5-flash`)·ComfyUI(`tools/generate_comfyui.py`) 일괄 생성을 지원합니다.

---

## 3. 클라우드 아키텍처 (Cloudflare Workers + D1)

- `cloudflare_worker/src/worker.js`: REST API (`/api/health`, `/api/profiles`, `/api/packs`, `/api/state`, `/api/saves`, `/api/srs`, `/api/cgs`, `/api/settings`) + D1 바인딩(`DB`) + 정적 `/data/builtin_packs.json` 6-way 배치 자동 시딩
- `public/`: HTML/CSS/ES Modules, `manifest.json`, PWA Network-First 서비스 워커(`sw.js`), 78종 PNG 에셋 및 JSON 템플릿

---

## 4. 검증 테스트 실행

```bash
# 78종 PNG 에셋 무결성 & 투명도 검증
python tools/verify_assets.py

# 백엔드 단위 + 라이브 HTTP 통합 테스트 (31건)
python -m unittest discover -s tests -v
```
