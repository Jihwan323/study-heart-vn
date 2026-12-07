import { api } from './api.js';
import { audio } from './audio.js';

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
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}

export function calculateFullAge(dobStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dobStr || ''))) return null;
  const [y, m, d] = dobStr.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - y;
  const curMonth = today.getMonth() + 1;
  const curDay = today.getDate();
  if (curMonth < m || (curMonth === m && curDay < d)) {
    age -= 1;
  }
  return age;
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function honorificOptionsFor(gender) {
  if (gender === 'female') {
    return [
      { value: '선배', label: '선배 / 파트너 (기본)' },
      { value: '누나', label: '누나 / 연상 호칭' },
      { value: '언니', label: '언니 / 친구 호칭' },
      { value: '이름', label: '이름으로 부르기' },
    ];
  }
  return [
    { value: '선배', label: '선배 / 파트너 (기본)' },
    { value: '오빠', label: '오빠 / 연상 호칭' },
    { value: '형', label: '형 / 동성 절친 호칭' },
    { value: '이름', label: '이름으로 부르기' },
  ];
}

function openModal(modalRoot, html) {
  modalRoot.innerHTML = `<div class="modal-backdrop">${html}</div>`;
}

function closeModal(modalRoot) {
  modalRoot.innerHTML = '';
}

function showPinPrompt(modalRoot, profile, onVerified) {
  openModal(
    modalRoot,
    `
    <div class="modal-dialog modal-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="pin-modal-title">
      <div class="modal-header">
        <h3 id="pin-modal-title" class="modal-title">${svgIcon('lock')} 프로필 PIN 확인</h3>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
      </div>
      <form id="pin-verify-form">
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <p style="margin:0;color:var(--ink-muted);font-size:13.5px;">
            <strong>${esc(profile.name)}</strong> 프로필은 4자리 PIN으로 보호되어 있습니다.
          </p>
          <div class="field">
            <label class="field-label" for="pin-verify-input">4자리 PIN 입력</label>
            <input id="pin-verify-input" class="input" type="password" inputmode="numeric" maxlength="4" pattern="\\d{4}" placeholder="••••" required autofocus />
          </div>
          <div id="pin-verify-error" style="color:var(--danger);font-size:12.5px;min-height:18px;"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" data-close-modal>취소</button>
          <button type="submit" class="btn btn-primary">확인</button>
        </div>
      </form>
    </div>
    `
  );

  modalRoot.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(modalRoot));
  });

  const form = modalRoot.querySelector('#pin-verify-form');
  const input = modalRoot.querySelector('#pin-verify-input');
  const errEl = modalRoot.querySelector('#pin-verify-error');
  input?.focus();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = (input.value || '').trim();
    if (!/^\d{4}$/.test(pin)) {
      errEl.textContent = '숫자 4자리를 입력해 주세요.';
      return;
    }
    try {
      const res = await api.verifyPin(profile.id, pin);
      if (res && res.valid === false) {
        audio.playSfx('wrong');
        errEl.textContent = 'PIN 번호가 일치하지 않습니다.';
        input.select();
        return;
      }
      audio.playSfx('click');
      closeModal(modalRoot);
      onVerified();
    } catch (err) {
      audio.playSfx('wrong');
      errEl.textContent = err.message || 'PIN 확인에 실패했습니다.';
    }
  });
}

export async function renderProfileGate(containerEl, { modalRoot, toast, onSelectProfile }) {
  containerEl.innerHTML = `
    <div class="gate-container gate-simple">
      <header class="gate-header-simple">
        <div class="gate-kicker">STUDY · ROMANCE VN</div>
        <h1 class="gate-title">봄날 스터디 노트</h1>
        <p class="gate-subtitle">프로필을 선택하거나 새로 만들어 바로 시작하세요.</p>
      </header>

      <section class="panel-card" aria-label="저장된 프로필">
        <h2 class="panel-heading">
          <span>${svgIcon('user')} 프로필 선택</span>
          <span id="profile-count-badge" class="badge">불러오는 중</span>
        </h2>
        <div id="gate-profile-list" class="profile-list"></div>
        <div style="margin-top:14px;display:flex;justify-content:center;">
          <button type="button" class="btn btn-secondary" id="btn-toggle-create-profile" style="width:100%;">
            ${svgIcon('plus')} 새 프로필 만들기
          </button>
        </div>
      </section>

      <section class="panel-card" id="create-profile-panel" aria-label="새 프로필 만들기" style="display:none;">
        <h2 class="panel-heading">
          <span>${svgIcon('plus')} 새 프로필 등록</span>
        </h2>
        <form id="create-profile-form" style="display:flex;flex-direction:column;gap:14px;">
          <div class="gate-form-row">
            <div class="field">
              <label class="field-label" for="prof-name">이름 (닉네임)</label>
              <input id="prof-name" class="input" type="text" maxlength="20" placeholder="예: 서준, 민서" required />
            </div>
            <div class="field">
              <label class="field-label" for="prof-honorific">호칭</label>
              <select id="prof-honorific" class="select"></select>
            </div>
          </div>

          <div class="field">
            <span class="field-label">플레이어 성별</span>
            <div class="radio-pair" id="prof-gender-group">
              <label class="radio-chip is-selected">
                <input type="radio" name="gender" value="male" checked />
                <span>남성 (히로인)</span>
              </label>
              <label class="radio-chip">
                <input type="radio" name="gender" value="female" />
                <span>여성 (남주)</span>
              </label>
            </div>
          </div>

          <div class="field">
            <span class="field-label">생년월일</span>
            <div class="dob-selects">
              <select id="dob-year" class="select" aria-label="출생 연도"></select>
              <select id="dob-month" class="select" aria-label="출생 월"></select>
              <select id="dob-day" class="select" aria-label="출생 일"></select>
            </div>
            <input id="dob-value" type="hidden" value="2008-05-15" />
          </div>

          <div id="age-preview-box" class="age-preview"></div>

          <div id="adult-pin-field" class="field" style="display:none;">
            <label class="field-label" for="prof-pin">${svgIcon('lock')} 선택 4자리 PIN (성인 잠금용)</label>
            <input id="prof-pin" class="input" type="password" inputmode="numeric" maxlength="4" pattern="\\d{4}" placeholder="비워두면 PIN 없이 입장" />
          </div>

          <div id="create-profile-error" style="color:var(--danger);font-size:12.5px;min-height:14px;"></div>

          <button type="submit" class="btn btn-primary btn-lg">
            ${svgIcon('book')} 시작하기 →
          </button>
        </form>
      </section>
    </div>
  `;

  const listEl = containerEl.querySelector('#gate-profile-list');
  const countBadge = containerEl.querySelector('#profile-count-badge');
  const toggleCreateBtn = containerEl.querySelector('#btn-toggle-create-profile');
  const createPanel = containerEl.querySelector('#create-profile-panel');
  const form = containerEl.querySelector('#create-profile-form');
  const nameInput = containerEl.querySelector('#prof-name');
  const genderGroup = containerEl.querySelector('#prof-gender-group');
  const honorificSel = containerEl.querySelector('#prof-honorific');
  const yearSel = containerEl.querySelector('#dob-year');
  const monthSel = containerEl.querySelector('#dob-month');
  const daySel = containerEl.querySelector('#dob-day');
  const dobHidden = containerEl.querySelector('#dob-value');
  const agePreview = containerEl.querySelector('#age-preview-box');
  const pinField = containerEl.querySelector('#adult-pin-field');
  const pinInput = containerEl.querySelector('#prof-pin');
  const errBox = containerEl.querySelector('#create-profile-error');

  // Populate DOB selects
  const nowYear = new Date().getFullYear();
  for (let y = nowYear - 8; y >= 1950; y -= 1) {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = `${y}년`;
    if (y === 2008) opt.selected = true;
    yearSel.appendChild(opt);
  }
  for (let m = 1; m <= 12; m += 1) {
    const opt = document.createElement('option');
    opt.value = String(m).padStart(2, '0');
    opt.textContent = `${m}월`;
    if (m === 5) opt.selected = true;
    monthSel.appendChild(opt);
  }

  function syncDayOptions() {
    const y = Number(yearSel.value);
    const m = Number(monthSel.value);
    const prevDay = Number(daySel.value || 15);
    const maxD = daysInMonth(y, m);
    daySel.innerHTML = '';
    for (let d = 1; d <= maxD; d += 1) {
      const opt = document.createElement('option');
      opt.value = String(d).padStart(2, '0');
      opt.textContent = `${d}일`;
      if (d === Math.min(prevDay, maxD)) opt.selected = true;
      daySel.appendChild(opt);
    }
    syncDobPreview();
  }

  function syncDobPreview() {
    const dob = `${yearSel.value}-${monthSel.value}-${daySel.value}`;
    dobHidden.value = dob;
    const age = calculateFullAge(dob);
    const adultEligible = age !== null && age >= 19;

    if (adultEligible) {
      agePreview.innerHTML = `
        <span>만 <strong>${age}세</strong> · 성인 인증 대상</span>
        <span class="badge badge-gold">전체 이용가 + 19+ 심야 튜터 이용 가능</span>
      `;
      pinField.style.display = 'flex';
    } else {
      agePreview.innerHTML = `
        <span>만 <strong>${age ?? '-'}세</strong> · 청소년 / 전체 이용가</span>
        <span class="badge badge-accent">봄날 스터디 노트 전용</span>
      `;
      pinField.style.display = 'none';
      pinInput.value = '';
    }
  }

  function syncHonorifics() {
    const gender = form.querySelector('input[name="gender"]:checked')?.value || 'male';
    const opts = honorificOptionsFor(gender);
    honorificSel.innerHTML = opts
      .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`)
      .join('');
  }

  yearSel.addEventListener('change', syncDayOptions);
  monthSel.addEventListener('change', syncDayOptions);
  daySel.addEventListener('change', syncDobPreview);

  genderGroup.querySelectorAll('.radio-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      genderGroup.querySelectorAll('.radio-chip').forEach((c) => c.classList.remove('is-selected'));
      chip.classList.add('is-selected');
      syncHonorifics();
    });
  });

  syncHonorifics();
  syncDayOptions();

  function setCreateOpen(open) {
    if (!createPanel || !toggleCreateBtn) return;
    createPanel.style.display = open ? 'block' : 'none';
    toggleCreateBtn.innerHTML = open
      ? '접기'
      : `${svgIcon('plus')} 새 프로필 만들기`;
    if (open) {
      nameInput?.focus();
    }
  }

  toggleCreateBtn?.addEventListener('click', () => {
    audio.playSfx('click');
    const isOpen = createPanel && createPanel.style.display !== 'none';
    setCreateOpen(!isOpen);
  });

  async function loadProfiles() {
    try {
      const profiles = await api.getProfiles();
      countBadge.textContent = `${profiles.length}명`;

      if (!profiles.length) {
        listEl.innerHTML = `
          <div style="padding:18px 14px;text-align:center;color:var(--ink-muted);font-size:13px;border:1px dashed var(--border-strong);border-radius:var(--radius-sm);">
            아래에서 첫 프로필을 만들어 바로 시작하세요.
          </div>
        `;
        setCreateOpen(true);
        return;
      }

      setCreateOpen(false);

      listEl.innerHTML = profiles
        .map((p) => {
          const genderLabel = p.gender === 'female' ? '여성 루트' : '남성 루트';
          const age = calculateFullAge(p.dob);
          const ageLabel = age !== null ? `만 ${age}세` : '';
          // Strict age gate: if !p.is_adult, NEVER render adult badge or adult options in the DOM!
          const tierBadge = p.is_adult
            ? `<span class="badge badge-gold">19+ 가능</span>`
            : `<span class="badge">전체 이용가</span>`;
          const pinBadge = p.is_adult && p.has_pin ? `<span class="badge">${svgIcon('lock')} PIN</span>` : '';

          return `
            <article class="profile-card" data-profile-id="${esc(p.id)}">
              <div class="profile-card-main">
                <div class="profile-monogram">${esc((p.name || '?').slice(0, 1))}</div>
                <div class="profile-meta">
                  <div class="profile-name-row">
                    <span class="profile-name">${esc(p.name)}</span>
                    ${tierBadge}
                    ${pinBadge}
                  </div>
                  <div class="profile-sub">${esc(genderLabel)} · 호칭 "${esc(p.honorific || '선배')}" ${ageLabel ? `· ${esc(ageLabel)}` : ''}</div>
                </div>
              </div>
              <div class="profile-actions">
                <button type="button" class="btn btn-primary btn-sm" data-enter-profile="${esc(p.id)}">
                  입장 ${svgIcon('arrowRight')}
                </button>
                <button type="button" class="btn btn-ghost btn-sm btn-danger" data-delete-profile="${esc(p.id)}" title="프로필 삭제" aria-label="프로필 삭제">
                  ${svgIcon('trash')}
                </button>
              </div>
            </article>
          `;
        })
        .join('');

      profiles.forEach((profile) => {
        const card = listEl.querySelector(`[data-profile-id="${CSS.escape(String(profile.id))}"]`);
        const mainEl = card?.querySelector('.profile-card-main');
        const enterBtn = listEl.querySelector(`[data-enter-profile="${CSS.escape(String(profile.id))}"]`);
        const delBtn = listEl.querySelector(`[data-delete-profile="${CSS.escape(String(profile.id))}"]`);

        const handleEnter = () => {
          audio.playSfx('click');
          if (profile.is_adult && profile.has_pin) {
            showPinPrompt(modalRoot, profile, () => onSelectProfile(profile));
          } else {
            onSelectProfile(profile);
          }
        };

        enterBtn?.addEventListener('click', handleEnter);
        mainEl?.addEventListener('click', handleEnter);

        delBtn?.addEventListener('click', () => {
          audio.playSfx('click');
          openModal(
            modalRoot,
            `
            <div class="modal-dialog modal-dialog-sm" role="dialog" aria-modal="true">
              <div class="modal-header">
                <h3 class="modal-title">프로필 삭제 확인</h3>
                <button type="button" class="btn btn-ghost btn-sm" data-close-modal>닫기</button>
              </div>
              <div class="modal-body">
                <p style="margin:0;"><strong>${esc(profile.name)}</strong> 프로필과 연결된 세이브·오답 기록이 모두 삭제됩니다. 계속할까요?</p>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" data-close-modal>취소</button>
                <button type="button" class="btn btn-danger" id="confirm-del-profile">삭제</button>
              </div>
            </div>
            `
          );
          modalRoot.querySelectorAll('[data-close-modal]').forEach((b) =>
            b.addEventListener('click', () => closeModal(modalRoot))
          );
          modalRoot.querySelector('#confirm-del-profile')?.addEventListener('click', async () => {
            try {
              await api.deleteProfile(profile.id);
              closeModal(modalRoot);
              toast('프로필이 삭제되었습니다.', 'accent');
              await loadProfiles();
            } catch (err) {
              toast(err.message || '삭제 중 오류가 발생했습니다.', 'danger');
            }
          });
        });
      });
    } catch (err) {
      countBadge.textContent = '오류';
      listEl.innerHTML = `<div style="color:var(--danger);font-size:13.5px;">프로필 목록을 불러오지 못했습니다: ${esc(err.message)}</div>`;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.textContent = '';

    const name = nameInput.value.trim();
    const gender = form.querySelector('input[name="gender"]:checked')?.value || 'male';
    const honorific = honorificSel.value || '선배';
    const dob = dobHidden.value;
    const age = calculateFullAge(dob);
    const pin = age !== null && age >= 19 ? pinInput.value.trim() : '';

    if (!name) {
      errBox.textContent = '이름을 입력해 주세요.';
      return;
    }
    if (pin && !/^\d{4}$/.test(pin)) {
      errBox.textContent = 'PIN은 숫자 4자리로 입력하거나 비워 두세요.';
      return;
    }

    try {
      const created = await api.createProfile({ name, gender, honorific, dob, pin: pin || undefined });
      audio.playSfx('unlock');
      toast(`${created.name} 프로필이 등록되었습니다.`, 'success');
      onSelectProfile(created);
    } catch (err) {
      audio.playSfx('wrong');
      errBox.textContent = err.message || '프로필 생성에 실패했습니다.';
    }
  });

  await loadProfiles();
}
