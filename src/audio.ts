let ac: AudioContext | null = null;
let muted = localStorage.getItem('cog-muted') === '1';

export function unlockAudio(): void {
  if (!ac) {
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
  }
  if (ac.state === 'suspended') void ac.resume();
}

export const isMuted = (): boolean => muted;

export function toggleMute(): void {
  muted = !muted;
  localStorage.setItem('cog-muted', muted ? '1' : '0');
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; to?: number; delay?: number } = {}): void {
  if (!ac || muted) return;
  const t0 = ac.currentTime + (opts.delay ?? 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
  const vol = opts.vol ?? 0.2;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, vol: number, freq: number, delay = 0): void {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  pick: () => tone(520, 0.08, { type: 'triangle', vol: 0.15, to: 780 }),
  place: () => {
    noise(0.06, 0.6, 2500);
    tone(300, 0.1, { type: 'square', vol: 0.06 });
  },
  nope: () => tone(220, 0.18, { type: 'sawtooth', vol: 0.08, to: 160 }),
  button: () => tone(660, 0.07, { type: 'triangle', vol: 0.15 }),
  boing: () => {
    tone(180, 0.5, { type: 'sine', vol: 0.3, to: 600 });
    tone(150, 0.3, { type: 'triangle', vol: 0.12, to: 90, delay: 0.1 });
  },
  ding: () => {
    tone(880, 0.25, { type: 'sine', vol: 0.18 });
    tone(1320, 0.35, { type: 'sine', vol: 0.12, delay: 0.08 });
  },
  chain: () => {
    for (let i = 0; i < 4; i++) noise(0.03, 0.4, 4000, i * 0.04);
  },
  fanfare: () => {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.18, delay: i * 0.12 }));
  },
  sad: () => {
    [392, 370, 349, 311].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.15, delay: i * 0.25 }));
  },
  splash: () => noise(0.6, 0.8, 800),
  thump: () => {
    tone(110, 0.25, { type: 'sine', vol: 0.35, to: 45 });
    noise(0.12, 0.5, 300);
  },
  whoosh: () => noise(0.25, 0.35, 1800),
  clunk: () => {
    tone(160, 0.12, { type: 'square', vol: 0.12, to: 90 });
    noise(0.08, 0.5, 900);
  },
  strain: () => {
    tone(140, 0.5, { type: 'sawtooth', vol: 0.07, to: 120 });
    tone(150, 0.5, { type: 'sawtooth', vol: 0.05, to: 130, delay: 0.05 });
  },
  uhoh: () => {
    tone(523, 0.18, { type: 'triangle', vol: 0.14 });
    tone(392, 0.3, { type: 'triangle', vol: 0.14, delay: 0.2 });
  },
};
