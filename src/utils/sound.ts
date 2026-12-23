// Playful Chibi Web Audio synthesizer & Web Speech API pronunciation

const MUTE_KEY = 'chibi_toeic_muted_v1';

let audioCtx: AudioContext | null = null;
let sfxMuted = (() => {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
})();

const muteListeners = new Set<(muted: boolean) => void>();

export function setSfxMuted(muted: boolean) {
  sfxMuted = muted;
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(MUTE_KEY, String(muted));
      if (muted && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  } catch {
    // ignore storage errors
  }
  muteListeners.forEach((cb) => cb(muted));
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function subscribeMute(listener: (muted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function jitter(baseFreq: number): number {
  // ±5% subtle pitch variation so repeated sound effects never feel fatiguing
  return baseFreq * (0.95 + Math.random() * 0.1);
}

export function playSound(
  type:
    | 'correct'
    | 'wrong'
    | 'pop'
    | 'eat'
    | 'levelup'
    | 'combo'
    | 'cast'
    | 'splash'
    | 'snap'
    | 'legendary'
    | 'bossAppear'
    | 'bossHit'
    | 'skillUse'
) {
  if (sfxMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    wave: OscillatorType = 'sine',
    vol = 0.08
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(vol, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration);
  };

  if (type === 'correct') {
    playTone(jitter(523.25), 0, 0.1, 'triangle', 0.09);
    playTone(jitter(659.25), 0.07, 0.12, 'triangle', 0.09);
    playTone(jitter(783.99), 0.14, 0.18, 'sine', 0.1);
  } else if (type === 'combo') {
    playTone(jitter(587.33), 0, 0.08, 'triangle', 0.09);
    playTone(jitter(783.99), 0.06, 0.1, 'triangle', 0.09);
    playTone(jitter(1046.5), 0.12, 0.22, 'sine', 0.1);
  } else if (type === 'wrong') {
    playTone(jitter(260), 0, 0.12, 'sawtooth', 0.05);
    playTone(jitter(210), 0.09, 0.18, 'sawtooth', 0.05);
  } else if (type === 'pop') {
    playTone(jitter(480), 0, 0.06, 'sine', 0.07);
    playTone(jitter(660), 0.03, 0.05, 'sine', 0.06);
  } else if (type === 'eat') {
    playTone(420, 0, 0.08, 'triangle', 0.09);
    playTone(560, 0.09, 0.08, 'triangle', 0.09);
    playTone(720, 0.18, 0.14, 'sine', 0.09);
  } else if (type === 'levelup') {
    playTone(523.25, 0, 0.11, 'triangle', 0.1);
    playTone(659.25, 0.09, 0.11, 'triangle', 0.1);
    playTone(783.99, 0.18, 0.11, 'triangle', 0.1);
    playTone(1046.5, 0.27, 0.3, 'sine', 0.12);
  } else if (type === 'cast') {
    // Cute water "plop" (pitch sweep up-down)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = jitter(310);
    osc.frequency.setValueAtTime(base * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.15);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } else if (type === 'splash') {
    // Playful bubbly splash chime
    playTone(jitter(390), 0, 0.07, 'sine', 0.07);
    playTone(jitter(540), 0.05, 0.08, 'triangle', 0.08);
    playTone(jitter(740), 0.1, 0.14, 'sine', 0.09);
  } else if (type === 'snap') {
    playTone(jitter(340), 0, 0.07, 'sawtooth', 0.06);
    playTone(jitter(180), 0.07, 0.16, 'triangle', 0.06);
  } else if (type === 'legendary') {
    playTone(523.25, 0, 0.1, 'triangle', 0.1);
    playTone(659.25, 0.08, 0.1, 'triangle', 0.1);
    playTone(783.99, 0.16, 0.1, 'triangle', 0.1);
    playTone(1046.5, 0.24, 0.14, 'sine', 0.12);
    playTone(1318.5, 0.35, 0.28, 'sine', 0.11);
  } else if (type === 'bossAppear') {
    playTone(146.83, 0, 0.18, 'sawtooth', 0.06);
    playTone(138.59, 0.16, 0.18, 'sawtooth', 0.06);
    playTone(110.0, 0.32, 0.35, 'triangle', 0.08);
  } else if (type === 'bossHit') {
    playTone(jitter(440), 0, 0.07, 'square', 0.06);
    playTone(jitter(659.25), 0.05, 0.12, 'triangle', 0.09);
    playTone(jitter(880), 0.11, 0.18, 'sine', 0.1);
  } else if (type === 'skillUse') {
    playTone(587.33, 0, 0.07, 'sine', 0.08);
    playTone(880.0, 0.06, 0.09, 'triangle', 0.09);
    playTone(1174.66, 0.12, 0.18, 'sine', 0.09);
  }
}

// Pentatonic Marimba/Bell scale capped at C6 so long words never sound piercing
const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function playMusicalKey(stepIndex: number, isCorrectChar: boolean) {
  if (sfxMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (isCorrectChar) {
    const idx = Math.min(PENTATONIC_SCALE.length - 1, Math.max(0, stepIndex));
    const freq = PENTATONIC_SCALE[idx];
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } else {
    // Gentle soft low thump when typing a mismatched character
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(185), now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

let cachedEnglishVoice: SpeechSynthesisVoice | null = null;

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const findBy = (pred: (v: SpeechSynthesisVoice) => boolean) => voices.find(pred) || null;

  return (
    findBy((v) => /Google UK English/i.test(v.name)) ||
    findBy((v) => /Natural/i.test(v.name) && /^en-GB/i.test(v.lang)) ||
    findBy((v) => /Google US English/i.test(v.name)) ||
    findBy((v) => /Natural/i.test(v.name) && /^en-US/i.test(v.lang)) ||
    findBy((v) => /^en-GB/i.test(v.lang)) ||
    findBy((v) => /^en-US/i.test(v.lang)) ||
    findBy((v) => /^en/i.test(v.lang))
  );
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  cachedEnglishVoice = pickBestEnglishVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedEnglishVoice = pickBestEnglishVoice();
  };
}

export function speakEnglish(text: string, speed: 'normal' | 'slow' = 'normal') {
  if (sfxMuted) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const cleanText = text.replace(/\([^)]*\)/g, '').trim();
    if (!cleanText) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleanText);
    const voice = cachedEnglishVoice || pickBestEnglishVoice();
    if (voice) {
      cachedEnglishVoice = voice;
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = 'en-US';
    }
    utter.rate = speed === 'slow' ? 0.62 : 0.92;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}
