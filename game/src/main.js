// WAYFARER: THE LAST RETURN — boot and the one loop.
// Input is read every frame, the world advances in fixed 1/60 s steps, and
// the renderer paints what is there. The game moves between title, briefing,
// flight, pause and the end screens (debrief or death-cam).
//
// ?seed=N fixes the world. ?shot=cover|flight|discovery|return (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { STEP, WORLD_SEED } from './core/consts.js';
import { createLoop } from './core/fixedloop.js';
import { createInput } from './core/input.js';
import { createWorld, resetWorld, stepWorld } from './sim/world.js';
import { FLOW_TITLE, FLOW_BRIEFING, FLOW_FLY, FLOW_PAUSED, FLOW_VICTORY, FLOW_RETURNED, FLOW_ADRIFT, FLOW_LOST, FLOW_BREAKUP, isEndState } from './sim/flow.js';
import { LOCATIONS } from './sim/mapdata.js';
import { createCamera, followCamera, snapCamera, screenToWorld } from './render/camera.js';
import { createSpace, drawSpace } from './render/space.js';
import { createBodies, drawBodies } from './render/bodies.js';
import { drawShip } from './render/ship.js';
import { drawLanes, drawGhostRoute } from './render/lanes.js';
import { createFx, stepFx, drawFx, spawnSparks, spawnPing } from './render/fx.js';
import { drawMapMarkers } from './render/map.js';
import { drawHud } from './render/hud.js';
import { drawTitle, drawBriefing, drawPaused, drawRestartConfirm, drawDebrief, drawDeathCam } from './render/overlays.js';
import { createSynth, ensureAudio, playSound } from './audio/synth.js';
import { stageShot } from './game/shots.js';

const VIEW_W = 1280;
const VIEW_H = 800;
const BEST_KEY = 'wayfarer-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : WORLD_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const space = createSpace(seed);
const bodies = createBodies(seed);
const fx = createFx();
const cam = createCamera(VIEW_W, VIEW_H, 0.62);
const synth = createSynth();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

/** Fit the 1280x800 logical view into the window, letterboxed. */
function fitCanvas() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(vw / VIEW_W, vh / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}

/** World events → sound and effects. Called after every step batch. */
function handleEvents() {
  const events = world.events;
  if (events.length === 0) return;
  for (const e of events) {
    if (e.type === 'discovery') {
      playSound(synth, 'discovery', world.tick);
      const loc = LOCATIONS[e.data.id];
      if (loc) spawnPing(fx, loc.x, loc.y, '#7dffb0');
    } else if (e.type === 'harvest') {
      playSound(synth, 'harvest', world.tick);
      spawnPing(fx, LOCATIONS.morrow.x, LOCATIONS.morrow.y, '#7dffb0');
    } else if (e.type === 'debris-hit') {
      playSound(synth, 'debris-hit', world.tick);
      spawnSparks(fx, world.ship.x, world.ship.y, 14, '#ffd166');
    } else if (e.type === 'docked') {
      playSound(synth, 'dock', world.tick);
    } else if (e.type === 'arrived') {
      playSound(synth, 'arrived', world.tick);
    }
  }
  events.length = 0;
}

function paint(shotOverlay) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const state = world.flow.state;
  drawSpace(ctx, space, cam, world.tick, VIEW_W, VIEW_H);
  drawLanes(ctx, world, cam, world.tick);
  // The ghost route and the name plates stay off the title and briefing
  // screens: their labels would print straight through the big type.
  const menu = state === FLOW_TITLE || state === FLOW_BRIEFING;
  if (!menu) drawGhostRoute(ctx, world, cam, world.tick);
  drawBodies(ctx, world, cam, world.tick, bodies);
  drawShip(ctx, world, cam, world.tick);
  drawFx(ctx, fx, cam, world.tick, world);
  if (!menu) drawMapMarkers(ctx, world, cam, world.tick);
  if (state === FLOW_FLY || state === FLOW_PAUSED) {
    drawHud(ctx, world, cam, world.tick, VIEW_W, VIEW_H, shotOverlay || null);
  }
  if (state === FLOW_TITLE) drawTitle(ctx, VIEW_W, VIEW_H, readBest());
  else if (state === FLOW_BRIEFING) drawBriefing(ctx, VIEW_W, VIEW_H);
  else if (state === FLOW_PAUSED) drawPaused(ctx, VIEW_W, VIEW_H);
  else if (state === FLOW_VICTORY) drawDebrief(ctx, world, VIEW_W, VIEW_H, true);
  else if (state === FLOW_RETURNED) drawDebrief(ctx, world, VIEW_W, VIEW_H, false);
  else if (state === FLOW_ADRIFT || state === FLOW_LOST || state === FLOW_BREAKUP) drawDeathCam(ctx, world, VIEW_W, VIEW_H);
}

function runShot(name) {
  const scene = stageShot(name, world);
  snapCamera(cam, scene.camera.x, scene.camera.y);
  cam.zoom = scene.camera.zoom;
  handleEvents();
  let painted = 0;
  function paintFrame() {
    paint(scene.overlay);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintFrame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintFrame);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let confirmRestart = false;
  let warnedTight = false;
  const loop = createLoop((dt) => {
    stepGame(dt);
  });

  function announce(message) {
    status.textContent = message;
  }

  function startExpedition() {
    resetWorld(world);
    world.flow.state = FLOW_FLY;
    snapCamera(cam, world.ship.x, world.ship.y);
    cam.zoom = 0.62;
    confirmRestart = false;
    warnedTight = false;
    announce('Expedition Wayfarer-1. One hundred seconds. Bring the data home.');
  }

  function endExpedition() {
    if (world.score && world.score.total > best) {
      best = world.score.total;
      saveBest(best);
    }
  }

  function clickTarget(mx, my) {
    const w = screenToWorld(cam, mx, my);
    let bestLoc = null;
    let bestD = Infinity;
    for (const id of Object.keys(LOCATIONS)) {
      const loc = LOCATIONS[id];
      if (loc.hidden && !world.discovery.discovered.includes(id)) continue;
      const d = Math.hypot(w.x - loc.x, w.y - loc.y);
      if (d < loc.radius + 80 && d < bestD) {
        bestD = d;
        bestLoc = id;
      }
    }
    return bestLoc;
  }

  function stepGame(dt) {
    const { keys, click, mouseX, mouseY } = input.takePressed();
    const state = world.flow.state;

    // --- global keys ---
    if (input.wasPressed(keys, 'mute')) {
      synth.muted = !synth.muted;
    }
    if (click) ensureAudio(synth);

    if (state === FLOW_TITLE) {
      if (input.wasPressed(keys, 'confirm') || click) {
        ensureAudio(synth);
        world.flow.state = FLOW_BRIEFING;
        announce('Briefing. Press Enter to depart.');
      }
      return;
    }
    if (state === FLOW_BRIEFING) {
      if (input.wasPressed(keys, 'confirm') || click) {
        ensureAudio(synth);
        world.flow.state = FLOW_FLY;
        announce('Departed. The storm closes in one hundred seconds.');
      }
      return;
    }
    if (isEndState(state)) {
      if (input.wasPressed(keys, 'confirm') || input.wasPressed(keys, 'restart') || click) {
        endExpedition();
        startExpedition();
      }
      return;
    }

    // --- flying or paused ---
    if (input.wasPressed(keys, 'pause')) {
      if (state === FLOW_FLY) {
        world.flow.state = FLOW_PAUSED;
        announce('Paused.');
      } else if (state === FLOW_PAUSED) {
        world.flow.state = FLOW_FLY;
        announce('Flying.');
      }
      return;
    }
    if (state === FLOW_PAUSED) {
      if (input.wasPressed(keys, 'restart')) startExpedition();
      return;
    }

    // Restart needs a confirm while the expedition is running.
    if (input.wasPressed(keys, 'restart')) {
      if (!confirmRestart) {
        confirmRestart = true;
        return;
      }
      startExpedition();
      return;
    }
    if (confirmRestart && (keys.size > 0 || click)) {
      confirmRestart = false;
    }

    // --- build the input snapshot for this step ---
    const snap = {
      thrust: input.thrustVector(),
      afterburner: input.down('afterburner'),
      scanHeld: input.down('scan'),
      targetId: null,
      goHome: false,
      cancelAuto: false,
    };
    if (input.wasPressed(keys, 'autopilotHome')) snap.goHome = true;
    if (input.wasPressed(keys, 'autopilotTarget') && world.targetId) {
      snap.targetId = world.targetId;
    }
    if (click) {
      const loc = clickTarget(mouseX, mouseY);
      if (loc) snap.targetId = loc;
    }
    const before = world.flow.state;
    stepWorld(world, dt, snap);
    handleEvents();
    stepFx(fx, dt);
    followCamera(cam, world.ship.x, world.ship.y, dt);
    if (before === FLOW_FLY && isEndState(world.flow.state)) endExpedition();
    // Warn once when the window goes TIGHT.
    if (world.plan && world.plan.status === 'TIGHT' && !warnedTight) {
      warnedTight = true;
      playSound(synth, 'warning', world.tick);
      announce('Return window TIGHT. No margin left.');
    }
    if (world.plan && world.plan.status === 'OPEN') warnedTight = false;
  }

  // Title backdrop: the camera drifts slowly over Haven.
  snapCamera(cam, 0, 0);
  announce('Wayfarer: The Last Return. Press Enter to begin.');
  function frame(now) {
    requestAnimationFrame(frame);
    if (world.flow.state === FLOW_TITLE) {
      cam.x = Math.sin(now * 0.00005) * 120;
      cam.y = Math.cos(now * 0.00004) * 80;
    }
    // The loop runs in EVERY state: stepGame reads the input that advances
    // the title, the briefing and the end screens. (It used to run only
    // while flying, so the title never advanced at all — clicks and Enter
    // were silently swallowed and the game was stuck on the title screen.)
    loop.frame(now);
    paint(null);
    if (confirmRestart && world.flow.state === FLOW_FLY) drawRestartConfirm(ctx, VIEW_W, VIEW_H);
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  requestAnimationFrame(frame);
}

fitCanvas();
if (shot) runShot(shot);
else runGame();
