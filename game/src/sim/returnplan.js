// The Return Window: a forward simulation, not a formula. planReturn clones
// the ship and the world state, flies the clone home with the same autopilot
// and the same physics, and reports what the trip home would actually cost.
// The live game recomputes it at 10 Hz; the screenshot scenes compute it once.
import { STEP, TUNING } from '../core/consts.js';
import { dist, len } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { createAutopilot, engageAutopilot, autopilotCommand } from './autopilot.js';
import { dragAtPoint } from './lanes.js';
import { stepShip } from './ship.js';
import { stepDebrisClone } from './hazards.js';

/**
 * Simulate the trip home from `state` (the live world snapshot). `state` is
 * never mutated: the clone flies on its own copy. Returns:
 *   { reached, fuelUsed, timeUsed, path, status }
 * status: OPEN (reserves met), TIGHT (reachable, reserves short), CLOSED.
 * path is a sampled polyline of the ghost route home, for the map.
 */
export function planReturn(state) {
  const haven = LOCATIONS.haven;
  const ship = {
    x: state.ship.x, y: state.ship.y, vx: state.ship.vx, vy: state.ship.vy,
    angle: state.ship.angle, fuel: state.ship.fuel, hull: state.ship.hull,
    thrusting: false, afterburner: false, thrustMag: 0, invuln: 0, trail: [],
  };
  const auto = createAutopilot();
  engageAutopilot(auto, ship.x, ship.y, 'haven', state.discovery.unlockedLanes);
  const startFuel = ship.fuel;
  const path = [{ x: ship.x, y: ship.y }];
  let timeUsed = 0;
  let reached = false;
  let steps = 0;
  let tick = state.tick;
  const debris = state.debris.map((d) => ({ ...d }));
  while (steps < TUNING.PLAN_MAX_STEPS) {
    const cmd = autopilotCommand(auto, ship, STEP, state.discovery.unlockedLanes, dragAtPoint);
    if (!cmd || cmd.arrived) {
      reached = true;
      break;
    }
    const drag = dragAtPoint(ship.x, ship.y, state.discovery.unlockedLanes);
    stepShip(ship, STEP, { x: cmd.ax, y: cmd.ay }, cmd.burn, drag);
    stepDebrisClone(debris, tick, ship, STEP);
    if (ship.hull <= 0) break; // the clone broke up on the way home
    timeUsed += STEP;
    steps += 1;
    tick += 1;
    if (steps % 6 === 0) path.push({ x: ship.x, y: ship.y });
    const d = dist(ship.x, ship.y, haven.x, haven.y);
    const speed = len(ship.vx, ship.vy);
    if (d < TUNING.DOCK_RADIUS && speed < TUNING.DOCK_MAX_SPEED) {
      reached = true;
      break;
    }
    if (ship.fuel <= 0 && speed < 1) break; // dead in the dust, going nowhere
  }
  path.push({ x: ship.x, y: ship.y });
  const fuelUsed = startFuel - ship.fuel;
  const needFuel = fuelUsed * (1 + TUNING.RESERVE_FUEL);
  const needTime = timeUsed + TUNING.RESERVE_TIME;
  let status;
  if (!reached) status = 'CLOSED';
  else if (state.ship.fuel >= needFuel && state.timeLeft >= needTime) status = 'OPEN';
  else status = 'TIGHT';
  return { reached, fuelUsed, timeUsed, path, status, needFuel, needTime };
}

/**
 * Could this ship, with no fuel left, still coast home on momentum? A
 * ballistic coast with drag only: if the coast path reaches Haven slow
 * enough to dock, the ship gets its chance. Used for the ADRIFT decision —
 * fuel 0 alone is never an instant failure.
 */
export function coastCanDock(state) {
  const haven = LOCATIONS.haven;
  const ship = {
    x: state.ship.x, y: state.ship.y, vx: state.ship.vx, vy: state.ship.vy,
    angle: 0, fuel: 0, hull: state.ship.hull,
    thrusting: false, afterburner: false, thrustMag: 0, invuln: 0, trail: [],
  };
  let steps = 0;
  while (steps < TUNING.PLAN_MAX_STEPS) {
    const drag = dragAtPoint(ship.x, ship.y, state.discovery.unlockedLanes);
    stepShip(ship, STEP, { x: 0, y: 0 }, 0, drag);
    steps += 1;
    const d = dist(ship.x, ship.y, haven.x, haven.y);
    const speed = len(ship.vx, ship.vy);
    if (d < TUNING.DOCK_RADIUS && speed < TUNING.DOCK_MAX_SPEED) return true;
    if (speed < 0.5) return false; // stopped dead, nowhere near home
  }
  return false;
}
