import { describe, expect, it } from 'vitest';
import { FlingerSim, makePart, stepParts, type BridgeSim, type RatioOf } from '../src/engine/parts';
import { machineRatio } from '../src/engine/goals';
import { MOTOR_SPEED, type FlingerDef, type GearSize, type LevelDef } from '../src/engine/types';
import { meshAngle, World } from '../src/engine/world';
import { LEVELS } from '../src/levels';

const level = (id: string): LevelDef => LEVELS.find((l) => l.id === id)!;

const bare = (over: Partial<LevelDef> = {}): LevelDef => ({
  id: 't',
  world: 0,
  build: { x: 0, y: 0, w: 32, h: 18 },
  parts: [],
  babies: [],
  decor: [],
  moonX: 0,
  motor: { x: 5, y: 9, size: 2, dir: 1 },
  machines: [],
  tray: { s: 9, m: 9, l: 9, chain: 9 },
  solution: { gears: [] },
  ...over,
});

const place = (w: World, size: GearSize, x: number, y: number) => {
  const pl = w.findPlacement(size, { x, y });
  expect(pl).not.toBeNull();
  return w.placeGear(size, pl!)!;
};

const omega = (w: World, id: number) => w.solve().states.get(id)!.omega;

function applySolution(w: World): void {
  for (const g of w.level.solution.gears) {
    const pl = w.findPlacement(g.size, g);
    expect(pl, `placement of ${JSON.stringify(g)}`).not.toBeNull();
    expect(pl!.x).toBeCloseTo(g.x, 6);
    expect(pl!.y).toBeCloseTo(g.y, 6);
    expect(w.placeGear(g.size, pl!), `place ${JSON.stringify(g)}`).not.toBeNull();
  }
  for (const [a, b] of w.level.solution.chains ?? []) {
    const ga = w.gearAt(a)!;
    const gb = w.gearAt(b)!;
    expect(w.addChain(ga.id, gb.id)).not.toBeNull();
  }
}

describe('solver', () => {
  it('meshing gears turn opposite ways, scaled by size', () => {
    const w = new World(bare());
    const s = place(w, 1, 8.2, 9.3);
    expect(Math.hypot(s.x - 5, s.y - 9)).toBeCloseTo(3);
    expect(omega(w, s.id)).toBeCloseTo(-2 * MOTOR_SPEED);
    w.removeGear(s.id);
    place(w, 2, 9, 9);
    const l = place(w, 3, 14, 9);
    expect(omega(w, l.id)).toBeCloseTo((2 / 3) * MOTOR_SPEED);
  });

  it('chains keep the direction', () => {
    const w = new World(bare());
    const far = place(w, 1, 20, 9);
    expect(w.solve().states.get(far.id)!.powered).toBe(false);
    w.addChain(w.motor.id, far.id);
    expect(omega(w, far.id)).toBeCloseTo(2 * MOTOR_SPEED);
  });

  it('a loop of three meshing gears jams', () => {
    const w = new World(bare());
    place(w, 2, 9, 9);
    // 4 away from both gears: forms a triangle of three meshing gears.
    place(w, 2, 7, 9 - Math.sqrt(12));
    const sol = w.solve();
    expect(sol.jammed).toBe(true);
    expect([...sol.states.values()].every((s) => s.omega === 0)).toBe(true);
  });

  it('rejects overlapping gears and scraping teeth', () => {
    const w = new World(bare());
    expect(w.isValidSpot(2, 8, 9)).toBe(false);
    expect(w.isValidSpot(2, 9.2, 9)).toBe(false);
    expect(w.isValidSpot(2, 9.6, 9)).toBe(true);
  });

  it('removing a gear returns it and its chains to the tray', () => {
    const w = new World(bare());
    const g = place(w, 1, 20, 9);
    w.addChain(w.motor.id, g.id);
    expect(w.tray.s).toBe(8);
    expect(w.tray.chain).toBe(8);
    w.removeGear(g.id);
    expect(w.tray.s).toBe(9);
    expect(w.tray.chain).toBe(9);
    expect(w.chains).toHaveLength(0);
  });

  it('meshAngle turns the driven gear by the tooth ratio', () => {
    const w = new World(bare());
    const g = place(w, 1, 8, 9);
    for (const a of [0, 0.7, 2.3]) {
      const b = meshAngle(w.motor, a, g);
      const b2 = meshAngle(w.motor, a + 0.1, g);
      expect(b2 - b).toBeCloseTo(-0.2);
    }
  });
});

function runLevel(w: World, seconds = 30) {
  const parts = w.level.parts.map(makePart);
  const ratio: RatioOf = (a) => machineRatio(w, w.solve(), a);
  const events: string[] = [];
  let stalled = false;
  for (let i = 0; i < seconds * 60 && !parts.every((p) => p.won); i++) {
    stalled = stepParts(parts, 1 / 60, ratio) || stalled;
    for (const p of parts) events.push(...p.takeEvents().map((e) => e.kind));
  }
  return { parts, won: parts.every((p) => p.won), events, stalled };
}

const chain = (w: World, a: { x: number; y: number }, b: { x: number; y: number }) => w.addChain(w.gearAt(a)!.id, w.gearAt(b)!.id);

describe('levels', () => {
  it('have unique ids, 5 worlds of 3', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    for (let wi = 0; wi < 5; wi++) expect(LEVELS.filter((l) => l.world === wi)).toHaveLength(3);
  });

  for (const level of LEVELS) {
    it(`${level.id}: nothing happens at start, reference solution feeds the babies`, () => {
      expect(runLevel(new World(level)).won).toBe(false);
      const w = new World(level);
      applySolution(w);
      expect(w.solve().jammed).toBe(false);
      const r = runLevel(w);
      expect(r.stalled).toBe(false);
      expect(r.won).toBe(true);
    });
  }

  it('w1-2: one big gear turns the winch the wrong way', () => {
    const w = new World(level('w1-2'));
    place(w, 2, 21, 11.5);
    const r = runLevel(w, 8);
    expect(r.won).toBe(false);
    expect(r.events).toContain('thump');
  });

  it('w1-3: the rock blocks the short way', () => {
    const w = new World(level('w1-3'));
    expect(w.isValidSpot(2, 10.5, 12)).toBe(false);
  });

  it('w2-2: a chain straight from the wheel sends the seeds into the pond', () => {
    const w = new World(level('w2-2'));
    expect(chain(w, w.motor, { x: 27, y: 6.4 })).not.toBeNull();
    const r = runLevel(w, 10);
    expect(r.won).toBe(false);
    expect(r.events).toContain('splash');
    expect(r.events).not.toContain('catch');
  });

  it('w2-3: the chain is too short to reach directly; relaying without a flip goes the wrong way', () => {
    const w = new World(level('w2-3'));
    expect(chain(w, w.motor, { x: 29.5, y: 4.4 })).toBeNull();
    expect(chain(w, w.motor, { x: 16, y: 3.6 })).not.toBeNull();
    expect(chain(w, { x: 16, y: 3.6 }, { x: 29.5, y: 4.4 })).not.toBeNull();
    const r = runLevel(w, 10);
    expect(r.won).toBe(false);
    expect(r.events).toContain('splash');
  });

  it('w3-1 / w3-3: only a fast clockwise spin reaches the babies', () => {
    for (const id of ['w3-1', 'w3-3']) {
      const def = level(id).parts[0] as FlingerDef;
      const run = (ratio: number) => {
        const sim = new FlingerSim(def);
        for (let i = 0; i < 1200 && !sim.won; i++) sim.step(1 / 60, () => ratio);
        return sim;
      };
      expect(run(3).won, id).toBe(true);
      for (const r of [1.5, 1, -3]) expect(run(r).delivered, `${id} ratio ${r}`).toBe(0);
    }
  });

  it('w3-2 / w5-2: a fast small gear fits too, but the heavy load stalls it', () => {
    for (const id of ['w3-2', 'w5-2']) {
      const part = makePart(level(id).parts[0]);
      expect(part.stalls(() => 1), id).toBe(true);
      expect(part.stalls(() => 2 / 3), id).toBe(false);
      const w = new World(level(id));
      place(w, 2, 10, 12.8);
      const g = place(w, 1, 13, 12.8);
      expect(g.axle, id).toBe(level(id).machines[0].id);
      const r = runLevel(w, 5);
      expect(r.stalled, id).toBe(true);
      expect(r.won, id).toBe(false);
    }
  });

  it('w4-1: one gear sends the lift down into the stop', () => {
    const w = new World(level('w4-1'));
    place(w, 2, 11, 11.5);
    const r = runLevel(w, 6);
    expect(r.won).toBe(false);
    expect(r.events).toContain('clunk');
  });

  it('w4-2: chaining straight from the wheel pulls the plank the wrong way', () => {
    const w = new World(level('w4-2'));
    expect(chain(w, w.motor, { x: 16.4, y: 14.6 })).not.toBeNull();
    const r = runLevel(w, 6);
    expect(r.won).toBe(false);
    expect(r.events).toContain('clunk');
  });

  it('w4-3: both halves the same way only closes one side', () => {
    const w = new World(level('w4-3'));
    chain(w, w.motor, { x: 15.6, y: 14.6 });
    chain(w, w.motor, { x: 24.4, y: 14.6 });
    const r = runLevel(w, 8);
    expect(r.won).toBe(false);
    expect((r.parts[0] as BridgeSim).done).toEqual([false, true]);
  });

  it('w5-1 / w5-3: turning the snail cam the wrong way jams everything', () => {
    const w1 = new World(level('w5-1'));
    place(w1, 1, 10, 11.5);
    place(w1, 1, 12, 11.5);
    expect(runLevel(w1, 5).stalled).toBe(true);
    const w3 = new World(level('w5-3'));
    place(w3, 3, 12, 12);
    chain(w3, w3.motor, { x: 21.6, y: 6 });
    const r = runLevel(w3, 5);
    expect(r.stalled).toBe(true);
    expect(r.parts[1].delivered).toBe(0);
  });

  it('a sloppy loose gear swings around to mesh a new gear', () => {
    const w = new World(level('w3-1'));
    const idler = place(w, 2, 10.3, 13);
    const pl = w.findPlacement(1, { x: 13.5, y: 12 });
    expect(pl?.axle).toBe('flinger');
    expect(pl?.nudge?.id).toBe(idler.id);
    w.placeGear(1, pl!);
    expect(runLevel(w).won).toBe(true);
  });
});
