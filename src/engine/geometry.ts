import type { Pt, Rect } from './types';

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export function circleIntersections(c1: Pt, r1: number, c2: Pt, r2: number): Pt[] {
  const d = dist(c1, c2);
  if (d < 1e-9 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const ux = (c2.x - c1.x) / d;
  const uy = (c2.y - c1.y) / d;
  const mx = c1.x + a * ux;
  const my = c1.y + a * uy;
  if (h < 1e-9) return [{ x: mx, y: my }];
  return [
    { x: mx - h * uy, y: my + h * ux },
    { x: mx + h * uy, y: my - h * ux },
  ];
}

export function rectCircleDist(r: Rect, p: Pt): number {
  const cx = clamp(p.x, r.x, r.x + r.w);
  const cy = clamp(p.y, r.y, r.y + r.h);
  return Math.hypot(p.x - cx, p.y - cy);
}

export function segmentDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Outer tangent points of a belt around two circles (pitch radii). */
export function beltTangents(a: Pt, ra: number, b: Pt, rb: number): [Pt, Pt][] {
  const d = dist(a, b);
  const al = Math.atan2(b.y - a.y, b.x - a.x);
  const beta = Math.acos(clamp((ra - rb) / d, -1, 1));
  return [al + beta, al - beta].map((t) => [
    { x: a.x + Math.cos(t) * ra, y: a.y + Math.sin(t) * ra },
    { x: b.x + Math.cos(t) * rb, y: b.y + Math.sin(t) * rb },
  ]) as [Pt, Pt][];
}
