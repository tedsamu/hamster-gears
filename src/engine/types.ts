export interface Pt {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Pitch radius in world units. Teeth count is proportional (8 teeth per unit). */
export type GearSize = 1 | 2 | 3;
/** 1 = clockwise on screen, -1 = counter-clockwise. */
export type Dir = 1 | -1;
export type TrayKey = 's' | 'm' | 'l' | 'chain';

export const GEAR_SIZES: GearSize[] = [1, 2, 3];
export const SIZE_KEY: Record<GearSize, TrayKey> = { 1: 's', 2: 'm', 3: 'l' };
export const KEY_SIZE: Record<'s' | 'm' | 'l', GearSize> = { s: 1, m: 2, l: 3 };

export const TEETH_PER_UNIT = 8;
export const teethOf = (size: number): number => size * TEETH_PER_UNIT;
export const ADDENDUM = 0.22;
export const DEDENDUM = 0.26;
export const MESH_TOL = 0.04;
export const MOTOR_SPEED = 1.3;

/** Visible world, in world units (1 unit = gear pitch radius of a small gear). */
export const VIEW_W = 32;
export const VIEW_H = 20;
export const GROUND_Y = 16;

/** An axle that belongs to a machine. */
export interface MachineDef {
  id: string;
  x: number;
  y: number;
  /** Fixed gear on the axle. If omitted the player must place one. */
  gear?: GearSize;
}

export interface MotorDef {
  x: number;
  y: number;
  size: GearSize;
  dir: Dir;
}

export interface PlacedGearDef {
  x: number;
  y: number;
  size: GearSize;
}

export interface Bowl {
  x: number;
  /** Rim height. */
  y: number;
  w: number;
}

export interface Span {
  x0: number;
  x1: number;
  /** Surface height. */
  y: number;
}

export interface ElevatorDef {
  kind: 'elevator';
  axle: string;
  drum: Pt;
  /** Which side of the drum the rope leaves from: +1 right (clockwise lifts), -1 left. */
  side: Dir;
  pulleyY: number;
  /** Bottom of the basket at the start and at the goal. */
  startY: number;
  topY: number;
  /** Max speed ratio the hamster can manage with this load (heavy loads need slow, strong gearing). */
  heavy?: number;
}

export interface ConveyorDef {
  kind: 'conveyor';
  axle: string;
  left: Pt;
  right: Pt;
  hopper: Pt;
  /** Direction the top of the belt must move to reach the bowl. */
  toBowl: Dir;
  bowl: Bowl;
  pond?: Span;
  need: number;
}

export interface FlingerDef {
  kind: 'flinger';
  axle: string;
  pos: Pt;
  armR: number;
  /** Launch speed per unit of speed ratio. */
  launchK: number;
  pond: Span;
  island: Span;
  bowl: Bowl;
  need: number;
}

/** Vertical toothed bar next to a pinion, carrying a platform. */
export interface LiftDef {
  kind: 'lift';
  axle: string;
  pinion: Pt;
  pinionR: number;
  /** Rack on the right (+1) or left (-1) of the pinion. */
  side: Dir;
  startY: number;
  topY: number;
  bottomY: number;
  /** Horizontal extent of the platform. */
  x0: number;
  x1: number;
}

/** Horizontal toothed plank lying under a pinion; slides out to bridge a gap. */
export interface RackDef {
  axle: string;
  pinion: Pt;
  pinionR: number;
  /** Plank span when retracted. */
  x0: number;
  x1: number;
  /** Direction the plank slides out. */
  extend: Dir;
  travel: number;
}

export interface BridgeDef {
  kind: 'bridge';
  racks: RackDef[];
  /** Seed cart rolls from x0 to x1 once every plank is out. */
  cart: { x0: number; x1: number };
}

/** Snail cam lifting a drop hammer that cracks a nut. */
export interface CrackerDef {
  kind: 'cracker';
  axle: string;
  cam: Pt;
  /** The only direction the snail cam can turn. */
  dir: Dir;
  r0: number;
  lift: number;
  shaftX: number;
  /** Nut centre and radius. */
  nut: Pt;
  nutR: number;
  hits: number;
  bowl: Bowl;
  heavy?: number;
  /** Number of snail steps per turn (more = more hits per turn). */
  lobes?: number;
}

export type PartDef = ElevatorDef | ConveyorDef | FlingerDef | LiftDef | BridgeDef | CrackerDef;

export interface BabyGroup {
  xs: number[];
  /** Feet height. */
  y: number;
  scale: number;
  /** Index of the part whose result this group is waiting for. */
  part: number;
  bowl?: Bowl;
  wish: Pt;
  wishIcon?: 'seeds' | 'nut';
}

export type Circle = [number, number, number];

export type Decor =
  | { k: 'tree'; x: number; top: number; w?: number; back: Circle[]; front?: Circle[] }
  | { k: 'plank'; x: number; y: number; w: number; lights?: boolean }
  | { k: 'hut'; x: number; y: number }
  | { k: 'pond'; x0: number; x1: number; y: number }
  | { k: 'reeds'; x: number; y: number }
  | { k: 'island'; x0: number; x1: number; y: number }
  | { k: 'cliff'; x0: number; x1: number; y: number }
  | { k: 'post'; x: number; top: number; bottom?: number; w?: number }
  | { k: 'lights'; x0: number; x1: number; y: number; sag?: number }
  | { k: 'lantern'; x: number; y: number };

export interface LevelDef {
  id: string;
  world: number;
  motor: MotorDef;
  machines: MachineDef[];
  /** Fixed idler/relay gears that are part of the scenery. */
  fixedGears?: PlacedGearDef[];
  /** Pegboard area where loose gears may be placed. */
  build: Rect;
  obstacles?: Rect[];
  tray: Partial<Record<TrayKey, number>>;
  /** Longest chain that fits, if limited. */
  chainMax?: number;
  parts: PartDef[];
  babies: BabyGroup[];
  decor: Decor[];
  moonX: number;
  /** Reference solution, used for hints and validated by tests. Placed in order. */
  solution: { gears: PlacedGearDef[]; chains?: [Pt, Pt][] };
}
