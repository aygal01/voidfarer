// Synthesised sound: every tone is made with the Web Audio API, no audio
// files. Created lazily on the first player gesture; silent until then.

let ctx = null;
let muted = false;
let thrustNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopThrust();
  return muted;
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playClick() {
  tone(660, 0.07, 'square', 0.05);
}

export function playLaser() {
  tone(880, 0.16, 'sawtooth', 0.09, 180);
}

export function playThud() {
  tone(90, 0.25, 'sine', 0.2, 45);
}

export function playCoin() {
  tone(990, 0.09, 'sine', 0.1);
  setTimeout(() => tone(1320, 0.14, 'sine', 0.1), 70);
}

export function playDiscovery() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.11), i * 110));
}

export function playWarp() {
  tone(220, 0.7, 'sawtooth', 0.08, 1400);
  setTimeout(() => tone(1400, 0.5, 'sine', 0.06, 220), 250);
}

export function playAlarm() {
  tone(440, 0.18, 'square', 0.07, 330);
  setTimeout(() => tone(330, 0.18, 'square', 0.07, 440), 200);
}

export function playFanfare() {
  const notes = [392, 523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.12), i * 130));
}

export function startThrust() {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac || thrustNodes) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 55;
  gain.gain.value = 0.035;
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  thrustNodes = { osc, gain };
}

export function stopThrust() {
  if (!thrustNodes) return;
  try {
    thrustNodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    thrustNodes.osc.stop(ctx.currentTime + 0.2);
  } catch {
    // Audio already gone; nothing to stop.
  }
  thrustNodes = null;
}
