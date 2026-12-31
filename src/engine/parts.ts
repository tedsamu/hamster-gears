import {
  GROUND_Y,
  MOTOR_SPEED,
  type BridgeDef,
  type ConveyorDef,
  type CrackerDef,
  type ElevatorDef,
  type FlingerDef,
  type LiftDef,
  type PartDef,
  type Pt,
} from './types';

/** How the baby hamsters feel right now. */
export type Mood = 'wait' | 'yay' | 'oh';

export type SimEventKind = 'thump' | 'splash' | 'catch' | 'release' | 'arrive' | 'clunk' | 'hit' | 'crack';

export interface SimEvent {
  kind: SimEventKind;
  x: number;
  y: number;
}

/** Speed ratio (relative to the motor, + = clockwise) of the gear on an axle. */
export type RatioOf = (axle: string) => number;

export interface Part {
  readonly def: PartDef;
  readonly axles: string[];
  step(dt: number, ratio: RatioOf): void;
  /** True if this machine would block the whole gear train (too heavy, cam turned the wrong way). */
  stalls(ratio: RatioOf): boolean;
  /** Called while the train is stalled because of this part. */
  strain(): void;
  readonly won: boolean;
  readonly mood: Mood;
  /** Seeds that have reached the babies' bowl. */
  readonly delivered: number;
  takeEvents(): SimEvent[];
}

export const SPOOL_R = 1;
export const PULLEY_R = 1.4;
export const BASKET_H = 1.5;
export const ROLLER_R = 0.55;
const G = 20;

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

abstract class Base<D extends PartDef> implements Part {
  won = false;
  delivered = 0;
  protected events: SimEvent[] = [];
  protected t = 0;
  protected lastGood = -99;
  protected lastBad = -99;

  constructor(readonly def: D) {}

  abstract get axles(): string[];
  abstract step(dt: number, ratio: RatioOf): void;

  stalls(_ratio: RatioOf): boolean {
    return false;
  }

  strain(): void {
    this.lastBad = this.t;
  }

  get mood(): Mood {
    if (this.won || this.t - this.lastGood < 1.2) return 'yay';
    if (this.t - this.lastBad < 1.6) return 'oh';
    return 'wait';
  }

  takeEvents(): SimEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  protected emit(kind: SimEventKind, x: number, y: number): void {
    this.events.push({ kind, x, y });
  }
}

// ------------------------------------------------------------------ elevator

export function elevatorGeom(d: ElevatorDef) {
  const pulley = { x: d.drum.x + d.side * (SPOOL_R + PULLEY_R), y: d.pulleyY, r: PULLEY_R };
  return { pulley, basketX: pulley.x + d.side * PULLEY_R, ropeX: d.drum.x + d.side * SPOOL_R };
}

/** Winch drum + pulley lifting a basket. */
export class ElevatorSim extends Base<ElevatorDef> {
  /** Bottom of the basket. */
  y: number;
  private onGround = false;

  constructor(def: ElevatorDef) {
    super(def);
    this.y = def.startY;
  }

  get axles(): string[] {
    return [this.def.axle];
  }

  stalls(ratio: RatioOf): boolean {
    const r = ratio(this.def.axle);
    return !this.won && this.def.heavy !== undefined && Math.abs(r) > this.def.heavy + 1e-9;
  }

  step(dt: number, ratio: RatioOf): void {
    this.t += dt;
    if (this.won) return;
    const d = this.def;
    const v = -ratio(d.axle) * d.side * MOTOR_SPEED * SPOOL_R;
    if (v > 0) this.lastBad = this.t;
    const x = elevatorGeom(d).basketX;
    this.y = Math.min(GROUND_Y, this.y + v * dt);
    if (this.y >= GROUND_Y && !this.onGround) {
      this.onGround = true;
      this.emit('thump', x, GROUND_Y);
    } else if (this.y < GROUND_Y - 0.05) this.onGround = false;
    if (this.y <= d.topY) {
      this.y = d.topY;
      this.won = true;
      this.delivered = 3;
      this.emit('arrive', x, this.y);
    }
  }
}

// ------------------------------------------------------------------ conveyor

export interface Seed extends Pt {
  vx: number;
  vy: number;
  rot: number;
  state: 'drop' | 'belt' | 'fall';
}

/** A belt carries seeds from a hopper; only one end leads to the bowl. */
export class ConveyorSim extends Base<ConveyorDef> {
  seeds: Seed[] = [];
  private spawn = 0.3;
  /** Distance the belt has travelled, for drawing. */
  travel = 0;

  get axles(): string[] {
    return [this.def.axle];
  }

  step(dt: number, ratio: RatioOf): void {
    this.t += dt;
    const c = this.def;
    const beltV = ratio(c.axle) * MOTOR_SPEED * ROLLER_R;
    this.travel += beltV * dt;
    const top = c.left.y - ROLLER_R;
    if (Math.abs(beltV) > 0.05 && !this.won) {
      this.spawn -= dt;
      if (this.spawn <= 0) {
        this.spawn = 0.9;
        this.seeds.push({ x: c.hopper.x, y: c.hopper.y, vx: 0, vy: 0, rot: Math.random() * 6, state: 'drop' });
      }
    }
    for (const s of this.seeds) {
      if (s.state === 'drop') {
        s.vy += G * dt;
        s.y += s.vy * dt;
        if (s.y >= top - 0.2) {
          s.y = top - 0.2;
          s.vy = 0;
          s.state = 'belt';
        }
      } else if (s.state === 'belt') {
        s.x += beltV * dt;
        if (s.x < c.left.x - 0.4 || s.x > c.right.x + 0.4) {
          s.state = 'fall';
          s.vx = beltV;
        }
      } else {
        s.vy += G * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vx * dt * 2;
      }
    }
    const keep: Seed[] = [];
    for (const s of this.seeds) {
      const p = c.pond;
      if (s.state !== 'fall') keep.push(s);
      else if (s.y >= c.bowl.y && s.y < c.bowl.y + 0.6 && Math.abs(s.x - c.bowl.x) <= c.bowl.w / 2 + 0.2) {
        this.delivered++;
        this.lastGood = this.t;
        this.emit('catch', s.x, c.bowl.y);
        if (this.delivered >= c.need) this.won = true;
      } else if (p && s.x >= p.x0 && s.x <= p.x1 && s.y >= p.y) {
        this.lastBad = this.t;
        this.emit('splash', s.x, p.y);
      } else if (s.y >= GROUND_Y) {
        this.lastBad = this.t;
        this.emit('thump', s.x, GROUND_Y);
      } else keep.push(s);
    }
    this.seeds = keep;
  }
}

// ------------------------------------------------------------------ flinger

export interface Ball extends Pt {
  vx: number;
  vy: number;
  rot: number;
}

const FLING_G = 12;

/** A spinning arm flings seed balls. Only a fast clockwise spin reaches the babies. */
export class FlingerSim extends Base<FlingerDef> {
  angle = Math.PI / 2;
  loaded = true;
  balls: Ball[] = [];
  private reload = 0;

  get axles(): string[] {
    return [this.def.axle];
  }

  /** Angle where the cup lets go; the ball then flies up and away in the spin direction. */
  static releaseAngle(dir: number): number {
    return dir > 0 ? (-3 * Math.PI) / 4 : -Math.PI / 4;
  }

  cupPos(): Pt {
    const f = this.def;
    return { x: f.pos.x + Math.cos(this.angle) * f.armR, y: f.pos.y + Math.sin(this.angle) * f.armR };
  }

  step(dt: number, ratioOf: RatioOf): void {
    this.t += dt;
    const f = this.def;
    const ratio = ratioOf(f.axle);
    const omega = ratio * MOTOR_SPEED;
    const prev = this.angle;
    this.angle += omega * dt;
    if (!this.loaded && !this.won) {
      this.reload -= dt;
      if (this.reload <= 0) this.loaded = true;
    }
    if (this.loaded && omega !== 0 && !this.won) {
      const target = FlingerSim.releaseAngle(Math.sign(omega));
      const d0 = wrap(prev - target);
      const d1 = wrap(this.angle - target);
      const crossed = omega > 0 ? d0 < 0 && d1 >= 0 && d0 > -1.5 : d0 > 0 && d1 <= 0 && d0 < 1.5;
      if (crossed) {
        const v = Math.abs(ratio) * f.launchK;
        const s = Math.sign(omega);
        const x = f.pos.x + Math.cos(target) * f.armR;
        const y = f.pos.y + Math.sin(target) * f.armR;
        this.balls.push({ x, y, vx: -Math.sin(target) * v * s, vy: Math.cos(target) * v * s, rot: 0 });
        this.loaded = false;
        this.reload = 0.5;
        this.emit('release', x, y);
      }
    }
    const keep: Ball[] = [];
    for (const b of this.balls) {
      b.vy += FLING_G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vx * dt;
      if (b.vy > 0 && Math.abs(b.x - f.bowl.x) <= f.bowl.w / 2 && b.y >= f.bowl.y) {
        this.delivered++;
        this.lastGood = this.t;
        this.emit('catch', b.x, f.bowl.y);
        if (this.delivered >= f.need) this.won = true;
      } else if (b.x >= f.island.x0 && b.x <= f.island.x1 && b.y >= f.island.y) {
        this.lastBad = this.t;
        this.emit('thump', b.x, f.island.y);
      } else if (b.x >= f.pond.x0 && b.x < f.pond.x1 && b.y >= f.pond.y) {
        this.lastBad = this.t;
        this.emit('splash', b.x, f.pond.y);
      } else if (b.y >= GROUND_Y) {
        this.lastBad = this.t;
        this.emit('thump', b.x, GROUND_Y);
      } else if (b.x > -2 && b.x < 34) keep.push(b);
    }
    this.balls = keep;
  }
}

// ------------------------------------------------------------------ lift (vertical rack)

export class LiftSim extends Base<LiftDef> {
  /** Top of the platform. */
  y: number;
  private atBottom = false;

  constructor(def: LiftDef) {
    super(def);
    this.y = def.startY;
  }

  get axles(): string[] {
    return [this.def.axle];
  }

  /** Teeth offset along the rack, for drawing. */
  get rackX(): number {
    return this.def.pinion.x + this.def.side * this.def.pinionR;
  }

  step(dt: number, ratio: RatioOf): void {
    this.t += dt;
    if (this.won) return;
    const d = this.def;
    // A rack on the right of a clockwise pinion is pushed down.
    const v = ratio(d.axle) * MOTOR_SPEED * d.pinionR * d.side;
    if (v > 0) this.lastBad = this.t;
    this.y = Math.min(d.bottomY, this.y + v * dt);
    if (this.y >= d.bottomY && v > 0) {
      if (!this.atBottom) this.emit('clunk', (d.x0 + d.x1) / 2, d.bottomY);
      this.atBottom = true;
    } else this.atBottom = false;
    if (this.y <= d.topY) {
      this.y = d.topY;
      this.won = true;
      this.delivered = 3;
      this.emit('arrive', (d.x0 + d.x1) / 2, this.y);
    }
  }
}

// ------------------------------------------------------------------ bridge (horizontal racks)

/** Toothed planks under pinions. Clockwise moves a plank left (it lies below the pinion). */
export class BridgeSim extends Base<BridgeDef> {
  /** How far each plank has slid out. */
  out: number[];
  done: boolean[];
  cartX: number;
  private pushing: boolean[];

  constructor(def: BridgeDef) {
    super(def);
    this.out = def.racks.map(() => 0);
    this.done = def.racks.map(() => false);
    this.pushing = def.racks.map(() => false);
    this.cartX = def.cart.x0;
  }

  get axles(): string[] {
    return this.def.racks.map((r) => r.axle);
  }

  plankSpan(i: number): [number, number] {
    const r = this.def.racks[i];
    const dx = this.out[i] * r.extend;
    return [r.x0 + dx, r.x1 + dx];
  }

  step(dt: number, ratio: RatioOf): void {
    this.t += dt;
    if (this.won) return;
    this.def.racks.forEach((r, i) => {
      if (this.done[i]) return;
      const vx = -ratio(r.axle) * MOTOR_SPEED * r.pinionR;
      const v = vx * r.extend;
      const next = this.out[i] + v * dt;
      if (v < 0) this.lastBad = this.t;
      if (next <= 0 && v < 0) {
        if (!this.pushing[i]) this.emit('clunk', r.pinion.x, r.pinion.y + 1);
        this.pushing[i] = true;
      } else this.pushing[i] = false;
      this.out[i] = Math.max(0, Math.min(r.travel, next));
      if (this.out[i] >= r.travel) {
        this.done[i] = true;
        this.lastGood = this.t;
        this.emit('hit', r.pinion.x, r.pinion.y + 1);
      }
    });
    if (this.done.every(Boolean)) {
      this.cartX = Math.min(this.def.cart.x1, this.cartX + 3.2 * dt);
      if (this.cartX >= this.def.cart.x1) {
        this.won = true;
        this.delivered = 3;
        this.emit('arrive', this.cartX, GROUND_Y - 1);
      }
    }
  }
}

// ------------------------------------------------------------------ cracker (snail cam + drop hammer)

export class CrackerSim extends Base<CrackerDef> {
  /** Cam rotation angle. */
  angle = 0;
  hits = 0;
  private progress = 0.35;
  /** Seconds since the hammer last landed, for squash effects. */
  sinceHit = 99;

  get axles(): string[] {
    return [this.def.axle];
  }

  stalls(ratio: RatioOf): boolean {
    const r = ratio(this.def.axle);
    if (r === 0) return false;
    if (Math.sign(r) !== this.def.dir) return true;
    return !this.won && this.def.heavy !== undefined && Math.abs(r) > this.def.heavy + 1e-9;
  }

  /** 0 at the bottom of the snail, rising to 1 just before it drops. */
  get lift(): number {
    return this.progress;
  }

  step(dt: number, ratio: RatioOf): void {
    this.t += dt;
    this.sinceHit += dt;
    const d = this.def;
    const r = ratio(d.axle);
    if (r === 0 || Math.sign(r) !== d.dir) return;
    const dA = r * MOTOR_SPEED * dt;
    this.angle += dA;
    const p = this.progress + (Math.abs(dA) * (d.lobes ?? 1)) / (2 * Math.PI);
    if (p >= 1) {
      this.progress = p - 1;
      this.sinceHit = 0;
      if (this.won) return;
      this.hits++;
      this.emit('hit', d.nut.x, d.nut.y - d.nutR);
      if (this.hits >= d.hits) {
        this.won = true;
        this.delivered = 4;
        this.emit('crack', d.nut.x, d.nut.y);
      }
    } else this.progress = p;
  }
}

export function makePart(def: PartDef): Part {
  switch (def.kind) {
    case 'elevator':
      return new ElevatorSim(def);
    case 'conveyor':
      return new ConveyorSim(def);
    case 'flinger':
      return new FlingerSim(def);
    case 'lift':
      return new LiftSim(def);
    case 'bridge':
      return new BridgeSim(def);
    case 'cracker':
      return new CrackerSim(def);
  }
}

/** Runs all parts of a level one tick. A stalling part freezes the whole train. Returns true if stalled. */
export function stepParts(parts: Part[], dt: number, ratio: RatioOf): boolean {
  const stalling = parts.filter((p) => p.stalls(ratio));
  for (const p of stalling) p.strain();
  const r: RatioOf = stalling.length ? () => 0 : ratio;
  for (const p of parts) p.step(dt, r);
  return stalling.length > 0;
}
