// sound.js — tiny WebAudio synth: card flips, lantern bells, clashes, the unleash chord. No assets.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = audio();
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
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  flip() { tone(620, 0.09, 'triangle', 0.07, 0, 980); },
  play() { tone(340, 0.14, 'triangle', 0.11); tone(510, 0.16, 'sine', 0.08, 0.05); },
  chain(step) { tone(520 * Math.pow(1.122, step), 0.22, 'sine', 0.12); tone(1040 * Math.pow(1.122, step), 0.18, 'sine', 0.05); },
  lantern() { tone(880, 0.5, 'sine', 0.1); tone(1320, 0.42, 'sine', 0.06, 0.02); },
  clash() { tone(150, 0.16, 'square', 0.09, 0, 70); tone(900, 0.06, 'triangle', 0.05); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.07, 0, 130); },
  mend() { tone(523, 0.25, 'sine', 0.09); tone(659, 0.3, 'sine', 0.09, 0.09); tone(784, 0.36, 'sine', 0.09, 0.18); },
  unleash() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.9, 'sine', 0.12, i * 0.09)); tone(196, 1.1, 'triangle', 0.12); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.6, 'triangle', 0.11, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.1, i * 0.16)); },
  draft() { tone(740, 0.2, 'sine', 0.1); tone(1108, 0.32, 'sine', 0.09, 0.08); },
  denied() { tone(180, 0.14, 'square', 0.06); },
};
