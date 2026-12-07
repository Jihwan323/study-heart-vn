import { api } from './api.js';
import { audio } from './audio.js';
import { BACKGROUNDS, getRoster, getAllCgsForRoute } from './characters.js';
import { getJapaneseSpeechStyle, setJapaneseSpeechStyle } from './japanese_story.js';
import { getTextSpeed, setTextSpeed } from './stage.js';

const STORAGE_COMFY_URL = 'sr_vn_comfy_url';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function svgIcon(name, cls = 'icon') {
  const paths = {
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}

export async function openSettingsModal(modalRoot, { toast, onSaved }) {
  let current = { gemini_model: 'gemini-2.5-flash', has_gemini_key: false, gemini_api_key: '' };
  try {
    current = { ...current, ...(await api.getSettings()) };
  } catch {
    // Fallback gracefully
  }

  const volPct = Math.round(audio.getVolume() * 100);
  const muted = audio.isMuted();
  const jpStyle = getJapaneseSpeechStyle();
  const textSpeed = getTextSpeed();
  let autoTts = audio.isAutoSpeak();
  const maskedHint = current.gemini_api_key || current.gemini_api_key_masked || '';
  const savedComfyUrl = localStorage.getItem(STORAGE_COMFY_URL) || 'http://127.0.0.1:8188';

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <div class="modal-header">
          <h3 id="settings-modal-title" class="modal-title">${svgIcon('settings')} 스튜디오 · API &amp; ComfyUI 설정</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
        </div>
        <form id="settings-form">
          <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
            <div class="field">
              <label class="field-label" for="set-gemini-key">Gemini API 키 (선택 · 미입력 시 내장 오프라인 파서 사용)</label>
              <input id="set-gemini-key" class="input" type="password" placeholder="${current.has_gemini_key ? esc(`저장된 키 유지 (${maskedHint}) — 새 키 입력 시 교체`) : 'AIza... (선택 입력)'}" autocomplete="off" />
            </div>

            <div class="field">
              <label class="field-label" for="set-gemini-model">Gemini 모델 선택</label>
              <select id="set-gemini-model" class="select">
                <option value="gemini-2.5-flash" ${current.gemini_model === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash (권장 · 빠름)</option>
                <option value="gemini-2.5-pro" ${current.gemini_model === 'gemini-2.5-pro' ? 'selected' : ''}>gemini-2.5-pro (고정밀)</option>
                <option value="gemini-2.0-flash" ${current.gemini_model === 'gemini-2.0-flash' ? 'selected' : ''}>gemini-2.0-flash</option>
              </select>
            </div>

            <div class="comfy-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong style="font-size:13.5px;">모바일 기기 접속 (같은 Wi-Fi)</strong>
                <span class="badge badge-accent">PWA 지원</span>
              </div>
              <div id="network-info-box" class="comfy-status">네트워크 주소를 조회 중...</div>
            </div>

            <div class="comfy-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong style="font-size:13.5px;">ComfyUI 연결 테스트 (78종 일러스트 일괄 생성용)</strong>
                <span class="badge">선택 연동</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <input id="comfy-url-input" class="input" style="flex:1;min-width:0;" value="${esc(savedComfyUrl)}" placeholder="http://127.0.0.1:8188" />
                <button type="button" id="comfy-test-btn" class="btn btn-secondary" style="white-space:nowrap;flex-shrink:0;">연결 확인</button>
              </div>
              <div id="comfy-status-box" class="comfy-status">
                명령어 힌트: <code>python tools/generate_comfyui.py --url ${esc(savedComfyUrl)}</code>
              </div>
            </div>

            <div class="comfy-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:13.5px;">일본어 스토리 말투 &amp; 자동 발음</strong>
                <button type="button" id="set-auto-tts-btn" class="btn btn-sm ${autoTts ? 'btn-primary' : 'btn-secondary'}">${autoTts ? '자동 발음 ON' : '자동 발음 OFF'}</button>
              </div>
              <div class="field" style="margin-top:8px;">
                <label class="field-label" for="set-jp-style">일본어 대화 톤</label>
                <select id="set-jp-style" class="select">
                  <option value="hanboneo" ${jpStyle === 'hanboneo' ? 'selected' : ''}>한본어 믹스 (추천 · 발음+일본어 자연 혼용)</option>
                  <option value="standard" ${jpStyle === 'standard' ? 'selected' : ''}>표준 한국어 + 일본어 원문</option>
                </select>
              </div>
              <div class="field" style="margin-top:8px;">
                <label class="field-label" for="set-text-speed">대사 타이핑 속도</label>
                <select id="set-text-speed" class="select">
                  <option value="slow" ${textSpeed === 'slow' ? 'selected' : ''}>느리게 (1자/34ms)</option>
                  <option value="normal" ${textSpeed === 'normal' ? 'selected' : ''}>보통 (추천)</option>
                  <option value="fast" ${textSpeed === 'fast' ? 'selected' : ''}>빠르게</option>
                  <option value="instant" ${textSpeed === 'instant' ? 'selected' : ''}>즉시 전체 표시</option>
                </select>
              </div>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);margin:2px 0;" />

            <div class="field">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span class="field-label">BGM &amp; 효과음 볼륨 (<span id="set-vol-label">${volPct}%</span>)</span>
                <button type="button" id="set-mute-btn" class="btn btn-sm">${muted ? '음소거 해제' : '음소거'}</button>
              </div>
              <input id="set-volume" type="range" min="0" max="100" value="${volPct}" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal>취소</button>
            <button type="submit" class="btn btn-primary">저장</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  modalRoot.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', close));

  const volInput = modalRoot.querySelector('#set-volume');
  const volLabel = modalRoot.querySelector('#set-vol-label');
  const muteBtn = modalRoot.querySelector('#set-mute-btn');
  const jpStyleSelect = modalRoot.querySelector('#set-jp-style');
  const textSpeedSelect = modalRoot.querySelector('#set-text-speed');
  const autoTtsBtn = modalRoot.querySelector('#set-auto-tts-btn');
  const comfyInput = modalRoot.querySelector('#comfy-url-input');
  const comfyBtn = modalRoot.querySelector('#comfy-test-btn');
  const comfyStatus = modalRoot.querySelector('#comfy-status-box');
  const netBox = modalRoot.querySelector('#network-info-box');

  api.getNetworkInfo()
    .then((info) => {
      if (!netBox || !document.body.contains(netBox)) return;
      const lanUrls = Array.isArray(info?.lan_urls) ? info.lan_urls : [];
      const primary = lanUrls[0] || info?.local_url || window.location.origin;
      netBox.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <code style="font-size:12.5px;font-weight:700;color:var(--accent);">${esc(primary)}</code>
          <button type="button" id="copy-lan-url-btn" class="btn btn-sm btn-secondary">주소 복사</button>
        </div>
        ${lanUrls.length > 1 ? `<div style="margin-top:4px;font-size:11.5px;">추가 LAN 주소: ${lanUrls.slice(1).map((u) => `<code>${esc(u)}</code>`).join(' · ')}</div>` : ''}
        <div style="margin-top:6px;font-size:12px;">
          스마트폰 브라우저로 위 주소를 연 뒤 <strong>공유 → 홈 화면에 추가(PWA)</strong>를 누르면 앱처럼 전체화면으로 플레이할 수 있습니다.
        </div>
      `;
      netBox.querySelector('#copy-lan-url-btn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(primary);
          toast('모바일 접속 주소가 복사되었습니다.', 'success');
        } catch {
          toast(`접속 주소: ${primary}`, 'accent');
        }
      });
    })
    .catch(() => {
      if (netBox) {
        netBox.textContent = `현재 접속 주소: ${window.location.origin} (같은 Wi-Fi의 스마트폰에서 PC IP로 접속 가능)`;
      }
    });

  comfyBtn.addEventListener('click', async () => {
    const url = comfyInput.value.trim();
    if (!url) {
      comfyStatus.innerHTML = `<span style="color:var(--danger);">ComfyUI URL을 입력해 주세요.</span>`;
      return;
    }
    localStorage.setItem(STORAGE_COMFY_URL, url);
    comfyBtn.disabled = true;
    comfyStatus.textContent = 'ComfyUI 서버 연결 확인 중...';
    try {
      const res = await api.checkComfyUi(url);
      if (res && res.ok) {
        const gpuName = res.gpu?.name || res.gpu || '감지됨';
        const ckpts = Array.isArray(res.checkpoints) ? res.checkpoints : [];
        const ckptStr = ckpts.length ? ckpts.slice(0, 4).join(', ') : '없음';
        comfyStatus.innerHTML = `
          <div style="color:var(--success);font-weight:700;">연결 성공 · GPU: ${esc(gpuName)}</div>
          <div>감지된 체크포인트(${ckpts.length}): ${esc(ckptStr)}</div>
          <div>실행 명령: <code>python tools/generate_comfyui.py --url ${esc(url)}</code></div>
        `;
      } else {
        comfyStatus.innerHTML = `
          <div style="color:var(--danger);font-weight:700;">연결 실패: ${esc(res?.error || '응답 없음')}</div>
          <div>힌트: <code>python tools/generate_comfyui.py --url ${esc(url)}</code></div>
        `;
      }
    } catch (err) {
      comfyStatus.innerHTML = `
        <div style="color:var(--danger);font-weight:700;">연결 오류: ${esc(err.message)}</div>
        <div>힌트: <code>python tools/generate_comfyui.py --url ${esc(url)}</code></div>
      `;
    } finally {
      comfyBtn.disabled = false;
    }
  });

  volInput.addEventListener('input', () => {
    const v = Number(volInput.value);
    volLabel.textContent = `${v}%`;
    audio.setVolume(v / 100);
  });

  muteBtn.addEventListener('click', () => {
    const nowMuted = audio.toggleMute();
    muteBtn.textContent = nowMuted ? '음소거 해제' : '음소거';
  });

  jpStyleSelect?.addEventListener('change', () => {
    setJapaneseSpeechStyle(jpStyleSelect.value);
  });

  textSpeedSelect?.addEventListener('change', () => {
    setTextSpeed(textSpeedSelect.value);
  });

  autoTtsBtn?.addEventListener('click', () => {
    autoTts = audio.toggleAutoSpeak();
    autoTtsBtn.textContent = autoTts ? '자동 발음 ON' : '자동 발음 OFF';
    autoTtsBtn.className = `btn btn-sm ${autoTts ? 'btn-primary' : 'btn-secondary'}`;
  });

  modalRoot.querySelector('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (jpStyleSelect) setJapaneseSpeechStyle(jpStyleSelect.value);
    if (textSpeedSelect) setTextSpeed(textSpeedSelect.value);
    const url = comfyInput.value.trim();
    if (url) localStorage.setItem(STORAGE_COMFY_URL, url);
    const keyVal = modalRoot.querySelector('#set-gemini-key').value.trim();
    const modelVal = modalRoot.querySelector('#set-gemini-model').value;
    const payload = { gemini_model: modelVal };
    if (keyVal) payload.gemini_api_key = keyVal;

    try {
      const saved = await api.saveSettings(payload);
      toast('설정이 저장되었습니다.', 'success');
      close();
      if (onSaved) onSaved(saved);
    } catch (err) {
      toast(err.message || '설정 저장에 실패했습니다.', 'danger');
    }
  });
}

export function openPackEditorModal(modalRoot, pack, { toast, onSaved }) {
  const draft = structuredClone(pack);
  draft.concepts = Array.isArray(draft.concepts) ? draft.concepts : [];
  draft.questions = Array.isArray(draft.questions) ? draft.questions : [];

  function render() {
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog modal-dialog-lg" role="dialog" aria-modal="true" aria-labelledby="pack-editor-title">
          <div class="modal-header">
            <h3 id="pack-editor-title" class="modal-title">${svgIcon('edit')} 학습 팩 편집기</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
          </div>
          <div class="modal-body">
            <div class="editor-section editor-row-grid">
              <div class="field">
                <label class="field-label" for="ed-title">팩 제목</label>
                <input id="ed-title" class="input" value="${esc(draft.title)}" />
              </div>
              <div class="field">
                <label class="field-label" for="ed-subject">과목 / 카테고리</label>
                <input id="ed-subject" class="input" value="${esc(draft.subject || '')}" />
              </div>
            </div>

            <div class="editor-section">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                <h4 style="margin:0;font-family:var(--font-serif);">핵심 개념 카드 (${draft.concepts.length})</h4>
                <button type="button" class="btn btn-sm" id="ed-add-concept">${svgIcon('plus')} 개념 추가</button>
              </div>
              <div class="editor-list">
                ${draft.concepts.map((c, idx) => `
                  <div class="editor-row" data-concept-idx="${idx}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="badge">개념 #${idx + 1}</span>
                      <button type="button" class="btn btn-ghost btn-sm btn-danger" data-del-concept="${idx}">${svgIcon('trash')} 삭제</button>
                    </div>
                    <div class="editor-row-grid">
                      <input class="input" data-cf="title" placeholder="개념 제목" value="${esc(c.title)}" />
                      <input class="input" data-cf="key_point" placeholder="핵심 요점" value="${esc(c.key_point || '')}" />
                    </div>
                    <div class="editor-row-grid">
                      <input class="input" data-cf="tldr" placeholder="한 줄 핵심 요약 (TL;DR)" value="${esc(c.tldr || '')}" />
                      <input class="input" data-cf="mnemonic" placeholder="암기 팁 / 치트키 (Mnemonic)" value="${esc(c.mnemonic || '')}" />
                    </div>
                    <textarea class="textarea" style="min-height:64px;" data-cf="summary" placeholder="설명">${esc(c.summary || '')}</textarea>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="editor-section">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                <h4 style="margin:0;font-family:var(--font-serif);">퀴즈 문항 (${draft.questions.length})</h4>
                <button type="button" class="btn btn-sm" id="ed-add-question">${svgIcon('plus')} 문항 추가</button>
              </div>
              <div class="editor-list">
                ${draft.questions.map((q, idx) => `
                  <div class="editor-row" data-question-idx="${idx}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <span class="badge">문항 #${idx + 1}</span>
                      <div style="display:flex;gap:8px;align-items:center;">
                        <select class="select" style="width:auto;padding:4px 8px;font-size:12px;" data-qf="type">
                          <option value="mcq" ${q.type === 'mcq' ? 'selected' : ''}>객관식 (MCQ)</option>
                          <option value="ox" ${q.type === 'ox' ? 'selected' : ''}>O / X</option>
                          <option value="cloze" ${q.type === 'cloze' ? 'selected' : ''}>빈칸 추론 (Cloze)</option>
                        </select>
                        <button type="button" class="btn btn-ghost btn-sm btn-danger" data-del-question="${idx}">${svgIcon('trash')} 삭제</button>
                      </div>
                    </div>
                    <input class="input" data-qf="prompt" placeholder="문제 지문" value="${esc(q.prompt || '')}" />
                    <div class="editor-row-grid">
                      <input class="input" data-qf="options" placeholder="선택지 (쉼표 , 로 구분)" value="${esc(Array.isArray(q.options) ? q.options.join(', ') : '')}" />
                      <input class="input" data-qf="answer" placeholder="정답" value="${esc(q.answer || '')}" />
                    </div>
                    <input class="input" data-qf="explanation" placeholder="해설" value="${esc(q.explanation || '')}" />
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close-modal>취소</button>
            <button type="button" class="btn btn-primary" id="ed-save-btn">변경사항 저장</button>
          </div>
        </div>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', close));

    const syncDraftFromDom = () => {
      draft.title = modalRoot.querySelector('#ed-title').value.trim() || draft.title;
      draft.subject = modalRoot.querySelector('#ed-subject').value.trim();

      modalRoot.querySelectorAll('[data-concept-idx]').forEach((row) => {
        const idx = Number(row.dataset.conceptIdx);
        draft.concepts[idx].title = row.querySelector('[data-cf="title"]').value.trim();
        draft.concepts[idx].key_point = row.querySelector('[data-cf="key_point"]').value.trim();
        draft.concepts[idx].tldr = row.querySelector('[data-cf="tldr"]')?.value.trim() || '';
        draft.concepts[idx].mnemonic = row.querySelector('[data-cf="mnemonic"]')?.value.trim() || '';
        draft.concepts[idx].summary = row.querySelector('[data-cf="summary"]').value.trim();
      });

      modalRoot.querySelectorAll('[data-question-idx]').forEach((row) => {
        const idx = Number(row.dataset.questionIdx);
        const type = row.querySelector('[data-qf="type"]').value;
        const optStr = row.querySelector('[data-qf="options"]').value;
        draft.questions[idx].type = type;
        draft.questions[idx].prompt = row.querySelector('[data-qf="prompt"]').value.trim();
        draft.questions[idx].options = type === 'ox'
          ? ['O', 'X']
          : optStr.split(',').map((s) => s.trim()).filter(Boolean);
        draft.questions[idx].answer = row.querySelector('[data-qf="answer"]').value.trim();
        draft.questions[idx].explanation = row.querySelector('[data-qf="explanation"]').value.trim();
      });
    };

    modalRoot.querySelector('#ed-add-concept').addEventListener('click', () => {
      syncDraftFromDom();
      draft.concepts.push({
        id: `c_${Date.now()}`,
        title: '새 핵심 개념',
        key_point: '',
        tldr: '',
        mnemonic: '',
        bullets: [],
        examples: [],
        pitfall: '',
        quick_check: null,
        summary: '',
        example: '',
      });
      render();
    });

    modalRoot.querySelector('#ed-add-question').addEventListener('click', () => {
      syncDraftFromDom();
      draft.questions.push({
        id: `q_${Date.now()}`,
        type: 'mcq',
        prompt: '새 문제 지문을 입력하세요.',
        options: ['선택지 1', '선택지 2', '선택지 3', '선택지 4'],
        answer: '선택지 1',
        explanation: '',
        difficulty: 1,
      });
      render();
    });

    modalRoot.querySelectorAll('[data-del-concept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        draft.concepts.splice(Number(btn.dataset.delConcept), 1);
        render();
      });
    });

    modalRoot.querySelectorAll('[data-del-question]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        draft.questions.splice(Number(btn.dataset.delQuestion), 1);
        render();
      });
    });

    modalRoot.querySelector('#ed-save-btn').addEventListener('click', async () => {
      syncDraftFromDom();
      try {
        const updated = await api.updatePack(draft.id, {
          title: draft.title,
          subject: draft.subject,
          concepts: draft.concepts,
          questions: draft.questions,
        });
        audio.playSfx('correct');
        toast('학습 팩이 업데이트되었습니다.', 'success');
        close();
        if (onSaved) onSaved(updated);
      } catch (err) {
        toast(err.message || '저장에 실패했습니다.', 'danger');
      }
    });
  }

  render();
}

export async function renderStudioView(containerEl, {
  profile,
  mode,
  selectedPackId,
  modalRoot,
  toast,
  onBack,
  onPlayPack,
  onPacksChanged,
}) {
  const isAdultAllowed = Boolean(profile && profile.is_adult);

  containerEl.innerHTML = `
    <div class="top-bar">
      <div class="top-bar-brand">
        <button type="button" class="btn btn-ghost btn-sm" id="studio-back-btn">${svgIcon('back')} 돌아가기</button>
        <div>
          <h1 class="top-bar-title">스터디 스튜디오 · 학습 팩 관리</h1>
          <div class="top-bar-sub">PDF · 사진 · DOCX · TXT · JSON 업로드 또는 텍스트 붙여넣기로 나만의 7일 공략 커리큘럼 생성</div>
        </div>
      </div>
      <div class="top-bar-actions">
        <button type="button" class="btn btn-sm" id="studio-settings-btn">${svgIcon('settings')} API &amp; 사운드 설정</button>
      </div>
    </div>

    <div class="studio-shell" id="studio-shell-root">
      <div class="studio-grid">
        <section class="panel-card">
          <h2 class="panel-heading"><span>${svgIcon('upload')} 스터디 스튜디오 작업실</span></h2>

          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab is-active" data-tab="file">파일 업로드</button>
            <button type="button" class="studio-tab" data-tab="paste">텍스트 직접 입력</button>
            <button type="button" class="studio-tab" data-tab="templates">추천 템플릿</button>
            <button type="button" class="studio-tab" data-tab="assets">에셋 · 일러스트 커스텀</button>
          </div>

          <div id="studio-pack-meta-fields" style="display:flex;flex-direction:column;gap:12px;margin-bottom:14px;">
            <div class="editor-row-grid">
              <div class="field">
                <label class="field-label" for="up-title">학습 팩 제목 (선택)</label>
                <input id="up-title" class="input" placeholder="예: 한국사 근현대사 기출 요약" />
              </div>
              <div class="field">
                <label class="field-label" for="up-subject">과목 태그</label>
                <input id="up-subject" class="input" placeholder="예: 한국사, 영어, 전공필수" />
              </div>
            </div>

            ${isAdultAllowed ? `
              <div class="field">
                <label class="field-label" for="up-target-mode">적용 모드</label>
                <select id="up-target-mode" class="select">
                  <option value="youth" ${mode === 'youth' ? 'selected' : ''}>봄날 스터디 노트 (전체 이용가)</option>
                  <option value="adult" ${mode === 'adult' ? 'selected' : ''}>MIDNIGHT HEART (19+ 성인)</option>
                </select>
              </div>
            ` : ''}

            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input id="up-use-gemini" type="checkbox" />
              <span>설정된 Gemini API가 있으면 AI 문항 고도화 사용 (미설정 시 오프라인 파서 자동 실행)</span>
            </label>
          </div>

          <div id="tab-file-panel">
            <div id="studio-dropzone" class="dropzone" tabindex="0" role="button" aria-label="파일 드래그 앤 드롭 또는 클릭하여 선택">
              ${svgIcon('upload', 'icon-lg')}
              <div style="font-weight:700;">여기에 파일을 끌어다 놓거나 클릭하여 선택</div>
              <div style="font-size:12.5px;color:var(--ink-muted);">스캔 PDF·필기 사진도 자동 처리되며, .json 팩 파일은 즉시 가져오기됩니다.</div>
              <div class="dropzone-file-types">
                <span class="badge">PDF</span>
                <span class="badge">PNG / JPG</span>
                <span class="badge">DOCX</span>
                <span class="badge">TXT / MD</span>
                <span class="badge">JSON</span>
              </div>
              <input id="studio-file-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md,.json" hidden />
            </div>

            <div style="display:flex;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap;">
              <button type="button" id="studio-camera-btn" class="btn btn-secondary" style="flex:1;">
                ${svgIcon('upload')} 카메라로 시험지/필기 바로 촬영
              </button>
              <input id="studio-camera-input" type="file" accept="image/*" capture="environment" hidden />
            </div>
          </div>

          <div id="tab-paste-panel" style="display:none;flex-direction:column;gap:12px;">
            <div class="field">
              <label class="field-label" for="up-raw-text">학습 노트 / 문제집 본문 붙여넣기</label>
              <textarea id="up-raw-text" class="textarea" style="min-height:190px;" placeholder="개념 정리, 용어 정의, 기출 문제와 해설을 자유롭게 붙여넣어 주세요."></textarea>
            </div>
            <button type="button" id="up-paste-submit" class="btn btn-primary">
              ${svgIcon('file')} 텍스트로 학습 팩 생성하기
            </button>
          </div>

          <div id="tab-templates-panel" style="display:none;"></div>

          <div id="tab-assets-panel" style="display:none;"></div>

          <div id="studio-upload-status" style="margin-top:12px;font-size:13px;color:var(--ink-muted);min-height:20px;"></div>
        </section>

        <section class="panel-card" id="studio-pack-list-card">
          <h2 class="panel-heading">
            <span>${svgIcon('file')} 보유 중인 학습 팩</span>
            <span id="studio-pack-count" class="badge">0개</span>
          </h2>
          <div id="studio-pack-list" class="pack-list"></div>
        </section>
      </div>
    </div>
  `;

  const shellRoot = containerEl.querySelector('#studio-shell-root');
  const metaFields = containerEl.querySelector('#studio-pack-meta-fields');
  const packListCard = containerEl.querySelector('#studio-pack-list-card');
  const statusEl = containerEl.querySelector('#studio-upload-status');
  const packListEl = containerEl.querySelector('#studio-pack-list');
  const packCountEl = containerEl.querySelector('#studio-pack-count');
  const filePanel = containerEl.querySelector('#tab-file-panel');
  const pastePanel = containerEl.querySelector('#tab-paste-panel');
  const templatesPanel = containerEl.querySelector('#tab-templates-panel');
  const assetsPanel = containerEl.querySelector('#tab-assets-panel');
  const dropzone = containerEl.querySelector('#studio-dropzone');
  const fileInput = containerEl.querySelector('#studio-file-input');
  const cameraBtn = containerEl.querySelector('#studio-camera-btn');
  const cameraInput = containerEl.querySelector('#studio-camera-input');

  containerEl.querySelector('#studio-back-btn').addEventListener('click', () => {
    audio.playSfx('click');
    onBack();
  });

  containerEl.querySelector('#studio-settings-btn').addEventListener('click', () => {
    audio.playSfx('click');
    openSettingsModal(modalRoot, { toast });
  });

  function renderAssetsTab() {
    // Hard age-gate: if !isAdultAllowed, NEVER render Adult assets
    const safeMode = isAdultAllowed && mode === 'adult' ? 'adult' : 'youth';
    const gender = profile?.gender === 'female' ? 'female' : 'male';
    const titleRel = safeMode === 'adult' ? 'ui/title_adult.png' : 'ui/title_youth.png';

    const bgMap = BACKGROUNDS[safeMode] || {};
    const seenBg = new Set();
    const bgItems = [];
    const pushBg = (relPath, label) => {
      const rel = String(relPath).replace(/^assets\//, '');
      if (seenBg.has(rel)) return;
      seenBg.add(rel);
      bgItems.push({ relPath: rel, label, isSprite: false });
    };
    Object.entries(bgMap).forEach(([key, fullPath]) => {
      pushBg(fullPath, `배경 · ${key}`);
    });
    // Ensure dramatic event backgrounds for this mode are included cleanly
    pushBg('bg/event_gyeongju_night.png', '이벤트 · 경주 야간');
    pushBg('bg/event_amusement_park.png', '이벤트 · 야간 놀이공원');
    pushBg('bg/event_alley_crisis.png', '이벤트 · 비 오는 밤 골목');
    if (safeMode === 'adult') {
      pushBg('bg/event_penthouse_storm.png', '이벤트 · 폭풍 밤 펜트하우스');
    }

    const roster = getRoster(safeMode, gender);
    const spriteItems = roster.map((c) => ({
      relPath: String(c.sprite).replace(/^assets\//, ''),
      label: `${c.name} (${c.role === 'bestfriend' ? '절친' : c.title})`,
      isSprite: true,
    }));

    const cgItems = getAllCgsForRoute(safeMode, gender).map((cg) => ({
      relPath: String(cg.image).replace(/^assets\//, ''),
      label: `${cg.charName} · ${cg.title}`,
      isSprite: false,
    }));

    const groups = [
      { title: '타이틀 일러스트 (16:9)', items: [{ relPath: titleRel, label: safeMode === 'adult' ? 'MIDNIGHT 19+ 타이틀' : '봄날 스터디 타이틀', isSprite: false }] },
      { title: `배경 일러스트 (${bgItems.length}종)`, items: bgItems },
      { title: `캐릭터 스탠딩 스프라이트 (${spriteItems.length}명 · PNG 투명 배경)`, items: spriteItems },
      { title: `이벤트 CG (${cgItems.length}종)`, items: cgItems },
    ];

    const bust = Date.now();
    assetsPanel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--bg);">
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;">
          <input id="asset-auto-cutout" type="checkbox" checked />
          <span>캐릭터 스프라이트 교체 시 자동 크로마키/배경 제거 적용</span>
        </label>
        <span class="badge">${safeMode === 'adult' ? 'MIDNIGHT 19+ 에셋' : '봄날 스터디 에셋'}</span>
      </div>

      ${groups.map((grp) => `
        <section class="asset-group">
          <h3 class="asset-group-title"><span>${esc(grp.title)}</span></h3>
          <div class="asset-grid">
            ${grp.items.map((item) => `
              <article class="asset-card" data-asset-card="${esc(item.relPath)}">
                <div class="asset-thumb ${item.isSprite ? 'is-sprite' : ''}">
                  <img src="assets/${esc(item.relPath)}?v=${bust}" alt="${esc(item.label)}" loading="lazy" />
                </div>
                <div style="font-weight:700;font-size:13px;">${esc(item.label)}</div>
                <div class="asset-relpath">${esc(item.relPath)}</div>
                <button type="button" class="btn btn-sm btn-secondary" data-replace-asset="${esc(item.relPath)}">
                  ${svgIcon('upload')} 이미지 교체
                </button>
                <input type="file" accept=".png,.jpg,.jpeg,.webp" data-asset-file="${esc(item.relPath)}" hidden />
              </article>
            `).join('')}
          </div>
        </section>
      `).join('')}
    `;

    const autoCutoutEl = assetsPanel.querySelector('#asset-auto-cutout');

    assetsPanel.querySelectorAll('[data-replace-asset]').forEach((btn) => {
      const relPath = btn.dataset.replaceAsset;
      const input = assetsPanel.querySelector(`[data-asset-file="${CSS.escape(relPath)}"]`);
      btn.addEventListener('click', () => {
        audio.playSfx('click');
        input?.click();
      });
      input?.addEventListener('change', async () => {
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        btn.disabled = true;
        statusEl.textContent = `"${relPath}" 교체 업로드 중...`;
        try {
          await api.uploadAsset({
            profile_id: profile?.id,
            rel_path: relPath,
            file,
            auto_cutout: relPath.startsWith('sprites/') && Boolean(autoCutoutEl?.checked),
          });
          const card = assetsPanel.querySelector(`[data-asset-card="${CSS.escape(relPath)}"]`);
          const img = card?.querySelector('img');
          if (img) img.src = `assets/${relPath}?v=${Date.now()}`;
          audio.playSfx('unlock');
          statusEl.textContent = `"${relPath}" 이미지 교체가 완료되었습니다.`;
          toast(`"${relPath}" 이미지가 교체되었습니다.`, 'success');
        } catch (err) {
          audio.playSfx('wrong');
          statusEl.textContent = `교체 오류: ${err.message}`;
          toast(err.message || '이미지 교체 실패', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  const JAPANESE_TEMPLATES = [
    {
      id: 'japanese_n5_full_7days',
      file: 'templates/japanese_n5_full_7days.json',
      title: '일본어 입문 ~ JLPT N5 7일 완전 정복',
      period: '히라가나·가타카나~문법·실전 · 개념 28 · 문항 70',
      badge: '입문 · JLPT N5',
      desc: '히라가나 청음/탁음, 가타카나, 인사·자기소개, 필수 명사·숫자, 조사 は/が/を/に/で, 형용사·동사 활용, 필수 한자까지 N5 7일 완성.',
    },
    {
      id: 'japanese_kana_basics',
      file: 'templates/japanese_kana_basics.json',
      title: '왕초보 히라가나 · 가타카나 & 첫 회화 팩',
      period: '글자~필수 인사 집중 · 개념 8 · 문항 20',
      badge: '입문 기초',
      desc: '일본어 완전 초보를 위한 히라가나·가타카나 읽기/구분, 발음(탁음·요음·촉음), 인사말·숫자·요일 집중 학습 팩.',
    },
    {
      id: 'japanese_jlpt_n5_drill',
      file: 'templates/japanese_jlpt_n5_drill.json',
      title: 'JLPT N5 문법 · 동사 · 한자 실전 드릴',
      period: '조사·동사ます형·N5 한자 · 개념 8 · 문항 20',
      badge: 'N5 실전',
      desc: 'N5 합격에 직결되는 핵심 조사, い/な형용사 부정·과거, 동사 ます형·て형 기초, 필수 N5 한자 20문항 실전 모의 팩.',
    },
    {
      id: 'japanese_n4_full_7days',
      file: 'templates/japanese_n4_full_7days.json',
      title: 'JLPT N4 7일 완전 정복 (보통형~경어·독해)',
      period: 'Day 1~7 N5→N4 브리지 · 개념 28 · 문항 70',
      badge: 'JLPT N4',
      desc: '보통형·인용·가능·의지형, 조건 4대장(と·ば·たら·なら), 수수·수동·사역·사역수동, 양태/전문 そうだ, 기초 경어·한자까지 N4 7일 완성.',
    },
    {
      id: 'japanese_n3_full_7days',
      file: 'templates/japanese_n3_full_7days.json',
      title: 'JLPT N3 중급 7일 완전 정복 (문형·한자·독해)',
      period: 'Day 1~7 N4→N3 중급 완성 · 개념 28 · 문항 70',
      badge: 'NEW · JLPT N3',
      desc: '피동·사역 뉘앙스, 추론(はず·わけ), 역접(ものの·わりに·くせに), 고급 경어·수수, 변화(ていく·てくる), 핵심 부사·한자·장문 독해까지 N3 7일 완성.',
    },
    {
      id: 'japanese_travel_full_7days',
      file: 'templates/japanese_travel_full_7days.json',
      title: '실전 일본 여행 회화 7일 완성 (공항~맛집·면세)',
      period: 'Day 1~7 도쿄·오사카 현지 실전 · 개념 28 · 문항 70',
      badge: 'NEW · 일본 여행',
      desc: '입국 심사·Suica·신칸센, 호텔 체크인·짐 보관, 라멘·이자카야 주문, 면세(免税)·시착, 길 묻기·사진 부탁, 편의점·약국·분실물, 스몰토크까지 7일 완성.',
    },
    {
      id: 'japanese_jlpt_n4_grammar_keigo',
      file: 'templates/japanese_jlpt_n4_grammar_keigo.json',
      title: 'JLPT N4 핵심 문법 · 사역수동 · 경어 드릴',
      period: '조건·수수·수동·사역·경어 · 개념 8 · 문항 20',
      badge: 'N4 문법·경어',
      desc: 'N4 합격 당락을 가르는 보통형, 가능형, 조건(と/ば/たら/なら), 수수, 수동/사역, そうだ, 존경·겸양어 집중 20문항 드릴.',
    },
  ];

  const KOREAN_HISTORY_TEMPLATES = [
    {
      id: 'korean_history_full_7days',
      file: 'templates/korean_history_full_7days.json',
      title: '한국사 전범위 7일 완성 (선사~현대)',
      period: 'Day 1~7 전 시대 커버 · 개념 28 · 문항 70',
      badge: '추천 올인원',
      desc: '선사·고조선·삼국(경주)·고려·조선 전기·조선 후기 실학·개항기·현대사까지 7일 루틴에 맞춘 완전판.',
    },
    {
      id: 'korean_history_ancient_goryeo',
      file: 'templates/korean_history_ancient_goryeo.json',
      title: '고대 · 삼국 · 남북국 · 고려 집중 팩',
      period: '선사 ~ 고려 말 · 개념 8 · 문항 20',
      badge: '고대 · 고려',
      desc: '구석기/신석기, 고조선 8조법, 불국사·천마총, 발해, 고려 광종·거란 격퇴·무신정권까지 집중 정복.',
    },
    {
      id: 'korean_history_joseon',
      file: 'templates/korean_history_joseon.json',
      title: '조선 전·후기 · 실학 핵심 정복 팩',
      period: '조선 건국 ~ 세도정치 · 개념 8 · 문항 20',
      badge: '조선사',
      desc: '태종·세종 훈민정음, 사림과 붕당, 임진왜란·병자호란, 영정조 탕평과 정약용·김정호 실학 정리.',
    },
    {
      id: 'korean_history_modern',
      file: 'templates/korean_history_modern.json',
      title: '개항기 · 일제강점기 · 대한민국 현대사',
      period: '1876 강화도조약 ~ 6·15 선언 · 개념 8 · 문항 20',
      badge: '근현대사',
      desc: '갑신정변·동학·대한제국·3·1운동·임시정부·광복, 4·19·5·18·6월 항쟁 및 경제 성장 핵심 문항.',
    },
    {
      id: 'korean_history_blank_template',
      file: 'templates/korean_history_blank_template.json',
      title: '한국사 커스텀 빈 템플릿 (표준 양식)',
      period: '7일 시대별 스켈레톤 · 직접 채우기용',
      badge: '커스텀 양식',
      desc: '선생님·수험생이 직접 개념 카드와 기출 문제를 채워 넣을 수 있도록 day/subject_tags 구조를 잡은 양식.',
    },
  ];

  const GLOBAL_TECH_TEMPLATES = [
    {
      id: 'english_toeic_full_7days',
      file: 'templates/english_toeic_full_7days.json',
      title: '실전 영어 · TOEIC 7일 완성 (문법·어휘·독해)',
      period: 'Day 1~7 글로벌 실전 · 개념 28 · 문항 70',
      badge: 'NEW · ENGLISH',
      desc: '수일치·8품사, 시제·능수동, 전치사 vs 접속사, 관계사·준동사, 가정법·도치, 비즈니스 콜로케이션, Part 7 패러프레이징까지 7일 완성.',
    },
    {
      id: 'cs_ai_full_7days',
      file: 'templates/cs_ai_full_7days.json',
      title: 'AI · CS · 파이썬 핵심 7일 완성',
      period: 'Day 1~7 알고리즘~LLM · 개념 28 · 문항 70',
      badge: 'NEW · CS · AI',
      desc: '자료구조·Big-O, 탐색·정렬·DP, OS·네트워크 HTTP, DB ACID·SQL, ML 손실함수·평가지표, 트랜스포머·LLM·RAG, 시스템 설계까지 7일 완성.',
    },
    {
      id: 'economics_finance_full_7days',
      file: 'templates/economics_finance_full_7days.json',
      title: '경제 · 금융 · 시사 7일 완성 (금리·환율·투자)',
      period: 'Day 1~7 매크로~자산운용 · 개념 28 · 문항 70',
      badge: 'NEW · 경제·금융',
      desc: '기준금리·실질금리·CPI, 환율·경상수지, 주식 PER·PBR·ROE·채권, GDP·통화/재정정책, 72의 법칙·ETF·샤프지수, 글로벌 공급망·ESG, PMI·금리차 역전까지 7일 완성.',
    },
  ];

  const ALL_TEMPLATES = [...JAPANESE_TEMPLATES, ...KOREAN_HISTORY_TEMPLATES, ...GLOBAL_TECH_TEMPLATES];

  function renderTemplateCard(tpl) {
    return `
      <article class="template-card">
        <div class="template-card-head">
          <strong style="font-size:14.5px;font-family:var(--font-serif);">${esc(tpl.title)}</strong>
          <span class="badge badge-accent">${esc(tpl.badge)}</span>
        </div>
        <div style="font-size:12px;color:var(--accent);font-weight:600;">${esc(tpl.period)}</div>
        <div style="font-size:13px;color:var(--ink-muted);line-height:1.5;">${esc(tpl.desc)}</div>
        <div class="template-card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-tpl-play="${esc(tpl.id)}">
            ${svgIcon('play')} 가져와서 바로 플레이
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-tpl-import="${esc(tpl.id)}">
            ${svgIcon('plus')} 팩 목록에 추가
          </button>
          <button type="button" class="btn btn-sm" data-tpl-download="${esc(tpl.id)}">
            ${svgIcon('download')} JSON 양식 받기
          </button>
        </div>
      </article>
    `;
  }

  function renderTemplatesTab() {
    templatesPanel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <div style="font-size:13px;color:var(--ink-muted);">
          일본어 입문~JLPT N5·N4·N3·실전 일본 여행, 한국사 전범위, 실전 영어·TOEIC, AI·CS·파이썬, 경제·금융·시사 표준 JSON 템플릿을 원클릭으로 가져오거나 내려받으세요.
        </div>
        ${isAdultAllowed ? `<span class="badge">${getTargetMode() === 'adult' ? 'MIDNIGHT 19+ 모드로 추가됨' : '봄날 스터디 모드로 추가됨'}</span>` : ''}
      </div>
      <div style="font-size:13.5px;font-weight:700;color:var(--ink);margin:4px 0 8px;">일본어 입문 ~ JLPT N5 · N4 · N3 · 여행 회화 템플릿 (7종)</div>
      <div class="template-grid" style="margin-bottom:18px;">
        ${JAPANESE_TEMPLATES.map(renderTemplateCard).join('')}
      </div>
      <div style="font-size:13.5px;font-weight:700;color:var(--ink);margin:4px 0 8px;">글로벌 영어 · TOEIC · CS · AI · 경제·금융 템플릿 (3종)</div>
      <div class="template-grid" style="margin-bottom:18px;">
        ${GLOBAL_TECH_TEMPLATES.map(renderTemplateCard).join('')}
      </div>
      <div style="font-size:13.5px;font-weight:700;color:var(--ink);margin:4px 0 8px;">한국사 전범위 템플릿 (5종)</div>
      <div class="template-grid">
        ${KOREAN_HISTORY_TEMPLATES.map(renderTemplateCard).join('')}
      </div>
    `;

    ALL_TEMPLATES.forEach((tpl) => {
      const fetchTemplateJson = async () => {
        const res = await fetch(tpl.file);
        if (!res.ok) throw new Error(`템플릿 로드 실패 (${res.status})`);
        return res.json();
      };

      const doImport = async (playAfter = false) => {
        statusEl.textContent = `"${tpl.title}" 템플릿 가져오는 중...`;
        try {
          const targetMode = getTargetMode();
          const parsed = await fetchTemplateJson();
          const pack = await api.importPack({
            profile_id: profile.id,
            target_mode: targetMode,
            pack: { ...parsed, target_mode: targetMode },
          });
          audio.playSfx('unlock');
          statusEl.textContent = `"${pack.title}" 추가 완료 (개념 ${pack.concepts?.length || 0}개 · 문항 ${pack.questions?.length || 0}개)`;
          toast(`"${pack.title}" 템플릿을 가져왔습니다.`, 'success');
          await loadPacks();
          if (onPacksChanged) onPacksChanged();
          if (playAfter) onPlayPack(pack);
        } catch (err) {
          audio.playSfx('wrong');
          statusEl.textContent = `템플릿 오류: ${err.message}`;
          toast(err.message || '템플릿 가져오기 실패', 'danger');
        }
      };

      templatesPanel.querySelector(`[data-tpl-play="${tpl.id}"]`)?.addEventListener('click', () => doImport(true));
      templatesPanel.querySelector(`[data-tpl-import="${tpl.id}"]`)?.addEventListener('click', () => doImport(false));
      templatesPanel.querySelector(`[data-tpl-download="${tpl.id}"]`)?.addEventListener('click', async () => {
        audio.playSfx('click');
        try {
          const parsed = await fetchTemplateJson();
          const blob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${tpl.id}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } catch (err) {
          toast(err.message || '다운로드 실패', 'danger');
        }
      });
    });
  }

  containerEl.querySelectorAll('.studio-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      containerEl.querySelectorAll('.studio-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      const key = tab.dataset.tab;
      const isAssets = key === 'assets';
      const isTemplates = key === 'templates';

      filePanel.style.display = key === 'file' ? 'block' : 'none';
      pastePanel.style.display = key === 'paste' ? 'flex' : 'none';
      templatesPanel.style.display = isTemplates ? 'block' : 'none';
      assetsPanel.style.display = isAssets ? 'block' : 'none';
      metaFields.style.display = isAssets || isTemplates ? 'none' : 'flex';
      packListCard.style.display = isAssets ? 'none' : 'block';
      shellRoot.classList.toggle('is-wide', isAssets);

      if (isAssets) renderAssetsTab();
      if (isTemplates) renderTemplatesTab();
    });
  });

  function getTargetMode() {
    if (!isAdultAllowed) return 'youth';
    const sel = containerEl.querySelector('#up-target-mode');
    return sel ? sel.value : mode;
  }

  async function handleFileUpload(file) {
    if (!file) return;
    statusEl.textContent = `"${file.name}" 분석 중...`;
    const title = containerEl.querySelector('#up-title').value.trim();
    const subject = containerEl.querySelector('#up-subject').value.trim();
    const use_gemini = containerEl.querySelector('#up-use-gemini').checked;

    try {
      let pack;
      if (file.name.toLowerCase().endsWith('.json')) {
        const raw = await file.text();
        const targetMode = getTargetMode();
        const parsed = JSON.parse(raw);
        pack = await api.importPack({
          profile_id: profile.id,
          target_mode: targetMode,
          pack: { ...parsed, target_mode: targetMode },
        });
      } else {
        pack = await api.uploadPack({
          profile_id: profile.id,
          file,
          title,
          subject,
          target_mode: getTargetMode(),
          use_gemini,
        });
      }
      audio.playSfx('unlock');
      statusEl.textContent = `"${pack.title}" 생성 완료 (개념 ${pack.concepts?.length || 0}개 · 문항 ${pack.questions?.length || 0}개)`;
      toast('새 학습 팩이 등록되었습니다.', 'success');
      await loadPacks();
      if (onPacksChanged) onPacksChanged();
    } catch (err) {
      audio.playSfx('wrong');
      statusEl.textContent = `오류: ${err.message}`;
      toast(err.message || '파일 업로드 실패', 'danger');
    }
  }

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files?.[0]) handleFileUpload(fileInput.files[0]);
    fileInput.value = '';
  });

  cameraBtn?.addEventListener('click', () => {
    audio.playSfx('click');
    cameraInput?.click();
  });
  cameraInput?.addEventListener('change', () => {
    if (cameraInput.files?.[0]) handleFileUpload(cameraInput.files[0]);
    cameraInput.value = '';
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileUpload(file);
  });

  containerEl.querySelector('#up-paste-submit').addEventListener('click', async () => {
    const raw_text = containerEl.querySelector('#up-raw-text').value.trim();
    if (!raw_text) {
      toast('붙여넣을 학습 내용을 입력해 주세요.', 'danger');
      return;
    }
    statusEl.textContent = '텍스트 분석 및 문제 생성 중...';
    try {
      const pack = await api.uploadPack({
        profile_id: profile.id,
        raw_text,
        title: containerEl.querySelector('#up-title').value.trim(),
        subject: containerEl.querySelector('#up-subject').value.trim(),
        target_mode: getTargetMode(),
        use_gemini: containerEl.querySelector('#up-use-gemini').checked,
      });
      audio.playSfx('unlock');
      containerEl.querySelector('#up-raw-text').value = '';
      statusEl.textContent = `"${pack.title}" 생성 완료!`;
      toast('텍스트 학습 팩이 생성되었습니다.', 'success');
      await loadPacks();
      if (onPacksChanged) onPacksChanged();
    } catch (err) {
      audio.playSfx('wrong');
      statusEl.textContent = `오류: ${err.message}`;
      toast(err.message || '텍스트 생성 실패', 'danger');
    }
  });

  async function loadPacks() {
    try {
      const packs = await api.getPacks(mode, profile.id);
      packCountEl.textContent = `${packs.length}개`;

      if (!packs.length) {
        packListEl.innerHTML = `<div style="color:var(--ink-muted);font-size:13.5px;">등록된 학습 팩이 없습니다.</div>`;
        return;
      }

      packListEl.innerHTML = packs.map((p) => {
        const isSelected = String(p.id) === String(selectedPackId);
        const modeBadge = p.target_mode === 'adult' && isAdultAllowed
          ? `<span class="badge badge-gold">19+</span>`
          : `<span class="badge">전체</span>`;
        const demoBadge = p.is_builtin ? `<span class="badge badge-accent">기본 팩</span>` : '';

        return `
          <article class="pack-item ${isSelected ? 'is-selected' : ''}" data-pack-id="${esc(p.id)}">
            <div class="pack-item-top">
              <div>
                <h3 class="pack-item-title">${esc(p.title)}</h3>
                <div class="pack-item-meta">
                  ${modeBadge}
                  ${demoBadge}
                  ${p.subject ? `<span class="badge">${esc(p.subject)}</span>` : ''}
                  <span>개념 ${p.concepts?.length || 0}개 · 문항 ${p.questions?.length || 0}개</span>
                </div>
              </div>
            </div>
            <div class="pack-item-actions">
              <button type="button" class="btn btn-primary btn-sm" data-play-pack="${esc(p.id)}">${svgIcon('play')} 이 팩으로 플레이</button>
              <button type="button" class="btn btn-sm" data-edit-pack="${esc(p.id)}">${svgIcon('edit')} 편집</button>
              <button type="button" class="btn btn-sm" data-export-pack="${esc(p.id)}">${svgIcon('download')} JSON 내보내기</button>
              ${p.is_builtin ? '' : `<button type="button" class="btn btn-sm btn-danger" data-delete-pack="${esc(p.id)}">${svgIcon('trash')} 삭제</button>`}
            </div>
          </article>
        `;
      }).join('');

      packs.forEach((p) => {
        const idStr = CSS.escape(String(p.id));
        packListEl.querySelector(`[data-play-pack="${idStr}"]`)?.addEventListener('click', () => {
          audio.playSfx('click');
          onPlayPack(p);
        });

        packListEl.querySelector(`[data-edit-pack="${idStr}"]`)?.addEventListener('click', () => {
          audio.playSfx('click');
          openPackEditorModal(modalRoot, p, {
            toast,
            onSaved: async () => {
              await loadPacks();
              if (onPacksChanged) onPacksChanged();
            },
          });
        });

        packListEl.querySelector(`[data-export-pack="${idStr}"]`)?.addEventListener('click', () => {
          audio.playSfx('click');
          const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${(p.title || 'study_pack').replace(/[\\/:*?"<>|]/g, '_')}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        });

        packListEl.querySelector(`[data-delete-pack="${idStr}"]`)?.addEventListener('click', async () => {
          audio.playSfx('click');
          try {
            await api.deletePack(p.id, profile.id);
            toast('학습 팩을 삭제했습니다.', 'accent');
            await loadPacks();
            if (onPacksChanged) onPacksChanged();
          } catch (err) {
            toast(err.message || '삭제 실패', 'danger');
          }
        });
      });
    } catch (err) {
      packListEl.innerHTML = `<div style="color:var(--danger);font-size:13.5px;">팩 목록 로드 실패: ${esc(err.message)}</div>`;
    }
  }

  await loadPacks();
}
