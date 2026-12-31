import { beltTangents, circleIntersections, dist, rectCircleDist, segmentDist } from './geometry';
import {
  ADDENDUM,
  MESH_TOL,
  MOTOR_SPEED,
  SIZE_KEY,
  teethOf,
  type GearSize,
  type LevelDef,
  type MachineDef,
  type Pt,
  type Rect,
  type TrayKey,
} from './types';

export interface Gear {
  id: number;
  x: number;
  y: number;
  size: GearSize;
  fixed: boolean;
  /** 'motor' or the id of the machine whose axle this gear sits on. */
  axle?: string;
}

export interface Chain {
  id: number;
  a: number;
  b: number;
}

export interface Placement {
  x: number;
  y: number;
  axle?: string;
  /** A loose gear that slides along its neighbour so it meshes with the new one too. */
  nudge?: { id: number; x: number; y: number };
}

export type Link = 'mesh' | 'chain';

export interface GearState {
  omega: number;
  powered: boolean;
  jammed: boolean;
  parent?: number;
  link?: Link;
}

export interface Solution {
  states: Map<number, GearState>;
  /** Powered gears in BFS order from the motor (parents come before children). */
  order: number[];
  jammed: boolean;
}

export const MOTOR_AXLE = 'motor';
const SNAP = 1.1;
const NUDGE = 0.9;

export class World {
  gears: Gear[] = [];
  chains: Chain[] = [];
  tray: Record<TrayKey, number>;
  /** Incremented on every change, used for caching. */
  version = 0;
  readonly bounds: Rect;
  private nextId = 1;
  private cached?: { v: number; sol: Solution };

  constructor(readonly level: LevelDef) {
    this.tray = {
      s: level.tray.s ?? 0,
      m: level.tray.m ?? 0,
      l: level.tray.l ?? 0,
      chain: level.tray.chain ?? 0,
    };
    this.bounds = level.build;
    const m = level.motor;
    this.addRaw(m.x, m.y, m.size, true, MOTOR_AXLE);
    for (const mc of level.machines) if (mc.gear) this.addRaw(mc.x, mc.y, mc.gear, true, mc.id);
    for (const g of level.fixedGears ?? []) this.addRaw(g.x, g.y, g.size, true);
  }

  private addRaw(x: number, y: number, size: GearSize, fixed: boolean, axle?: string): Gear {
    const g: Gear = { id: this.nextId++, x, y, size, fixed, axle };
    this.gears.push(g);
    this.version++;
    return g;
  }

  gear(id: number): Gear | undefined {
    return this.gears.find((g) => g.id === id);
  }

  get motor(): Gear {
    return this.gears.find((g) => g.axle === MOTOR_AXLE)!;
  }

  gearOnAxle(axle: string): Gear | undefined {
    return this.gears.find((g) => g.axle === axle);
  }

  machine(id: string): MachineDef | undefined {
    return this.level.machines.find((m) => m.id === id);
  }

  /** Topmost gear under the point. */
  gearAt(p: Pt): Gear | undefined {
    for (let i = this.gears.length - 1; i >= 0; i--) {
      const g = this.gears[i];
      if (dist(p, g) <= g.size + ADDENDUM) return g;
    }
    return undefined;
  }

  emptyAxles(): MachineDef[] {
    return this.level.machines.filter((m) => !this.gearOnAxle(m.id));
  }

  isValidSpot(size: GearSize, x: number, y: number, axle?: string, ignore?: number): boolean {
    const r = size;
    const pos = { x, y };
    if (axle) {
      const m = this.machine(axle);
      if (!m || Math.abs(m.x - x) > 1e-6 || Math.abs(m.y - y) > 1e-6) return false;
      if (this.gearOnAxle(axle)) return false;
    } else {
      const b = this.bounds;
      const rr = r + ADDENDUM;
      if (x - rr < b.x || x + rr > b.x + b.w || y - rr < b.y || y + rr > b.y + b.h) return false;
      for (const o of this.level.obstacles ?? []) if (rectCircleDist(o, pos) < rr) return false;
      for (const m of this.emptyAxles()) if (dist(pos, m) < r + 0.5) return false;
    }
    for (const g of this.gears) {
      if (g.id === ignore) continue;
      const d = dist(pos, g);
      const sum = r + g.size;
      if (d < sum - MESH_TOL) return false;
      // Teeth would scrape against each other without meshing.
      if (d > sum + MESH_TOL && d < sum + 2 * ADDENDUM + 0.05) return false;
    }
    return true;
  }

  /** Where a gear dropped at `p` would end up: snapped to axles or to mesh with nearby gears. */
  findPlacement(size: GearSize, p: Pt): Placement | null {
    const r = size;
    const cands: { p: Placement; score: number }[] = [];
    for (const m of this.emptyAxles()) {
      const d = dist(p, m);
      if (d < Math.max(1.3, r * 0.9)) cands.push({ p: { x: m.x, y: m.y, axle: m.id }, score: d - 3 });
    }
    const near = this.gears.filter((g) => Math.abs(dist(p, g) - (r + g.size)) < SNAP);
    for (let i = 0; i < near.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const a = near[i];
        const b = near[j];
        const ra = r + a.size;
        const dab = dist(a, b);
        const gap = dab - (ra + r + b.size);
        const qs = circleIntersections(a, ra, b, r + b.size);
        // Nearly straight line but slightly too far: split the gap so both still mesh.
        if (gap > 0 && gap < MESH_TOL * 1.8) {
          const k = (ra + gap / 2) / dab;
          qs.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
        }
        for (const q of qs) {
          const d = dist(p, q);
          if (d < SNAP * 1.4) cands.push({ p: q, score: d - 1 });
        }
      }
    }
    for (const g of near) {
      const d0 = dist(p, g);
      if (d0 < 1e-6) continue;
      const k = (r + g.size) / d0;
      const q = { x: g.x + (p.x - g.x) * k, y: g.y + (p.y - g.y) * k };
      cands.push({ p: q, score: dist(p, q) - 0.5 });
    }
    cands.push({ p: { x: p.x, y: p.y }, score: 0 });
    cands.sort((a, b) => a.score - b.score);
    for (const c of cands) if (this.isValidSpot(size, c.p.x, c.p.y, c.p.axle)) return c.p;
    for (const c of cands) {
      const n = this.tryNudge(size, c.p);
      if (n) return n;
    }
    return null;
  }

  private meshPartners(g: Gear): Gear[] {
    return this.gears.filter((o) => o !== g && Math.abs(dist(o, g) - (o.size + g.size)) <= MESH_TOL);
  }

  /**
   * Kids rarely drop gears exactly. If the new gear almost meshes a loose gear that hangs off a
   * single neighbour, swing that gear around its neighbour so it meshes both.
   */
  private tryNudge(size: GearSize, p: Placement): Placement | null {
    for (const g of this.gears) {
      if (g.fixed || this.chainsOf(g.id).length) continue;
      const want = size + g.size;
      if (Math.abs(dist(g, p) - want) > NUDGE) continue;
      const partners = this.meshPartners(g);
      if (partners.length !== 1) continue;
      const a = partners[0];
      let best: Pt | undefined;
      for (const q of circleIntersections(a, a.size + g.size, p, want)) {
        if (dist(q, g) < 1.2 && (!best || dist(q, g) < dist(best, g))) best = q;
      }
      if (!best) continue;
      const old = { x: g.x, y: g.y };
      g.x = best.x;
      g.y = best.y;
      const ok = this.isValidSpot(g.size, g.x, g.y, undefined, g.id) && this.isValidSpot(size, p.x, p.y, p.axle);
      g.x = old.x;
      g.y = old.y;
      if (ok) return { ...p, nudge: { id: g.id, x: best.x, y: best.y } };
    }
    return null;
  }

  placeGear(size: GearSize, pl: Placement): Gear | null {
    const key = SIZE_KEY[size];
    if (this.tray[key] <= 0) return null;
    const n = pl.nudge && this.gear(pl.nudge.id);
    if (n) {
      const old = { x: n.x, y: n.y };
      n.x = pl.nudge!.x;
      n.y = pl.nudge!.y;
      if (!this.isValidSpot(size, pl.x, pl.y, pl.axle)) {
        n.x = old.x;
        n.y = old.y;
        return null;
      }
    } else if (!this.isValidSpot(size, pl.x, pl.y, pl.axle)) return null;
    this.tray[key]--;
    return this.addRaw(pl.x, pl.y, size, false, pl.axle);
  }

  /** Returns the gear (and attached chains) to the tray. */
  removeGear(id: number): boolean {
    const g = this.gear(id);
    if (!g || g.fixed) return false;
    for (const c of this.chainsOf(id)) this.removeChain(c.id);
    this.gears = this.gears.filter((x) => x.id !== id);
    this.tray[SIZE_KEY[g.size]]++;
    this.version++;
    return true;
  }

  chainsOf(id: number): Chain[] {
    return this.chains.filter((c) => c.a === id || c.b === id);
  }

  canChain(a: number, b: number): boolean {
    if (a === b || this.tray.chain <= 0) return false;
    const ga = this.gear(a);
    const gb = this.gear(b);
    if (!ga || !gb) return false;
    if (dist(ga, gb) < ga.size + gb.size + 0.3) return false;
    if (this.level.chainMax !== undefined && dist(ga, gb) > this.level.chainMax) return false;
    return !this.chains.some((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
  }

  addChain(a: number, b: number): Chain | null {
    if (!this.canChain(a, b)) return null;
    const c: Chain = { id: this.nextId++, a, b };
    this.chains.push(c);
    this.tray.chain--;
    this.version++;
    return c;
  }

  removeChain(id: number): void {
    if (!this.chains.some((c) => c.id === id)) return;
    this.chains = this.chains.filter((c) => c.id !== id);
    this.tray.chain++;
    this.version++;
  }

  chainAt(p: Pt, tol = 0.45): Chain | undefined {
    for (const c of this.chains) {
      const a = this.gear(c.a)!;
      const b = this.gear(c.b)!;
      for (const [s, e] of beltTangents(a, a.size, b, b.size)) if (segmentDist(p, s, e) < tol) return c;
    }
    return undefined;
  }

  solve(): Solution {
    if (this.cached?.v === this.version) return this.cached.sol;
    const states = new Map<number, GearState>();
    const adj = new Map<number, { to: number; link: Link }[]>();
    for (const g of this.gears) {
      states.set(g.id, { omega: 0, powered: false, jammed: false });
      adj.set(g.id, []);
    }
    for (let i = 0; i < this.gears.length; i++) {
      for (let j = i + 1; j < this.gears.length; j++) {
        const a = this.gears[i];
        const b = this.gears[j];
        if (Math.abs(dist(a, b) - (a.size + b.size)) <= MESH_TOL) {
          adj.get(a.id)!.push({ to: b.id, link: 'mesh' });
          adj.get(b.id)!.push({ to: a.id, link: 'mesh' });
        }
      }
    }
    for (const c of this.chains) {
      adj.get(c.a)!.push({ to: c.b, link: 'chain' });
      adj.get(c.b)!.push({ to: c.a, link: 'chain' });
    }

    const motor = this.motor;
    const order = [motor.id];
    const ms = states.get(motor.id)!;
    ms.omega = this.level.motor.dir * MOTOR_SPEED;
    ms.powered = true;
    let jammed = false;
    for (let qi = 0; qi < order.length; qi++) {
      const u = this.gear(order[qi])!;
      const su = states.get(u.id)!;
      for (const e of adj.get(u.id)!) {
        const v = this.gear(e.to)!;
        const sv = states.get(v.id)!;
        // omega_v * teeth_v = +/- omega_u * teeth_u
        const expected = (e.link === 'mesh' ? -1 : 1) * su.omega * (teethOf(u.size) / teethOf(v.size));
        if (!sv.powered) {
          sv.powered = true;
          sv.omega = expected;
          sv.parent = u.id;
          sv.link = e.link;
          order.push(v.id);
        } else if (Math.abs(sv.omega - expected) > 1e-6 * Math.max(1, Math.abs(expected))) {
          jammed = true;
        }
      }
    }
    if (jammed) {
      for (const id of order) {
        const s = states.get(id)!;
        s.omega = 0;
        s.jammed = true;
      }
    }
    const sol: Solution = { states, order, jammed };
    this.cached = { v: this.version, sol };
    return sol;
  }
}

/** Angle for gear `b` so its teeth interlock with gear `a` at angle `angleA`. */
export function meshAngle(a: Gear, angleA: number, b: Gear): number {
  const ta = teethOf(a.size);
  const tb = teethOf(b.size);
  const theta = Math.atan2(b.y - a.y, b.x - a.x);
  const pa = ((theta - angleA) * ta) / (2 * Math.PI);
  return theta + Math.PI - ((0.5 - pa) * 2 * Math.PI) / tb;
}
