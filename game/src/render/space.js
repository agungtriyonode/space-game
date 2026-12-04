// Deep space: a prerendered nebula, three star layers, and the dust field
// itself — faint drifting motes that make speed visible and the dust readable
// as terrain, not decoration. All of it is seeded, so the same seed draws
// the same sky every run.
import { streamFor } from '../core/rng.js';

const MAP = { x0: -600, y0: -900, x1: 2900, y1: 1300 };

export function createSpace(seed) {
  const stars = [];
  const rng = streamFor(seed, 'stars');
  for (let layer = 0; layer < 3; layer += 1) {
    const count = layer === 0 ? 260 : layer === 1 ? 160 : 90;
    const arr = [];
    for (let i = 0; i < count; i += 1) {
      arr.push({
        x: MAP.x0 + rng() * (MAP.x1 - MAP.x0),
        y: MAP.y0 + rng() * (MAP.y1 - MAP.y0),
        r: 0.6 + rng() * (layer === 2 ? 1.6 : 1.0),
        a: 0.25 + rng() * 0.6,
        tw: rng() * Math.PI * 2,
      });
    }
    stars.push(arr);
  }
  // Dust motes: dense off-lane, sparse inside the corridors (the corridors
  // are drawn by render/lanes.js; the dust is the field itself).
  const dust = [];
  const drng = streamFor(seed, 'dust');
  for (let i = 0; i < 520; i += 1) {
    dust.push({
      x: MAP.x0 + drng() * (MAP.x1 - MAP.x0),
      y: MAP.y0 + drng() * (MAP.y1 - MAP.y0),
      r: 0.8 + drng() * 1.6,
      a: 0.05 + drng() * 0.13,
      drift: (drng() - 0.5) * 6,
    });
  }
  // Nebula: prerendered once to an offscreen canvas (screen-space, slow
  // parallax) so the frame never pays for gradients.
  const neb = document.createElement('canvas');
  neb.width = 960;
  neb.height = 600;
  const nctx = neb.getContext('2d');
  const nrng = streamFor(seed, 'nebula');
  const blobs = [
    { x: 0.2, y: 0.3, r: 0.42, c: '74, 60, 160' },
    { x: 0.75, y: 0.25, r: 0.36, c: '28, 110, 130' },
    { x: 0.55, y: 0.75, r: 0.44, c: '120, 50, 110' },
    { x: 0.9, y: 0.8, r: 0.3, c: '40, 70, 140' },
  ];
  for (const b of blobs) {
    const g = nctx.createRadialGradient(b.x * 960, b.y * 600, 0, b.x * 960, b.y * 600, b.r * 960);
    g.addColorStop(0, `rgba(${b.c},0.20)`);
    g.addColorStop(1, `rgba(${b.c},0)`);
    nctx.fillStyle = g;
    nctx.fillRect(0, 0, 960, 600);
  }
  void nrng;
  return { stars, dust, nebula: neb };
}

export function drawSpace(ctx, space, cam, tick, viewW, viewH) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, viewW, viewH);
  // Nebula, screen-space with a whisper of parallax from the camera.
  // Offsets are normalised into one tile so the 3x3 tiling always covers
  // the whole view (a negative JS remainder used to leave the right and
  // bottom of the screen without any nebula at all).
  const nx = (((-cam.x * 0.02 * cam.zoom) % 960) + 960) % 960;
  const ny = (((-cam.y * 0.02 * cam.zoom) % 600) + 600) % 600;
  ctx.globalAlpha = 0.9;
  for (const tx of [-960, 0, 960]) {
    for (const ty of [-600, 0, 600]) {
      ctx.drawImage(space.nebula, nx + tx, ny + ty, 960, 600);
    }
  }
  ctx.globalAlpha = 1;
  // Stars: three parallax layers, world-anchored, twinkling from the tick.
  const layers = [0.25, 0.45, 0.7];
  for (let l = 0; l < 3; l += 1) {
    const par = layers[l];
    for (const s of space.stars[l]) {
      const wx = s.x - cam.x * (1 - par);
      const wy = s.y - cam.y * (1 - par);
      const px = (wx - cam.x) * cam.zoom + viewW / 2;
      const py = (wy - cam.y) * cam.zoom + viewH / 2;
      if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
      const tw = 0.75 + 0.25 * Math.sin(tick * 0.05 + s.tw);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Dust motes: world-space, drifting slowly with the tick.
  for (const d of space.dust) {
    const dx = d.x + Math.sin(tick * 0.008 + d.y * 0.01) * d.drift;
    const px = (dx - cam.x) * cam.zoom + viewW / 2;
    const py = (d.y - cam.y) * cam.zoom + viewH / 2;
    if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
    ctx.globalAlpha = d.a;
    ctx.fillStyle = '#9fb4d8';
    ctx.beginPath();
    ctx.arc(px, py, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
