/**
 * REST API client for Study & Romance VN.
 * Sends file uploads as JSON base64 via FileReader.readAsDataURL().
 */

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  if (!res.ok) {
    const msg = (data && (data.error || data.message || data.detail)) || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}

function qs(params) {
  const sp = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

async function extractFileBase64(file, fallbackMime = '') {
  const dataUrl = await readFileAsDataUrl(file);
  const commaIdx = dataUrl.indexOf(',');
  const content_b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  let mime_type = fallbackMime || file.type || '';
  if (!mime_type && dataUrl.startsWith('data:')) {
    const semi = dataUrl.indexOf(';');
    if (semi > 5) mime_type = dataUrl.slice(5, semi);
  }
  return { content_b64, mime_type };
}

export const api = {
  readFileAsDataUrl,

  async health() {
    return request('/api/health');
  },

  async getProfiles() {
    const data = await request('/api/profiles');
    return Array.isArray(data) ? data : (data?.profiles || []);
  },

  async createProfile(payload) {
    const data = await request('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.profile || data;
  },

  async verifyPin(profileId, pin) {
    return request(`/api/profiles/${encodeURIComponent(profileId)}/verify-pin`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  async deleteProfile(profileId) {
    return request(`/api/profiles/${encodeURIComponent(profileId)}`, {
      method: 'DELETE',
    });
  },

  async getPacks(mode, profileId) {
    const data = await request(`/api/packs${qs({ mode, profile_id: profileId })}`);
    return Array.isArray(data) ? data : (data?.packs || []);
  },

  async uploadPack({ file, filename, mime_type, content_b64, raw_text, title, subject, target_mode, profile_id, use_gemini }) {
    let resolvedB64 = content_b64 || '';
    const resolvedName = filename || (file ? file.name : '');
    let resolvedMime = mime_type || (file ? file.type : '');

    if (file && !resolvedB64) {
      const parsed = await extractFileBase64(file, resolvedMime);
      resolvedB64 = parsed.content_b64;
      resolvedMime = parsed.mime_type;
    }

    const data = await request('/api/packs/upload', {
      method: 'POST',
      body: JSON.stringify({
        profile_id,
        filename: resolvedName,
        mime_type: resolvedMime,
        content_b64: resolvedB64,
        raw_text: raw_text || '',
        title: title || '',
        subject: subject || '',
        target_mode: target_mode || 'youth',
        use_gemini: Boolean(use_gemini),
      }),
    });
    return data?.pack || data;
  },

  async importPack(payload) {
    const data = await request('/api/packs/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.pack || data;
  },

  async updatePack(packId, updates) {
    const data = await request(`/api/packs/${encodeURIComponent(packId)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return data?.pack || data;
  },

  async deletePack(packId, profileId) {
    return request(`/api/packs/${encodeURIComponent(packId)}${qs({ profile_id: profileId })}`, {
      method: 'DELETE',
    });
  },

  async getState(profileId, mode) {
    const data = await request(`/api/state${qs({ profile_id: profileId, mode })}`);
    return data?.state ?? data;
  },

  async saveState(payload) {
    const data = await request('/api/state', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.state ?? data;
  },

  async getSaves(profileId, mode) {
    const data = await request(`/api/saves${qs({ profile_id: profileId, mode })}`);
    return Array.isArray(data) ? data : (data?.saves || []);
  },

  async createSave(payload) {
    const data = await request('/api/saves', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.save || data;
  },

  async deleteSave(saveId, profileId) {
    return request(`/api/saves/${encodeURIComponent(saveId)}${qs({ profile_id: profileId })}`, {
      method: 'DELETE',
    });
  },

  async getSrs(profileId, mode) {
    const data = await request(`/api/srs${qs({ profile_id: profileId, mode })}`);
    return Array.isArray(data) ? data : (data?.mistakes || data?.srs || []);
  },

  async recordMistake(payload) {
    const data = await request('/api/srs/record', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.mistake || data;
  },

  async resolveMistake(payload) {
    return request('/api/srs/resolve', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getCgs(profileId, mode) {
    const data = await request(`/api/cg${qs({ profile_id: profileId, mode })}`);
    return Array.isArray(data) ? data : (data?.cgs || data?.unlocks || []);
  },

  async unlockCg(payload) {
    return request('/api/cg/unlock', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getSettings() {
    const data = await request('/api/settings');
    return data?.settings || data;
  },

  async saveSettings(settings) {
    const data = await request('/api/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
    return data?.settings || data;
  },

  async uploadAsset({ profile_id, rel_path, file, content_b64, auto_cutout = true }) {
    let resolvedB64 = content_b64 || '';
    if (file && !resolvedB64) {
      const parsed = await extractFileBase64(file);
      resolvedB64 = parsed.content_b64;
    }
    return request('/api/assets/upload', {
      method: 'POST',
      body: JSON.stringify({
        profile_id,
        rel_path,
        content_b64: resolvedB64,
        auto_cutout: Boolean(auto_cutout),
      }),
    });
  },

  async checkComfyUi(url) {
    return request(`/api/comfyui/status${qs({ url })}`);
  },

  async getNetworkInfo() {
    return request('/api/network-info');
  },
};
