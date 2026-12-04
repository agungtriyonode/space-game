// Scripted drivers for the screenshot scenes (and for the Node balance tests).
// They steer the real world — same stepWorld, same autopilot, same scan —
// with scripted inputs, so a scene is a genuine playthrough stopped at a
// chosen frame. Nothing here types numbers or fakes a state.
import { STEP } from '../core/consts.js';
import { stepWorld } from '../sim/world.js';
import { FLOW_FLY } from '../sim/flow.js';
import { LOCATIONS } from '../sim/mapdata.js';
import { dist } from '../core/mathx.js';

export const NO_INPUT = { thrust: { x: 0, y: 0 }, afterburner: false, scanHeld: false, targetId: null, goHome: false, cancelAuto: false };

export function ensureFlying(world) {
  world.flow.state = FLOW_FLY;
}

/** Step the world with one input snapshot, up to `steps` ticks. */
export function drive(world, input, steps) {
  let n = 0;
  while (n < steps && world.flow.state === FLOW_FLY) {
    stepWorld(world, STEP, input);
    n += 1;
  }
  return n;
}

/** Fly the autopilot to a location and stop there. */
export function driveAutopilot(world, targetId, maxSteps) {
  stepWorld(world, STEP, { ...NO_INPUT, targetId });
  let steps = 1;
  while (steps < maxSteps && world.flow.state === FLOW_FLY && world.auto.active) {
    stepWorld(world, STEP, NO_INPUT);
    steps += 1;
  }
  return { steps, arrived: !world.auto.active, state: world.flow.state };
}

/** Hold E until a location's scan completes (or the cap is hit). */
export function driveScan(world, locationId, maxSteps) {
  let steps = 0;
  while (steps < maxSteps && world.flow.state === FLOW_FLY && !world.discovery.scanned.includes(locationId)) {
    stepWorld(world, STEP, { ...NO_INPUT, scanHeld: true });
    steps += 1;
  }
  return { steps, done: world.discovery.scanned.includes(locationId), state: world.flow.state };
}

/** Hold E until Morrow's harvest completes. */
export function driveHarvest(world, maxSteps) {
  let steps = 0;
  while (steps < maxSteps && world.flow.state === FLOW_FLY && !world.discovery.harvested.includes('morrow')) {
    stepWorld(world, STEP, { ...NO_INPUT, scanHeld: true });
    steps += 1;
  }
  return { steps, done: world.discovery.harvested.includes('morrow'), state: world.flow.state };
}

/**
 * Orbit a location at roughly `radius` and `speed` until a debris hit lands
 * (or the cap is hit). Tangential thrust with a radial correction — the same
 * physics the player flies with. Returns whether a hit happened.
 */
export function driveOrbitForHit(world, centreId, radius, speed, maxSteps) {
  const c = LOCATIONS[centreId];
  let steps = 0;
  let hit = false;
  while (steps < maxSteps && world.flow.state === FLOW_FLY && !hit) {
    const dx = world.ship.x - c.x;
    const dy = world.ship.y - c.y;
    const d = Math.max(1, dist(world.ship.x, world.ship.y, c.x, c.y));
    // Tangential (counter-clockwise) desired velocity, plus radial correction.
    const tx = -dy / d;
    const ty = dx / d;
    const radial = (d - radius) * 0.35;
    const wantX = tx * speed - (dx / d) * radial;
    const wantY = ty * speed - (dy / d) * radial;
    const k = 2.0;
    let ax = (wantX - world.ship.vx) * k;
    let ay = (wantY - world.ship.vy) * k;
    const mag = Math.sqrt(ax * ax + ay * ay);
    const max = 60;
    if (mag > max) {
      ax = (ax / mag) * max;
      ay = (ay / mag) * max;
    }
    // The world's manual input takes a thrust vector in [-1, 1]: accel / 60.
    const thrust = { x: ax / max, y: ay / max };
    stepWorld(world, STEP, { ...NO_INPUT, thrust });
    steps += 1;
    for (const e of world.events) {
      if (e.type === 'debris-hit') hit = true;
    }
  }
  return { steps, hit, state: world.flow.state };
}

/** Fly the autopilot home and stop when docked (or the cap is hit). */
export function driveHome(world, maxSteps) {
  stepWorld(world, STEP, { ...NO_INPUT, goHome: true });
  let steps = 1;
  while (steps < maxSteps && world.flow.state === FLOW_FLY) {
    stepWorld(world, STEP, NO_INPUT);
    steps += 1;
  }
  return { steps, state: world.flow.state };
}
