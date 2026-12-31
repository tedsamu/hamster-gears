import { KEY_SIZE, type Pt, type TrayKey } from '../engine/types';
import type { WorldIcon } from '../levels';
import { drawGear } from './gears';
import { circ, GEAR_COLORS, PAL, rrect, SHADOW_DY, TAU, withShadow, type Ctx } from './paint';

export type IconName = 'home' | 'restart' | 'hint' | 'next' | 'sound' | 'mute' | 'lock';

const ICONS: Record<IconName, { d: string; fill?: boolean }> = {
  home: { d: 'M-13,2 L0,-11 L13,2 M-9,-1 V12 H9 V-1' },
  restart: { d: 'M11,-4 A12,12 0 1 0 12,4 M12,-12 V-3 H3' },
  hint: { d: 'M-7,6 A11,11 0 1 1 7,6 V9 H-7 Z M-5,14 H5' },
  next: { d: 'M-7,-12 L12,0 L-7,12 Z', fill: true },
  sound: { d: 'M-14,-5 H-7 L2,-12 V12 L-7,5 H-14 Z M7,-6 Q11,0 7,6 M11,-10 Q18,0 11,10' },
  mute: { d: 'M-14,-5 H-7 L2,-12 V12 L-7,5 H-14 Z M7,-5 L15,5 M15,-5 L7,5' },
  lock: { d: 'M-9,-2 H9 V12 H-9 Z M-5,-2 V-7 A5,5 0 0 1 5,-7 V-2' },
};

export interface Button {
  x: number;
  y: number;
  r: number;
  icon: IconName;
  fill: string;
  action: () => void;
}

export const hit = (b: { x: number; y: number; r: number }, p: Pt): boolean => Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 0.25;

export function drawIcon(ctx: Ctx, icon: IconName, x: number, y: number, size: number, color: string): void {
  const ic = ICONS[icon];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 32, size / 32);
  const path = new Path2D(ic.d);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = color;
  if (ic.fill) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
  ctx.stroke(path);
  ctx.restore();
}

export function drawButton(ctx: Ctx, b: Button, t = 0, pulse = false): void {
  const s = pulse ? 1 + Math.sin(t * 4) * 0.05 : 1;
  withShadow(ctx, (p) => circ(ctx, p, b.x, b.y, b.r * s, b.fill));
  const iconColor = b.fill === PAL.gold || b.fill === PAL.mint ? PAL.ink : PAL.cream;
  drawIcon(ctx, b.icon, b.x, b.y, b.r * s, iconColor);
}

export interface Slot {
  key: TrayKey;
  x: number;
  y: number;
}

export const DOCK_Y = 18.45;
export const SLOT_R = 1;
const SLOT_GAP = 2.5;

export function layoutSlots(keys: TrayKey[]): Slot[] {
  return keys.map((key, i) => ({ key, x: 16 + (i - (keys.length - 1) / 2) * SLOT_GAP, y: DOCK_Y }));
}

const ICON_R: Record<'s' | 'm' | 'l', number> = { s: 0.48, m: 0.68, l: 0.86 };

export function drawTrayItem(ctx: Ctx, key: TrayKey, x: number, y: number, angle: number, alpha = 1): void {
  if (key === 'chain') {
    drawChainIcon(ctx, x, y, angle, alpha);
    return;
  }
  const size = KEY_SIZE[key];
  const k = ICON_R[key] / (size + 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  drawGear(ctx, 0, 0, size, angle, GEAR_COLORS[size], { alpha, shadow: false });
  ctx.restore();
}

function drawChainIcon(ctx: Ctx, x: number, y: number, t: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(-0.42, 0, 0.32, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.arc(0.42, 0, 0.32, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.lineWidth = 0.18;
  ctx.strokeStyle = '#1A163C';
  ctx.stroke();
  ctx.setLineDash([0.13, 0.08]);
  ctx.lineDashOffset = -t;
  ctx.lineWidth = 0.1;
  ctx.strokeStyle = '#C9C2E8';
  ctx.stroke();
  ctx.restore();
}

export function drawDock(ctx: Ctx, slots: Slot[], counts: Record<TrayKey, number>, t: number, wiggle: (k: TrayKey) => number): void {
  if (!slots.length) return;
  const w = (slots.length - 1) * SLOT_GAP + 2.6;
  const x = 16 - w / 2;
  rrect(ctx, x, DOCK_Y - 1.1 + SHADOW_DY, w, 2.2, 1.1);
  ctx.fillStyle = PAL.shadow;
  ctx.fill();
  rrect(ctx, x, DOCK_Y - 1.1, w, 2.2, 1.1);
  ctx.fillStyle = PAL.hud;
  ctx.fill();
  for (const s of slots) {
    const n = counts[s.key];
    const sx = s.x + wiggle(s.key);
    drawTrayItem(ctx, s.key, sx, s.y, t * 0.3, n > 0 ? 1 : 0.3);
    const bx = sx + 0.68;
    const by = s.y - 0.62;
    circ(ctx, (c) => c, bx, by, 0.32, n > 0 ? PAL.badge : PAL.badgeOff);
    ctx.save();
    ctx.translate(bx, by + 0.02);
    ctx.scale(0.42 / 100, 0.42 / 100);
    ctx.font = '800 100px Nunito, Lato, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(String(n), 0, 6);
    ctx.restore();
  }
}

/** Flat five-point star. */
export function drawStar(ctx: Ctx, x: number, y: number, R: number, rot = 0, fill = PAL.gold): void {
  const path = (r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + (i * TAU) / 10;
      const rr = i % 2 ? r * 0.48 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.translate(0, SHADOW_DY * 2);
  path(R);
  ctx.fillStyle = PAL.shadow;
  ctx.lineWidth = R * 0.18;
  ctx.strokeStyle = PAL.shadow;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.lineJoin = 'round';
  path(R);
  ctx.fillStyle = fill;
  ctx.lineWidth = R * 0.18;
  ctx.strokeStyle = fill;
  ctx.fill();
  ctx.stroke();
  path(R * 0.55);
  ctx.fillStyle = '#FFD978';
  ctx.fill();
  ctx.restore();
}

/** Small "level n" dots at the top. */
export function drawProgress(ctx: Ctx, n: number, current: number, done: (i: number) => boolean): void {
  const w = n * 0.62 + 0.7;
  rrect(ctx, 16 - w / 2, 0.98, w, 0.9, 0.45);
  ctx.fillStyle = PAL.hud;
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const x = 16 - ((n - 1) * 0.62) / 2 + i * 0.62;
    circ(ctx, (c) => c, x, 1.43, i === current ? 0.2 : 0.16, i === current ? PAL.mint : done(i) ? PAL.cream : '#4A447D');
  }
}

/** Small picture of each world's new idea, used on the menu and in the HUD. */
export function drawWorldIcon(ctx: Ctx, icon: WorldIcon, x: number, y: number, size: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const gear = (gx: number, gy: number, s: 1 | 2 | 3, k: number, a: number) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(k, k);
    drawGear(ctx, 0, 0, s, a, GEAR_COLORS[s], { shadow: false });
    ctx.restore();
  };
  if (icon === 'gears') {
    gear(-0.28, 0.08, 2, 0.17, t);
    gear(0.36, -0.2, 1, 0.17, -t * 2 + 0.2);
  } else if (icon === 'chain') {
    gear(-0.42, 0.12, 2, 0.13, t);
    gear(0.45, -0.1, 1, 0.13, t * 2);
    ctx.beginPath();
    ctx.arc(-0.42, 0.12, 0.3, Math.PI / 2 + 0.1, (3 * Math.PI) / 2 - 0.2);
    ctx.arc(0.45, -0.1, 0.16, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.lineWidth = 0.07;
    ctx.strokeStyle = '#C9C2E8';
    ctx.setLineDash([0.06, 0.04]);
    ctx.lineDashOffset = -t * 0.3;
    ctx.stroke();
  } else if (icon === 'speed') {
    gear(-0.25, 0.05, 3, 0.13, t);
    gear(0.36, 0.05, 1, 0.13, -t * 3);
    ctx.strokeStyle = PAL.warm;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (const dy of [-0.12, 0.05, 0.22]) {
      ctx.moveTo(0.6, dy);
      ctx.lineTo(0.78, dy);
    }
    ctx.stroke();
  } else if (icon === 'rack') {
    const off = (t * 0.1) % 0.2;
    ctx.fillStyle = '#B48A5A';
    ctx.fillRect(-0.6, 0.22, 1.2, 0.14);
    ctx.beginPath();
    for (let x = -0.6 + off; x < 0.58; x += 0.2) {
      ctx.moveTo(x, 0.22);
      ctx.lineTo(x + 0.04, 0.16);
      ctx.lineTo(x + 0.1, 0.16);
      ctx.lineTo(x + 0.14, 0.22);
    }
    ctx.fill();
    gear(0, -0.12, 1, 0.24, -t * 1.6);
  } else {
    ctx.save();
    ctx.rotate(t);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const r = 0.22 + 0.2 * (i / 40);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#B9A8F5';
    ctx.fill();
    ctx.restore();
    circ(ctx, (c) => c, 0, 0, 0.06, PAL.metalDark);
    rrect(ctx, -0.28, -0.66, 0.56, 0.2, 0.06);
    ctx.fillStyle = PAL.wood;
    ctx.fill();
  }
  ctx.restore();
}
