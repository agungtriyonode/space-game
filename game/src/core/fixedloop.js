// The one fixed-step loop: the world advances in 1/60 s steps, several per slow
// frame and none per fast one, so the simulation never depends on frame rate.
// Render-only code may read performance.now; the simulation never does.
import { STEP } from './consts.js';

export const MAX_FRAME = 0.25; // a longer stall is dropped, never replayed

export function createLoop(stepFn) {
  let accumulator = 0;
  let last = 0;
  let started = false;
  function frame(now) {
    if (!started) {
      started = true;
      last = now;
    }
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 40) {
      stepFn(STEP);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 40) accumulator = 0;
  }
  return { frame };
}
