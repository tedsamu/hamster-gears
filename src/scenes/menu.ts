import { isMuted, sfx, toggleMute } from '../audio';
import type { Pt } from '../engine/types';
import type { Gear } from '../engine/world';
import { LEVELS, WORLDS } from '../levels';
import { isDone, isUnlocked } from '../progress';
import { drawAtmosphere, drawFairyLights, drawSky } from '../render/backdrop';
import { ART, drawMochi } from '../render/characters';
import { drawHamsterWheel, drawWheelStand } from '../render/gears';
import { circ, NORMAL, PAL, rrect, SHADOW_DY, type Ctx } from '../render/paint';
import { drawButton, drawIcon, drawStar, drawWorldIcon, hit, type Button } from '../render/ui';
import type { App, Scene } from './scene';

interface LevelButton {
  x: number;
  y: number;
  r: number;
  index: number;
}

const COL_X = (w: number) => 13.3 + w * 4.1;
const CARD_TOP = 1.3;
const CARD_H = 11.6;

export class MenuScene implements Scene {
  private time = 0;
  private buttons: LevelButton[] = [];
  private mute: Button;
  private wiggle = new Map<number, number>();
  private wheel: Gear = { id: 0, x: 6, y: 10.2, size: 3, fixed: true, axle: 'motor' };

  constructor(private app: App) {
    this.mute = { x: 1.5, y: 1.45, r: 0.8, icon: isMuted() ? 'mute' : 'sound', fill: PAL.hud, action: () => this.toggle() };
    for (let w = 0; w < WORLDS.length; w++) {
      LEVELS.map((l, i) => ({ l, i }))
        .filter((e) => e.l.world === w)
        .forEach((e, k) => this.buttons.push({ x: COL_X(w), y: 5.3 + k * 2.65, r: 1, index: e.i }));
    }
  }

  private toggle(): void {
    toggleMute();
    this.mute.icon = isMuted() ? 'mute' : 'sound';
    sfx.button();
  }

  private get nextIndex(): number {
    const i = LEVELS.findIndex((l) => !isDone(l.id));
    return i < 0 ? -1 : i;
  }

  update(dt: number): void {
    this.time += dt;
  }

  down(p: Pt): void {
    if (hit(this.mute, p)) return this.mute.action();
    const b = this.buttons.find((b) => hit(b, p));
    if (!b) return;
    if (isUnlocked(b.index)) {
      sfx.button();
      this.app.goLevel(b.index);
    } else {
      sfx.nope();
      this.wiggle.set(b.index, this.time);
    }
  }

  move(): void {}
  up(): void {}

  draw(ctx: Ctx): void {
    const t = this.time;
    drawSky(ctx, t, { moonX: 8.4 });
    drawWheelStand(ctx, this.wheel.x, this.wheel.y);
    drawHamsterWheel(ctx, this.wheel, t * 1.3, t, false);

    for (let w = 0; w < WORLDS.length; w++) this.drawWorld(ctx, w);
    for (const b of this.buttons) this.drawLevel(ctx, b);

    const allDone = LEVELS.every((l) => isDone(l.id));
    drawFairyLights(ctx, 11.6, 31.6, 13.9, 0.35, t);
    [17.4, 21.5, 25.6].forEach((x, i) => drawMochi(ctx, x, 16, ART * 1.1, allDone ? 'yay' : 'wait', i, t));

    drawAtmosphere(ctx, t, { warm: [{ x: 6, y: 10.2, r: 6 }] });
    drawButton(ctx, this.mute);
  }

  private drawWorld(ctx: Ctx, w: number): void {
    const x = COL_X(w);
    const open = isUnlocked(LEVELS.findIndex((l) => l.world === w));
    rrect(ctx, x - 1.75, CARD_TOP + SHADOW_DY * 1.5, 3.5, CARD_H, 1.1);
    ctx.fillStyle = PAL.shadow;
    ctx.fill();
    rrect(ctx, x - 1.75, CARD_TOP, 3.5, CARD_H, 1.1);
    ctx.fillStyle = PAL.panel;
    ctx.fill();
    ctx.lineWidth = 0.08;
    ctx.strokeStyle = open ? WORLDS[w].color : '#3A3470';
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = open ? 1 : 0.35;
    drawWorldIcon(ctx, WORLDS[w].icon, x, 2.7, 1.9, open ? this.time : 0);
    ctx.restore();
  }

  private drawLevel(ctx: Ctx, b: LevelButton): void {
    const t = this.time;
    const open = isUnlocked(b.index);
    const done = isDone(LEVELS[b.index].id);
    const next = b.index === this.nextIndex;
    const ws = this.wiggle.get(b.index);
    const wig = ws !== undefined && t - ws < 0.4 ? Math.sin((t - ws) * 40) * 0.15 : 0;
    const s = next ? 1 + Math.sin(t * 4) * 0.06 : 1;
    const x = b.x + wig;
    const color = WORLDS[LEVELS[b.index].world].color;
    circ(ctx, NORMAL, x, b.y + SHADOW_DY, b.r * s, PAL.shadow);
    circ(ctx, NORMAL, x, b.y, b.r * s, open ? (done ? color : PAL.hud) : '#24204A');
    if (open && !done) {
      ctx.beginPath();
      ctx.arc(x, b.y, b.r * s - 0.06, 0, Math.PI * 2);
      ctx.lineWidth = 0.1;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    if (!open) {
      drawIcon(ctx, 'lock', x, b.y, 0.75, '#6A5EA8');
      return;
    }
    const k = LEVELS.slice(0, b.index + 1).filter((l) => l.world === LEVELS[b.index].world).length;
    for (let i = 0; i < k; i++) circ(ctx, NORMAL, x - ((k - 1) * 0.36) / 2 + i * 0.36, b.y, 0.13, done ? PAL.ink : PAL.cream);
    if (done) drawStar(ctx, x + 0.72, b.y - 0.7, 0.42, 0.2);
  }
}
