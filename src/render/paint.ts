import type { GearSize } from '../engine/types';

export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;

/** "Lantern Night" flat palette. */
export const PAL = {
  ink: '#241B3A',
  skyTop: '#141236',
  skyMid: '#2B2457',
  skyLow: '#4A3466',
  hillFar: '#2A2556',
  hillNear: '#26224E',
  ground: '#1E1A42',
  groundLine: '#3A3470',
  shadow: '#120F2C',
  panel: '#2C2759',
  panelLine: '#5246A0',
  peg: '#6A5EA8',
  wood: '#8C6058',
  woodDark: '#6E4A55',
  trunk: '#4A3550',
  canopy: '#26405C',
  canopyLight: '#2F4C6B',
  moon: '#FFF1C9',
  cream: '#FBE7C6',
  warm: '#FFD9A0',
  mint: '#7CF5C8',
  gold: '#F6C04F',
  rope: '#E8C9A0',
  metal: '#9A93C4',
  metalDark: '#2A2350',
  basket: '#E59A5B',
  basketDark: '#A9653A',
  seed: '#2A2238',
  seedStripe: '#D9CFE0',
  water: '#2B3F7A',
  waterLight: '#3C5A9E',
  hud: '#2F2A5C',
  badge: '#FF7FA6',
  badgeOff: '#565089',
  danger: '#FF6B6B',
  wheel: '#EE8A5C',
  wheelInner: '#3D3566',
  wheelSpoke: '#5D5190',
  wheelRim: '#8B7CC4',
};

export const GEAR_COLORS: Record<GearSize, string> = { 1: '#F28DB2', 2: '#36B8A9', 3: '#9D8CF2' };

/** Offset of the crisp flat drop shadow, in world units. */
export const SHADOW_DY = 0.15;

/**
 * Colour resolver. Characters and props are drawn twice: once as a flat silhouette in the shadow
 * colour (offset down), then normally. That gives one crisp shadow per object, not per part.
 */
export type Paint = (c: string) => string;
export const NORMAL: Paint = (c) => c;
export const SILHOUETTE: Paint = () => PAL.shadow;

export function withShadow(ctx: Ctx, draw: (p: Paint) => void, dy = SHADOW_DY): void {
  ctx.save();
  ctx.translate(0, dy);
  draw(SILHOUETTE);
  ctx.restore();
  draw(NORMAL);
}

export function ell(ctx: Ctx, p: Paint, x: number, y: number, rx: number, ry: number, fill: string, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = p(fill);
  ctx.fill();
}

export function circ(ctx: Ctx, p: Paint, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = p(fill);
  ctx.fill();
}

export function strokeD(ctx: Ctx, p: Paint, d: string, color: string, w: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = w;
  ctx.strokeStyle = p(color);
  ctx.stroke(new Path2D(d));
}

export function fillD(ctx: Ctx, p: Paint, d: string, fill: string): void {
  ctx.fillStyle = p(fill);
  ctx.fill(new Path2D(d));
}

/** Runs `draw` with reduced alpha, skipped entirely for silhouettes (inner details). */
export function faded(ctx: Ctx, p: Paint, alpha: number, draw: () => void): void {
  if (p === SILHOUETTE) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  draw();
  ctx.restore();
}

export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Soft radial glow (fireflies, lamps, moon). */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Sunflower seed, the thing every level is about. */
export function drawSeed(ctx: Ctx, p: Paint, x: number, y: number, rot: number, s = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ell(ctx, p, 0, 0, 0.14, 0.24, PAL.seed);
  if (p !== SILHOUETTE) {
    ctx.beginPath();
    ctx.moveTo(0, -0.18);
    ctx.lineTo(0, 0.18);
    ctx.lineWidth = 0.045;
    ctx.strokeStyle = PAL.seedStripe;
    ctx.stroke();
  }
  ctx.restore();
}

/** Deterministic pseudo random numbers so stars etc. stay put between frames. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
