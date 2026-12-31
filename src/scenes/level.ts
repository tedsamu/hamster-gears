import { sfx } from '../audio';
import { dist } from '../engine/geometry';
import { machineRatio } from '../engine/goals';
import { makePart, stepParts, type Mood, type Part, type RatioOf } from '../engine/parts';
import { KEY_SIZE, type GearSize, type LevelDef, type Pt, type TrayKey } from '../engine/types';
import { World, type Gear, type Placement } from '../engine/world';
import { LEVELS, WORLDS } from '../levels';
import { isDone, markDone } from '../progress';
import { drawAtmosphere, drawDecor, drawPanel, drawRock, drawSky } from '../render/backdrop';
import { ART, drawMochi, drawWish } from '../render/characters';
import { drawChain, drawChainLine, drawGear, drawGears, drawSocket, drawWheelStand, GearAnimator } from '../render/gears';
import { circ, GEAR_COLORS, NORMAL, PAL, rrect, TAU, type Ctx } from '../render/paint';
import { drawBowl, makeArt, type PartArt } from '../render/parts';
import { DOCK_Y, drawButton, drawDock, drawStar, drawTrayItem, drawWorldIcon, hit, layoutSlots, SLOT_R, type Button, type Slot } from '../render/ui';
import { burst, confetti, drawParticles, updateParticles, type App, type Particle, type Scene } from './scene';

type Drag =
  | { kind: 'gear'; size: GearSize; p: Pt; place: Placement | null }
  | { kind: 'pick'; gear: Gear; start: Pt }
  | { kind: 'chain'; p: Pt };

export class LevelScene implements Scene {
  private readonly level: LevelDef;
  private world: World;
  private parts: Part[];
  private arts: PartArt[];
  private stalled = false;
  private anim = new GearAnimator();
  private time = 0;
  private drag: Drag | null = null;
  private pendingChain: number | null = null;
  private pointer: Pt = { x: 0, y: 0 };
  private hintUntil = -1;
  private won = false;
  private wonAt = 0;
  private overlay: { t: number; buttons: Button[] } | null = null;
  private particles: Particle[] = [];
  private prevJam = false;
  private prevMood: Mood = 'wait';
  private lastSad = -9;
  private wiggles = new Map<number, number>();
  private slotWiggle = new Map<TrayKey, number>();
  private slots: Slot[];
  private hud: Button[];

  constructor(
    private app: App,
    private index: number,
  ) {
    this.level = LEVELS[index];
    this.world = new World(this.level);
    this.parts = this.level.parts.map(makePart);
    this.arts = this.parts.map(makeArt);
    const keys = (['s', 'm', 'l', 'chain'] as TrayKey[]).filter((k) => this.level.tray[k] !== undefined);
    this.slots = layoutSlots(keys);
    this.hud = [
      { x: 1.5, y: 1.45, r: 0.8, icon: 'home', fill: PAL.hud, action: () => app.goMenu() },
      { x: 28.55, y: 1.45, r: 0.8, icon: 'hint', fill: PAL.gold, action: () => (this.hintUntil = this.time + 4) },
      { x: 30.5, y: 1.45, r: 0.8, icon: 'restart', fill: PAL.hud, action: () => app.goLevel(index) },
    ];
  }

  // ---------------------------------------------------------------- update

  update(dt: number): void {
    this.time += dt;
    this.particles = updateParticles(this.particles, dt);
    if (this.overlay) this.overlay.t += dt;

    const sol = this.world.solve();
    const ratio: RatioOf = (axle) => machineRatio(this.world, sol, axle);
    const stalled = stepParts(this.parts, dt, ratio);
    if (stalled && !this.stalled) {
      sfx.strain();
      const m = this.world.motor;
      burst(this.particles, m.x + 1, m.y - m.size, 5, 'dot', '#8FE3FF', 2);
    }
    this.stalled = stalled;
    if (!stalled) this.anim.update(this.world, dt);
    if (sol.jammed && !this.prevJam) {
      sfx.boing();
      const m = this.world.motor;
      burst(this.particles, m.x, m.y - m.size, 10, 'dot', PAL.danger, 5);
    }
    this.prevJam = sol.jammed;

    for (const e of this.parts.flatMap((p) => p.takeEvents())) {
      if (e.kind === 'thump') {
        sfx.thump();
        burst(this.particles, e.x, e.y, 8, 'dot', '#6A5EA8', 3);
        burst(this.particles, e.x, e.y - 0.2, 3, 'seed', PAL.seed, 4);
      } else if (e.kind === 'splash') {
        sfx.splash();
        burst(this.particles, e.x, e.y, 12, 'drop', '#8FB8FF', 6);
      } else if (e.kind === 'catch' || e.kind === 'arrive') {
        sfx.ding();
        burst(this.particles, e.x, e.y - 0.3, 8, 'dot', PAL.gold, 3);
      } else if (e.kind === 'release') sfx.whoosh();
      else if (e.kind === 'clunk') {
        sfx.clunk();
        burst(this.particles, e.x, e.y, 8, 'dot', PAL.cream, 3);
      } else if (e.kind === 'hit') {
        sfx.thump();
        burst(this.particles, e.x, e.y, 6, 'dot', PAL.cream, 2.5);
      } else if (e.kind === 'crack') {
        sfx.ding();
        burst(this.particles, e.x, e.y - 0.3, 10, 'seed', PAL.seed, 6);
        burst(this.particles, e.x, e.y, 10, 'dot', PAL.gold, 4);
      }
    }

    const mood = this.level.babies.some((_, i) => this.moodOf(i) === 'oh') ? 'oh' : 'wait';
    if (mood === 'oh' && this.prevMood !== 'oh' && this.time - this.lastSad > 2.5) {
      sfx.uhoh();
      this.lastSad = this.time;
    }
    this.prevMood = mood;

    if (this.parts.every((p) => p.won) && !this.won) {
      this.won = true;
      this.wonAt = this.time;
      this.pendingChain = null;
      this.drag = null;
      markDone(this.level.id);
      sfx.fanfare();
      confetti(this.particles, 120);
    }
    if (this.won && !this.overlay && this.time - this.wonAt > 1.8) this.showWin();
  }

  private moodOf(group: number): Mood {
    const part = this.parts[this.level.babies[group].part];
    if (this.world.solve().jammed && !part.won) return 'oh';
    return part.mood;
  }

  private showWin(): void {
    const buttons: Button[] = [
      { x: 13.2, y: 12.6, r: 1.05, icon: 'home', fill: PAL.hud, action: () => this.app.goMenu() },
      { x: 16, y: 12.6, r: 1.05, icon: 'restart', fill: PAL.hud, action: () => this.app.goLevel(this.index) },
    ];
    if (this.index + 1 < LEVELS.length) {
      buttons.push({ x: 19.1, y: 12.6, r: 1.35, icon: 'next', fill: PAL.mint, action: () => this.app.goLevel(this.index + 1) });
    } else {
      buttons.forEach((b) => (b.x += 1.4));
    }
    this.overlay = { t: 0, buttons };
  }

  // ---------------------------------------------------------------- input

  private slotAt(p: Pt): Slot | undefined {
    return this.slots.find((s) => dist(p, s) <= SLOT_R + 0.2);
  }

  private onDock(p: Pt): boolean {
    return p.y > DOCK_Y - 1.3 && Math.abs(p.x - 16) < (this.slots.length - 1) * 1.25 + 1.6;
  }

  down(p: Pt): void {
    this.pointer = p;
    if (this.overlay) {
      if (this.overlay.t < 0.5) return;
      const b = this.overlay.buttons.find((b) => hit(b, p));
      if (b) {
        sfx.button();
        b.action();
      }
      return;
    }
    const hb = this.hud.find((b) => hit(b, p));
    if (hb) {
      sfx.button();
      hb.action();
      return;
    }
    if (this.won) return;

    const slot = this.slotAt(p);
    if (slot) {
      this.pendingChain = null;
      if (this.world.tray[slot.key] <= 0) {
        this.slotWiggle.set(slot.key, this.time);
        sfx.nope();
      } else if (slot.key === 'chain') {
        this.drag = { kind: 'chain', p };
        sfx.pick();
      } else {
        this.drag = { kind: 'gear', size: KEY_SIZE[slot.key], p, place: null };
        sfx.pick();
      }
      return;
    }

    const g = this.world.gearAt(p);
    if (this.pendingChain !== null) {
      const from = this.pendingChain;
      this.pendingChain = null;
      if (g && this.world.addChain(from, g.id)) {
        sfx.chain();
        return;
      }
      if (g?.id === from) return;
    }
    if (g) {
      if (g.fixed) {
        this.wiggles.set(g.id, this.time);
        sfx.nope();
      } else {
        this.drag = { kind: 'pick', gear: g, start: p };
      }
      return;
    }
    const c = this.world.chainAt(p);
    if (c) {
      this.world.removeChain(c.id);
      sfx.pick();
    }
  }

  move(p: Pt): void {
    this.pointer = p;
    const d = this.drag;
    if (!d) return;
    if (d.kind === 'pick') {
      if (dist(p, d.start) > 0.35) {
        this.world.removeGear(d.gear.id);
        this.drag = { kind: 'gear', size: d.gear.size, p, place: this.world.findPlacement(d.gear.size, p) };
        sfx.pick();
      }
    } else if (d.kind === 'gear') {
      d.p = p;
      d.place = this.onDock(p) ? null : this.world.findPlacement(d.size, p);
    } else {
      d.p = p;
    }
  }

  up(p: Pt): void {
    this.move(p);
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.kind === 'gear') {
      if (this.onDock(p)) return;
      const g = d.place && this.world.placeGear(d.size, d.place);
      if (g) {
        const nudged = d.place?.nudge && this.world.gear(d.place.nudge.id);
        if (nudged) this.anim.align(this.world, nudged);
        this.anim.align(this.world, g);
        sfx.place();
        burst(this.particles, g.x, g.y + g.size, 6, 'dot', PAL.cream, 2.5);
      } else sfx.nope();
    } else if (d.kind === 'pick') {
      this.wiggles.set(d.gear.id, this.time);
    } else {
      const g = this.world.gearAt(p);
      if (g) {
        this.pendingChain = g.id;
        sfx.button();
      }
    }
  }

  // ---------------------------------------------------------------- draw

  draw(ctx: Ctx): void {
    const w = this.world;
    const sol = w.solve();
    const t = this.time;
    const lv = this.level;
    drawSky(ctx, t, { moonX: lv.moonX });
    for (const d of lv.decor) drawDecor(ctx, d, t);
    for (const a of this.arts) a.back(ctx, t);
    drawPanel(ctx, lv.build);
    for (const o of lv.obstacles ?? []) drawRock(ctx, o);
    for (const a of this.arts) a.mid(ctx, t);
    drawWheelStand(ctx, lv.motor.x, lv.motor.y);
    for (const m of w.emptyAxles()) drawSocket(ctx, m.x, m.y, t);
    drawGears(ctx, w, sol, this.anim, {
      time: t,
      wiggle: (g) => {
        const s = this.wiggles.get(g.id);
        if (s === undefined || t - s > 0.4) return 0;
        return Math.sin((t - s) * 40) * 0.12 * (1 - (t - s) / 0.4);
      },
      overlay: (g, a) => this.arts.forEach((art) => art.overlay(ctx, g, a)),
      strain: this.stalled,
    });
    for (const a of this.arts) a.front(ctx, t);
    lv.babies.forEach((g, i) => {
      const mood = this.moodOf(i);
      const part = this.parts[g.part];
      g.xs.forEach((x, k) => drawMochi(ctx, x, g.y, ART * g.scale, mood, k, t));
      if (g.bowl) drawBowl(ctx, g.bowl, part.delivered);
      if (mood === 'wait' && !part.won) drawWish(ctx, g.wish.x, g.wish.y, t, g.wishIcon);
    });
    if (t < this.hintUntil) this.drawHint(ctx);
    this.drawPendingChain(ctx);
    drawAtmosphere(ctx, t, { warm: [{ x: lv.motor.x, y: lv.motor.y, r: 6 }, ...lv.babies.map((g) => ({ x: g.wish.x, y: g.y - 1.5, r: 4 }))] });

    for (const b of this.hud) drawButton(ctx, b, t, b.icon === 'hint' && t > 25 && !this.won);
    this.drawProgress(ctx);
    drawDock(ctx, this.slots, w.tray, t, (k) => {
      const s = this.slotWiggle.get(k);
      return s !== undefined && t - s < 0.4 ? Math.sin((t - s) * 40) * 0.15 : 0;
    });
    this.drawDrag(ctx);
    drawParticles(ctx, this.particles);
    if (this.overlay) this.drawOverlay(ctx);
  }

  /** World icon plus this world's three level dots. */
  private drawProgress(ctx: Ctx): void {
    const lv = this.level;
    const inWorld = LEVELS.map((l, i) => ({ l, i })).filter((e) => e.l.world === lv.world);
    rrect(ctx, 14.1, 0.85, 3.8, 1.2, 0.6);
    ctx.fillStyle = PAL.hud;
    ctx.fill();
    drawWorldIcon(ctx, WORLDS[lv.world].icon, 14.85, 1.45, 1.05, this.time);
    inWorld.forEach((e, k) => {
      const x = 16.05 + k * 0.6;
      const cur = e.i === this.index;
      circ(ctx, NORMAL, x, 1.45, cur ? 0.2 : 0.16, cur ? PAL.mint : isDone(e.l.id) ? PAL.cream : '#4A447D');
    });
  }

  private drawDrag(ctx: Ctx): void {
    const d = this.drag;
    const t = this.time;
    if (d?.kind === 'gear') {
      if (d.place) drawGear(ctx, d.place.x, d.place.y, d.size, 0, GEAR_COLORS[d.size], { alpha: 0.45, shadow: false });
      const bad = !d.place && !this.onDock(d.p);
      drawGear(ctx, d.p.x, d.p.y, d.size, t * 0.5, GEAR_COLORS[d.size], { alpha: 0.92, outline: bad ? PAL.danger : undefined });
    } else if (d?.kind === 'chain') {
      const g = this.world.gearAt(d.p);
      if (g) this.ring(ctx, g, 0.45, 1);
      drawTrayItem(ctx, 'chain', d.p.x, d.p.y, t, 1);
    }
  }

  private ring(ctx: Ctx, g: Gear, extra: number, alpha: number): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.size + extra, 0, TAU);
    ctx.lineWidth = 0.14;
    ctx.strokeStyle = PAL.mint;
    ctx.stroke();
    ctx.restore();
  }

  private drawPendingChain(ctx: Ctx): void {
    if (this.pendingChain === null) return;
    const w = this.world;
    const g = w.gear(this.pendingChain);
    if (!g) return;
    const t = this.time;
    for (const o of w.gears) if (w.canChain(g.id, o.id)) this.ring(ctx, o, 0.45 + Math.sin(t * 6) * 0.12, 0.85);
    this.ring(ctx, g, 0.45, 1);
    drawChainLine(ctx, g, this.pointer, t);
  }

  private drawHint(ctx: Ctx): void {
    const t = this.time;
    const a = 0.35 + Math.sin(t * 6) * 0.15;
    const sol = this.level.solution;
    for (const g of sol.gears) {
      drawGear(ctx, g.x, g.y, g.size, 0, GEAR_COLORS[g.size], { alpha: a, shadow: false });
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 0.4 + ((t * 1.5) % 1) * (g.size + 0.4), 0, TAU);
      ctx.lineWidth = 0.1;
      ctx.strokeStyle = PAL.mint;
      ctx.stroke();
      ctx.restore();
    }
    for (const [p, q] of sol.chains ?? []) {
      const size = (pt: Pt) => this.world.gearAt(pt)?.size ?? sol.gears.find((g) => dist(g, pt) < 0.01)?.size ?? 1;
      drawChain(ctx, p, size(p), q, size(q), t, a + 0.2);
    }
  }

  private drawOverlay(ctx: Ctx): void {
    const o = this.overlay!;
    const a = Math.min(1, o.t * 3);
    ctx.save();
    ctx.globalAlpha = a * 0.6;
    ctx.fillStyle = '#0B0826';
    ctx.fillRect(0, 0, 32, 20);
    ctx.restore();
    const s = Math.min(1, o.t * 2.5);
    const bounce = 1 + Math.sin(Math.min(o.t * 6, Math.PI)) * 0.2;
    ctx.save();
    ctx.globalAlpha = a;
    drawStar(ctx, 16, 7.4, 2.8 * s * bounce, Math.sin(o.t * 2) * 0.08);
    ctx.restore();
    if (o.t > 0.4) for (const b of o.buttons) drawButton(ctx, b, this.time, b.icon === 'next');
  }
}
