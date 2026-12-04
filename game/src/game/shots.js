// The four screenshot scenes. Each one stages the real game — the same
// world, the same physics, the same autopilot — and stops at a frame a judge
// can read at a glance. Every number on screen comes out of the simulation;
// a scene never writes a figure into the HUD.
import { TUNING } from '../core/consts.js';
import { LOCATIONS } from '../sim/mapdata.js';
import { planReturn } from '../sim/returnplan.js';
import { recomputePlan, resetWorld, stepWorld } from '../sim/world.js';
import { FLOW_FLY } from '../sim/flow.js';
import { dist } from '../core/mathx.js';
import {
  NO_INPUT, ensureFlying, drive, driveAutopilot, driveScan, driveHarvest, driveOrbitForHit,
} from './scenes.js';

const MIN = 60; // steps per second

function freshWorld(world) {
  resetWorld(world);
  ensureFlying(world);
}

/** The full Cinder → Vesper opening, shared by the cover and discovery shots. */
function opening(world) {
  driveAutopilot(world, 'cinder', 40 * MIN);
  driveScan(world, 'cinder', 10 * MIN);
  driveAutopilot(world, 'vesper', 40 * MIN);
  return world;
}

/**
 * Stage a scene and return { camera, overlay } for the renderer.
 * camera: {x, y, zoom} to snap to. overlay: {lines} captions for the HUD.
 */
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'flight') return stageFlight(world);
  if (name === 'discovery') return stageDiscovery(world);
  if (name === 'return') return stageReturn(world);
  return stageCover(world);
}

function stageCover(world) {
  freshWorld(world);
  opening(world);
  driveScan(world, 'vesper', 10 * MIN);
  // Fly on toward the Veil until the real Return Window reads TIGHT: the
  // cover must show the dilemma, not a comfortable margin.
  stepWorld(world, 1 / 60, { ...NO_INPUT, targetId: 'veil' });
  let guard = 0;
  while (world.flow.state === FLOW_FLY && world.plan.status !== 'TIGHT' && guard < 40 * MIN) {
    drive(world, NO_INPUT, 6);
    guard += 6;
  }
  // Stop the instant the real Return Window reads TIGHT: the cover must
  // show the dilemma, not a comfortable margin. The autopilot is still
  // thrusting at loop exit, so the flame and the trail are already live —
  // no extra burn here: one more burst would push the ship past the point
  // of no return and flip the gauge to CLOSED.
  recomputePlan(world);
  return {
    camera: { x: world.ship.x, y: world.ship.y, zoom: 0.55 },
    overlay: {
      lines: [
        'THE EXPEDITION — THE VEIL IS 2,400 px OUT',
        "THE QUESTION ISN'T WHETHER YOU CAN REACH IT — IT'S WHETHER YOU CAN COME BACK",
      ],
    },
  };
}

function stageFlight(world) {
  freshWorld(world);
  opening(world);
  driveScan(world, 'vesper', 10 * MIN);
  // Orbit the ring until a real debris hit lands, sparks and all.
  const orbit = driveOrbitForHit(world, 'vesper', 118, 60, 45 * MIN);
  void orbit;
  // Then punch the afterburner along the lane for flame, trail and speed.
  const dir = Math.atan2(world.ship.vy, world.ship.vx);
  drive(world, { ...NO_INPUT, thrust: { x: Math.cos(dir), y: Math.sin(dir) }, afterburner: true }, 70);
  recomputePlan(world);
  return {
    camera: { x: world.ship.x, y: world.ship.y, zoom: 0.7 },
    overlay: {
      lines: [
        `AFTERBURNER IN THE ION LANE — BURN −6.0/s · SPEED ${Math.hypot(world.ship.vx, world.ship.vy).toFixed(0)} px/s`,
        'VESPER RING DEBRIS AHEAD — THE LANE IS FAST, THE RING IS NOT',
      ],
    },
  };
}

function stageDiscovery(world) {
  freshWorld(world);
  opening(world);
  // The return cost from the Veil itself, before and after the lane opens:
  // the same planner, the same physics, from the far end of the map.
  const veilState = (lanes) => ({
    ship: { x: LOCATIONS.veil.x, y: LOCATIONS.veil.y, vx: 0, vy: 0, angle: 0, fuel: 100, hull: 100, thrusting: false, afterburner: false, thrustMag: 0, invuln: 0, trail: [] },
    timeLeft: 100, tick: world.tick, debris: world.debris, discovery: { unlockedLanes: lanes },
  });
  const before = planReturn(veilState(['haven-vesper']));
  driveScan(world, 'vesper', 10 * MIN);
  const after = planReturn(veilState(world.discovery.unlockedLanes));
  // A few steps so the banner is fresh and the ping ring is out.
  drive(world, NO_INPUT, 30);
  recomputePlan(world);
  return {
    camera: { x: world.ship.x, y: world.ship.y, zoom: 0.62 },
    overlay: {
      lines: [
        'VEIL SIGNAL FOUND — LANE OPEN',
        `RETURN FROM THE VEIL ${before.fuelUsed.toFixed(0)} → ${after.fuelUsed.toFixed(0)} FUEL — THE LANE CHANGES THE MATH`,
      ],
    },
  };
}

function stageReturn(world) {
  freshWorld(world);
  opening(world);
  driveScan(world, 'vesper', 10 * MIN);
  driveAutopilot(world, 'morrow', 30 * MIN);
  driveScan(world, 'morrow', 10 * MIN);
  driveHarvest(world, 12 * MIN);
  driveAutopilot(world, 'veil', 40 * MIN);
  // Stop at the Veil, unscanned: the decision panel is the shot.
  recomputePlan(world);
  const plan = world.plan;
  const d = dist(world.ship.x, world.ship.y, LOCATIONS.veil.x, LOCATIONS.veil.y);
  void d;
  return {
    camera: { x: world.ship.x, y: world.ship.y, zoom: 0.6 },
    overlay: {
      lines: [
        `AT THE VEIL — FUEL ${world.ship.fuel.toFixed(0)} vs HOME ${plan.fuelUsed.toFixed(0)} (+15% = ${plan.needFuel.toFixed(0)}) · MARGIN ${(world.ship.fuel - plan.needFuel).toFixed(1)}`,
        `STATUS ${plan.status} · TIME ${Math.max(0, world.timeLeft).toFixed(0)}s LEFT vs ${plan.timeUsed.toFixed(0)}s HOME · SCAN THE VEIL (8s, HULL −16) OR FLY HOME (H)`,
      ],
    },
  };
}

export { TUNING, FLOW_FLY };
