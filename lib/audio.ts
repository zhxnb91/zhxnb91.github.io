type SceneAudio = { noise: number; freq: number; q: number; pad: number; padGain: number };

const SCENES: SceneAudio[] = [
  { noise: 0.03, freq: 420, q: 0.7, pad: 55, padGain: 0.018 },
  { noise: 0.04, freq: 460, q: 0.9, pad: 62, padGain: 0.02 },
  { noise: 0.02, freq: 720, q: 0.6, pad: 82, padGain: 0.022 },
  { noise: 0.065, freq: 520, q: 0.5, pad: 49, padGain: 0.02 },
  { noise: 0.018, freq: 900, q: 0.6, pad: 98, padGain: 0.022 },
  { noise: 0.055, freq: 2400, q: 1.1, pad: 73, padGain: 0.02 },
  { noise: 0.014, freq: 1300, q: 0.5, pad: 110, padGain: 0.028 }
];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseGain: GainNode | null = null;
let noiseFilter: BiquadFilterNode | null = null;
let padGain: GainNode | null = null;
let padA: OscillatorNode | null = null;
let padB: OscillatorNode | null = null;
let scene = 0;
let beepTimer: number | null = null;

function applyScene(index: number, glide = 1.4) {
  if (!ctx || !noiseGain || !noiseFilter || !padGain || !padA || !padB) return;
  const s = SCENES[Math.max(0, Math.min(SCENES.length - 1, index))];
  const t = ctx.currentTime;
  const k = glide / 3;
  noiseFilter.frequency.setTargetAtTime(s.freq, t, k);
  noiseFilter.Q.setTargetAtTime(s.q, t, k);
  noiseGain.gain.setTargetAtTime(s.noise, t, k);
  padA.frequency.setTargetAtTime(s.pad, t, k);
  padB.frequency.setTargetAtTime(s.pad * 1.5, t, k);
  padGain.gain.setTargetAtTime(s.padGain, t, k);
}

function tone(freq: number, gain: number, dur: number, when: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.value = freq;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + 0.005);
  g.gain.setValueAtTime(gain, when + Math.max(0.02, dur - 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(lp).connect(g).connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.03);
}

function scheduleBeeps() {
  const wait = 2600 + Math.random() * 4200;
  beepTimer = window.setTimeout(() => {
    if (ctx && ctx.state === "running") {
      let when = ctx.currentTime + 0.05;
      const count = 2 + Math.floor(Math.random() * 5);
      for (let i = 0; i < count; i++) {
        const dash = Math.random() < 0.4;
        const dur = dash ? 0.24 : 0.08;
        tone(680, 0.07, dur, when);
        when += dur + 0.09;
      }
    }
    scheduleBeeps();
  }, wait);
}

export function ensureAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 480;
  noiseFilter.Q.value = 0.7;
  noiseGain = ctx.createGain();
  noiseGain.gain.value = 0;
  src.connect(noiseFilter).connect(noiseGain).connect(master);
  src.start();

  padA = ctx.createOscillator();
  padA.type = "sine";
  padA.frequency.value = 55;
  padB = ctx.createOscillator();
  padB.type = "sine";
  padB.frequency.value = 82.5;
  padGain = ctx.createGain();
  padGain.gain.value = 0;
  padA.connect(padGain);
  padB.connect(padGain);
  padGain.connect(master);
  padA.start();
  padB.start();

  applyScene(scene, 0.2);
  scheduleBeeps();
  return ctx;
}

export function setAudioEnabled(on: boolean) {
  const c = ensureAudio();
  if (!c || !master) return;
  if (c.state === "suspended") void c.resume();
  master.gain.setTargetAtTime(on ? 0.75 : 0, c.currentTime, 0.15);
}

export function setAudioScene(index: number) {
  scene = index;
  applyScene(index);
}

export function playKey(dash: boolean) {
  const c = ensureAudio();
  if (!c) return;
  tone(700, 0.17, dash ? 0.24 : 0.08, c.currentTime + 0.01);
}

export function playFanfare() {
  const c = ensureAudio();
  if (!c) return;
  let when = c.currentTime + 0.05;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  for (const f of notes) {
    tone(f, 0.08, 0.26, when);
    when += 0.15;
  }
  tone(1046.5, 0.07, 0.8, when);
}

export function playBurst() {
  const c = ensureAudio();
  if (!c) return;
  let when = c.currentTime + 0.04;
  const seq = [0.08, 0.08, 0.22, 0.08, 0.22];
  for (const dur of seq) {
    tone(760, 0.13, dur, when);
    when += dur + 0.08;
  }
}
