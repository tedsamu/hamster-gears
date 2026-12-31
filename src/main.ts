import { unlockAudio } from './audio';
import type { Pt } from './engine/types';
import { LevelScene } from './scenes/level';
import { MenuScene } from './scenes/menu';
import { VIEW_H, VIEW_W } from './engine/types';
import type { App, Scene } from './scenes/scene';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const view = { s: 1, ox: 0, oy: 0, dpr: 1 };

function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(w * view.dpr);
  canvas.height = Math.round(h * view.dpr);
  view.s = Math.min(w / VIEW_W, h / VIEW_H);
  view.ox = (w - VIEW_W * view.s) / 2;
  view.oy = (h - VIEW_H * view.s) / 2;
}
window.addEventListener('resize', resize);
resize();

let scene: Scene;
const app: App = {
  goMenu: () => (scene = new MenuScene(app)),
  goLevel: (i) => (scene = new LevelScene(app, i)),
};
const startLevel = Number(new URLSearchParams(location.search).get('level'));
if (startLevel >= 1) app.goLevel(startLevel - 1);
else app.goMenu();

const toWorld = (e: PointerEvent): Pt => {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s };
};

let activePointer: number | null = null;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  unlockAudio();
  if (activePointer !== null) return;
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  scene.down(toWorld(e));
});
canvas.addEventListener('pointermove', (e) => {
  if (activePointer !== null && e.pointerId !== activePointer) return;
  scene.move(toWorld(e));
});
const end = (e: PointerEvent) => {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  scene.up(toWorld(e));
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

let last = performance.now();
function frame(now: number): void {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  scene.update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0B0826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = view.s * view.dpr;
  ctx.setTransform(k, 0, 0, k, view.ox * view.dpr, view.oy * view.dpr);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  scene.draw(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
