// Sound: a tiny WebAudio synth, no files, no network. A few named bleeps —
// scan tick, discovery chime, warning, docking clunk — created on the first
// user gesture, since browsers will not start audio before one. M toggles it.
export function createSynth() {
  return { ctx: null, muted: false, lastTick: 0 };
}

export function ensureAudio(synth) {
  if (synth.ctx || synth.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    synth.ctx = new AC();
  } catch {
    synth.ctx = null;
  }
}

function tone(synth, freq, dur, type, gain, when) {
  if (!synth.ctx || synth.muted) return;
  try {
    const t0 = synth.ctx.currentTime + (when || 0);
    const osc = synth.ctx.createOscillator();
    const g = synth.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(synth.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is garnish; a failure here never stops the game.
  }
}

export function playSound(synth, name, tick) {
  if (!synth.ctx || synth.muted) return;
  if (name === 'scan-tick') {
    if (tick - synth.lastTick < 30) return;
    synth.lastTick = tick;
    tone(synth, 880, 0.05, 'square', 0.02);
  } else if (name === 'discovery') {
    tone(synth, 523, 0.16, 'sine', 0.09);
    tone(synth, 784, 0.22, 'sine', 0.09, 0.12);
    tone(synth, 1046, 0.3, 'sine', 0.07, 0.24);
  } else if (name === 'harvest') {
    tone(synth, 392, 0.14, 'triangle', 0.08);
    tone(synth, 587, 0.2, 'triangle', 0.08, 0.1);
  } else if (name === 'debris-hit') {
    tone(synth, 140, 0.18, 'sawtooth', 0.1);
    tone(synth, 90, 0.24, 'sawtooth', 0.08, 0.05);
  } else if (name === 'dock') {
    tone(synth, 220, 0.2, 'sine', 0.09);
    tone(synth, 330, 0.3, 'sine', 0.08, 0.15);
  } else if (name === 'warning') {
    tone(synth, 440, 0.12, 'square', 0.05);
    tone(synth, 415, 0.12, 'square', 0.05, 0.14);
  } else if (name === 'arrived') {
    tone(synth, 660, 0.1, 'sine', 0.06);
  }
}
