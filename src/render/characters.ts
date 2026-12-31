import type { Mood } from '../engine/parts';
import { circ, ell, faded, fillD, NORMAL, PAL, SILHOUETTE, strokeD, TAU, withShadow, type Ctx, type Paint } from './paint';

// Characters are authored in "art pixels" (about 37 per world unit) and scaled by the caller.
export const ART = 1 / 37;

const PINK = '#FF9BB0';
const BEAN = {
  body: '#F6B67A',
  belly: '#FFEBD6',
  limb: '#E39A5E',
  limbDark: '#C9844F',
  band: PAL.mint,
  motion: 'rgba(255,214,150,.45)',
};

/** Bean, the hero, running to the right. `frame` cycles 0..2. */
export function drawBean(ctx: Ctx, x: number, y: number, scale: number, frame: number, jammed: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  withShadow(ctx, (p) => bean(ctx, p, frame, jammed), 5);
  ctx.restore();
}

function bean(ctx: Ctx, p: Paint, k: number, jammed: boolean): void {
  const c = BEAN;
  const bob = jammed ? 0 : [0, -5, -2][k];
  const a = (k * TAU) / 3;
  const foot = (ang: number) => [-2 + 18 * Math.cos(ang), -10 + 8 * Math.sin(ang)];
  const [f1x, f1y] = jammed ? [14, -8] : foot(a);
  const [f2x, f2y] = jammed ? [-18, -8] : foot(a + Math.PI);
  const tails = [
    ['-34,-104', '-62,-92', '-30,-96', '-60,-80'],
    ['-30,-96', '-64,-100', '-34,-88', '-62,-86'],
    ['-36,-108', '-60,-98', '-28,-92', '-58,-74'],
  ][jammed ? 0 : k];
  ctx.save();
  ctx.translate(0, bob);
  if (!jammed && p === NORMAL) {
    ctx.save();
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(-2, -10, 30, 13, 0, 0, TAU);
    ctx.lineWidth = 4;
    ctx.strokeStyle = c.motion;
    ctx.stroke();
    ctx.restore();
  }
  ell(ctx, p, f2x, f2y, 12, 7, c.limbDark);
  ctx.save();
  ctx.translate(0, -50);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.translate(0, 50);
  circ(ctx, p, -8, -92, 11, c.limbDark);
  ell(ctx, p, -50, -44, 9, 7, c.body);
  ell(ctx, p, 0, -50, 54, 44, c.body);
  ell(ctx, p, 16, -34, 32, 24, c.belly);
  ell(ctx, p, 36, -48, 18, 13, c.belly);
  circ(ctx, p, 10, -92, 12, c.body);
  circ(ctx, p, 10, -92, 6, PINK);
  strokeD(ctx, p, 'M-6,-89 Q24,-92 47,-70', c.band, 10);
  strokeD(ctx, p, `M-6,-89 Q${tails[0]} ${tails[1]}`, c.band, 7);
  strokeD(ctx, p, `M-6,-89 Q${tails[2]} ${tails[3]}`, c.band, 7);
  if (p !== SILHOUETTE) {
    if (jammed) {
      strokeD(ctx, p, 'M29,-66 L38,-61 L29,-56', PAL.ink, 3.5);
      strokeD(ctx, p, 'M42,-42 q3,-3 6,0 q3,3 6,0', PAL.ink, 2.5);
      fillD(ctx, p, 'M62,-96 q-6,9 0,12 q6,-3 0,-12Z', '#8FE3FF');
    } else {
      ell(ctx, p, 34, -61, 5, 6.5, PAL.ink);
      circ(ctx, p, 35.6, -63.6, 2, '#fff');
      strokeD(ctx, p, 'M43,-42 Q48,-36 53,-42', PAL.ink, 2.5);
    }
    strokeD(ctx, p, 'M27,-71 L41,-68', PAL.ink, 3.5);
    faded(ctx, p, 0.8, () => ell(ctx, p, 34, -44, 8, 5, PINK));
  }
  circ(ctx, p, 54, -52, 4.5, PINK);
  ctx.save();
  ctx.translate(34, -22);
  ctx.rotate(((jammed ? -60 : [-40, 0, 35][k]) * Math.PI) / 180);
  ctx.translate(-34, 22);
  ell(ctx, p, 42, -18, 9, 6, PINK);
  ctx.restore();
  ctx.restore();
  ell(ctx, p, f1x, f1y, 12, 7, PINK);
  ctx.restore();
}

// ------------------------------------------------------------------ Mochi babies

export interface Fur {
  fur: string;
  belly: string;
  limb: string;
}

export const FURS: Fur[] = [
  { fur: '#F6B67A', belly: '#FFEBD6', limb: '#E39A5E' },
  { fur: '#EBDCCB', belly: '#FFF7EE', limb: '#D2BFAB' },
  { fur: '#BDB4D6', belly: '#F2EEFA', limb: '#A59BC4' },
];

export type Accessory = 'flower' | 'leaf' | 'star';
export const ACCESSORIES: Accessory[] = ['flower', 'leaf', 'star'];

function sparkle(ctx: Ctx, x: number, y: number, s: number, col = '#FFE27A'): void {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = col;
  ctx.fill();
}

function heart(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#FF7FA6';
  ctx.fill(new Path2D('M0,4 C-8,-2 -6,-9 0,-5 C6,-9 8,-2 0,4Z'));
  ctx.restore();
}

/**
 * A Mochi baby hamster, feet at (x, y). `t` drives idle breathing, happy hops and worried shakes.
 * `blink` is per-baby so they don't blink in sync.
 */
export function drawMochi(ctx: Ctx, x: number, y: number, scale: number, mood: Mood, i: number, t: number): void {
  const f = FURS[i % FURS.length];
  const acc = ACCESSORIES[i % ACCESSORIES.length];
  const phase = i * 1.7;
  let dx = 0;
  let dy = 0;
  let sy = 1;
  if (mood === 'yay') dy = -Math.abs(Math.sin(t * 7 + phase)) * 10;
  else if (mood === 'oh') dx = Math.sin(t * 28 + phase) * 1.4;
  else sy = 1 + Math.sin(t * 2.2 + phase) * 0.025;
  const blink = mood === 'wait' && (t + phase * 3) % 4 < 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(dx, dy);
  ctx.scale(1, sy);
  withShadow(ctx, (p) => mochi(ctx, p, mood, f, acc, blink), 4);
  if (mood === 'yay') {
    sparkle(ctx, -40, -66, 7);
    sparkle(ctx, 42, -76, 9);
    heart(ctx, 30, -92, 1.2);
  } else if (mood === 'oh') {
    ctx.fillStyle = '#8FE3FF';
    ctx.fill(new Path2D('M36,-64 q-6,9 0,12 q6,-3 0,-12Z'));
  }
  ctx.restore();
}

function mochi(ctx: Ctx, p: Paint, e: Mood, f: Fur, acc: Accessory, blink: boolean): void {
  const yay = e === 'yay';
  ell(ctx, p, -14, -3, 8, 5, f.limb);
  ell(ctx, p, 14, -3, 8, 5, f.limb);
  circ(ctx, p, -17, -54, 8, f.fur);
  circ(ctx, p, 17, -54, 8, f.fur);
  if (p !== SILHOUETTE) {
    circ(ctx, p, -17, -54, 4, PINK);
    circ(ctx, p, 17, -54, 4, PINK);
  }
  ell(ctx, p, 0, -29, yay ? 34 : 38, yay ? 31 : 28, f.fur);
  if (acc === 'leaf') {
    strokeD(ctx, p, 'M0,-56 q-2,-10 3,-16', '#5FBF7A', 3);
    fillD(ctx, p, 'M3,-72 q14,-6 18,4 q-12,6 -18,-4Z', '#7BD88F');
  } else if (acc === 'flower') {
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5;
      circ(ctx, p, 20 + 6 * Math.cos(a), -58 + 6 * Math.sin(a), 4.5, '#FFD0E0');
    }
    circ(ctx, p, 20, -58, 3.5, '#FFE27A');
  } else if (p !== SILHOUETTE) sparkle(ctx, -20, -56, 8);
  if (p === SILHOUETTE) {
    if (yay) {
      strokeD(ctx, p, 'M28,-24 L42,-54 M-28,-24 L-42,-54', f.limb, 7);
    }
    return;
  }
  ell(ctx, p, 0, -21, 27, 17, f.belly);
  faded(ctx, p, 0.85, () => {
    ell(ctx, p, -21, -27, 6, 3.6, PINK);
    ell(ctx, p, 21, -27, 6, 3.6, PINK);
  });
  // Eyes
  for (const ex of [-9, 9]) {
    if (yay) strokeD(ctx, p, `M${ex - 4.2},-33 Q${ex},-40 ${ex + 4.2},-33`, PAL.ink, 3);
    else if (e === 'oh') {
      circ(ctx, p, ex, -34, 5.2, '#fff');
      circ(ctx, p, ex, -33.5, 2.5, PAL.ink);
    } else if (blink) strokeD(ctx, p, `M${ex - 3.5},-34 L${ex + 3.5},-34`, PAL.ink, 2.6);
    else {
      circ(ctx, p, ex, -34, 3.6, PAL.ink);
      circ(ctx, p, ex + 1, -35.5, 1.2, '#fff');
    }
  }
  if (e === 'oh') strokeD(ctx, p, 'M-13.2,-42.4 L-6.5,-44.9 M13.2,-42.4 L6.5,-44.9', PAL.ink, 2.6);
  // Mouth
  if (yay) {
    fillD(ctx, p, 'M-7,-28 Q0,-16 7,-28Z', PAL.ink);
    ell(ctx, p, 0, -22, 3.6, 2.4, PINK);
  } else if (e === 'oh') strokeD(ctx, p, 'M-6,-24 q3,-3.5 6,0 q3,3.5 6,0', PAL.ink, 2.4);
  else strokeD(ctx, p, 'M-5,-27 q2.5,3.5 5,0 q2.5,3.5 5,0', PAL.ink, 2.4);
  // Arms
  if (yay) strokeD(ctx, p, 'M28,-24 L42,-54 M-28,-24 L-42,-54', f.limb, 7);
  else if (e === 'oh') strokeD(ctx, p, 'M28,-24 L22,-34 M-28,-24 L-22,-34', f.limb, 7);
  else {
    ell(ctx, p, -9, -17, 6.5, 5, f.limb);
    ell(ctx, p, 9, -17, 6.5, 5, f.limb);
  }
}

/** Thought bubble with seeds: "we're hungry". */
export function drawWish(ctx: Ctx, x: number, y: number, t: number, icon: 'seeds' | 'nut' = 'seeds', alpha = 1): void {
  const bob = Math.sin(t * 2) * 0.08;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y + bob);
  withShadow(ctx, (p) => {
    circ(ctx, p, -1.05, 1.45, 0.15, PAL.cream);
    circ(ctx, p, -0.7, 0.95, 0.24, PAL.cream);
    ctx.beginPath();
    ctx.roundRect(-0.6, -0.75, 2.2, 1.45, 0.72);
    ctx.fillStyle = p(PAL.cream);
    ctx.fill();
  }, 0.12);
  if (icon === 'nut') {
    ell(ctx, NORMAL, 0.5, 0, 0.42, 0.38, '#C08552');
    ctx.beginPath();
    ctx.moveTo(0.5, -0.36);
    ctx.lineTo(0.5, 0.36);
    ctx.moveTo(0.28, -0.18);
    ctx.quadraticCurveTo(0.38, 0, 0.28, 0.18);
    ctx.moveTo(0.72, -0.18);
    ctx.quadraticCurveTo(0.62, 0, 0.72, 0.18);
    ctx.lineWidth = 0.05;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8E5C36';
    ctx.stroke();
  } else
    for (const [sx, r] of [
      [0.05, -0.45],
      [0.5, 0.2],
      [0.95, 0.75],
    ])
      seedIcon(ctx, sx, 0, r);
  ctx.restore();
}

function seedIcon(ctx: Ctx, x: number, y: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ell(ctx, NORMAL, 0, 0, 0.13, 0.23, PAL.seed);
  ctx.beginPath();
  ctx.moveTo(0, -0.16);
  ctx.lineTo(0, 0.16);
  ctx.lineWidth = 0.04;
  ctx.strokeStyle = PAL.seedStripe;
  ctx.stroke();
  ctx.restore();
}
