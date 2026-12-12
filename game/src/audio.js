// audio.js — tiny procedural WebAudio sounds: snips, thuds, chimes, a soft
// music-box arpeggio. No files, no network. M toggles mute.

let ctx = null;
let muted = false;
let musicTimer = null;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensureContext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.12, "triangle", 0.1, 780); },
  hit() { tone(160, 0.16, "square", 0.1, 70); tone(90, 0.2, "sine", 0.16, 45); },
  block() { tone(300, 0.1, "triangle", 0.1, 210); },
  poison() { tone(700, 0.25, "sawtooth", 0.04, 240); },
  heal() { tone(523, 0.18, "sine", 0.09); tone(784, 0.24, "sine", 0.09, null, 0.1); },
  coin() { tone(1180, 0.09, "square", 0.05); tone(1560, 0.14, "square", 0.05, null, 0.07); },
  hurt() { tone(220, 0.2, "sawtooth", 0.1, 110); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.1, null, i * 0.16)); },
  select() { tone(660, 0.06, "sine", 0.05); },
};

const MUSIC_BOX = [523, 587, 659, 784, 880, 784, 659, 587, 440, 523, 587, 659];
export function startMusicBox() {
  if (musicTimer) return;
  let i = 0;
  musicTimer = setInterval(() => {
    if (!muted && ctx) tone(MUSIC_BOX[i % MUSIC_BOX.length], 0.5, "sine", 0.028);
    i++;
  }, 620);
}
export function unlockAudio() { ensureContext(); startMusicBox(); }
