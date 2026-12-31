import { MOTOR_SPEED } from './types';
import type { Solution, World } from './world';

/** Speed of a machine axle relative to the motor (signed, + = clockwise). 0 if not turning. */
export function machineRatio(world: World, sol: Solution, machineId: string): number {
  const g = world.gearOnAxle(machineId);
  if (!g) return 0;
  const s = sol.states.get(g.id)!;
  if (!s.powered || s.jammed) return 0;
  return s.omega / MOTOR_SPEED;
}
