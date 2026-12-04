// The world: every simulation part in one place, stepped in a fixed order.
// stepWorld advances one 1/60 s tick from a plain input snapshot and reports
// what happened as events. Nothing here touches the DOM, the canvas, or the
// clock — the loop in main.js owns time, this owns the rules.
import { STEP, TUNING, WORLD_SEED } from '../core/consts.js';
import { dist } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { createShip, resetShip, stepShip, speedOf } from './ship.js';
import { dragAtPoint } from './lanes.js';
import { createAutopilot, engageAutopilot, disengageAutopilot, autopilotCommand } from './autopilot.js';
import { planReturn } from './returnplan.js';
import { createScan, stepScan, SCAN_SCANNING, SCAN_HARVESTING } from './scan.js';
import { createDiscoveryState, applyScan, applyHarvest, addLog } from './discoveries.js';
import { createDebris, stepDebris, checkDebrisHit } from './hazards.js';
import { createDock, resetDock, stepDock } from './dock.js';
import { createFlow, checkFailures, noteDecision, isFlying, FLOW_FLY, FLOW_VICTORY, FLOW_RETURNED } from './flow.js';
import { computeScore } from './resources.js';
import { createEvents, emit } from './events.js';

export function createWorld(seed) {
  const world = {
    seed: seed === undefined ? WORLD_SEED : seed,
    tick: 0,
    timeLeft: TUNING.TIME_WINDOW,
    ship: createShip(),
    auto: createAutopilot(),
    scan: createScan(),
    discovery: createDiscoveryState(),
    debris: createDebris(seed === undefined ? WORLD_SEED : seed),
    dock: createDock(),
    flow: createFlow(),
    events: createEvents(),
    plan: null, // latest Return Window, recomputed at 10 Hz while flying
    banner: null, // {title, text, untilTick}
    shake: 0,
    targetId: null,
    score: null, // filled at debrief
    elapsed: 0,
  };
  resetWorld(world);
  return world;
}

export function resetWorld(world) {
  world.tick = 0;
  world.timeLeft = TUNING.TIME_WINDOW;
  world.elapsed = 0;
  resetShip(world.ship, 0, -110);
  disengageAutopilot(world.auto);
  world.scan = createScan();
  world.discovery = createDiscoveryState();
  world.debris = createDebris(world.seed);
  resetDock(world.dock);
  world.flow = createFlow();
  world.events.length = 0;
  world.plan = null;
  world.banner = null;
  world.shake = 0;
  world.targetId = null;
  world.score = null;
  addLog(world.discovery, 0, 'HAVEN: Expedition Wayfarer-1 cleared to depart.');
  world.plan = planReturn(world);
}

/** Recompute the Return Window now (live play does it at 10 Hz). */
export function recomputePlan(world) {
  world.plan = planReturn(world);
}

function showBanner(world, title, text, seconds) {
  world.banner = { title, text, untilTick: world.tick + Math.round(seconds * 60) };
}

/**
 * One fixed step. `input` is a plain snapshot:
 *   { thrust:{x,y}, afterburner, scanHeld, targetId, goHome, cancelAuto }
 * Returns nothing; read world.events (drained by the caller each frame).
 */
export function stepWorld(world, dt, input) {
  const flow = world.flow;
  if (!isFlying(flow.state)) return;
  world.tick += 1;
  const ship = world.ship;

  // The storm clock never stops while flying — not in the map, not in the log.
  if (!world.dock.docking) {
    world.timeLeft -= dt;
    world.elapsed += dt;
  }

  stepDebris(world.debris, world.tick);

  // --- steering: manual thrust cancels the autopilot, always ---
  const manual = input.thrust && (input.thrust.x !== 0 || input.thrust.y !== 0);
  if (manual && world.auto.active) {
    disengageAutopilot(world.auto);
    world.targetId = null;
    emit(world.events, world.tick, 'autopilot-off', {});
  }
  if (input.cancelAuto && world.auto.active) {
    disengageAutopilot(world.auto);
    world.targetId = null;
  }
  if (input.targetId) {
    engageAutopilot(world.auto, ship.x, ship.y, input.targetId, world.discovery.unlockedLanes);
    world.targetId = input.targetId;
    emit(world.events, world.tick, 'autopilot-on', { target: input.targetId });
  }
  if (input.goHome) {
    engageAutopilot(world.auto, ship.x, ship.y, 'haven', world.discovery.unlockedLanes);
    world.targetId = 'haven';
    emit(world.events, world.tick, 'autopilot-on', { target: 'haven' });
    noteDecision(flow, `Turned for home with ${ship.fuel.toFixed(0)} fuel left.`);
  }

  // --- thrust: manual first, autopilot second ---
  let accel = { x: 0, y: 0 };
  let burn = 0;
  if (manual) {
    const mag = Math.min(1, Math.sqrt(input.thrust.x * input.thrust.x + input.thrust.y * input.thrust.y));
    const max = input.afterburner ? TUNING.AFTERBURNER_THRUST : TUNING.THRUST;
    const rate = input.afterburner ? TUNING.BURN_AFTERBURNER : TUNING.BURN;
    accel = { x: input.thrust.x * max, y: input.thrust.y * max };
    burn = rate * mag;
    ship.afterburner = !!input.afterburner;
  } else if (world.auto.active) {
    const cmd = autopilotCommand(world.auto, ship, dt, world.discovery.unlockedLanes, dragAtPoint);
    if (cmd) {
      if (cmd.arrived) {
        disengageAutopilot(world.auto);
        emit(world.events, world.tick, 'arrived', { target: world.targetId });
        noteDecision(flow, `Arrived at ${LOCATIONS[world.targetId] ? LOCATIONS[world.targetId].name : 'target'}.`);
        world.targetId = null;
      } else {
        accel = { x: cmd.ax, y: cmd.ay };
        burn = cmd.burn;
      }
    }
  }
  if (!manual) ship.afterburner = false;

  const drag = dragAtPoint(ship.x, ship.y, world.discovery.unlockedLanes);
  stepShip(ship, dt, accel, burn, drag);

  // --- hazards ---
  if (checkDebrisHit(world.debris, ship)) {
    world.shake = 10;
    emit(world.events, world.tick, 'debris-hit', { hull: ship.hull });
    noteDecision(flow, `Ring debris hit the hull near Vesper — ${ship.hull.toFixed(0)} hull left.`);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);

  // --- scan / harvest (stops the autopilot: you work a site on foot, slowly) ---
  if (input.scanHeld && world.auto.active) {
    disengageAutopilot(world.auto);
    world.targetId = null;
  }
  const scanEvent = stepScan(world.scan, ship, !!input.scanHeld, world.discovery.discovered, world.discovery.scanned, world.discovery.harvested, dt);
  if (scanEvent && scanEvent.indexOf('scan:') === 0) {
    const id = scanEvent.slice(5);
    const d = applyScan(world.discovery, id, world.tick);
    emit(world.events, world.tick, 'discovery', { id, title: d ? d.title : '' });
    if (d) showBanner(world, d.title, d.text, 5);
    noteDecision(flow, `Scanned ${LOCATIONS[id].name} — ${d ? d.title : 'survey complete'} — with ${ship.fuel.toFixed(0)} fuel left.`);
    recomputePlan(world);
  } else if (scanEvent === 'harvest:morrow') {
    const gained = applyHarvest(world.discovery, ship, world.tick);
    emit(world.events, world.tick, 'harvest', { gained });
    showBanner(world, 'CRYO-FUEL +45', `Tank refilled to ${ship.fuel.toFixed(0)} — but the storm kept counting.`, 4);
    noteDecision(flow, `Harvested cryo-fuel at Morrow — tank ${ship.fuel.toFixed(0)} — and kept flying.`);
    recomputePlan(world);
  }

  // --- docking ---
  const dockEvent = stepDock(world.dock, ship, dt);
  if (dockEvent === 'started') {
    emit(world.events, world.tick, 'dock-start', {});
  } else if (dockEvent === 'docked') {
    world.score = computeScore(ship, world.timeLeft, world.discovery.scanned);
    const won = world.discovery.scanned.includes('veil');
    flow.state = won ? FLOW_VICTORY : FLOW_RETURNED;
    emit(world.events, world.tick, 'docked', { won, score: world.score.total });
  }

  // --- the Return Window, at 10 Hz ---
  if (world.tick % 6 === 0) recomputePlan(world);

  // --- failures (ADRIFT / LOST / BREAKUP) ---
  checkFailures(flow, world, world.tick);
}

export { STEP };
