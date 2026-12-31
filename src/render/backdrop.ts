import { GROUND_Y, VIEW_H, VIEW_W, type Decor, type Rect } from '../engine/types';
import { circ, glow, NORMAL, PAL, rrect, seeded, SHADOW_DY, TAU, withShadow, type Ctx, type Paint } from './paint';

const rnd = seeded(7);
const STARS = Array.from({ length: 80 }, () => ({ x: rnd() * VIEW_W, y: rnd() * 10, r: rnd() < 0.2 ? 0.06 : 0.035, a: 0.3 + rnd() * 0.5, tw: rnd() * 6 }));
const FLIES = Array.from({ length: 9 }, () => ({ x: rnd() * VIEW_W, y: 3 + rnd() * 12, sp: 0.3 + rnd() * 0.5, ph: rnd() * 6 }));

export interface BackdropOpts {
  moonX?: number;
  /** Warm lamp glow centres (e.g. behind the hamster wheel). */
  warm?: { x: number; y: number; r: number }[];
}

export function drawSky(ctx: Ctx, t: number, o: BackdropOpts = {}): void {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PAL.skyTop);
  g.addColorStop(0.55, PAL.skyMid);
  g.addColorStop(0.82, PAL.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of STARS) {
    ctx.globalAlpha = s.a * (0.75 + 0.25 * Math.sin(t * 1.5 + s.tw));
    circ(ctx, NORMAL, s.x, s.y, s.r, '#fff');
  }
  ctx.globalAlpha = 1;
  const mx = o.moonX ?? 10.8;
  glow(ctx, mx, 3.5, 3.2, 'rgba(255,241,201,0.5)', 0.5);
  circ(ctx, NORMAL, mx, 3.5, 1.3, PAL.moon);
  circ(ctx, NORMAL, mx + 0.55, 3.15, 1.15, '#221D4C');
  // Rolling hills and ground.
  ctx.fillStyle = PAL.hillFar;
  ctx.fill(new Path2D('M0,13 C5,11 10.5,11.75 15,13 S24,11 32,12.5 V20 H0Z'));
  ctx.fillStyle = PAL.hillNear;
  ctx.fill(new Path2D('M0,14.5 C6,13.5 11.75,14.75 17,14.25 S26,13.5 32,14.4 V20 H0Z'));
  ctx.fillStyle = PAL.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PAL.groundLine;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 0.1);
}

/** Lighting drawn over the scene: warm lamp glows, fireflies and a soft vignette. */
export function drawAtmosphere(ctx: Ctx, t: number, o: BackdropOpts = {}): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const w of o.warm ?? []) glow(ctx, w.x, w.y, w.r, 'rgba(255,184,107,0.5)', 0.45);
  ctx.restore();
  for (const f of FLIES) {
    const x = (f.x + Math.sin(t * f.sp + f.ph) * 1.2 + VIEW_W) % VIEW_W;
    const y = f.y + Math.cos(t * f.sp * 1.3 + f.ph) * 0.6;
    const a = 0.55 + 0.45 * Math.sin(t * 2 + f.ph);
    glow(ctx, x, y, 0.45, 'rgba(255,226,122,0.9)', a * 0.7);
    ctx.globalAlpha = a;
    circ(ctx, NORMAL, x, y, 0.07, '#FFF6C8');
    ctx.globalAlpha = 1;
  }
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.55, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
  v.addColorStop(0, 'rgba(5,3,26,0)');
  v.addColorStop(1, 'rgba(5,3,26,0.5)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Pegboard where the player builds. */
export function drawPanel(ctx: Ctx, r: Rect): void {
  const pad = 0.35;
  ctx.save();
  rrect(ctx, r.x - pad, r.y - pad + SHADOW_DY, r.w + pad * 2, r.h + pad * 2, 0.75);
  ctx.fillStyle = PAL.shadow;
  ctx.fill();
  rrect(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 0.75);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = PAL.panelLine;
  ctx.stroke();
  ctx.fillStyle = PAL.peg;
  ctx.globalAlpha = 0.6;
  for (let x = r.x + 0.5; x < r.x + r.w; x += 1.1) {
    for (let y = r.y + 0.5; y < r.y + r.h; y += 1.1) {
      ctx.beginPath();
      ctx.arc(x, y, 0.08, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Flat round canopy: dark back circles, lighter front circles. */
export function drawCanopy(ctx: Ctx, back: [number, number, number][], front: [number, number, number][]): void {
  withShadow(ctx, (p) => {
    for (const [x, y, r] of back) circ(ctx, p, x, y, r, PAL.canopy);
  });
  for (const [x, y, r] of front) circ(ctx, NORMAL, x, y, r, PAL.canopyLight);
}

export function drawTrunk(ctx: Ctx, x: number, top: number, w = 1.5): void {
  withShadow(ctx, (p) => {
    ctx.fillStyle = p(PAL.trunk);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 0.15, GROUND_Y);
    ctx.lineTo(x - w / 2 + 0.1, top);
    ctx.lineTo(x + w / 2 - 0.1, top);
    ctx.lineTo(x + w / 2 + 0.15, GROUND_Y);
    ctx.fill();
  });
}

export function drawPlank(ctx: Ctx, x: number, y: number, w: number): void {
  withShadow(ctx, (p) => {
    rrect(ctx, x, y, w, 0.42, 0.21);
    ctx.fillStyle = p(PAL.wood);
    ctx.fill();
  });
}

export function drawPost(ctx: Ctx, x: number, top: number, bottom = GROUND_Y, w = 0.35): void {
  withShadow(ctx, (p) => {
    rrect(ctx, x - w / 2, top, w, bottom - top, w / 2);
    ctx.fillStyle = p(PAL.woodDark);
    ctx.fill();
  });
}

/** String of fairy lights hanging between two points. */
export function drawFairyLights(ctx: Ctx, x0: number, x1: number, y: number, sag: number, t: number): void {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y);
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = '#1A163C';
  ctx.stroke();
  const n = Math.max(3, Math.round((x1 - x0) / 1.3));
  const cols = ['#FFC56B', '#FF8FB1', '#8FE3FF'];
  const lights = ['#FFE3B0', '#FFD0E0', '#D4F6FF'];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const x = x0 + (x1 - x0) * k;
    const yy = y + sag * 4 * k * (1 - k);
    const a = 0.7 + 0.3 * Math.sin(t * 2 + i);
    glow(ctx, x, yy, 0.5, cols[i % 3], a * 0.75);
    circ(ctx, NORMAL, x, yy, 0.12, lights[i % 3]);
  }
}

/** Little treehouse hut with a glowing window. */
export function drawHut(ctx: Ctx, x: number, y: number, t: number): void {
  withShadow(ctx, (p: Paint) => {
    ctx.fillStyle = p(PAL.woodDark);
    ctx.beginPath();
    ctx.moveTo(x - 1.35, y);
    ctx.lineTo(x - 1.35, y - 2);
    ctx.lineTo(x, y - 3);
    ctx.lineTo(x + 1.35, y - 2);
    ctx.lineTo(x + 1.35, y);
    ctx.fill();
  });
  const a = 0.85 + Math.sin(t * 1.3) * 0.1;
  glow(ctx, x, y - 1.5, 1.6, 'rgba(255,197,107,0.9)', a * 0.6);
  rrect(ctx, x - 0.42, y - 1.92, 0.84, 0.84, 0.2);
  ctx.fillStyle = '#FFD27A';
  ctx.fill();
}

/** Pond with gentle ripples and a moon reflection. */
export function drawPond(ctx: Ctx, x0: number, x1: number, y: number, t: number): void {
  const depth = GROUND_Y - y + 0.9;
  ctx.beginPath();
  ctx.roundRect(x0, y, x1 - x0, depth, [0.9, 0.9, 0.5, 0.5]);
  ctx.fillStyle = PAL.water;
  ctx.fill();
  ctx.fillStyle = PAL.waterLight;
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 3; i++) {
    const w = 1.2 + i * 0.4;
    const x = x0 + ((x1 - x0) * (0.25 + i * 0.25)) + Math.sin(t * 0.8 + i * 2) * 0.4;
    rrect(ctx, x - w / 2, y + 0.25 + i * 0.22, w, 0.08, 0.04);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawReeds(ctx: Ctx, x: number, y: number, t: number): void {
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.1;
  ctx.strokeStyle = '#3E6B5E';
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(t * 1.2 + i) * 0.12;
    ctx.beginPath();
    ctx.moveTo(x + i * 0.22, y);
    ctx.quadraticCurveTo(x + i * 0.22 + sway, y - 0.7, x + i * 0.22 + sway * 2, y - 1.2 - (i % 2) * 0.35);
    ctx.stroke();
  }
}

/** Dashed outline showing where something needs to go, with bobbing chevrons. */
export function drawTarget(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, chevrons?: { x: number; y: number; dir: 'up' | 'left' | 'right' }): void {
  const pulse = 0.65 + Math.sin(t * 3) * 0.25;
  glow(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 0.9, 'rgba(124,245,200,0.35)', pulse * 0.6);
  ctx.save();
  ctx.setLineDash([0.25, 0.22]);
  ctx.lineDashOffset = -t * 0.5;
  rrect(ctx, x, y, w, h, 0.35);
  ctx.lineWidth = 0.1;
  ctx.strokeStyle = PAL.mint;
  ctx.globalAlpha = pulse + 0.1;
  ctx.stroke();
  ctx.restore();
  if (!chevrons) return;
  ctx.save();
  ctx.strokeStyle = PAL.mint;
  ctx.lineWidth = 0.13;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    const off = ((t * 0.8 + i * 0.5) % 1) * 0.4;
    ctx.globalAlpha = 0.9 - i * 0.35;
    ctx.beginPath();
    if (chevrons.dir === 'up') {
      const cy = chevrons.y - i * 0.4 - off;
      ctx.moveTo(chevrons.x - 0.3, cy + 0.3);
      ctx.lineTo(chevrons.x, cy);
      ctx.lineTo(chevrons.x + 0.3, cy + 0.3);
    } else {
      const s = chevrons.dir === 'left' ? -1 : 1;
      const cx = chevrons.x + s * (i * 0.4 + off);
      ctx.moveTo(cx - s * 0.3, chevrons.y - 0.3);
      ctx.lineTo(cx, chevrons.y);
      ctx.lineTo(cx - s * 0.3, chevrons.y + 0.3);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Flat-topped rocky ledge. */
export function drawCliff(ctx: Ctx, x0: number, x1: number, y: number): void {
  withShadow(ctx, (p) => {
    ctx.beginPath();
    ctx.roundRect(x0, y, x1 - x0, GROUND_Y - y + 0.5, [0.5, 0, 0, 0]);
    ctx.fillStyle = p('#2A2556');
    ctx.fill();
  });
  ctx.fillStyle = PAL.groundLine;
  ctx.beginPath();
  ctx.roundRect(x0, y, x1 - x0, 0.14, [0.07, 0, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#332D63';
  for (const [dx, dy, r] of [
    [0.25, 0.3, 0.35],
    [0.55, 0.55, 0.25],
    [0.4, 0.8, 0.3],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x0 + (x1 - x0) * dx, y + (GROUND_Y - y) * dy, r * 1.6, r, 0, 0, TAU);
    ctx.fill();
  }
}

/** Grassy mound rising out of the pond. */
export function drawIsland(ctx: Ctx, x0: number, x1: number, y: number): void {
  const path = new Path2D(`M${x0},${GROUND_Y + 0.6} C${x0 + 0.4},${y} ${x0 + 1.3},${y} ${(x0 + x1) / 2},${y} S${x1 - 0.4},${y} ${x1 + 0.3},${GROUND_Y + 0.6}Z`);
  withShadow(ctx, (p) => {
    ctx.fillStyle = p(PAL.ground);
    ctx.fill(path);
  });
  ctx.lineWidth = 0.1;
  ctx.strokeStyle = PAL.groundLine;
  ctx.stroke(path);
}

/** Lantern on a short post, standing on `y`. */
export function drawLantern(ctx: Ctx, x: number, y: number, t: number): void {
  drawPost(ctx, x, y - 2.2, y, 0.16);
  const a = 0.8 + Math.sin(t * 2.3 + x) * 0.15;
  glow(ctx, x, y - 2.5, 1.4, 'rgba(255,197,107,0.9)', a * 0.6);
  withShadow(ctx, (p) => {
    rrect(ctx, x - 0.28, y - 2.85, 0.56, 0.7, 0.15);
    ctx.fillStyle = p('#FFD27A');
    ctx.fill();
  }, 0.08);
  rrect(ctx, x - 0.34, y - 2.95, 0.68, 0.16, 0.08);
  ctx.fillStyle = PAL.woodDark;
  ctx.fill();
}

/** Pile of boulders blocking part of the pegboard. */
export function drawRock(ctx: Ctx, r: { x: number; y: number; w: number; h: number }): void {
  const cx = r.x + r.w / 2;
  const stones: [number, number, number, number, string][] = [
    [cx, r.y + r.h * 0.72, r.w * 0.5, r.h * 0.28, '#4A447D'],
    [cx - r.w * 0.12, r.y + r.h * 0.42, r.w * 0.4, r.h * 0.2, '#544D8C'],
    [cx + r.w * 0.12, r.y + r.h * 0.17, r.w * 0.3, r.h * 0.16, '#5D5598'],
  ];
  for (const [x, y, rx, ry, col] of stones) {
    withShadow(ctx, (p) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      ctx.fillStyle = p(col);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.4, ry * 0.25, -0.3, 0, TAU);
    ctx.fill();
  }
}

export function drawDecor(ctx: Ctx, d: Decor, t: number): void {
  switch (d.k) {
    case 'tree':
      drawTrunk(ctx, d.x, d.top, d.w ?? 1.5);
      drawCanopy(ctx, d.back, d.front ?? []);
      break;
    case 'plank':
      drawPlank(ctx, d.x, d.y, d.w);
      if (d.lights) drawFairyLights(ctx, d.x + 0.2, d.x + d.w - 0.2, d.y + 0.55, 0.4, t);
      break;
    case 'hut':
      drawHut(ctx, d.x, d.y, t);
      break;
    case 'pond':
      drawPond(ctx, d.x0, d.x1, d.y, t);
      break;
    case 'reeds':
      drawReeds(ctx, d.x, d.y, t);
      break;
    case 'island':
      drawIsland(ctx, d.x0, d.x1, d.y);
      break;
    case 'cliff':
      drawCliff(ctx, d.x0, d.x1, d.y);
      break;
    case 'post':
      drawPost(ctx, d.x, d.top, d.bottom ?? GROUND_Y, d.w ?? 0.35);
      break;
    case 'lights':
      drawFairyLights(ctx, d.x0, d.x1, d.y, d.sag ?? 0.4, t);
      break;
    case 'lantern':
      drawLantern(ctx, d.x, d.y, t);
      break;
  }
}
