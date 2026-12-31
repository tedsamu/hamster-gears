import { VIEW_W, type Pt } from '../engine/types';
import { drawSeed, NORMAL, PAL, TAU, type Ctx } from '../render/paint';

export interface Scene {
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  down(p: Pt): void;
  move(p: Pt): void;
  up(p: Pt): void;
}

export interface App {
  goMenu(): void;
  goLevel(index: number): void;
}

export type ParticleShape = 'rect' | 'dot' | 'seed' | 'drop';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  shape: ParticleShape;
  size: number;
  rot: number;
  vr: number;
  gravity: number;
}

const CONFETTI = [PAL.mint, PAL.gold, '#FF8FB1', '#9D8CF2', '#36B8A9', PAL.cream, '#8FE3FF'];

export function confetti(out: Particle[], n: number): void {
  for (let i = 0; i < n; i++) {
    out.push({
      x: Math.random() * VIEW_W,
      y: -1 - Math.random() * 4,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 3,
      life: 0,
      max: 4 + Math.random() * 2,
      color: CONFETTI[i % CONFETTI.length],
      shape: 'rect',
      size: 0.25 + Math.random() * 0.25,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 10,
      gravity: 4,
    });
  }
}

export function burst(out: Particle[], x: number, y: number, n: number, shape: ParticleShape, color: string, speed = 4): void {
  for (let i = 0; i < n; i++) {
    const a = shape === 'drop' ? -Math.PI / 2 + (Math.random() - 0.5) * 1.6 : Math.random() * TAU;
    const s = speed * (0.5 + Math.random() * 0.6);
    out.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (shape === 'dot' ? 1 : 0),
      life: 0,
      max: 0.6 + Math.random() * 0.5,
      color,
      shape,
      size: shape === 'seed' ? 1 : 0.1 + Math.random() * 0.08,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 12,
      gravity: shape === 'dot' ? 3 : 14,
    });
  }
}

export function updateParticles(ps: Particle[], dt: number): Particle[] {
  for (const p of ps) {
    p.life += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  return ps.filter((p) => p.life < p.max);
}

export function drawParticles(ctx: Ctx, ps: Particle[]): void {
  for (const p of ps) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (p.max - p.life) * 2);
    if (p.shape === 'seed') drawSeed(ctx, NORMAL, p.x, p.y, p.rot, p.size);
    else if (p.shape === 'rect') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.restore();
  }
}
