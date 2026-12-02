// Tiny WebAudio synth: no sound files, everything is an oscillator
// or a filtered noise burst. Created lazily on the first user gesture,
// so the page never tries to play before the browser allows it.

export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  return audio.ctx;
}

function tone(audio, freq, dur, type, gain, when = 0) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playSound(audio, name) {
  if (audio.muted) return;
  if (name === 'plant') { tone(audio, 320, 0.12, 'triangle', 0.12); tone(audio, 480, 0.1, 'triangle', 0.08, 0.06); }
  else if (name === 'water') {
    const ctx = ensure(audio);
    if (!ctx) return;
    const dur = 0.25;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.value = 0.12;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }
  else if (name === 'harvest') { tone(audio, 660, 0.14, 'sine', 0.14); tone(audio, 880, 0.18, 'sine', 0.12, 0.08); tone(audio, 1320, 0.2, 'sine', 0.07, 0.16); }
  else if (name === 'clear') { tone(audio, 220, 0.1, 'square', 0.06); }
  else if (name === 'coin') { tone(audio, 990, 0.1, 'sine', 0.1); tone(audio, 1320, 0.14, 'sine', 0.09, 0.07); }
  else if (name === 'day') { tone(audio, 392, 0.16, 'triangle', 0.1); tone(audio, 523, 0.2, 'triangle', 0.1, 0.12); }
  else if (name === 'error') { tone(audio, 160, 0.15, 'sawtooth', 0.05); }
  else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(audio, f, 0.25, 'triangle', 0.12, i * 0.13)); }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
