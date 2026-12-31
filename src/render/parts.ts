import {
  BASKET_H,
  elevatorGeom,
  ROLLER_R,
  SPOOL_R,
  type BridgeSim,
  type ConveyorSim,
  type CrackerSim,
  type ElevatorSim,
  type FlingerSim,
  type LiftSim,
  type Part,
} from '../engine/parts';
import { GROUND_Y, type Bowl } from '../engine/types';
import type { Gear } from '../engine/world';
import { drawPost, drawTarget } from './backdrop';
import { circ, drawSeed, NORMAL, PAL, rrect, SILHOUETTE, TAU, withShadow, type Ctx, type Paint } from './paint';

export interface PartArt {
  /** Behind the pegboard. */
  back(ctx: Ctx, t: number): void;
  /** On top of the pegboard, behind the gears. */
  mid(ctx: Ctx, t: number): void;
  /** Drawn on a machine axle gear. */
  overlay(ctx: Ctx, g: Gear, angle: number): void;
  /** In front of the gears. */
  front(ctx: Ctx, t: number): void;
}

const noop = () => {};

// ------------------------------------------------------------------ shared props

export function drawBowl(ctx: Ctx, b: Bowl, fill: number): void {
  const { x, y, w } = b;
  const h = w * 0.28;
  for (let i = 0; i < Math.min(fill * 3, 14); i++) {
    const k = i / 14;
    drawSeed(ctx, NORMAL, x - w * 0.36 + ((i * 0.37) % 1) * w * 0.72, y - 0.05 - k * 0.35, ((i * 1.7) % 3) - 1.5, 0.9);
  }
  withShadow(ctx, (p) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.quadraticCurveTo(x + w / 2 - 0.1, y + h, x + w * 0.3, y + h);
    ctx.lineTo(x - w * 0.3, y + h);
    ctx.quadraticCurveTo(x - w / 2 + 0.1, y + h, x - w / 2, y);
    ctx.fillStyle = p(PAL.basket);
    ctx.fill();
  });
  rrect(ctx, x - w / 2 - 0.05, y - 0.06, w + 0.1, 0.16, 0.08);
  ctx.fillStyle = '#F2B57A';
  ctx.fill();
}

function bowlTarget(ctx: Ctx, b: Bowl, t: number): void {
  drawTarget(ctx, b.x - b.w / 2 - 0.3, b.y - 2.2, b.w + 0.6, 2.9, t);
}

function drawPumpkin(ctx: Ctx, p: Paint, x: number, y: number): void {
  for (const [dx, rx] of [
    [-0.45, 0.55],
    [0.45, 0.55],
    [0, 0.6],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y, rx, 0.75, 0, 0, TAU);
    ctx.fillStyle = p(dx === 0 ? '#F49A4A' : '#E07F33');
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x, y - 0.7);
  ctx.quadraticCurveTo(x + 0.1, y - 1.05, x + 0.35, y - 1.1);
  ctx.lineWidth = 0.14;
  ctx.lineCap = 'round';
  ctx.strokeStyle = p('#5FBF7A');
  ctx.stroke();
}

function drawBasket(ctx: Ctx, x: number, bottom: number, heavy: boolean): void {
  const top = bottom - BASKET_H;
  withShadow(ctx, (p) => {
    ctx.beginPath();
    ctx.moveTo(x - 0.8, top + 0.1);
    ctx.quadraticCurveTo(x, top - 1.1, x + 0.8, top + 0.1);
    ctx.lineWidth = 0.14;
    ctx.strokeStyle = p(PAL.basketDark);
    ctx.stroke();
    if (heavy) drawPumpkin(ctx, p, x, top - 0.25);
    else
      for (const [dx, dy, r] of [
        [-0.6, 0, -0.4],
        [-0.25, -0.15, 0.3],
        [0.15, -0.05, -0.8],
        [0.5, -0.12, 0.5],
        [-0.05, -0.32, 0.1],
      ])
        drawSeed(ctx, p, x + dx, top + dy, r);
    ctx.beginPath();
    ctx.moveTo(x - 1.2, top);
    ctx.lineTo(x + 1.2, top);
    ctx.lineTo(x + 1.0, bottom - 0.15);
    ctx.quadraticCurveTo(x, bottom + 0.1, x - 1.0, bottom - 0.15);
    ctx.closePath();
    ctx.fillStyle = p(PAL.basket);
    ctx.fill();
  });
  ctx.strokeStyle = PAL.basketDark;
  ctx.lineWidth = 0.08;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(x - 1.12, top + BASKET_H * 0.35);
  ctx.lineTo(x + 1.12, top + BASKET_H * 0.35);
  ctx.moveTo(x - 1.05, top + BASKET_H * 0.68);
  ctx.lineTo(x + 1.05, top + BASKET_H * 0.68);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawSack(ctx: Ctx, x: number, bottom: number): void {
  withShadow(ctx, (p) => {
    ctx.fillStyle = p('#D9B98C');
    ctx.beginPath();
    ctx.moveTo(x - 0.8, bottom);
    ctx.quadraticCurveTo(x - 1.0, bottom - 1.0, x - 0.35, bottom - 1.3);
    ctx.lineTo(x + 0.35, bottom - 1.3);
    ctx.quadraticCurveTo(x + 1.0, bottom - 1.0, x + 0.8, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, bottom - 1.38, 0.42, 0.14, 0, 0, TAU);
    ctx.fillStyle = p('#BF9A6A');
    ctx.fill();
  });
  for (const [dx, dy, r] of [
    [-0.3, -1.5, -0.5],
    [0.05, -1.62, 0.2],
    [0.35, -1.5, 0.7],
  ])
    drawSeed(ctx, NORMAL, x + dx, bottom + dy, r, 0.9);
  drawSeed(ctx, NORMAL, x, bottom - 0.55, 0, 1.4);
}

function drawSeedBall(ctx: Ctx, p: Paint, x: number, y: number, rot: number): void {
  circ(ctx, p, x, y, 0.45, '#B9875A');
  if (p === SILHOUETTE) return;
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * TAU) / 3;
    drawSeed(ctx, p, x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, a, 0.8);
  }
}

/** Rack teeth along a line. `along` is the axis (x or y), `offset` moves the teeth with the bar. */
function drawTeeth(ctx: Ctx, pitch: number, from: number, to: number, offset: number, normal: 1 | -1, vertical: boolean, color: string): void {
  const P = Math.PI / 4;
  const start = from + (((offset % P) + P) % P) - P;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let s = start; s < to; s += P) {
    if (s + P * 0.5 < from) continue;
    const a = s;
    const pts: [number, number][] = [
      [a, 0],
      [a + P * 0.18, 0.22],
      [a + P * 0.48, 0.22],
      [a + P * 0.66, 0],
    ];
    pts.forEach(([u, v], i) => {
      const along = Math.min(to, Math.max(from, u));
      const across = pitch - normal * (v - 0.02);
      const [px, py] = vertical ? [across, along] : [along, across];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
  }
  ctx.fill();
}

// ------------------------------------------------------------------ elevator

function elevatorArt(sim: ElevatorSim): PartArt {
  const d = sim.def;
  const { pulley, basketX, ropeX } = elevatorGeom(d);
  return {
    back: noop,
    mid(ctx) {
      drawPost(ctx, pulley.x, pulley.y, GROUND_Y);
      withShadow(ctx, (p) => {
        rrect(ctx, pulley.x - 1, GROUND_Y - 0.35, 2, 0.4, 0.2);
        ctx.fillStyle = p(PAL.woodDark);
        ctx.fill();
      });
    },
    overlay(ctx, g, angle) {
      if (g.axle !== d.axle) return;
      withShadow(ctx, (p) => circ(ctx, p, g.x, g.y, SPOOL_R, '#5B4FA0'));
      ctx.save();
      ctx.beginPath();
      ctx.arc(g.x, g.y, SPOOL_R - 0.08, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = PAL.rope;
      ctx.lineWidth = 0.1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(g.x - 1, g.y + i * 0.26);
        ctx.quadraticCurveTo(g.x, g.y + i * 0.26 + 0.12, g.x + 1, g.y + i * 0.26);
        ctx.stroke();
      }
      ctx.restore();
      circ(ctx, NORMAL, g.x, g.y, 0.3, PAL.gold);
      circ(ctx, NORMAL, g.x + Math.cos(angle) * 0.62, g.y + Math.sin(angle) * 0.62, 0.1, PAL.cream);
    },
    front(ctx, t) {
      const by = sim.y;
      if (!sim.won) drawTarget(ctx, basketX - 1.25, d.topY - BASKET_H - 0.05, 2.5, BASKET_H + 0.1, t, by - d.topY > 2.6 ? { x: basketX, y: by - BASKET_H - 0.9, dir: 'up' } : undefined);
      ctx.beginPath();
      ctx.moveTo(ropeX, d.drum.y);
      ctx.lineTo(ropeX, pulley.y);
      if (d.side > 0) ctx.arc(pulley.x, pulley.y, pulley.r, Math.PI, 0);
      else ctx.arc(pulley.x, pulley.y, pulley.r, 0, Math.PI, true);
      ctx.lineTo(basketX, by - BASKET_H - 0.55);
      ctx.lineWidth = 0.09;
      ctx.strokeStyle = PAL.rope;
      ctx.stroke();
      withShadow(ctx, (p) => circ(ctx, p, pulley.x, pulley.y, pulley.r - 0.05, PAL.metal));
      const spin = (-by / pulley.r) * d.side;
      ctx.strokeStyle = PAL.metalDark;
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = spin + (i * TAU) / 3;
        ctx.moveTo(pulley.x, pulley.y);
        ctx.lineTo(pulley.x + Math.cos(a) * (pulley.r - 0.3), pulley.y + Math.sin(a) * (pulley.r - 0.3));
      }
      ctx.stroke();
      circ(ctx, NORMAL, pulley.x, pulley.y, 0.25, PAL.metalDark);
      const strainShake = d.heavy !== undefined && sim.mood === 'oh' ? Math.sin(t * 40) * 0.04 : 0;
      drawBasket(ctx, basketX + strainShake, by, d.heavy !== undefined);
    },
  };
}

// ------------------------------------------------------------------ conveyor

function conveyorArt(sim: ConveyorSim): PartArt {
  const c = sim.def;
  const top = c.left.y - ROLLER_R;
  return {
    back(ctx) {
      drawPost(ctx, c.left.x, c.left.y, GROUND_Y);
      drawPost(ctx, c.right.x, c.right.y, GROUND_Y + 0.6);
      const hx = c.hopper.x;
      const hb = c.hopper.y - 0.3;
      ctx.strokeStyle = PAL.rope;
      ctx.lineWidth = 0.06;
      ctx.beginPath();
      ctx.moveTo(hx - 0.9, 0);
      ctx.lineTo(hx - 0.9, hb - 1.7);
      ctx.moveTo(hx + 0.9, 0);
      ctx.lineTo(hx + 0.9, hb - 1.7);
      ctx.stroke();
      for (const [dx, r] of [
        [-0.75, 0.4],
        [-0.25, -0.5],
        [0.25, 0.7],
        [0.75, -0.2],
      ])
        drawSeed(ctx, NORMAL, hx + dx, hb - 1.8, r, 1.5);
      withShadow(ctx, (p) => {
        ctx.beginPath();
        ctx.moveTo(hx - 1.25, hb - 1.7);
        ctx.lineTo(hx + 1.25, hb - 1.7);
        ctx.lineTo(hx + 0.38, hb);
        ctx.lineTo(hx - 0.38, hb);
        ctx.closePath();
        ctx.fillStyle = p(PAL.wood);
        ctx.fill();
      });
    },
    mid: noop,
    overlay: noop,
    front(ctx, t) {
      if (!sim.won) bowlTarget(ctx, c.bowl, t);
      const r = ROLLER_R;
      const belt = new Path2D();
      belt.moveTo(c.left.x, top);
      belt.lineTo(c.right.x, top);
      belt.arc(c.right.x, c.right.y, r, -Math.PI / 2, Math.PI / 2);
      belt.lineTo(c.left.x, c.left.y + r);
      belt.arc(c.left.x, c.left.y, r, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.save();
      ctx.translate(0, 0.15);
      ctx.lineWidth = 0.22;
      ctx.strokeStyle = PAL.shadow;
      ctx.stroke(belt);
      ctx.restore();
      ctx.fillStyle = '#3A3470';
      ctx.fill(belt);
      ctx.lineWidth = 0.22;
      ctx.strokeStyle = '#1A163C';
      ctx.stroke(belt);
      ctx.save();
      ctx.setLineDash([0.18, 0.35]);
      ctx.lineDashOffset = -sim.travel;
      ctx.lineWidth = 0.1;
      ctx.strokeStyle = '#8B7CC4';
      ctx.stroke(belt);
      ctx.restore();
      for (const p of [c.left, c.right]) {
        circ(ctx, NORMAL, p.x, p.y, r - 0.12, PAL.metal);
        const a = sim.travel / r;
        ctx.strokeStyle = PAL.metalDark;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(a) * (r - 0.2), p.y - Math.sin(a) * (r - 0.2));
        ctx.lineTo(p.x + Math.cos(a) * (r - 0.2), p.y + Math.sin(a) * (r - 0.2));
        ctx.stroke();
      }
      for (const s of sim.seeds) withShadow(ctx, (p) => drawSeed(ctx, p, s.x, s.y - 0.12, s.state === 'belt' ? Math.PI / 2 : s.rot, 1.6), 0.08);
    },
  };
}

// ------------------------------------------------------------------ flinger

function flingerArt(sim: FlingerSim): PartArt {
  const f = sim.def;
  return {
    back: noop,
    mid: noop,
    overlay: noop,
    front(ctx, t) {
      if (!sim.won) bowlTarget(ctx, f.bowl, t);
      const cup = sim.cupPos();
      withShadow(ctx, (p) => {
        ctx.beginPath();
        ctx.moveTo(f.pos.x, f.pos.y);
        ctx.lineTo(cup.x, cup.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.45;
        ctx.strokeStyle = p(PAL.wood);
        ctx.stroke();
        circ(ctx, p, f.pos.x, f.pos.y, 0.38, PAL.woodDark);
        ctx.save();
        ctx.translate(cup.x, cup.y);
        ctx.rotate(sim.angle + Math.PI / 2);
        if (sim.loaded) drawSeedBall(ctx, p, 0, -0.25, sim.angle);
        ctx.beginPath();
        ctx.arc(0, 0, 0.72, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = p(PAL.basket);
        ctx.fill();
        ctx.restore();
      });
      for (const b of sim.balls) withShadow(ctx, (p) => drawSeedBall(ctx, p, b.x, b.y, b.rot));
    },
  };
}

// ------------------------------------------------------------------ lift (vertical rack)

function liftArt(sim: LiftSim): PartArt {
  const d = sim.def;
  const pitch = sim.rackX;
  const barX0 = d.side > 0 ? pitch + 0.02 : pitch - 0.6;
  const cx = (d.x0 + d.x1) / 2;
  return {
    back: noop,
    mid(ctx) {
      drawPost(ctx, barX0 + 0.3 + d.side * 0.55, d.topY - 0.6, GROUND_Y, 0.2);
    },
    overlay: noop,
    front(ctx, t) {
      if (!sim.won) drawTarget(ctx, d.x0 - 0.1, d.topY - 1.75, d.x1 - d.x0 + 0.2, 1.8, t, sim.y - d.topY > 2.2 ? { x: cx + 0.3, y: sim.y - 2.4, dir: 'up' } : undefined);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 32, GROUND_Y);
      ctx.clip();
      withShadow(ctx, (p) => {
        ctx.fillStyle = p('#B48A5A');
        ctx.fillRect(barX0, sim.y, 0.58, GROUND_Y - sim.y);
      });
      drawTeeth(ctx, pitch, sim.y + 0.4, GROUND_Y, sim.y, d.side > 0 ? 1 : -1, true, '#B48A5A');
      ctx.restore();
      withShadow(ctx, (p) => {
        rrect(ctx, d.x0, sim.y, d.x1 - d.x0, 0.42, 0.21);
        ctx.fillStyle = p(PAL.wood);
        ctx.fill();
      });
      drawSack(ctx, cx + 0.35, sim.y);
    },
  };
}

// ------------------------------------------------------------------ bridge (horizontal racks)

function drawCart(ctx: Ctx, x: number, bottom: number, t: number, rolling: boolean): void {
  const wa = rolling ? t * 5 : 0;
  withShadow(ctx, (p) => {
    for (const [dx, dy, r] of [
      [-0.5, -1.1, -0.4],
      [-0.1, -1.25, 0.3],
      [0.3, -1.12, -0.8],
      [0.65, -1.05, 0.5],
    ])
      drawSeed(ctx, p, x + dx, bottom + dy, r, 1.1);
    rrect(ctx, x - 1, bottom - 1.1, 2, 0.75, 0.15);
    ctx.fillStyle = p(PAL.basket);
    ctx.fill();
    circ(ctx, p, x - 0.6, bottom - 0.3, 0.3, PAL.metalDark);
    circ(ctx, p, x + 0.6, bottom - 0.3, 0.3, PAL.metalDark);
  });
  ctx.strokeStyle = PAL.metal;
  ctx.lineWidth = 0.07;
  for (const wx of [x - 0.6, x + 0.6]) {
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(wa) * 0.2, bottom - 0.3 - Math.sin(wa) * 0.2);
    ctx.lineTo(wx + Math.cos(wa) * 0.2, bottom - 0.3 + Math.sin(wa) * 0.2);
    ctx.stroke();
  }
}

function bridgeArt(sim: BridgeSim): PartArt {
  const d = sim.def;
  return {
    back: noop,
    mid(ctx) {
      for (const r of d.racks) {
        withShadow(ctx, (p) => {
          ctx.beginPath();
          ctx.moveTo(r.pinion.x - 1.2, GROUND_Y);
          ctx.lineTo(r.pinion.x, r.pinion.y);
          ctx.lineTo(r.pinion.x + 1.2, GROUND_Y);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 0.28;
          ctx.strokeStyle = p(PAL.woodDark);
          ctx.stroke();
        });
      }
    },
    overlay: noop,
    front(ctx, t) {
      d.racks.forEach((r, i) => {
        const pitch = r.pinion.y + r.pinionR;
        if (!sim.done[i] && !sim.won) {
          const ex0 = r.x0 + r.travel * r.extend;
          drawTarget(ctx, ex0 - 0.1, pitch - 0.45, r.x1 - r.x0 + 0.2, 1.05, t);
        }
        const [x0, x1] = sim.plankSpan(i);
        withShadow(ctx, (p) => {
          rrect(ctx, x0, pitch, x1 - x0, 0.5, 0.12);
          ctx.fillStyle = p('#B48A5A');
          ctx.fill();
        });
        drawTeeth(ctx, pitch, x0 + 0.1, x1 - 0.1, x0, 1, false, '#B48A5A');
      });
      const rolling = sim.done.every(Boolean) && !sim.won;
      const onBridge = d.racks.length > 0 ? d.racks[0].pinion.y + d.racks[0].pinionR - 0.2 : GROUND_Y;
      drawCart(ctx, sim.cartX, rolling || sim.won ? onBridge : GROUND_Y, t, rolling);
    },
  };
}

// ------------------------------------------------------------------ cracker (snail cam + drop hammer)

function drawWalnut(ctx: Ctx, x: number, y: number, r: number, cracks: number, cracked: boolean): void {
  if (cracked) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + s * r * 0.75, y + r * 0.35, r * 0.6, r * 0.45, s * 0.6, 0, Math.PI);
      ctx.fillStyle = '#A9744A';
      ctx.fill();
    }
    ell(ctx, x, y + r * 0.3, r * 0.45, r * 0.3, '#F2D29B');
    return;
  }
  withShadow(ctx, (p) => {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.88, 0, 0, TAU);
    ctx.fillStyle = p('#C08552');
    ctx.fill();
  }, 0.08);
  ctx.strokeStyle = '#8E5C36';
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.85);
  ctx.lineTo(x, y + r * 0.85);
  ctx.moveTo(x - r * 0.5, y - r * 0.4);
  ctx.quadraticCurveTo(x - r * 0.25, y, x - r * 0.5, y + r * 0.4);
  ctx.moveTo(x + r * 0.5, y - r * 0.4);
  ctx.quadraticCurveTo(x + r * 0.25, y, x + r * 0.5, y + r * 0.4);
  ctx.stroke();
  if (cracks > 0) {
    ctx.strokeStyle = '#3B2414';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.15, y - r * 0.88);
    ctx.lineTo(x + r * 0.1, y - r * 0.5);
    if (cracks > 1) {
      ctx.lineTo(x - r * 0.2, y - r * 0.15);
      ctx.lineTo(x + r * 0.15, y + r * 0.2);
    }
    ctx.stroke();
  }
}

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function crackerArt(sim: CrackerSim): PartArt {
  const d = sim.def;
  const heavy = d.heavy !== undefined;
  const lobes = d.lobes ?? 1;
  const headW = heavy ? 2.1 : 1.5;
  const headH = heavy ? 1.15 : 0.75;
  const camPath = (): Path2D => {
    // Snail profile in the cam's own frame, matching the sim's lift at the top contact point.
    const c = d.dir * (Math.PI / 2) - (0.35 * 2 * Math.PI) / lobes;
    const path = new Path2D();
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const psi = (i / n) * TAU;
      const u = (lobes * (-d.dir * psi - c)) / TAU;
      const r = d.r0 + d.lift * (u - Math.floor(u));
      const x = Math.cos(psi) * r;
      const y = Math.sin(psi) * r;
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  };
  const cam = camPath();
  return {
    back: noop,
    mid(ctx) {
      drawPost(ctx, d.shaftX + 0.85, d.cam.y - d.r0 - d.lift - 1.6, GROUND_Y, 0.3);
      withShadow(ctx, (p) => {
        rrect(ctx, d.nut.x - 1, d.nut.y + d.nutR * 0.8, 2, GROUND_Y - d.nut.y - d.nutR * 0.8 + 0.05, 0.2);
        ctx.fillStyle = p('#5D5190');
        ctx.fill();
      });
    },
    overlay(ctx, g) {
      if (g.axle !== d.axle) return;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(sim.angle);
      ctx.save();
      ctx.translate(0, 0.1);
      ctx.fillStyle = PAL.shadow;
      ctx.fill(cam);
      ctx.restore();
      ctx.fillStyle = '#B9A8F5';
      ctx.fill(cam);
      ctx.lineWidth = 0.06;
      ctx.strokeStyle = '#7C6BC9';
      ctx.stroke(cam);
      ctx.restore();
      circ(ctx, NORMAL, g.x, g.y, 0.28, PAL.metalDark);
    },
    front(ctx, t) {
      if (!sim.won) bowlTarget(ctx, d.bowl, t);
      const lift = sim.won ? 0.3 : sim.lift;
      const tappetY = d.cam.y - (d.r0 + d.lift * lift);
      const headBottom = d.nut.y - d.nutR * (sim.won ? 0.2 : 0.9) - d.lift * lift;
      // Tappet arm resting on the cam, the shaft, and the hammer head.
      withShadow(ctx, (p) => {
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.22;
        ctx.strokeStyle = p(PAL.metal);
        ctx.beginPath();
        ctx.moveTo(d.cam.x, tappetY - 0.2);
        ctx.lineTo(d.shaftX, tappetY - 0.2);
        ctx.moveTo(d.shaftX, tappetY - 0.6);
        ctx.lineTo(d.shaftX, headBottom - headH);
        ctx.stroke();
        circ(ctx, p, d.cam.x, tappetY - 0.2, 0.2, PAL.metalDark);
        rrect(ctx, d.shaftX - headW / 2, headBottom - headH, headW, headH, 0.2);
        ctx.fillStyle = p(heavy ? '#8E88AE' : PAL.wood);
        ctx.fill();
      });
      if (!heavy) {
        rrect(ctx, d.shaftX - headW / 2, headBottom - headH, 0.25, headH, 0.1);
        ctx.fillStyle = PAL.woodDark;
        ctx.fill();
        rrect(ctx, d.shaftX + headW / 2 - 0.25, headBottom - headH, 0.25, headH, 0.1);
        ctx.fill();
      }
      const squash = sim.sinceHit < 0.15 ? 1 - (0.15 - sim.sinceHit) : 1;
      ctx.save();
      ctx.translate(d.nut.x, d.nut.y + d.nutR);
      ctx.scale(1 / squash, squash);
      drawWalnut(ctx, 0, -d.nutR, d.nutR, sim.hits, sim.won);
      ctx.restore();
    },
  };
}

export function makeArt(part: Part): PartArt {
  switch (part.def.kind) {
    case 'elevator':
      return elevatorArt(part as ElevatorSim);
    case 'conveyor':
      return conveyorArt(part as ConveyorSim);
    case 'flinger':
      return flingerArt(part as FlingerSim);
    case 'lift':
      return liftArt(part as LiftSim);
    case 'bridge':
      return bridgeArt(part as BridgeSim);
    case 'cracker':
      return crackerArt(part as CrackerSim);
  }
}
