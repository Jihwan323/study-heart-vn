/**
 * Procedural Web Audio API synthesizer for Youth (soft piano/lo-fi) &
 * Adult (velvet minor-9th Rhodes/jazz + heartbeat pulse) BGM and crisp SFX.
 */

const STORAGE_MUTE = 'sr_vn_muted';
const STORAGE_VOL = 'sr_vn_volume';
const STORAGE_AUTO_SPEAK = 'sr_vn_auto_tts';

let ctx = null;
let masterGain = null;
let bgmGain = null;
let sfxGain = null;
let currentMode = 'youth';
let currentTrack = null;
let loopTimer = null;
let stepIndex = 0;
let ambientMode = 'off';
let ambientNodes = null;

function stopAmbientNodes() {
  if (!ambientNodes) return;
  try {
    ambientNodes.source?.stop?.();
  } catch {
    // Ignore stop error
  }
  try {
    ambientNodes.source?.disconnect?.();
    ambientNodes.filter?.disconnect?.();
    ambientNodes.gain?.disconnect?.();
  } catch {
    // Ignore disconnect errors
  }
  ambientNodes = null;
}

let muted = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_MUTE) === '1';
let volume = Number.parseFloat((typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_VOL)) || '0.45');
if (!Number.isFinite(volume) || volume < 0 || volume > 1) volume = 0.45;
let autoSpeak = false;
try {
  autoSpeak = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_AUTO_SPEAK) === '1';
} catch {
  autoSpeak = false;
}

function ensureContext() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    bgmGain = ctx.createGain();
    sfxGain = ctx.createGain();

    bgmGain.gain.value = 0.42;
    sfxGain.gain.value = 0.72;
    masterGain.gain.value = muted ? 0 : volume;

    bgmGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone({
  freq,
  type = 'sine',
  duration = 0.5,
  gain = 0.14,
  attack = 0.02,
  cutoff = 2400,
  dest = 'bgm',
  delay = 0,
}) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime + delay;

  const osc = c.createOscillator();
  const filter = c.createBiquadFilter();
  const env = c.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gain, now + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(dest === 'sfx' ? sfxGain : bgmGain);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function playHeartbeatPulse(delay = 0, level = 0.22) {
  const c = ensureContext();
  if (!c) return;

  [0, 0.19].forEach((offset, idx) => {
    const now = c.currentTime + delay + offset;
    const osc = c.createOscillator();
    const env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(idx === 0 ? 74 : 58, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.15);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(idx === 0 ? level : level * 0.72, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  });
}

// Youth progressions (warm Fmaj7 - G6 - Em7 - Am9)
const YOUTH_CHORDS = [
  [349.23, 440.0, 523.25, 659.25], // Fmaj7
  [392.0, 493.88, 587.33, 659.25], // G6
  [329.63, 392.0, 493.88, 587.33], // Em7
  [220.0, 329.63, 392.0, 493.88],  // Am9
];

// Adult progressions (velvet Cm9 - Fm9 - Abmaj7 - G7b13)
const ADULT_CHORDS = [
  [261.63, 311.13, 392.0, 466.16, 587.33], // Cm9
  [174.61, 261.63, 311.13, 392.0, 415.3],  // Fm9
  [207.65, 311.13, 392.0, 466.16, 523.25], // Abmaj9
  [196.0, 293.66, 349.23, 415.3, 493.88],  // G7alt
];

const EXAM_CHORDS = [
  [293.66, 349.23, 440.0, 523.25], // Dm7
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [233.08, 293.66, 349.23, 440.0], // Bbmaj7
  [220.0, 277.18, 329.63, 440.0],  // A7
];

function scheduleStep() {
  if (!currentTrack) return;
  const isAdultTrack =
    currentTrack.startsWith('adult') ||
    (currentMode === 'adult' && !currentTrack.startsWith('youth'));
  const isExam = currentTrack === 'exam';
  const isTension = currentTrack === 'adult_tension' || currentTrack === 'fever';

  const progression = isExam
    ? EXAM_CHORDS
    : isAdultTrack
      ? ADULT_CHORDS
      : YOUTH_CHORDS;

  const chord = progression[Math.floor(stepIndex / 4) % progression.length];
  const beat = stepIndex % 4;

  if (beat === 0) {
    // Warm pad / Rhodes root chord
    chord.slice(0, 3).forEach((freq, idx) => {
      playTone({
        freq: isAdultTrack ? freq * 0.5 : freq,
        type: isAdultTrack ? 'triangle' : 'sine',
        duration: isAdultTrack ? 2.1 : 1.7,
        gain: isAdultTrack ? 0.045 : 0.055,
        attack: 0.08,
        cutoff: isAdultTrack ? 1150 : 1900,
        delay: idx * 0.03,
      });
    });
  }

  // Gentle arpeggio melody note
  const arpFreq = chord[beat % chord.length] * (isAdultTrack ? 1 : 1.0);
  playTone({
    freq: arpFreq,
    type: isAdultTrack ? 'sine' : 'triangle',
    duration: isExam ? 0.42 : 0.78,
    gain: isAdultTrack ? 0.045 : 0.048,
    attack: 0.015,
    cutoff: isAdultTrack ? 1400 : 2400,
  });

  if (isTension && beat === 2) {
    playHeartbeatPulse(0.05, 0.11);
  }

  stepIndex += 1;
}

export const audio = {
  init() {
    ensureContext();
    const unlock = () => {
      ensureContext();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  },

  setMode(mode) {
    currentMode = mode === 'adult' ? 'adult' : 'youth';
    if (currentTrack) {
      const track = currentTrack;
      currentTrack = null;
      this.playBgm(track);
    }
  },

  playBgm(track = 'hub') {
    const normalized = String(track || 'hub');
    if (currentTrack === normalized && loopTimer) return;

    this.stopBgm();
    currentTrack = normalized;
    stepIndex = 0;

    const c = ensureContext();
    if (!c) return;

    const isExam = normalized === 'exam';
    const isTension = normalized === 'adult_tension' || normalized === 'fever';
    const intervalMs = isExam ? 440 : isTension ? 540 : currentMode === 'adult' ? 680 : 600;

    if (c.state === 'running' && !muted) {
      scheduleStep();
    }
    loopTimer = window.setInterval(() => {
      if (ctx && ctx.state === 'running' && !muted) {
        scheduleStep();
      }
    }, intervalMs);
  },

  stopBgm() {
    currentTrack = null;
    if (loopTimer) {
      window.clearInterval(loopTimer);
      loopTimer = null;
    }
  },

  playSfx(name) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;

    switch (name) {
      case 'click':
      case 'page':
        playTone({ freq: 620, type: 'triangle', duration: 0.07, gain: 0.08, attack: 0.004, cutoff: 2600, dest: 'sfx' });
        break;
      case 'correct':
        playTone({ freq: 523.25, type: 'sine', duration: 0.22, gain: 0.11, attack: 0.008, dest: 'sfx', delay: 0 });
        playTone({ freq: 659.25, type: 'sine', duration: 0.28, gain: 0.12, attack: 0.008, dest: 'sfx', delay: 0.08 });
        playTone({ freq: 783.99, type: 'sine', duration: 0.36, gain: 0.11, attack: 0.008, dest: 'sfx', delay: 0.16 });
        break;
      case 'wrong':
        playTone({ freq: 210, type: 'triangle', duration: 0.24, gain: 0.12, attack: 0.006, cutoff: 750, dest: 'sfx', delay: 0 });
        playTone({ freq: 165, type: 'triangle', duration: 0.32, gain: 0.11, attack: 0.006, cutoff: 650, dest: 'sfx', delay: 0.11 });
        break;
      case 'fever':
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          playTone({ freq: f, type: 'sine', duration: 0.45, gain: 0.11, attack: 0.01, dest: 'sfx', delay: i * 0.06 });
        });
        playHeartbeatPulse(0.1, 0.2);
        break;
      case 'heartbeat':
        playHeartbeatPulse(0, 0.24);
        break;
      case 'msg':
      case 'message':
        playTone({ freq: 740, type: 'sine', duration: 0.14, gain: 0.09, attack: 0.005, dest: 'sfx', delay: 0 });
        playTone({ freq: 987.77, type: 'sine', duration: 0.2, gain: 0.09, attack: 0.005, dest: 'sfx', delay: 0.07 });
        break;
      case 'unlock':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          playTone({ freq: f, type: 'triangle', duration: 0.45, gain: 0.11, attack: 0.01, dest: 'sfx', delay: i * 0.07 });
        });
        break;
      case 'impact':
        playTone({ freq: 110, type: 'sawtooth', duration: 0.22, gain: 0.18, attack: 0.003, cutoff: 420, dest: 'sfx', delay: 0 });
        playTone({ freq: 62, type: 'sine', duration: 0.28, gain: 0.22, attack: 0.002, cutoff: 260, dest: 'sfx', delay: 0.01 });
        break;
      case 'thunder':
        playTone({ freq: 92, type: 'sawtooth', duration: 0.75, gain: 0.16, attack: 0.01, cutoff: 340, dest: 'sfx', delay: 0 });
        playTone({ freq: 55, type: 'triangle', duration: 0.95, gain: 0.2, attack: 0.04, cutoff: 210, dest: 'sfx', delay: 0.08 });
        playTone({ freq: 140, type: 'sawtooth', duration: 0.35, gain: 0.11, attack: 0.005, cutoff: 620, dest: 'sfx', delay: 0.18 });
        break;
      default:
        playTone({ freq: 520, type: 'sine', duration: 0.08, gain: 0.06, dest: 'sfx' });
    }
  },

  vibrate(pattern = 30) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore on unsupported browsers
    }
  },

  toggleMute() {
    muted = !muted;
    localStorage.setItem(STORAGE_MUTE, muted ? '1' : '0');
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime);
    }
    return muted;
  },

  setVolume(v) {
    const parsed = Number(v);
    if (!Number.isFinite(parsed)) return;
    volume = Math.max(0, Math.min(1, parsed));
    localStorage.setItem(STORAGE_VOL, String(volume));
    if (masterGain && ctx && !muted) {
      masterGain.gain.setValueAtTime(volume, ctx.currentTime);
    }
  },

  isMuted() {
    return muted;
  },

  getVolume() {
    return volume;
  },

  getAmbientNoise() {
    return ambientMode;
  },

  setAmbientNoise(kind = 'off') {
    const normalized = ['rain', 'cafe', 'night'].includes(kind) ? kind : 'off';
    stopAmbientNodes();
    ambientMode = normalized;
    if (normalized === 'off') return 'off';

    try {
      const c = ensureContext();
      if (!c || !masterGain) return 'off';
      const bufferSize = Math.max(4096, Math.floor(c.sampleRate * 3));
      const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
      const out = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        if (normalized === 'rain') {
          b0 = 0.997 * b0 + white * 0.032;
          out[i] = (b0 + white * 0.08) * 0.55;
        } else if (normalized === 'cafe') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          out[i] = (b0 + b1 + b2 + white * 0.05) * 0.14;
        } else {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          out[i] = lastOut * 2.1;
        }
      }

      const source = c.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = c.createBiquadFilter();
      if (normalized === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.65;
      } else if (normalized === 'cafe') {
        filter.type = 'lowpass';
        filter.frequency.value = 650;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 320;
      }

      const gainNode = c.createGain();
      gainNode.gain.value = normalized === 'rain' ? 0.16 : normalized === 'cafe' ? 0.18 : 0.14;

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(masterGain);
      source.start();

      ambientNodes = { source, filter, gain: gainNode };
      return normalized;
    } catch {
      ambientMode = 'off';
      ambientNodes = null;
      return 'off';
    }
  },

  hasJapanese(text) {
    return /[\u3040-\u309F\u30A0-\u30FF]/.test(String(text || ''));
  },

  hasEnglishStudyPhrase(text) {
    const raw = String(text || '');
    if (!/[A-Za-z]{4,}/.test(raw)) return false;
    const uiTokens = new Set([
      'jlpt', 'toeic', 'core', 'fever', 'tldr', 'step', 'quiz', 'card',
      'pack', 'mode', 'adult', 'youth', 'assets', 'http', 'https', 'dday',
      'part', 'true', 'normal', 'retake', 'jealousy', 'midnight', 'heart',
      'study', 'morning', 'night', 'date', 'exam', 'hint', 'note', 'html',
      'json', 'docx', 'xlsx', 'localhost', 'none', 'null', 'undefined',
    ]);
    const words = raw.match(/[A-Za-z]{4,}/g) || [];
    const studyWords = words.filter((w) => !uiTokens.has(w.toLowerCase()));
    return studyWords.length > 0;
  },

  extractEnglish(text) {
    const raw = String(text || '');
    const cleaned = raw
      .replace(/\[\s*___+\s*\]/g, ' blank ')
      .replace(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]+/g, ' ')
      .replace(/[()[\]{}「」『』<>〈〉《》・•※★☆🔊⚡💡⚠️→←]/g, ' ');
    const segments = (cleaned.match(/[A-Za-z][A-Za-z0-9'’.,!?;:/\-\s]*/g) || [])
      .map((seg) => seg.replace(/\s+/g, ' ').trim())
      .filter((seg) => /[A-Za-z]{2,}/.test(seg));
    const joined = segments.join('. ');
    return (joined || '').slice(0, 200);
  },

  speakEnglish(text, rate = 0.94) {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return false;
      }
      const phrase = this.extractEnglish(text);
      if (!phrase) return false;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = 'en-US';
      utter.rate = Math.max(0.5, Math.min(1.4, Number(rate) || 0.94));
      utter.volume = Math.max(0.25, muted ? 0.45 : volume);
      const voices = typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : [];
      const enVoice =
        voices.find((v) => String(v.lang || '').toLowerCase() === 'en-us') ||
        voices.find((v) => String(v.lang || '').toLowerCase().startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  },

  isAutoSpeak() {
    return autoSpeak;
  },

  setAutoSpeak(flag) {
    autoSpeak = Boolean(flag);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_AUTO_SPEAK, autoSpeak ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
    return autoSpeak;
  },

  toggleAutoSpeak() {
    return this.setAutoSpeak(!autoSpeak);
  },

  extractJapanese(text) {
    const raw = String(text || '');
    // Keep Japanese kana/kanji inside mixed () or [] glosses, strip Korean-only parens and cloze blanks
    const cleaned = raw
      .replace(/\[\s*___+\s*\]/g, ' ')
      .replace(/\([^)]*\)/g, (m) => (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(m) ? m : ' '))
      .replace(/\[[^\]]*\]/g, (m) => (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(m) ? m : ' '));
    const segments = (cleaned.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFFー〜・、。！？]+/g) || [])
      .map((seg) => seg.replace(/^[・、。！？]+|[・、]+$/g, ''))
      .filter((seg) => /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(seg));
    const joined = segments.join('、 ');
    return (joined || raw).slice(0, 180);
  },

  speakJapanese(text, rate = 0.92) {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return false;
      }
      const phrase = this.extractJapanese(text);
      if (!phrase) return false;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = 'ja-JP';
      utter.rate = Math.max(0.5, Math.min(1.4, Number(rate) || 0.92));
      utter.volume = Math.max(0.25, muted ? 0.45 : volume);
      const voices = typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : [];
      const jaVoice = voices.find((v) => String(v.lang || '').toLowerCase().startsWith('ja'));
      if (jaVoice) utter.voice = jaVoice;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  },

  stopSpeech() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore Web Speech cleanup errors
    }
  },
};
