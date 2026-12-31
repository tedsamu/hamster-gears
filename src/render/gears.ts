import { dist } from '../engine/geometry';
import { ADDENDUM, DEDENDUM, GROUND_Y, MESH_TOL, MOTOR_SPEED, teethOf, type Dir, type Pt } from '../engine/types';
import { meshAngle, MOTOR_AXLE, type Gear, type Solution, type World } from '../engine/world';
import { drawBean } from './characters';
import { GEAR_COLORS, PAL, SHADOW_DY, TAU, type Ctx } from './paint';

/** Keeps gear angles in sync with the solver so meshing teeth interlock. */
export class GearAnimator {
  readonly angles = new Map<number, number>();

  angle(id: number): number {
    return this.angles.get(id) ?? 0;
  }

  update(world: World, dt: number): void {
    const sol = world.solve();
    for (const id of sol.order) {
      const st = sol.states.get(id)!;
      if (st.jammed) continue;
      if (st.parent === undefined || st.link === 'chain') {
        this.angles.set(id, this.angle(id) + st.omega * dt);
      } else {
        this.angles.set(id, meshAngle(world.gear(st.parent)!, this.angle(st.parent), world.gear(id)!));
      }
    }
  }

  /** Rotate a freshly placed gear so its teeth fit a neighbour. */
  align(world: World, g: Gear): void {
    const n = world.gears.find((o) => o !== g && Math.abs(dist(o, g) - (o.size + g.size)) <= MESH_TOL);
    if (n) this.angles.set(g.id, meshAngle(n, this.angle(n.id), g));
  }
}

const gearPaths = new Map<number, Path2D>();

export function gearPath(size: number): Path2D {
  let p = gearPaths.get(size);
  if (p) return p;
  p = new Path2D();
  const t = teethOf(size);
  const ra = size + ADDENDUM;
  const rd = size - DEDENDUM;
  const T = TAU / t;
  for (let i = 0; i < t; i++) {
    const c = i * T;
    const pts: [number, number][] = [
      [rd, c - 0.3 * T],
      [ra, c - 0.16 * T],
      [ra, c + 0.16 * T],
      [rd, c + 0.3 * T],
    ];
    pts.forEach(([r, a], k) => {
      if (i === 0 && k === 0) p!.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else p!.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    });
  }
  p.closePath();
  gearPaths.set(size, p);
  return p;
}

export interface GearStyle {
  alpha?: number;
  outline?: string;
  /** Hamster wheel ring: no hub, the inside is drawn separately. */
  ring?: boolean;
  shadow?: boolean;
}

export function drawGear(ctx: Ctx, x: number, y: number, size: number, angle: number, color: string, o: GearStyle = {}): void {
  const path = gearPath(size);
  ctx.save();
  ctx.translate(x, y);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.lineJoin = 'round';
  if (o.shadow !== false) {
    ctx.save();
    ctx.translate(0, SHADOW_DY);
    ctx.rotate(angle);
    ctx.fillStyle = PAL.shadow;
    ctx.strokeStyle = PAL.shadow;
    ctx.lineWidth = 0.1;
    ctx.fill(path);
    ctx.stroke(path);
    ctx.restore();
  }
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.1;
  ctx.fill(path);
  ctx.stroke(path);
  if (o.outline) {
    ctx.lineWidth = 0.14;
    ctx.strokeStyle = o.outline;
    ctx.stroke(path);
  }
  if (!o.ring) {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, TAU);
    ctx.fillStyle = 'rgba(30,26,66,0.16)';
    ctx.fill();
    ctx.fillStyle = 'rgba(30,26,66,0.55)';
    if (size >= 2) {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * size * 0.5, Math.sin(a) * size * 0.5, size * 0.1, 0, TAU);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0.5, 0, 0.11, 0, TAU);
      ctx.fill();
    }
    const hr = Math.max(0.22, size * 0.2);
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, TAU);
    ctx.fillStyle = PAL.cream;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, hr * 0.45, 0, TAU);
    ctx.fillStyle = PAL.metalDark;
    ctx.fill();
  }
  ctx.restore();
}

/** The motor: a hamster wheel with a gear rim and Bean running inside. */
export function drawHamsterWheel(ctx: Ctx, g: Gear, angle: number, time: number, jammed: boolean, outline?: string): void {
  const shake = jammed ? { x: Math.sin(time * 47) * 0.06, y: Math.cos(time * 53) * 0.06 } : { x: 0, y: 0 };
  const x = g.x + shake.x;
  const y = g.y + shake.y;
  drawGear(ctx, x, y, g.size, angle, PAL.wheel, { ring: true, outline });
  const ri = g.size - DEDENDUM - 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, ri, 0, TAU);
  ctx.fillStyle = PAL.wheelInner;
  ctx.fill();
  ctx.rotate(angle);
  ctx.strokeStyle = PAL.wheelSpoke;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.12;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + 0.2;
    ctx.moveTo(Math.cos(a) * 0.4, Math.sin(a) * 0.4);
    ctx.lineTo(Math.cos(a) * (ri - 0.15), Math.sin(a) * (ri - 0.15));
  }
  ctx.stroke();
  ctx.lineWidth = 0.1;
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28;
    ctx.moveTo(Math.cos(a) * (ri - 0.3), Math.sin(a) * (ri - 0.3));
    ctx.lineTo(Math.cos(a) * ri, Math.sin(a) * ri);
  }
  ctx.stroke();
  ctx.rotate(-angle);
  ctx.beginPath();
  ctx.arc(0, 0, ri, 0, TAU);
  ctx.lineWidth = 0.15;
  ctx.strokeStyle = PAL.wheelRim;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 0.35, 0, TAU);
  ctx.fillStyle = PAL.wheelRim;
  ctx.fill();
  ctx.restore();
  const frame = jammed ? 0 : ((Math.floor(time * 9) % 3) + 3) % 3;
  const s = (ri / 130) * 1.38;
  drawBean(ctx, x + 0.05, y + ri * 0.95, s, frame, jammed);
}

/** Dotted arc + arrow head above a turning gear. */
export function drawSpinArrow(ctx: Ctx, x: number, y: number, R: number, dir: Dir, alpha = 0.85): void {
  const a0 = -Math.PI / 2 - 0.42;
  const a1 = -Math.PI / 2 + 0.42;
  const e = dir > 0 ? a1 : a0;
  const ex = x + R * Math.cos(e);
  const ey = y + R * Math.sin(e);
  const tx = -Math.sin(e) * dir;
  const ty = Math.cos(e) * dir;
  const nx = Math.cos(e);
  const ny = Math.sin(e);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = PAL.warm;
  ctx.fillStyle = PAL.warm;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.12;
  ctx.setLineDash([0.01, 0.3]);
  ctx.beginPath();
  ctx.arc(x, y, R, a0, a1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(ex + tx * 0.33, ey + ty * 0.33);
  ctx.lineTo(ex + nx * 0.25, ey + ny * 0.25);
  ctx.lineTo(ex - nx * 0.25, ey - ny * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function chainPath(a: Pt, ra: number, b: Pt, rb: number): Path2D {
  const al = Math.atan2(b.y - a.y, b.x - a.x);
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const beta = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const path = new Path2D();
  path.arc(a.x, a.y, ra, al + beta, al - beta + TAU);
  path.arc(b.x, b.y, rb, al - beta, al + beta);
  path.closePath();
  return path;
}

/** Chain loop around two sprockets. `travel` is the distance the chain has moved. */
export function drawChain(ctx: Ctx, a: Pt, ra: number, b: Pt, rb: number, travel: number, alpha = 1): void {
  const path = chainPath(a, ra, b, rb);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(0, SHADOW_DY);
  ctx.strokeStyle = PAL.shadow;
  ctx.lineWidth = 0.32;
  ctx.stroke(path);
  ctx.restore();
  ctx.strokeStyle = '#1A163C';
  ctx.lineWidth = 0.32;
  ctx.stroke(path);
  ctx.setLineDash([0.22, 0.12]);
  ctx.lineDashOffset = -travel;
  ctx.strokeStyle = '#C9C2E8';
  ctx.lineWidth = 0.17;
  ctx.stroke(path);
  ctx.restore();
}

/** Dashed rubber band from a gear to the finger while connecting a chain. */
export function drawChainLine(ctx: Ctx, a: Pt, b: Pt, t: number): void {
  ctx.save();
  ctx.setLineDash([0.3, 0.2]);
  ctx.lineDashOffset = -t * 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#C9C2E8';
  ctx.lineWidth = 0.18;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

/** Empty axle waiting for a gear. */
export function drawSocket(ctx: Ctx, x: number, y: number, t: number): void {
  const r = 1 + Math.sin(t * 4) * 0.08;
  ctx.save();
  ctx.setLineDash([0.25, 0.2]);
  ctx.lineDashOffset = -t * 0.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.lineWidth = 0.1;
  ctx.strokeStyle = PAL.mint;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 0.28, 0, TAU);
  ctx.fillStyle = PAL.metal;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 0.12, 0, TAU);
  ctx.fillStyle = PAL.metalDark;
  ctx.fill();
}

export function gearColor(g: Gear): string {
  if (g.axle === MOTOR_AXLE) return PAL.wheel;
  if (g.fixed) return PAL.gold;
  return GEAR_COLORS[g.size];
}

export interface GearsView {
  time: number;
  /** Per-gear extra rotation used for "can't move" wiggles. */
  wiggle?: (g: Gear) => number;
  /** Drawn on top of a gear (spools, rollers, arms), before chains and spin arrows. */
  overlay?: (g: Gear, angle: number) => void;
  /** The train is stalled by a too-heavy or blocked machine: Bean strains, nothing turns. */
  strain?: boolean;
}

export function drawGears(ctx: Ctx, world: World, sol: Solution, anim: GearAnimator, v: GearsView): void {
  const t = v.time;
  for (const g of world.gears) {
    const st = sol.states.get(g.id)!;
    const a = anim.angle(g.id) + (v.wiggle?.(g) ?? 0);
    const outline = st.jammed ? PAL.danger : undefined;
    if (g.axle === MOTOR_AXLE) {
      drawHamsterWheel(ctx, g, a, t, st.jammed || !!v.strain, outline);
      continue;
    }
    const shaking = st.jammed || (v.strain && st.powered);
    const shake = shaking ? { x: Math.sin(t * 47 + g.id) * 0.06, y: Math.cos(t * 53 + g.id) * 0.06 } : { x: 0, y: 0 };
    drawGear(ctx, g.x + shake.x, g.y + shake.y, g.size, a, gearColor(g), { outline });
    v.overlay?.(g, a);
  }
  for (const c of world.chains) {
    const a = world.gear(c.a)!;
    const b = world.gear(c.b)!;
    drawChain(ctx, a, a.size, b, b.size, anim.angle(a.id) * a.size);
  }
  for (const g of world.gears) {
    const st = sol.states.get(g.id)!;
    if (!st.powered || st.jammed || st.omega === 0 || v.strain) continue;
    const speed = Math.abs(st.omega) / MOTOR_SPEED;
    drawSpinArrow(ctx, g.x, g.y, g.size + 0.7, st.omega > 0 ? 1 : -1, Math.min(0.9, 0.5 + speed * 0.15));
  }
}

export function drawWheelStand(ctx: Ctx, x: number, y: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.4;
  for (const [dy, col] of [
    [SHADOW_DY, PAL.shadow],
    [0, PAL.woodDark],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x - 1.75, GROUND_Y + dy);
    ctx.lineTo(x, y + dy);
    ctx.lineTo(x + 1.75, GROUND_Y + dy);
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  ctx.restore();
}
