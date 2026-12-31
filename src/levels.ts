import type { Bowl, Decor, LevelDef } from './engine/types';

export type WorldIcon = 'gears' | 'chain' | 'speed' | 'rack' | 'cam';

export interface WorldInfo {
  icon: WorldIcon;
  color: string;
}

/** Each world introduces one new idea; later worlds reuse the earlier ones. */
export const WORLDS: WorldInfo[] = [
  { icon: 'gears', color: '#36B8A9' },
  { icon: 'chain', color: '#9D8CF2' },
  { icon: 'speed', color: '#F28DB2' },
  { icon: 'rack', color: '#F6C04F' },
  { icon: 'cam', color: '#EE8A5C' },
];

// ------------------------------------------------------------------ scenery helpers

function treehouseRight(y: number, plankX = 20.2): Decor[] {
  return [
    { k: 'tree', x: 27.7, top: y - 2.2, w: 1.5, back: [[24.4, y - 3.3, 2.1], [27.6, y - 4.7, 2.7], [30.6, y - 2.8, 2.2], [27.2, y - 1.8, 1.6]], front: [[23.6, y - 3.9, 1.2], [26.5, y - 5.5, 1.4]] },
    { k: 'plank', x: plankX, y, w: 32 - plankX, lights: true },
    { k: 'hut', x: 30.3, y },
  ];
}

function treehouseLeft(y: number): Decor[] {
  return [
    { k: 'tree', x: 4.3, top: y - 2.2, w: 1.5, back: [[7.6, y - 3.3, 2.1], [4.4, y - 4.7, 2.7], [1.4, y - 2.8, 2.2], [4.8, y - 1.8, 1.6]], front: [[8.4, y - 3.9, 1.2], [5.5, y - 5.5, 1.4]] },
    { k: 'plank', x: 0, y, w: 11.8, lights: true },
    { k: 'hut', x: 1.7, y },
  ];
}

function groundTree(x: number, top: number): Decor {
  return { k: 'tree', x, top, w: 1.2, back: [[x - 1.4, top - 1, 1.8], [x + 0.8, top - 2, 2.3], [x + 2.2, top - 0.4, 1.6]], front: [[x - 0.2, top - 2.2, 1.1]] };
}

const bowl = (x: number, y: number, w: number): Bowl => ({ x, y, w });

// ------------------------------------------------------------------ levels

export const LEVELS: LevelDef[] = [
  // ============ World 1 · Gears: connect, and every gear flips the direction.
  {
    id: 'w1-1',
    world: 0,
    motor: { x: 6, y: 11.5, size: 3, dir: 1 },
    machines: [{ id: 'winch', x: 15, y: 11.5, gear: 2 }],
    build: { x: 2.2, y: 7.6, w: 15.6, h: 7.6 },
    tray: { m: 1 },
    parts: [{ kind: 'elevator', axle: 'winch', drum: { x: 15, y: 11.5 }, side: 1, pulleyY: 3.4, startY: 11.2, topY: 7.2 }],
    babies: [{ xs: [22.1, 24.2, 26.3], y: 7.2, scale: 1.2, part: 0, wish: { x: 23.7, y: 3.6 } }],
    decor: treehouseRight(7.2),
    moonX: 11.5,
    solution: { gears: [{ x: 11, y: 11.5, size: 2 }] },
  },
  {
    // Mirrored: the rope leaves the left of the drum, so it must turn the other way. Two small gears, not one big.
    id: 'w1-2',
    world: 0,
    motor: { x: 26, y: 11.5, size: 3, dir: 1 },
    machines: [{ id: 'winch', x: 17, y: 11.5, gear: 2 }],
    build: { x: 14.4, y: 7.6, w: 15.4, h: 7.6 },
    tray: { s: 2, m: 1 },
    parts: [{ kind: 'elevator', axle: 'winch', drum: { x: 17, y: 11.5 }, side: -1, pulleyY: 3.4, startY: 11.2, topY: 7.2 }],
    babies: [{ xs: [6.2, 8.3, 10.4], y: 7.2, scale: 1.2, part: 0, wish: { x: 7.6, y: 3.6 } }],
    decor: treehouseLeft(7.2),
    moonX: 22,
    solution: {
      gears: [
        { x: 22, y: 11.5, size: 1 },
        { x: 20, y: 11.5, size: 1 },
      ],
    },
  },
  {
    // Around the rock: an odd number of gears is needed.
    id: 'w1-3',
    world: 0,
    motor: { x: 5.5, y: 12, size: 3, dir: 1 },
    machines: [{ id: 'winch', x: 18.5, y: 8, gear: 2 }],
    build: { x: 1.8, y: 5.4, w: 15.2, h: 10 },
    obstacles: [{ x: 9.8, y: 10.6, w: 3.2, h: 4.8 }],
    tray: { s: 2, m: 2 },
    parts: [{ kind: 'elevator', axle: 'winch', drum: { x: 18.5, y: 8 }, side: 1, pulleyY: 3, startY: 13.2, topY: 9.6 }],
    babies: [{ xs: [25.4, 27.3, 29.2], y: 9.6, scale: 1.2, part: 0, wish: { x: 26.8, y: 6 } }],
    decor: [
      { k: 'cliff', x0: 23.4, x1: 32.5, y: 9.6 },
      { k: 'tree', x: 30.9, top: 6.4, w: 1.1, back: [[29.6, 5.2, 1.6], [31.6, 4.2, 2.1]], front: [[30.6, 3.8, 1]] },
      { k: 'lantern', x: 24.2, y: 9.6 },
    ],
    moonX: 12,
    solution: {
      gears: [
        { x: 8.5, y: 8, size: 2 },
        { x: 11.5, y: 8, size: 1 },
        { x: 14.5, y: 8, size: 2 },
      ],
    },
  },

  // ============ World 2 · Chains: reach far, and keep the direction.
  {
    id: 'w2-1',
    world: 1,
    motor: { x: 5.5, y: 11.8, size: 3, dir: 1 },
    machines: [{ id: 'roller', x: 17.5, y: 6.4, gear: 1 }],
    build: { x: 1.8, y: 7.6, w: 12, h: 7.8 },
    tray: { chain: 1 },
    parts: [{ kind: 'conveyor', axle: 'roller', left: { x: 17.5, y: 6.4 }, right: { x: 25.5, y: 6.4 }, hopper: { x: 21.5, y: 4.4 }, toBowl: 1, bowl: bowl(27.2, 8.5, 2.6), pond: { x0: 14.4, x1: 19.4, y: 15.5 }, need: 4 }],
    babies: [{ xs: [26.15, 27.2, 28.25], y: 9.2, scale: 0.95, part: 0, bowl: bowl(27.2, 8.6, 2.6), wish: { x: 27.9, y: 5.6 } }],
    decor: [
      { k: 'tree', x: 30.2, top: 4.6, w: 1.3, back: [[28.4, 3.4, 1.8], [30.6, 2.4, 2.3]], front: [[29.6, 1.9, 1.1]] },
      { k: 'pond', x0: 14.4, x1: 19.4, y: 15.5 },
      { k: 'reeds', x: 19.8, y: 16 },
      { k: 'post', x: 31.2, top: 9.2 },
      { k: 'plank', x: 25.6, y: 9.2, w: 6.4, lights: true },
    ],
    moonX: 10,
    solution: { gears: [], chains: [[{ x: 5.5, y: 11.8 }, { x: 17.5, y: 6.4 }]] },
  },
  {
    // A chain keeps the direction, which is the wrong way here: add one gear first.
    id: 'w2-2',
    world: 1,
    motor: { x: 5.5, y: 11.8, size: 3, dir: 1 },
    machines: [{ id: 'roller', x: 27, y: 6.4, gear: 1 }],
    build: { x: 1.8, y: 7.6, w: 12, h: 7.8 },
    tray: { s: 1, m: 1, chain: 1 },
    parts: [{ kind: 'conveyor', axle: 'roller', left: { x: 19.5, y: 6.4 }, right: { x: 27, y: 6.4 }, hopper: { x: 23.2, y: 4.4 }, toBowl: -1, bowl: bowl(17.6, 8.5, 2.6), pond: { x0: 25.8, x1: 33, y: 15.5 }, need: 4 }],
    babies: [{ xs: [16.55, 17.6, 18.65], y: 9.2, scale: 0.95, part: 0, bowl: bowl(17.6, 8.6, 2.6), wish: { x: 18.2, y: 5.4 } }],
    decor: [
      { k: 'tree', x: 16.2, top: 4, w: 1.4, back: [[13.6, 3.3, 2], [16.4, 2.1, 2.6], [19.2, 3.4, 1.9]], front: [[15.2, 1.8, 1.3]] },
      { k: 'pond', x0: 25.8, x1: 33, y: 15.5 },
      { k: 'reeds', x: 25.2, y: 16 },
      { k: 'post', x: 19.8, top: 9.2 },
      { k: 'plank', x: 14.6, y: 9.2, w: 5.6, lights: true },
    ],
    moonX: 9.5,
    solution: {
      gears: [{ x: 10.5, y: 11.8, size: 2 }],
      chains: [[{ x: 10.5, y: 11.8 }, { x: 27, y: 6.4 }]],
    },
  },
  {
    // Chains are only so long: relay through the gear on the post. And flip the direction.
    id: 'w2-3',
    world: 1,
    motor: { x: 5, y: 12.2, size: 3, dir: 1 },
    machines: [{ id: 'roller', x: 29.5, y: 4.4, gear: 1 }],
    fixedGears: [{ x: 16, y: 3.6, size: 1 }],
    build: { x: 1.6, y: 8.4, w: 11.4, h: 7.2 },
    chainMax: 14.5,
    tray: { s: 1, m: 1, chain: 2 },
    parts: [{ kind: 'conveyor', axle: 'roller', left: { x: 22.5, y: 4.4 }, right: { x: 29.5, y: 4.4 }, hopper: { x: 26, y: 3.2 }, toBowl: -1, bowl: bowl(20.4, 6.4, 2.6), pond: { x0: 27.6, x1: 33, y: 15.5 }, need: 4 }],
    babies: [{ xs: [19.35, 20.4, 21.45], y: 7.1, scale: 0.95, part: 0, bowl: bowl(20.4, 6.5, 2.6), wish: { x: 18.6, y: 4.4 } }],
    decor: [
      { k: 'post', x: 16, top: 3.6 },
      { k: 'post', x: 18.2, top: 7.1 },
      { k: 'plank', x: 17.4, y: 7.1, w: 6, lights: true },
      { k: 'pond', x0: 27.6, x1: 33, y: 15.5 },
      { k: 'reeds', x: 27, y: 16 },
      { k: 'lantern', x: 24.6, y: 16 },
    ],
    moonX: 9,
    solution: {
      gears: [{ x: 10, y: 12.2, size: 2 }],
      chains: [
        [{ x: 10, y: 12.2 }, { x: 16, y: 3.6 }],
        [{ x: 16, y: 3.6 }, { x: 29.5, y: 4.4 }],
      ],
    },
  },

  // ============ World 3 · Sizes: small gear = fast, big gear = strong.
  {
    id: 'w3-1',
    world: 2,
    motor: { x: 5.5, y: 12, size: 3, dir: 1 },
    machines: [{ id: 'flinger', x: 13.5, y: 12 }],
    build: { x: 1.8, y: 7.4, w: 14.4, h: 8.2 },
    tray: { s: 2, m: 2, l: 1 },
    parts: [{ kind: 'flinger', axle: 'flinger', pos: { x: 13.5, y: 12 }, armR: 2, launchK: 4.14, pond: { x0: 17.6, x1: 24.2, y: 15.5 }, island: { x0: 24.2, x1: 30, y: 13.4 }, bowl: bowl(27, 13, 3.2), need: 3 }],
    babies: [{ xs: [25.85, 27, 28.15], y: 13.4, scale: 0.95, part: 0, bowl: bowl(27, 13.05, 3.2), wish: { x: 27.5, y: 9.4 } }],
    decor: [
      { k: 'pond', x0: 17.6, x1: 32.5, y: 15.5 },
      { k: 'tree', x: 29.6, top: 9.6, w: 0.9, back: [[28.4, 8.6, 1.5], [30.3, 7.6, 1.9], [31.6, 9.2, 1.4]], front: [[29.4, 7.4, 1]] },
      { k: 'island', x0: 24.2, x1: 30, y: 13.4 },
      { k: 'reeds', x: 17.1, y: 16 },
      { k: 'reeds', x: 24, y: 15.8 },
      { k: 'post', x: 24.8, top: 10.2, bottom: 13.7, w: 0.25 },
      { k: 'lights', x0: 24.8, x1: 29.2, y: 10.4, sag: 0.5 },
    ],
    moonX: 21,
    solution: {
      gears: [
        { x: 10.5, y: 12, size: 2 },
        { x: 13.5, y: 12, size: 1 },
      ],
    },
  },
  {
    // A giant pumpkin seed: too heavy for a fast gear. Bean needs a big gear on the winch to be strong.
    id: 'w3-2',
    world: 2,
    motor: { x: 6, y: 12.8, size: 2, dir: 1 },
    machines: [{ id: 'winch', x: 13, y: 12.8 }],
    build: { x: 1.8, y: 8.4, w: 13.2, h: 7.2 },
    tray: { s: 1, m: 1, l: 1 },
    parts: [{ kind: 'elevator', axle: 'winch', drum: { x: 13, y: 12.8 }, side: 1, pulleyY: 3.8, startY: 10.6, topY: 7.4, heavy: 0.75 }],
    babies: [{ xs: [21.4, 23.5, 25.6], y: 7.4, scale: 1.2, part: 0, wish: { x: 23, y: 3.8 } }],
    decor: treehouseRight(7.4, 18.2),
    moonX: 10,
    solution: {
      gears: [
        { x: 9, y: 12.8, size: 1 },
        { x: 13, y: 12.8, size: 3 },
      ],
    },
  },
  {
    // Long throw: the flinger is out of reach, so chain it, and keep it fast.
    id: 'w3-3',
    world: 2,
    motor: { x: 5.5, y: 12, size: 3, dir: 1 },
    machines: [{ id: 'flinger', x: 16.5, y: 9.5 }],
    build: { x: 1.8, y: 7.4, w: 11, h: 8.2 },
    tray: { s: 1, m: 1, l: 1, chain: 1 },
    parts: [{ kind: 'flinger', axle: 'flinger', pos: { x: 16.5, y: 9.5 }, armR: 2, launchK: 3.8, pond: { x0: 18.5, x1: 25.5, y: 15.5 }, island: { x0: 25.5, x1: 32.5, y: 12.4 }, bowl: bowl(29, 12, 3.2), need: 3 }],
    babies: [{ xs: [27.85, 29, 30.15], y: 12.4, scale: 0.95, part: 0, bowl: bowl(29, 12.05, 3.2), wish: { x: 29.4, y: 8.4 } }],
    decor: [
      { k: 'post', x: 16.5, top: 9.5, w: 0.5 },
      { k: 'pond', x0: 18.5, x1: 25.8, y: 15.5 },
      { k: 'cliff', x0: 25.5, x1: 32.5, y: 12.4 },
      { k: 'tree', x: 31.3, top: 8.6, w: 1, back: [[30.2, 7.4, 1.6], [31.9, 6.6, 1.8]], front: [[31, 6.2, 0.9]] },
      { k: 'lantern', x: 26.3, y: 12.4 },
      { k: 'reeds', x: 18, y: 16 },
    ],
    moonX: 20,
    solution: { gears: [{ x: 16.5, y: 9.5, size: 1 }], chains: [[{ x: 5.5, y: 12 }, { x: 16.5, y: 9.5 }]] },
  },

  // ============ World 4 · Racks: a gear pushes a toothed bar.
  {
    // The rack is on the right of the gear: turning clockwise pushes it down.
    id: 'w4-1',
    world: 3,
    motor: { x: 6, y: 11.5, size: 3, dir: 1 },
    machines: [{ id: 'pinion', x: 15, y: 11.5, gear: 2 }],
    build: { x: 2.2, y: 7.6, w: 13.2, h: 7.6 },
    tray: { s: 2, m: 1 },
    parts: [{ kind: 'lift', axle: 'pinion', pinion: { x: 15, y: 11.5 }, pinionR: 2, side: 1, startY: 12.4, topY: 7.2, bottomY: 13.6, x0: 16.9, x1: 19.8 }],
    babies: [{ xs: [22.1, 24.2, 26.3], y: 7.2, scale: 1.2, part: 0, wish: { x: 23.7, y: 3.6 } }],
    decor: treehouseRight(7.2, 19.8),
    moonX: 11,
    solution: {
      gears: [
        { x: 10, y: 11.5, size: 1 },
        { x: 12, y: 11.5, size: 1 },
      ],
    },
  },
  {
    // The bridge plank lies under the gear: chain to it, and flip the direction so it slides out.
    id: 'w4-2',
    world: 3,
    motor: { x: 6.2, y: 9, size: 3, dir: 1 },
    machines: [{ id: 'pinion', x: 16.4, y: 14.6, gear: 1 }],
    build: { x: 1.8, y: 4.6, w: 12.6, h: 8.8 },
    tray: { s: 1, m: 1, chain: 1 },
    parts: [{ kind: 'bridge', racks: [{ axle: 'pinion', pinion: { x: 16.4, y: 14.6 }, pinionR: 1, x0: 9.4, x1: 17.4, extend: 1, travel: 6.8 }], cart: { x0: 8.2, x1: 26.4 } }],
    babies: [{ xs: [27.8, 29, 30.2], y: 16, scale: 0.95, part: 0, wish: { x: 29.2, y: 12.2 } }],
    decor: [
      { k: 'pond', x0: 17.4, x1: 24.2, y: 15.5 },
      groundTree(29.6, 10.4),
      { k: 'reeds', x: 24.5, y: 16 },
      { k: 'lantern', x: 25.6, y: 16 },
    ],
    moonX: 20,
    solution: { gears: [{ x: 11.2, y: 9, size: 2 }], chains: [[{ x: 11.2, y: 9 }, { x: 16.4, y: 14.6 }]] },
  },
  {
    // Two bridge halves have to meet in the middle: each needs its own direction.
    id: 'w4-3',
    world: 3,
    motor: { x: 6.2, y: 9, size: 3, dir: 1 },
    machines: [
      { id: 'pinA', x: 15.6, y: 14.6, gear: 1 },
      { id: 'pinB', x: 24.4, y: 14.6, gear: 1 },
    ],
    build: { x: 1.8, y: 4.6, w: 12.6, h: 8.8 },
    tray: { s: 1, m: 1, chain: 2 },
    parts: [
      {
        kind: 'bridge',
        racks: [
          { axle: 'pinA', pinion: { x: 15.6, y: 14.6 }, pinionR: 1, x0: 9.6, x1: 16.6, extend: 1, travel: 4 },
          { axle: 'pinB', pinion: { x: 24.4, y: 14.6 }, pinionR: 1, x0: 23.4, x1: 29.4, extend: -1, travel: 3.6 },
        ],
        cart: { x0: 8.2, x1: 27.4 },
      },
    ],
    babies: [{ xs: [28.8, 30, 31.2], y: 16, scale: 0.95, part: 0, wish: { x: 29.8, y: 12.2 } }],
    decor: [
      { k: 'pond', x0: 16.8, x1: 23.2, y: 15.5 },
      groundTree(30, 10.4),
      { k: 'reeds', x: 16.2, y: 16 },
      { k: 'lantern', x: 26.6, y: 16 },
    ],
    moonX: 20,
    solution: {
      gears: [{ x: 11.2, y: 9, size: 2 }],
      chains: [
        [{ x: 11.2, y: 9 }, { x: 15.6, y: 14.6 }],
        [{ x: 6.2, y: 9 }, { x: 24.4, y: 14.6 }],
      ],
    },
  },

  // ============ World 5 · Cams: a snail-shaped wheel lifts a hammer. It only turns one way.
  {
    id: 'w5-1',
    world: 4,
    motor: { x: 6, y: 11.5, size: 3, dir: 1 },
    machines: [{ id: 'cam', x: 15, y: 11.5, gear: 2 }],
    build: { x: 2.2, y: 7.6, w: 13.2, h: 7.6 },
    tray: { s: 2, m: 1 },
    parts: [{ kind: 'cracker', axle: 'cam', cam: { x: 15, y: 11.5 }, dir: 1, r0: 1, lift: 1.2, shaftX: 17.7, nut: { x: 17.7, y: 14.35 }, nutR: 0.55, hits: 3, bowl: bowl(21.6, 15.3, 2.6) }],
    babies: [{ xs: [20.55, 21.6, 22.65], y: 16, scale: 0.95, part: 0, bowl: bowl(21.6, 15.35, 2.6), wish: { x: 22.2, y: 12.4 }, wishIcon: 'nut' }],
    decor: [groundTree(27, 9.5), { k: 'hut', x: 29.6, y: 16 }, { k: 'lantern', x: 24.8, y: 16 }],
    moonX: 11,
    solution: { gears: [{ x: 11, y: 11.5, size: 2 }] },
  },
  {
    // A giant walnut needs a heavy hammer: only a big gear on the cam is strong enough.
    id: 'w5-2',
    world: 4,
    motor: { x: 6, y: 12.8, size: 2, dir: 1 },
    machines: [{ id: 'cam', x: 13, y: 12.8 }],
    build: { x: 1.8, y: 8.4, w: 13.2, h: 7.2 },
    tray: { s: 1, m: 1, l: 1 },
    parts: [{ kind: 'cracker', axle: 'cam', cam: { x: 13, y: 12.8 }, dir: 1, r0: 1.3, lift: 1.4, shaftX: 16.8, nut: { x: 16.8, y: 14.05 }, nutR: 0.85, hits: 3, heavy: 0.75, lobes: 2, bowl: bowl(21.8, 15.3, 2.8) }],
    babies: [{ xs: [20.7, 21.8, 22.9], y: 16, scale: 0.95, part: 0, bowl: bowl(21.8, 15.35, 2.8), wish: { x: 22.4, y: 12.2 }, wishIcon: 'nut' }],
    decor: [groundTree(28.4, 9.5), { k: 'hut', x: 30.6, y: 16 }],
    moonX: 11,
    solution: {
      gears: [
        { x: 9, y: 12.8, size: 1 },
        { x: 13, y: 12.8, size: 3 },
      ],
    },
  },
  {
    // Breakfast factory: one hamster, two machines, each needing its own direction.
    id: 'w5-3',
    world: 4,
    motor: { x: 6, y: 12, size: 3, dir: 1 },
    machines: [
      { id: 'cam', x: 17, y: 12, gear: 2 },
      { id: 'roller', x: 21.6, y: 6, gear: 1 },
    ],
    build: { x: 1.8, y: 7.8, w: 14.6, h: 7.8 },
    tray: { s: 1, m: 1, l: 1, chain: 1 },
    parts: [
      { kind: 'cracker', axle: 'cam', cam: { x: 17, y: 12 }, dir: -1, r0: 1, lift: 1.2, shaftX: 19.7, nut: { x: 19.7, y: 14.35 }, nutR: 0.55, hits: 3, bowl: bowl(22.9, 15.3, 2.4) },
      { kind: 'conveyor', axle: 'roller', left: { x: 21.6, y: 6 }, right: { x: 28.6, y: 6 }, hopper: { x: 25.2, y: 4 }, toBowl: 1, bowl: bowl(30.2, 8.4, 2.4), need: 4 },
    ],
    babies: [
      { xs: [21.95, 22.9, 23.85], y: 16, scale: 0.85, part: 0, bowl: bowl(22.9, 15.35, 2.4), wish: { x: 24.2, y: 12.6 }, wishIcon: 'nut' },
      { xs: [29.25, 30.2, 31.15], y: 9.1, scale: 0.85, part: 1, bowl: bowl(30.2, 8.5, 2.4), wish: { x: 29.9, y: 4.6 } },
    ],
    decor: [
      { k: 'post', x: 29.4, top: 9.1 },
      { k: 'post', x: 31.6, top: 9.1 },
      { k: 'plank', x: 28.8, y: 9.1, w: 3.4, lights: true },
      { k: 'lantern', x: 26.6, y: 16 },
    ],
    moonX: 11,
    solution: {
      gears: [
        { x: 11, y: 12, size: 2 },
        { x: 14, y: 12, size: 1 },
      ],
      chains: [[{ x: 6, y: 12 }, { x: 21.6, y: 6 }]],
    },
  },
];
