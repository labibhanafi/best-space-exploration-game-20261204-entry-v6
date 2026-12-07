// sound.js — a pocket WebAudio beeper. Every call is guarded: with no
// gesture yet, or no audio device at all, the game simply stays quiet.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, dur, type = 'sine', gain = 0.05, when = 0) {
  if (muted) return;
  const c = ensure();
  if (!c || c.state !== 'running') return;
  try {
    const t = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // silence is an acceptable instrument
  }
}

export const sfx = {
  scan() { blip(660, 0.18, 'sine', 0.04); blip(990, 0.22, 'sine', 0.03, 0.07); },
  chart() { blip(523, 0.12, 'triangle', 0.05); blip(784, 0.16, 'triangle', 0.05, 0.09); blip(1046, 0.24, 'triangle', 0.04, 0.18); },
  dock() { blip(392, 0.14, 'square', 0.03); blip(523, 0.2, 'square', 0.03, 0.1); },
  coin() { blip(1318, 0.09, 'square', 0.035); blip(1568, 0.14, 'square', 0.03, 0.06); },
  bump() { blip(110, 0.16, 'sawtooth', 0.06); },
  bell() { blip(196, 0.9, 'sine', 0.07); blip(294, 0.7, 'sine', 0.04, 0.02); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.3, 'triangle', 0.05, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => blip(f, 0.32, 'triangle', 0.05, i * 0.13)); },
};
