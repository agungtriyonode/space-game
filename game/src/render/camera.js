// The camera: follows the ship with a soft lerp, holds a fixed zoom, and
// turns the world's shake into a small deterministic offset (from the tick,
// so a replayed frame shakes the same way). World → screen is one function.
import { clamp } from '../core/mathx.js';

export function createCamera(viewW, viewH, zoom) {
  return { x: 0, y: 0, zoom, viewW, viewH, shake: 0 };
}

export function followCamera(cam, tx, ty, dt) {
  const k = Math.min(1, dt * 4);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
}

export function snapCamera(cam, x, y) {
  cam.x = x;
  cam.y = y;
}

/** World → screen, with the shake offset baked in (tick-driven, deterministic). */
export function worldToScreen(cam, wx, wy, tick, shake) {
  let ox = 0;
  let oy = 0;
  if (shake > 0.2) {
    const s = shake;
    ox = Math.sin(tick * 1.7) * s * 0.6;
    oy = Math.cos(tick * 2.3) * s * 0.6;
  }
  return {
    x: (wx - cam.x) * cam.zoom + cam.viewW / 2 + ox,
    y: (wy - cam.y) * cam.zoom + cam.viewH / 2 + oy,
  };
}

export function screenToWorld(cam, sx, sy) {
  return {
    x: (sx - cam.viewW / 2) / cam.zoom + cam.x,
    y: (sy - cam.viewH / 2) / cam.zoom + cam.y,
  };
}

export function clampCameraToMap(cam) {
  // The map runs x -500..2800, y -800..1200; keep the view near it.
  cam.x = clamp(cam.x, -500, 2800);
  cam.y = clamp(cam.y, -800, 1200);
}
