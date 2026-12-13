"use client";

/**
 * Small sounds made on the spot with Web Audio, so there is nothing to
 * download. Silent until someone turns them on.
 */
let ctx: AudioContext | null = null;
let on = false;

export const soundOn = () => on;
export function setSound(next: boolean) {
  on = next;
  if (next) {
    ctx ??= new AudioContext();
    void ctx.resume();
    paper(0.25);
  }
}

function noise(seconds: number, shape: (t: number) => number, filter: [BiquadFilterType, number, number], gain: number) {
  if (!on || !ctx) return;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * shape(i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  [f.type, f.frequency.value, f.Q.value] = filter;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

function tone(freq: number, seconds: number, gain: number, delay = 0, end = freq) {
  if (!on || !ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + seconds * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + seconds);
}

export const paper = (seconds = 0.7) =>
  noise(seconds, (t) => Math.sin(Math.PI * t) ** 1.5 * (0.4 + 0.6 * Math.abs(Math.sin(t * 31) * Math.sin(t * 13))), ["bandpass", 3400, 0.7], 0.16);

export function stamp() {
  tone(120, 0.32, 0.5, 0, 46);
  noise(0.12, (t) => (1 - t) ** 3, ["lowpass", 900, 0.5], 0.5);
}

export function bell() {
  [523.25, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, 3.2 - i * 0.4, 0.05, i * 0.13));
}
