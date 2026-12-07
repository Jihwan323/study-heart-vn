# STUDY // HEART — Study & Romance VN 인수인계서 (HANDOFF)

본 문서는 **STUDY // HEART (학습 연애 비주얼 노벨)** 프로젝트의 아키텍처, 핵심 설계 결정, 파일 구조, API/DB 명세, 연령 게이트 보안, 하이브리드 문서 파서, 74종 2.5D 에셋 파이프라인, PC/모바일 실행 방법 및 운영 현황을 정리한 공식 한국어 인수인계서입니다.

---

## 1. 프로젝트 개요 및 핵심 아키텍처

- **목표**: 사용자가 가진 PDF·사진·DOCX·TXT/MD·JSON 학습 자료를 7일(D-7 ~ D-Day) 호흡의 한국어 막장 K-드라마·현장 어드벤처 연애 비주얼 노벨로 자동 변환해 학습 몰입도와 장기 기억 정착을 극대화합니다.
- **기술 스택**:
  - **Local Backend**: Python 3.15.2 표준 라이브러리(`http.server.ThreadingHTTPServer`, `sqlite3`, `urllib.request`, `hashlib`, `zipfile`) + `Pillow 13.0.0`, `pypdf 7.1.1`, `pypdfium2 5.15.2`, `python-docx 1.2.0`
  - **Cloud Edge Backend (LIVE)**: Cloudflare Workers (`cloudflare_worker/src/worker.js`) + Cloudflare D1 (`study-heart-vn-db`, `e7da3b9b-d5ed-49d3-b014-c7b4bc035fc3`, region `APAC`) + Workers Static Assets (`../public`) — 배포 URL: `https://study-heart-vn.asc11383.workers.dev`
  - **Frontend**: Vanilla HTML5 / CSS3 / ES Modules (`public/index.html`, `public/css/*`, `public/js/*`), 절차적 Web Audio API(`public/js/audio.js`), PWA(`manifest.json`, `sw.js`)
  - **Database**: 로컬 SQLite (`data/study_romance.db`, WAL 모드) / 클라우드 D1 (`study-heart-vn-db`)
  - **No Node.js Runtime Dependency / No numpy**: 로컬 서버는 별도 번들러·C 확장 없이 순수 Python + 브라우저 네이티브 ES 모듈로 즉시 실행됩니다.

---

## 2. 8대 잠금 설계 결정 (Locked Design Decisions)

1. **Zero-Node · 단일 프로세스 실행**: `start_app.bat` → `python server.py` 한 번으로 정적 파일 서빙과 REST API를 동시에 제공합니다.
2. **JSON Base64 업로드 (`cgi` 미사용)**: Python 3.15에서 제거된 `cgi` 모듈을 사용하지 않고, 프론트엔드 `FileReader.readAsDataURL()` → JSON `{ filename, mime_type, content_b64 }` 전송 방식을 전 구간에 채택했습니다.
3. **만 19세 DOB 연령 게이트 & 이중 격리**: 한국 만 나이(`calculate_age(dob) >= 19`)를 기준으로 Youth(전체이용가)와 Adult 19+(성인 전용)를 DB/API(`HTTP 403`)와 DOM 렌더링 양쪽에서 완전 격리합니다. 성인 프로필은 선택적 PBKDF2-HMAC-SHA256 PIN 잠금을 지원합니다.
4. **Youth / Adult 19+ 세계관·문체 완전 분리**:
   - **Youth ("봄날 스터디 노트")**: 따뜻한 아이보리/테라코타/코발트 학원·어드벤처 로맨스.
   - **Adult 19+ ("MIDNIGHT HEART · 19+")**: 전원 **26~31세 성인** 캐스트, 벨벳 플럼(`#1D1520`)·로즈베리(`#E85D88`)·샴페인 블러시(`#F7C99B`)의 포근하고 사랑스러운 어른 로맨스·심야 스터디(직접적 나체·성행위 묘사는 엄격히 배제).
5. **7일 막장·어드벤처 에피소드 루프 (`EP.01` ~ `EP.07` + D-Day)**: 단순 책상 퀴즈 대신 골목 습격, 경주 불국사·천마총 야간 미스터리, 놀이공원 롤러코스터·대관람차 정전, 정략 약혼자 난입, 밀실 심문, 납치 암호 구출, 폭풍 펜트하우스 내기 속에 태그 매칭 학습 퀴즈와 분기 선택지를 결합했습니다.
6. **하이브리드 오프라인 우선 파서 + 선택적 Gemini 2.5 Flash**: API 키 없이도 오프라인 결정론적 파서가 번호 문항(`①~④`, `정답:`, `해설:`)과 용어 정의(`용어: 설명`)를 추출해 개념 카드 + `mcq`/`ox`/`cloze` 퀴즈를 생성합니다. Gemini 키가 설정된 경우에만 REST API 호출 후 실패 시 자동 오프라인 폴백합니다.
- **Offline / 78종 2.5D 반실사("선남선녀") 에셋 규격 & 순수 Pillow 누끼**: 2 UI + 32 BG(기본 16 + 일본/한국사/글로벌·테크 테마 12 + v11 오사카/라멘골목/경제·아트리움 4) + 24 RGBA 스탠딩 + 20 CG = 78개 PNG 자산 검증(`tools/verify_assets.py`), 2패스 BFS + 내부 초록 포켓 제거 + 1px 데스필 누끼(`tools/cutout_sprites.py`), ComfyUI 배치 생성기(`tools/generate_comfyui.py`)를 구비했습니다.
8. **LAN Wi-Fi 모바일 플레이 · PWA & 모바일 바텀시트 스테이지**: `HOST=0.0.0.0` 바인드, `/api/network-info` LAN IP 자동 탐색, `manifest.json`/`sw.js`, `mobile.css`(세이프 에어리어, `.has-active-overlay` 하단 시트 퀴즈로 히로인 얼굴 가림 방지, `.hide-on-mobile` 헤더 정리, `16px` 입력 줌 방지, `48px` 터치 타깃, 카메라 촬영 업로드, 스와이프 백로그)를 지원합니다.

---

## 3. 전체 디렉토리 및 파일 맵

| 경로 | 역할 |
|---|---|
| `server.py` | `ThreadingHTTPServer` (`HOST=0.0.0.0`, `PORT=8765`), 정적 서빙(UTF-8, `no-cache`, `manifest.json`, `sw.js`), 전체 REST API & 연령 게이트 강제 |
| `start_app.bat` | Windows 원클릭 실행 (PC URL + 모바일 Wi-Fi URL 출력 후 브라우저 오픈) |
| `backend/age_gate.py` | 한국 만 나이 계산(`calculate_age`), `is_adult_dob`, `assert_mode_allowed`(403), PBKDF2-HMAC-SHA256 PIN 해시/검증 |
| `backend/db.py` | SQLite 7개 테이블 초기화, 내장 데모 팩 시딩, 프로필/팩/상태/세이브/SRS/CG/설정 CRUD |
| `backend/demo_packs.py`, `backend/packs/` | 18종 내장 팩 & 14일 확장 모듈(`__init__.py`, `jp_n5_n4_ext.py`, `jp_n3_travel_ext.py`, `kh_eng_ext.py`, `cs_econ_ext.py`): `demo_*` 10개념+26문항(7일), 8대 핵심 과목(Youth/Adult 16팩) 각 **56개념+140문항(14일·약 8시간)**, `deep_notes`/`comparison`/`quick_check_2` 심화 필드 완비 |
| `tools/sync_packs.py` | `backend/demo_packs.py` 단일 진실 원천에서 `cloudflare_worker/src/demo_packs.js`, `public/data/builtin_packs.json`, `public/templates/` 및 `templates/` JSON 템플릿 일괄 동기화 |
| `backend/parser_engine.py` | PDF(`pypdf` + `pypdfium2` <120자 이미지 렌더), DOCX(`python-docx`), TXT/MD, 이미지(Pillow 1600px JPEG) 추출 및 오프라인 결정론적 파서 |
| `backend/gemini_client.py` | `urllib.request` 기반 Gemini REST API 클라이언트(`gemini-2.5-flash`) |
| `public/index.html` | 뷰 컨테이너(`#view-gate`~`#view-gallery`), 모바일 메타/PWA 매니페스트 링크 |
| `public/manifest.json`, `public/sw.js` | PWA 매니페스트 및 네트워크 우선(network-first) 서비스 워커 |
| `public/css/base.css`, `theme-youth.css`, `theme-adult.css`, `vn-stage.css`, `studio.css`, `mobile.css` | 테마 디자인 시스템, VN 스테이지/선택지/배너/FX 애니메이션, 스튜디오 UI, 768px 이하 모바일 풀블리드 레이아웃 |
| `public/js/api.js`, `audio.js`, `profile_gate.js`, `studio.js`, `app.js` | REST 클라이언트, Web Audio BGM/SFX+**Web Speech 일본어·영어 발음 TTS(`speakJapanese`, `speakEnglish`)**·진동, 연령 게이트 UI, 스튜디오(**추천 템플릿: N5/N4/N3·한국사·영어/TOEIC·CS/AI**), 테마 유지 모드 전환(`switchModePreservingTheme`)·앱 오케스트레이터 |
| `public/js/characters.js`, `concept_cards.js`, `jp_glossary.js`, `story_arcs.js`, `day_transition.js`, `dialogue_engine.js`, `stage.js`, `calendar_hub.js`, `messenger.js` | 24명 캐스트 & `getThemedCharacterMeta`, **듀오링고식 한본어·일본어 터치 뜻 팝오버(`JP_GLOSSARY` 222+표제어)**, **4-Step 상세 개념 워크숍**(`1 원리·비교` → `2 심화·예문`+`0.65×` TTS → `3 치트·함정` → `4 실전 2문항 체크`), **14일(Act I~IV) 선형 스토리 아크(`story_arcs.js`)**, **시네마틱 페이즈/데이 전환 스크린(`day_transition.js`)**, 캘린더 Hero 허브(현재 챕터·고정 메인 루트·4-Act 로드맵·루트 변경 모달·컴팩트 툴킷 바) |
| `tools/cutout_sprites.py` | 순수 Pillow + `deque` 4방향 BFS 크로마/단색 누끼 + 2패스 내부 고립 초록 포켓 제거 + 1px 데스필 + 하단 정렬 크롭 |
| `tools/verify_assets.py` | 78개 PNG 자산 존재·포맷·해상도(`>=512px`)·스프라이트 RGBA 투명비(`0.15..0.85`) 일괄 검증 |
| `tools/generate_comfyui.py` | ComfyUI API 배치 생성기 (`--dry-run`, 체크포인트 자동감지, 1344x768/832x1216 매핑, 자동 누끼 및 플래그 해제) |
| `tools/package_release.py` | `study_romance_vn_release.zip` 배포 패키지 생성 (`data/*.db`, `__pycache__`, 로그 등 제외) |
| `tools/gdrive_ids.json` | Google Drive 공유 폴더, 문서 인수인계서, 배포 ZIP 파일 ID·URL 메타데이터 |
| `cloudflare_worker/schema.sql` | Cloudflare D1 7개 테이블 DDL 스키마 (`backend/db.py`와 1:1 일치) |
| `cloudflare_worker/wrangler.jsonc` | Wrangler 설정 (`study-heart-vn`, `ASSETS` 바인딩, `DB` 바인딩 `e7da3b9b-d5ed-49d3-b014-c7b4bc035fc3`, observability) |
| `cloudflare_worker/src/worker.js` | Cloudflare Workers ES 모듈 API 라우터, D1 `BUILTIN_PACKS_VERSION = 'v13'` 지연 초기화(`ASSETS.fetch('/data/builtin_packs.json')` 확장 + `db.batch()` 6개 단위 배치 시딩, `demo_packs.js` 번들 제거로 66KB 경량화), Web Crypto PBKDF2(`100,000` iter), 1~14일 정규화 & 심화 개념 필드(`deep_notes`/`comparison`/`quick_check_2`) 보존 + Gemini fetch |
| `cloudflare_worker/src/demo_packs.js`, `public/data/builtin_packs.json` | `tools/sync_packs.py`로 자동 생성된 `v13` 18종 내장 팩 데이터 (Youth/Adult 데모 각 10개념+26문항 + 8대 핵심 과목 각 56개념+140문항) |
| `templates/` & `public/templates/` | `sample_custom_pack.json`, **일본어 N5·N4·N3·실전여행 7종**, **한국사 5종**, **실전 영어·TOEIC(`english_toeic_full_7days.json`)**, **CS·AI·파이썬(`cs_ai_full_7days.json`)**, **경제·금융·시사(`economics_finance_full_7days.json`)** JSON 템플릿 |
| `tests/sample_study_note.txt`, `tests/test_backend.py` | 샘플 학습 노트 및 백엔드 단위/라이브 HTTP 통합 테스트 스위트 |

---

## 4. SQLite 스키마 (`data/study_romance.db`) & REST API

### SQLite 7개 테이블
1. `profiles (id, name, gender, honorific, dob, is_adult, pin_hash, created_at, updated_at)`
2. `study_packs (id, title, subject, target_mode, source_type, is_builtin, concepts_json, questions_json, created_by, created_at, updated_at)`
3. `game_states (profile_id, mode, pack_id, day, phase, stats_json, updated_at)` — `PRIMARY KEY (profile_id, mode)`
4. `save_slots (id, profile_id, mode, slot_name, pack_id, day, phase, state_json, created_at)`
5. `srs_mistakes (id, profile_id, mode, pack_id, question_id, question_json, wrong_count, resolved, last_wrong_at, resolved_at)`
6. `cg_unlocks (profile_id, mode, cg_id, character_id, unlocked_at)` — `PRIMARY KEY (profile_id, mode, cg_id)`
7. `settings (key, value, updated_at)`

### 주요 REST 엔드포인트
- **헬스 & 네트워크**: `GET /api/health`, `GET /api/network-info`
- **프로필 & PIN**: `GET /api/profiles`, `GET /api/profiles/{id}`, `POST /api/profiles`, `POST /api/profiles/{id}/verify-pin`, `DELETE /api/profiles/{id}`
- **스터디 팩**: `GET /api/packs?mode=&profile_id=`, `GET /api/packs/{id}?profile_id=`, `POST /api/packs/upload`, `POST /api/packs/import`, `PUT /api/packs/{id}`, `DELETE /api/packs/{id}?profile_id=`
- **게임 상태 & 세이브**: `GET /api/state`, `POST /api/state`, `GET /api/saves`, `POST /api/saves`, `DELETE /api/saves/{id}`
- **SRS 오답 & CG**: `GET /api/srs`, `POST /api/srs/record`, `POST /api/srs/resolve`, `GET /api/cg`, `POST /api/cg/unlock`
- **설정 & 에셋 & ComfyUI**: `GET /api/settings`, `POST /api/settings` (API 키 `****xxxx` 마스킹), `POST /api/assets/upload` (62개 허용 경로 화이트리스트 + 스프라이트 자동 누끼), `GET /api/comfyui/status?url=` (`http`/`https` 스킴 검증)

---

## 5. 연령 게이트 및 보안 정책

- **서버 강제 (`backend/age_gate.py`)**: 모든 모드 스코프 엔드포인트(`/api/packs`, `/api/state`, `/api/saves`, `/api/srs`, `/api/cg`, 성인 에셋 업로드)가 `assert_mode_allowed(profile, mode)`를 거칩니다. 미성년자(`age < 19`) 또는 미인증 요청이 `adult` 리소스에 접근하면 예외 없이 **HTTP 403 Forbidden**을 반환합니다.
- **프론트엔드 DOM 격리**: `!profile.is_adult`일 때 성인 모드 전환 버튼, 19+ 배지, 성인 에셋 교체 슬롯을 DOM에 아예 렌더링하지 않습니다.
- **경로 순회 차단**: 정적 파일 서빙과 `POST /api/assets/upload` 모두 `..` 및 허용 목록 외 경로를 HTTP 400/403으로 차단합니다.
- **비밀 보호**: `pin_hash`는 응답 JSON에 절대 포함되지 않으며(`has_pin` 불리언만 노출), `gemini_api_key`는 GET 응답 시 마스킹됩니다.

---

## 6. 74종 2.5D 에셋 파이프라인 현황 (완료)

- **총 74종 구성**: UI 2 + 배경 28 (`youth_*` 6, `adult_*` 6, `event_*` 4, 일본 6 `jp_*`, 한국사 3 `kr_*`, 글로벌·테크 3 `study_*`) + 스탠딩 스프라이트 24 + 이벤트 CG 20.
- **실사 2.5D 아트워크 완료 상태**:
  - **74/74 전체 실제 2.5D 반실사("선남선녀") 일러스트 생성 및 적용 완료** (플레이스홀더 0건).
  - **신규 테마 16:9 배경 12종 추가**: 도쿄/교토/시부야/아오야마/긴자/아사쿠사(`jp_*` 6종), 경복궁 야간/국립중앙박물관/한옥 서재(`kr_*` 3종), 국제공항 라운지/AI 테크 랩/여의도 금융 스카이라인(`study_*` 3종).
  - **귀여운·사랑스러운 2.5D 여주인공 리뉴얼**: 여주인공 8종 스프라이트(`adult_f1_serin`, `adult_f2_yujin`, `adult_f3_chaeun`, `adult_f4_irene`, `adult_f5_soyeon`, `adult_bf_f_jiyeon`, `youth_f1_seoyeon`, `youth_f4_sia`), 성인 타이틀 커버(`ui/title_adult.png`), 이벤트 CG 3종(`adult_f1_cg.png`, `adult_f2_cg.png`, `adult_f5_cg.png`)을 화사하고 사랑스러운 2.5D 웹툰풍으로 재생성 적용(`adult_f3_cg.png`, `adult_f4_cg.png` 2종은 Nano Banana 429 일시 한도로 기존 검증된 2.5D 일러스트 유지).
  - `public/assets/.placeholder_youth.flag` 및 `public/assets/.placeholder_adult.flag` 모두 제거 완료.
  - 24개 스탠딩 스프라이트 전체에 `tools/cutout_sprites.py` 2패스 BFS 크로마 누끼 + 내부 초록 포켓 제거 + 1px 데스필을 적용하여 투명비(`0.15..0.85`) 및 74/74 무결성 검증 완료.
  - `python tools/verify_assets.py` 결과: `{"total_expected": 74, "passed": 74, "failed": 0, "all_passed": true}`.
- **향후 추가 커스터마이징 방법**:
  1. **ComfyUI**: `python tools/generate_comfyui.py --url http://127.0.0.1:8188 --mode all` (또는 `--only <name>`).
  2. **수동 개별 교체**: 로컬 서버 스튜디오 → **에셋 · 일러스트 커스텀** 탭에서 이미지 업로드(스프라이트 자동 누끼 지원) 또는 CLI `python tools/cutout_sprites.py public/assets/sprites/<file>.png` 후 `python tools/verify_assets.py` 실행.

---

## 7. PC · 모바일 · 클라우드 배포 및 Google Drive 아카이브

- **클라우드 라이브 배포 (Cloudflare Workers + D1)**:
  - **URL**: `https://study-heart-vn.asc11383.workers.dev`
  - **구조**: `cloudflare_worker/wrangler.jsonc`가 `../public`을 정적 `ASSETS`로 서빙하고 `/api/*` 요청은 `src/worker.js`가 선처리(`run_worker_first: ["/api/*"]`)하여 D1(`study-heart-vn-db`, `e7da3b9b-d5ed-49d3-b014-c7b4bc035fc3`)에 영속화합니다.
  - **보안·제약**: D1 스키마 및 내장 팩은 첫 API 호출 시 개별 `prepare().run()`으로 1회 지연 초기화됩니다. PIN 해싱은 Workers Web Crypto 한도에 맞춰 `100,000` iterations PBKDF2-HMAC-SHA256을 사용하며, 텍스트/JSON 업로드는 오프라인 JS 파서로 즉시 처리되고 바이너리 PDF/DOCX/이미지는 설정된 Gemini 키가 있을 때 멀티모달 API로 분석합니다. 정적 에셋 런타임 덮어쓰기(`POST /api/assets/upload`)는 클라우드에서 HTTP `501`을 반환합니다.
- **PC 로컬 실행**: `start_app.bat` 실행 → `http://127.0.0.1:8765/`
- **모바일 로컬 접속**: PC와 같은 Wi-Fi에서 `start_app.bat` 콘솔 또는 설정의 **모바일 기기 접속** 카드에 표시된 `http://<LAN_IP>:8765/` 접속 → 브라우저 메뉴에서 **홈 화면에 추가(PWA)**
- **배포 ZIP 생성**:
  ```bash
  python tools/package_release.py
  ```
  상위 폴더에 `study_romance_vn_release.zip`이 생성되며 런타임 DB(`data/*.db`)와 캐시 파일은 자동 제외됩니다.
- **Google Drive 산출물 기록 (`tools/gdrive_ids.json`)**:
  - 공유 폴더: `https://drive.google.com/drive/folders/1YUSQg5TWNks59Ql31YsL-I3raNtt8iPv` (`folder_id: 1YUSQg5TWNks59Ql31YsL-I3raNtt8iPv`)
  - 인수인계서 문서: `https://docs.google.com/document/d/1qW1hzGfWJTNRO0Z4c_NThEc3mnZaZNgu/edit?usp=drivesdk&ouid=114552207913837780560&rtpof=true&sd=true` (`handoff_file_id: 1qW1hzGfWJTNRO0Z4c_NThEc3mnZaZNgu`)
  - 릴리스 ZIP: `https://drive.google.com/file/d/1I1VR8Ck3jON2RgldPLZG-vSBDSNHjk4d/view?usp=drivesdk` (`release_zip_file_id: 1I1VR8Ck3jON2RgldPLZG-vSBDSNHjk4d`)

---

## 8. 검증 현황 및 운영 안내

### 검증 완료 내역
- `python -m unittest discover -s tests -v`: 단위 테스트 + 라이브 HTTP 통합 테스트 **31/31 통과**(연령 경계, 403 격리, PIN, TXT/DOCX/PDF/스캔PDF 파싱, Gemini 폴백, 18종 내장팩·심화 개념 필드(`deep_notes`/`comparison`/`quick_check_2`)·`_normalize_pack_payload` 14일 보존·16개 14일 팩 **56개념/140문항** 볼륨·정적 템플릿/JSON v13 동기화 무결성, `target_mode` 오버라이드, 에셋 업로드 경로 검증/라운드트립, ComfyUI 스킴 검증, 네트워크 정보/PWA 헤더, 2패스 포켓 누끼, 배포 ZIP 제외 규칙, ComfyUI 드라이런).
- `python tools/verify_assets.py`: **78/78** 실제 2.5D PNG 자산 무결성 통과 (`all_passed: true`, 플레이스홀더 플래그 0개).
- `node --check` & `verify_v13.mjs`: 18개 JS 파일 문법 검사 실패 `0건`, 18개 팩×전 일차(`714` 씬, 에피소드당 선택지 `<=1`개, `parseConceptStructure` 4-Step 출력, `JP_GLOSSARY` `222`표제어) 검증 완료(`VERIFY_V13_OK`), 실배포 `https://study-heart-vn.asc11383.workers.dev` HTTP 200/403 연령 게이트(`LIVE_HTTP_V13_OK`) 및 데스크톱(`1440×900`)·모바일(`390×844`) 라이브 브라우저 QA(콘솔/HTTP 오류 0건) 검증 완료.

### 운영 참고 사항
1. **클라우드 재배포**: `public/` 또는 `cloudflare_worker/` 수정 후 `cloudflare_worker/` 디렉토리에서 `wrangler deploy`를 실행하면 `https://study-heart-vn.asc11383.workers.dev`에 반영됩니다.
2. **외부 LAN 방화벽 확인**: 로컬 PC 서버로 모바일 기기에서 첫 접속이 타임아웃될 경우 Windows Defender 방화벽에서 Python TCP `8765` 인바운드(개인 네트워크)를 허용하세요.
3. **Gemini API 키 설정(선택)**: 설정 모달에 Gemini API 키를 입력하면 클라우드·로컬 모두에서 사진/스캔 PDF OCR 퀴즈 자동 생성을 사용할 수 있습니다.

---

## 9. v4 고도화 업데이트 (2026-12-06)

- **인터랙티브 50음도 발음표 (`calendar_hub.js`, `base.css`, `mobile.css`)**: 일본어 학습 팩 활성화 시 허브에서 `あ/ア 50음도 표` 원클릭 버튼 제공. 히라가나(46자)·가타카나(46자)·탁음/반탁음(25자) 전체 그리드와 한글 발음/로마자/유사 글자 구별 팁(`し/シ`, `つ/ツ`, `ソ/ン`) 제공, 타일 클릭 시 즉시 일본어 TTS 발음 재생.
- **5문항 스피드 퀴즈 드릴 & 허브 자습 연동 (`calendar_hub.js`, `app.js`)**: 스토리 진입 없이도 `⚡ 스피드 퀴즈` 탭에서 Day별/전체 5문항을 즉시 풀고 정답/해설/일본어 발음 확인 및 오답 노트(SRS)·학습 숙련도 실시간 반영. 플래시카드 뒷면 확인 시에도 학습 완료 개념 자동 기록.
- **학습 팩별 숙련도/오답 완전 격리 (`calendar_hub.js`)**: `computeMastery()`가 현재 활성 팩의 개념·문항 ID만 필터링해 계산하도록 수정하여 팩 전환 시 타 과목 진행도가 섞이지 않도록 개선.
- **스테이지 정답 발음 듣기 & UX 마감 (`stage.js`, `app.js`, `sw.js`)**: VN 퀴즈 정답/오답 확인 직후 `🔊 정답 발음 듣기` 버튼 추가, `Escape` 키로 모달 닫기 및 음성 중지 지원, PWA 서비스 워커 캐시 버전 `study-heart-v4` 갱신.

---

## 10. 일본어 전용 시나리오 업데이트 (v5 · 2026-12-06)

- **일본어 전용 시나리오 모듈 (`public/js/japanese_story.js`, `dialogue_engine.js`)**:
  - `japanese_n5`·`japanese_n4` 팩 선택 시 **청춘(도쿄·교토 교환학생 프로젝트 · 桜の約束)** 과 **성인 19+(도쿄 아오야마 프로젝트 · 심야 바/긴자 VIP 레슨)** 이 서로 다른 7일+D-DAY 서사로 전개됩니다.
  - 오전 개념 수업, 1:1 데이트(Day 4 라이벌 2인 대치 및 각 화 일본어 스포트라이트 대사 포함), 심야 톡(팩별 오답 격리 적용), 오답 미니 데이트, 취약 단원 클리닉, D-DAY 최종 시험, 4종 엔딩(`true`/`jealousy`/`normal`/`retake`) 전 구간에 자연스러운 일본어 회화·문법 에피소드를 통합했습니다.
- **대사창·메신저 실시간 일본어 발음 버튼 (`stage.js`, `messenger.js`, `vn-stage.css`, `mobile.css`, `sw.js`)**:
  - VN 대사창(`#vn-dialogue-tts`)과 심야 메신저 말풍선(`.msg-tts-btn`)에 일본어가 포함되면 `🔊 발음 듣기` 버튼을 자동 표시해 즉시 일본어 원어민 음성을 들을 수 있으며, 퀴즈 정오답 리액션도 일본어 전용 피드백으로 교체했습니다. PWA 캐시 버전 `study-heart-v5`로 갱신 완료.

---

## 11. 시작 UI 단순화 (v6 · 2026-12-06)

- **프로필 게이트 1열 미니멀 개편 (`profile_gate.js`, `base.css`, `mobile.css`)**: 저장된 프로필 선택 카드(`#gate-profile-list`)만 깔끔하게 노출하고 `새 프로필 만들기` 폼은 기본적으로 접어두어(프로필 0명일 때는 자동 펼침), 재방문 사용자가 한 번의 클릭으로 바로 입장할 수 있도록 단순화했습니다.
- **타이틀 시작 화면 간결화 (`app.js`, `base.css`, `mobile.css`, `sw.js`)**: 성인 모드 ECG 장식과 6줄 메뉴 리스트·하단 키 가이드 문구를 제거하고, **모드 전환 · 학습 팩 즉시 선택(`#title-pack-select`) · 대표 시작 CTA · 2×2 보조 그리드(스튜디오/CG/세이브/설정)** 구조로 재구성하여 모바일(`390×844`)에서도 한 화면에 깔끔히 들어오도록 개선했습니다. PWA 캐시 버전 `study-heart-v6` 갱신 완료.

---

## 12. 한본어 스토리 · 자동 발음 · 인라인 하이라이트 (v7 · 2026-12-06)

- **한본어(한·일 믹스) 일본어 스토리 모드 (`japanese_story.js`, `calendar_hub.js`, `studio.js`)**:
  - `japanese_n5`·`japanese_n4` 팩(청춘 & 성인 19+ 전 7일 에피소드, 오전 수업, 1:1 공략, 심야 톡, D-DAY, 엔딩 4종, 퀴즈 리액션, 취약 클리닉)에 입문자도 소리 내 읽기 쉬운 **한본어 말투(`한본어 믹스`, 기본 ON)** 를 적용하고, 허브(`#hub-toggle-hanboneo`) 및 설정 모달(`#set-jp-style`)에서 **한본어 ON / 표준 말투**를 즉시 전환할 수 있도록 구현했습니다.
- **혼합 괄호 TTS 추출 개선 & 자동 발음 토글 (`audio.js`, `stage.js`, `studio.js`)**:
  - `audio.extractJapanese()`가 `키레이(きれい·예쁘다)`처럼 한글과 일본어가 함께 든 괄호에서도 가나·한자를 버리지 않고 일본어 발음만 정확히 추출하도록 개선했습니다.
  - VN 대사창 하단에 `🔊 발음 듣기` 옆 **`자동음성 ON/OFF` 토글 버튼(`#vn-dialogue-auto-tts`)** 을 추가하고, 설정 모달(`#set-auto-tts-btn`)과 연동하여 대사 진행 시 일본어 음성을 자동 재생할 수 있습니다.
- **대사창 일본어 인라인 하이라이트 & 모바일 레이아웃 정돈 (`stage.js`, `vn-stage.css`, `mobile.css`, `sw.js`)**:
  - 타이핑 완료 시 일본어 가나/구문을 `.jp-inline` 포인트 컬러 pill로 강조해 한본어 문장 가독성을 높였고, 모바일(`390×844`)에서도 `.vn-dialogue-tts-bar`와 `다음 ▾` 버튼이 겹치지 않도록 간격을 조정했으며 PWA 캐시 버전을 `study-heart-v7`로 갱신했습니다.


---

## 13. 스터디·로맨스 미니게임 시스템 (v8 · 2026-12-06)

- **3종 테마 연동 미니게임 엔진 (`public/js/minigames.js`)**:
  - **💓 심박 리듬 터치(`heartbeat`)**: `requestAnimationFrame` 기반 왕복 게이지에서 중앙 PERFECT/GOOD 존을 노려 터치/스페이스로 판정을 내리는 3라운드 리듬 미니게임.
  - **🃏 카드 짝맞추기(`memory`)**: Day별 히라가나·가타카나·한본어·N4 경어·한국사 또는 사용자 업로드 팩 개념 6쌍(12장)을 매칭하며, 일본어 카드 클릭 시 원어민 TTS 음성이 자동 재생됩니다.
  - **⚡ 스피드 단어 캐치(`speed_catch`)**: 20초 타임어택 동안 출제되는 5라운드 핵심 퀴즈를 부유 버블 버튼/숫자키(1~4)로 빠르게 캐치합니다.
- **1:1 공략 중간 미니게임 & 허브 아케이드 (`dialogue_engine.js`, `stage.js`, `calendar_hub.js`, `app.js`, `vn-stage.css`, `mobile.css`, `sw.js`)**:
  - `buildThemedDateSteps` 및 일반 테마 `buildDateScene` 전 일차(Day 1~7) 중간 지점에 요일별 미니게임 스텝(`type: 'minigame'`)을 자연스럽게 배치해, 클리어 시 호감도/심박 BPM 보너스와 파트너 반응 대사가 이어지며 `건너뛰기`도 지원합니다.
  - 캘린더 허브 상단에 `🎮 미니게임` 아케이드 버튼을 추가하여 스토리 외 시간에도 3종 게임을 언제든 자유롭게 플레이하고 최고 호감도 파트너 보너스를 획득할 수 있습니다. PWA 캐시 버전 `study-heart-v8` 갱신 완료.

---

## 14. v9–v10 대규모 확장 · 3-Step 마이크로 카드 · Face-Safe 스테이지 (2026-12-06)

- **6개 핵심 과목 14종 내장 팩 확장 & 단일 진실 원천 동기화 (`backend/demo_packs.py`, `tools/sync_packs.py`, `public/data/builtin_packs.json`, `cloudflare_worker/src/demo_packs.js`, `studio.js`)**:
  - 기존 한국사·일본어 입문~N5·JLPT N4 Youth/Adult 6종을 **각 28개념(4/일) + 70문항(10/일)**으로 대폭 확장하고, **JLPT N3 중급(`japanese_n3_*`)**, **실전 영어·TOEIC(`english_toeic_*`)**, **AI·CS·파이썬(`cs_ai_*`)** 3개 신규 7일 팩(Youth/Adult 6종)을 추가해 총 **14종 내장 팩** 체제를 구축했습니다.
  - 모든 개념에 `tldr`, `bullets`, `examples`, `mnemonic`, `pitfall`, `quick_check` 구조화 필드를 탑재하고 `tools/sync_packs.py`로 `public/data/builtin_packs.json`(Cloudflare Worker `ASSETS.fetch` 확장용), `cloudflare_worker/src/demo_packs.js`, `public/templates/*.json`을 일괄 동기화했으며 스튜디오 추천 템플릿 탭에도 `개념 28 · 문항 70` 카드와 3종 신규 템플릿을 반영했습니다.
- **3-Step 마이크로 개념 카드 & 영어 TTS (`public/js/concept_cards.js`, `stage.js`, `calendar_hub.js`, `audio.js`)**:
  - `parseConceptStructure()` + `mountMicroConceptCard()`를 통해 내장 팩뿐 아니라 사용자 업로드 PDF/DOCX 개념도 **1 핵심(`TL;DR`+포인트) → 2 예문·팁(JP/EN TTS·암기 치트키·시험 함정) → 3 ⚡ 3초 미니 체크(`sr_vn_xp`, `sr_vn_concept_streak`, 호감도 +1)** 3단계 카드 구조로 학습할 수 있습니다. 허브 개념 노트 모달도 동일 구조화 렌더로 업그레이드했고 `audio.speakEnglish()` 및 `hasEnglishStudyPhrase()`를 추가했습니다.
- **히로인 얼굴 비가림(Face-Safe) 레이아웃 & 모바일 토스트 정돈 (`vn-stage.css`, `mobile.css`, `stage.js`)**:
  - 데스크톱(`>= 781px`)에서는 오버레이 활성 시 `.vn-sprites`가 좌측 42% 인물 레인으로, 퀴즈/선택지/개념카드/미니게임이 우측 레인으로 매끄럽게 분리됩니다(CG 컷인 `.has-cg-overlay` 제외).
  - 모바일(`<= 780px`)에서는 상단 46% 밴드에 캐릭터 얼굴을 배치(`object-position: top center`)하고 하단 안전 영역에 오버레이를 도킹했으며, `.toast-root`를 상단 안전 바 아래로 이동해 퀴즈 3·4번 선택지를 가리지 않도록 개선했습니다.
- **테마·캐릭터 완전 격리 & 12종 신규 16:9 배경 (`characters.js`, `japanese_story.js`, `dialogue_engine.js`, `minigames.js`, `app.js`, `tools/verify_assets.py`)**:
  - `getThemedCharacterMeta(char, theme)`와 `switchModePreservingTheme()`을 도입해 Youth↔Adult 모드 전환 시 동일 과목 팩을 유지하고 JLPT/한국사/TOEIC/CS 화면·대화에서 타 과목(`계약법` 등) 용어가 전혀 노출되지 않도록 격리했습니다.
  - 12종의 신규 16:9 배경 PNG(`jp_*` 6, `kr_*` 3, `study_*` 3)를 시나리오 전반에 배치해 `verify_assets.py` **74/74**를 통과하고, `public/index.html` 인라인 SVG 파비콘 및 PWA 캐시 버전 **`study-heart-v10`**으로 `https://study-heart-vn.asc11383.workers.dev`에 실배포 및 데스크톱(`1440×900`)·모바일(`390×844`) E2E 검증을 완료했습니다.

---

## 15. v11 제로클립 마이크로 카드 · 8대 과목 · 4종 미니게임 고도화 (2026-12-06)

- **P0 구조화 필드 전 구간 보존 & 하루 4개념 완전 학습 (`dialogue_engine.js`, `worker.js`, `backend/parser_engine.py`, `backend/gemini_client.py`)**:
  - `normalizePack()`, `normalizePackPayload()`, `_normalize_pack_payload()`가 `tldr`, `bullets`, `examples`, `mnemonic`, `pitfall`, `quick_check`를 유실하지 않도록 수정하여 모든 내장 팩과 사용자 업로드/Gemini 팩이 스테이지에서 풍부한 원문 카드로 렌더링되도록 복구했습니다.
  - `buildMorningScene()`이 4개념/일 팩에서 **오전 3개념 + 워밍업 2문항**을 진행하고 `buildDateScene()`이 남은 **미학습 1개념**을 보완하여 하루 4/4 개념을 빠짐없이 다룹니다.
- **신규 7일 팩 2종 추가 → 총 18종 내장 팩 & 78종 PNG (`demo_packs.py`, `sync_packs.py`, `studio.js`, `verify_assets.py`)**:
  - **`economics_finance_*` (`[경제 · 금융 · 시사]`)** 및 **`japanese_travel_*` (`[실전 일본 여행 회화]`)** Youth/Adult 4개 팩(각 28개념 · 70문항)과 신규 16:9 배경 4종(`jp_osaka_dotonbori_night.png`, `jp_ramen_yokocho_warm.png`, `study_economics_trading_hall.png`, `study_library_sunlit_atrium.png`)을 추가해 **`verify_assets.py` 78/78** 통과 및 `builtin_packs.json` `version: "v11"`(`867,796` B) 동기화를 완료했습니다.
- **제로클립 Flex 마이크로 카드 · 허브 1클릭 과목 전환 · 일일 미션 (`concept_cards.js`, `calendar_hub.js`, `vn-stage.css`, `mobile.css`)**:
  - `.mc-card` 헤더·스텝 탭·푸터를 상하 고정(`flex-shrink: 0`)하고 `.mc-step-pane`만 내부 스크롤되도록 개선하여 데스크톱(`1440×900`)·모바일(`390×844`) 양쪽에서 버튼 잘림 및 히로인 얼굴 가림 `0건`을 달성했고 XP 랭크 배지(`Lv.1 입문`~`Lv.4 마스터`)를 추가했습니다.
  - 캘린더 허브 상단에 **8대 과목 1클릭 전환 칩(`.hub-subject-chips`)**과 **오늘의 학습 미션(`.hub-quests-bar`)**을 신설했고 `computeMastery()` 정확도 가중치를 10문항 기준으로 완만화했습니다.
- **4번째 미니게임 `ox_blitz` & 한·영 이중 TTS (`minigames.js`, `stage.js`, `messenger.js`, `sw.js`)**:
  - **🔥 O/X 15초 번개 서바이벌(`ox_blitz`)**을 아케이드 및 Day 4/Day 7 데이트에 탑재해 8대 과목 전용 O/X 6라운드 + 동적 팩 폴백을 지원하며, VN 대사/퀴즈(`stage.js`) 및 심야 톡(`messenger.js`)에서 일본어와 영어(`english_toeic` / `hasEnglishStudyPhrase`) 발음 듣기 TTS를 모두 제공합니다. PWA 서비스 워커 캐시 **`study-heart-v11`** 배포 및 라이브 QA 완료.

---

## 16. v12 허브 인물 얼굴 배지 완전 제거 · 듀오링고식 한본어 터치 뜻 팝오버 (2026-12-07)

- **허브 초상화 위 배지(`Lv.X` · `CG 해금`) 완전 제거 & 테마별 소개글 격리 (`calendar_hub.js`, `characters.js`, `vn-stage.css`, `mobile.css`)**:
  - 모바일/데스크톱 공략 파트너 카드(`.hub-portrait`) 위에 `position: absolute`로 떠서 히로인 얼굴을 가리던 `Lv.X`·`☆ CG 해금`·`질투 경계` 배지를 이미지 밖 본문 영역(`.hub-char-badges`)으로 완전히 이동했습니다.
  - `getThemedCharacterMeta()`에 과목 테마별 `tagline`을 추가해 `일본 여행`·`JLPT` 등 비일반 과목 카드와 비밀 프로필에서 `에이스 변호사` 같은 타 과목 소개 문구가 노출되지 않도록 차단했고, 모바일 VN 스테이지 상단 스프라이트 여백(`top: calc(56px + env(safe-area-inset-top))`)을 보정했습니다.
- **듀오링고식 한본어·일본어 터치 뜻 팝오버 (`public/js/jp_glossary.js`, `stage.js`, `concept_cards.js`, `messenger.js`, `vn-stage.css`, `sw.js`)**:
  - 168개 이상 핵심 한본어·JLPT·여행 회화 사전(`JP_GLOSSARY`)과 활성 팩 동적 인덱서(`buildPackGlossaryIndex`)를 탑재하고, VN 대사창·3-Step 마이크로 개념 카드·심야 메신저 말풍선 속 한본어/일본어 구문을 점선 밑줄 인터랙티브 토큰(`.jp-tap-token`)으로 렌더링합니다.
  - 단어를 터치/클릭하면 대사가 넘어가지 않고 화면 경계 안에 안전하게 도킹되는 플로팅 팝오버(`.jp-duo-popover`)가 열려 **일본어 원문 · 읽기 · 한국어 뜻 · 문법/회화 팁 · `🔊 발음 듣기`/`0.7×`**을 즉시 확인할 수 있습니다. PWA 서비스 워커 캐시 **`study-heart-v12`** 배포 및 라이브 QA 완료.

---

## 17. v13 8시간(14일) 풀코스 · 선형 스토리 · 4-Step 개념 워크숍 · 시네마틱 전환 (2026-12-07)

- **8시간 분량(14일 · Act I~IV + D-DAY) 대규모 커리큘럼 확장 (`backend/packs/*.py`, `backend/demo_packs.py`, `tools/sync_packs.py`)**:
  - 8대 핵심 과목 × Youth/Adult **16개 플래그십 팩**을 기존 7일(28개념 · 70문항) → **14일(56개념 · 140문항)**으로 2배 확장하고, 모든 개념(Days 1~14)에 `deep_notes`, `comparison` 비교표, 최대 3개 예문(`examples`), 2차 실전 체크(`quick_check_2`)를 탑재했습니다.
  - `cloudflare_worker/src/worker.js`에서 대용량 `demo_packs.js` 인라인 번들을 분리(`BUILTIN_PACKS = []`)해 워커 스크립트를 66 KB로 경량화하고, 정적 `/data/builtin_packs.json`(`2.58 MB`) + `db.batch()` 6개 단위 배치 업서트(`BUILTIN_PACKS_VERSION = 'v13'`) 및 1~14일 정규화·`total_days` 전파를 구현했습니다.
- **4-Step 상세 개념 워크숍 (`public/js/concept_cards.js`, `vn-stage.css`, `mobile.css`)**:
  - `1 원리·비교`(TL;DR + 불릿 + 비교표) → `2 심화·예문`(심화 해설 + 예문 3종 + 기본/`0.65×` 천천히 TTS + 한본어 터치 팝오버) → `3 치트·함정`(암기법 + 함정 경고) → `4 실전 체크`(2문항 미니 체크 + XP/연속 학습 누적)의 4단계 제로클립 워크숍으로 개편했습니다.
- **선형 연재 스토리 & 허브/전환 UI 전면 다듬기 (`public/js/story_arcs.js`, `day_transition.js`, `calendar_hub.js`, `dialogue_engine.js`, `app.js`, `stage.js`, `sw.js`)**:
  - 허브를 **Hero 현재 챕터 카드 + 고정 메인 루트 파트너 대시보드(`.hub-portrait` 내 배지 0개) + 4-Act 비주얼 로드맵 + 컴팩트 툴킷 바 + 루트 변경 모달**로 정돈했습니다.
  - 에피소드 분기 피로도를 줄여 **에피소드당 감성 선택지 `<= 1`개 + 하루 4개념 + 퀴즈 + 14일 순환 미니게임**의 막힘없는 연재 흐름으로 통일했고, 페이즈(`오전 수업 → EP.01`) 및 데이(`DAY N → DAY N+1`) 전환 시 허브로 튕기지 않는 **풀스크린 시네마틱 전환 커튼(`day_transition.js`)**을 도입했습니다.
  - VN 스테이지 `.vn-episode-banner`를 데스크톱 좌측 상단/모바일 대화창 위로 이동해 캐릭터 얼굴 가림을 제거했고, 일본어 팩 퀴즈 문항 내 고유명사(`Suica` 등)에 영어 TTS 버튼이 잘못 뜨지 않도록 차단했습니다. PWA 캐시 버전 **`study-heart-v13`** 배포 및 QA 완료.

---

## 18. v14 자연스러운 스토리 · 20인 캐릭터 화법 · 6장르 12종 스페셜 시나리오 극장 (2026-12-07)

- **20인 로맨스 파트너 고유 보이스 뱅크 (`public/js/character_voices.js`)**:
  - Youth 10명 + Adult 10명 총 **20명의 공략 캐릭터(`CHARACTER_VOICES`)**에 성격별 고유 말투(`tone`), 3종 시그니처 행동(`signatureAction`), ACT I~IV 성장형 아침 인사(`morningGreetings`)·심야 톡 오프너(`nightOpeners`), 대화형 개념 브리지(`conceptBridges`), 전환 커튼 격려 대사(`transitionQuotes`), 한본어 리액션(`hanbonReactions`)을 구축하고 `getCharacterVoice()`로 일관된 캐릭터성을 제공합니다.
- **일본어 Day 8~14 개별 28편 완편 스토리 & 비-일본어 14일 선형 서사 보강 (`public/js/japanese_story_ext.js`, `japanese_story.js`, `story_arcs.js`, `dialogue_engine.js`)**:
  - 기존 공용 템플릿을 대체하여 `japanese_n5`·`japanese_n4`·`japanese_n3`·`japanese_travel` × **Day 8~14 총 28개 개별 에피소드 및 야간 톡**을 수작업으로 확장했습니다(`한본어 ON/OFF`, Youth/Adult 톤 분기, Day 10/13 라이벌 긴장 포함).
  - `story_arcs.js`는 `korean_history`·`english_toeic`·`cs_ai`·`economics_finance`·`general` 14일 전 일차에 날짜별 오프너, 5종 회전 이벤트 트위스트, 일차별 단일 선택지(`<= 1`), Act I→IV 클라이맥스를 적용해 반복 보일러플레이트를 제거했습니다.
  - `dialogue_engine.js`의 `buildDateScene` / `buildThemedDateSteps`가 `outSteps`를 공유하도록 수정하여 에피소드 도입 나레이션·파트너 대사·개념 카드·퀴즈·선택지·미니게임이 시간순으로 자연스럽게 교차(`interleave`)되도록 개선했습니다.
- **6장르 12종 스페셜 시나리오 극장 (`public/js/scenarios.js`, `calendar_hub.js`, `day_transition.js`, `app.js`, `vn-stage.css`, `mobile.css`, `sw.js`)**:
  - **로맨스 · 미스터리 · 라이벌 · 코미디 · 트래블/현장 · 에필로그** 6장르 **12종 스페셜 시나리오**(`SPECIAL_SCENARIOS`)를 구현했으며, 현재 선택된 팩의 `concepts`/`questions`를 실시간 반영해 과목 문맥을 유지합니다.
  - 허브 툴킷 바에 **`🎬 시나리오 (N/12)` 버튼**과 장르 필터 모달(`openScenarioTheaterModal`)을 추가했고, Day 3·6·9·12 완료 후 일차 전환 커튼(`day_transition.js`)에서도 마일스톤 보너스 시나리오(`getMilestoneScenarioForDay`)를 바로 감상할 수 있습니다. PWA 캐시 버전 **`study-heart-v14`** 배포 및 데스크톱/모바일 라이브 QA 완료.

---

## 19. v15 5번째 미니게임(어순 조립) · 16종 업적 & 3탭 아카이브 · VN 독해 편의성 · GitHub/Drive 배포 (2026-12-07)

- **5번째 미니게임 `word_order` (`🧩 문장·키워드 조립`, `public/js/minigames.js`)**:
  - 8대 핵심 과목 전용 4라운드 어순/절 타일 조립(JLPT N5~N3, 일본 여행, TOEIC, 한국사, CS·AI, 경제·금융)과 업로드 팩 개념 기반 동적 타일 폴백을 추가했고, `pickMinigameForDay()`가 5종 게임(`memory`, `speed_catch`, `heartbeat`, `ox_blitz`, `word_order`)을 순환하도록 확장했습니다.
- **VN 독해 편의 기능 (`public/js/stage.js`, `public/js/studio.js`)**:
  - 설정 모달에 **대사 타이핑 속도 4단계**(`slow`/`normal`/`fast`/`instant`, `sr_vn_text_speed`)를 추가해 `setDialogue()` 속도를 실시간 제어할 수 있습니다.
  - 대사창 우측 상단 **`☆ 저장` 북마크 버튼(`#vn-dialogue-bookmark`)**을 신설해 `sr_vn_bookmarks`에 최대 60개 명대사를 저장하며, **`LOG` 백로그 모달**에서도 한본어 터치 팝오버·`🔊` 발음 듣기·`☆/★` 북마크 토글을 지원합니다.
- **시나리오 극장 주연 파트너 선택기 & 3탭 아카이브 (`public/js/achievements.js`, `calendar_hub.js`, `app.js`, `vn-stage.css`, `mobile.css`, `sw.js`)**:
  - 시나리오 극장 상단에 **주연 파트너 선택 바(`.sc-partner-picker`)**를 추가해 5명 공략 캐릭터 중 원하는 파트너로 12종 시나리오를 플레이할 수 있습니다.
  - 기존 CG 갤러리를 **`추억 & 성취 아카이브` (`📸 이벤트 CG` · `🏆 업적 도감 16종` · `🔖 저장한 명대사`)** 3탭으로 확장하고, CG 카드의 캐릭터 타이틀도 `getThemedCharacterMeta()`로 격리해 타 과목 문구 노출을 원천 차단했습니다. PWA 캐시 버전 **`study-heart-v15`** 배포 및 라이브 QA 완료.
- **문서·GitHub·Google Drive 동기화**: `README.md`, `HANDOFF.md`, `.gitignore`, `study_romance_vn_release.zip`를 `v15` 기준으로 최신화하고 Google Drive 인플레이스 백업 및 GitHub Public 저장소(`https://github.com/Jihwan323/study-heart-vn`) 업로드를 완료했습니다.

---

## 20. v16 포모도로 집중 & 사운드스케이프 · 선물 부티크 · 연속 출석 · 20종 업적 (2026-12-07)

- **절차적 Web Audio 사운드스케이프 (`public/js/audio.js`)**:
  - `setAmbientNoise('off' | 'rain' | 'cafe' | 'night')` / `getAmbientNoise()`를 구현해 `masterGain` 노드에 연결되는 절차적 필터링 노이즈(빗소리·카페·심야 환경음)를 외부 오디오 파일 없이 실시간 생성합니다.
- **포모도로 집중 스튜디오 (`public/js/pomodoro.js`)**:
  - `FOCUS_PRESETS`(1분 맛보기 / 15분 스프린트 / 25분 포모도로 / 50분 딥포커스), 파트너 포트레이트 및 `getCharacterVoice()` 응원 대사, 4종 사운드스케이프 필, 타이머 완료 보상(스터디 스타·호감도·BPM) 및 `sr_vn_focus_stats` 영구 누적을 구현했습니다.
- **파트너 선물 부티크 (`public/js/gifts.js`)**:
  - Youth 10명 + Adult 10명 총 **20명 전원**을 `favChars`에 고르게 매핑한 8종 선물 카탈로그(`GIFT_CATALOG`)와 스터디 스타 잔액 계산(`computeStarBalance()`), 취향 저격 vs 일반 선물 호감도/BPM 반응, 허브(`#hub-open-gifts`)·비밀 프로필(`#dossier-gift-btn`) 진입점을 추가했습니다.
- **연속 출석 · 20종 업적 · 아카이브 서브타이틀 보강 (`public/js/achievements.js`, `calendar_hub.js`, `app.js`, `sw.js`)**:
  - `ACHIEVEMENT_DEFS`를 16종에서 **20종**(`ach_focus_1`, `ach_focus_60`, `ach_gift_1`, `ach_streak_3` 추가)으로 확장하고, `getDailyStreak()`/`touchDailyStreak()` 일일 스트릭 배지(`🔥 N일 연속`)를 허브에 표시했습니다.
  - CG 아카이브 카드의 파트너 직함 표기를 `themedMeta?.roleSubtitle || themedMeta?.subject || '스터디 파트너'`로 교정해 390px 모바일 `.top-bar .btn` 줄바꿈 방지와 함께 **`study-heart-v16`** 배포 및 QA를 완료했습니다.

---

## 21. v17 그랜드 UI/UX 폴리싱 · 시각 계층·모바일 정돈 (2026-12-07)

- **핵심 레이아웃 & 시각 대비 대수술 (`public/css/base.css`, `vn-stage.css`, `mobile.css`)**:
  - `base.css`: 누락되었던 `.btn-xs` 및 `.select-compact` 추가, 스티키 프로스트 글래스 `.top-bar` 단일 행 정렬(`flex-wrap: nowrap`·텍스트 말줄임), `.modal-header .btn-ghost` 필 닫기 버튼 정돈, 얇은 커스텀 스크롤바(`.modal-body`, `.mc-step-pane`, `.vn-backlog-list`), 상단 중앙 플로팅 필 `.toast-root` 적용(전체 테두리 border로 모서리 클리핑 제거).
  - `vn-stage.css`: 히어로 배너 내 백색 글씨 대비 저하를 일으키던 `.hub-hero-content .hub-stepper`/`.hub-step`을 **어두운 반투명 프로스트 필**(`rgba(15, 10, 16, 0.45)`)과 고대비 활성 필로 교체하고, 4단계 개념 워크숍 탭(`.mc-pills`)을 4열 단일 행(`repeat(4, minmax(0, 1fr))`)으로 정렬했습니다.
  - 파트너 카드 인물 영역(`.hub-portrait`)에 스튜디오 방사형 배경과 드롭 섀도를 적용하고 `.hub-route-actions`를 2열 그리드 + 하단 전체 폭 비밀 프로필 버튼으로 재편해 다중 줄바꿈을 제거했으며, `.hub-toolkit-bar`를 지표 바 + 균일 그리드(`.hub-tool-buttons`) 2단 커맨드 도크로 정리하고 아카이브·시나리오·미니게임·포모도로·로그 액션을 통일된 필 스타일로 정비했습니다.
  - 포모도로 타이머 스테이지(`.pomo-timer-stage`)를 `180px × 180px`(`RADIUS = 78`)로 확장해 내부 문구가 링 테두리에 닿지 않도록 여유를 확보했습니다.
  - `mobile.css`: `min-height: 44px` 터치 타겟을 `.btn:not(.btn-sm):not(.btn-xs)`로 한정하고 모달 탭(`.archive-tabs`, `.sc-theater-tabs`, `.mg-tabs`) 단일 행 가로 스크롤, 허브 툴 그리드 2열, `<= 520px` 개념 2×2 탭, 이중 스크롤바 방지, VN 모바일 HUD 블러를 적용했습니다.
- **마크업·라벨 한국어화 & 라이브 QA (`public/js/calendar_hub.js`, `pomodoro.js`, `app.js`, `stage.js`, `sw.js`)**:
  - `calendar_hub.js` 스페셜 시나리오 카드 하단 무드 태그를 한국어 매핑(`SCENARIO_MOOD_LABELS`)으로 변환하고, `stage.js` 모바일에서 `[Space]` 키보드 힌트를 `.hide-on-mobile`로 숨겼으며, `app.js` 아카이브 서브타이틀을 간결화했습니다.
  - **`study-heart-v17`** Cloudflare Workers 배포 후 `verify_live_http_v17.mjs`, `verify_v16.mjs`(714씬), `verify_assets.py`(78/78), `unittest`(31/31), 데스크톱(`1440×900`)·모바일(`390×844`) 라이브 브라우저 QA(임시 프로필 `QA_V17` 삭제 후 `뗭민` 단독 유지 확인), Google Drive & GitHub `main` 동기화를 모두 완료했습니다.
