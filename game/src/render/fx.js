// Effects: sparks, scan pings and the drifting motes that sell speed. All
// visual-only — spawned from world events, never simulated — so they can
// never change a run's outcome.
export function createFx() {
  return { sparks: [], pings: [] };
}

export function spawnSparks(fx, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + 0.35;
    const speed = 40 + (i % 5) * 22;
    fx.sparks.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.5 + (i % 3) * 0.12, age: 0, color: color || '#ffd166',
    });
  }
}

export function spawnPing(fx, x, y, color) {
  fx.pings.push({ x, y, r: 8, max: 190, age: 0, life: 1.1, color: color || '#7dffb0' });
}

export function stepFx(fx, dt) {
  for (let i = fx.sparks.length - 1; i >= 0; i -= 1) {
    const s = fx.sparks[i];
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.94;
    s.vy *= 0.94;
    if (s.age >= s.life) fx.sparks.splice(i, 1);
  }
  for (let i = fx.pings.length - 1; i >= 0; i -= 1) {
    const p = fx.pings[i];
    p.age += dt;
    p.r = 8 + (p.max - 8) * (p.age / p.life);
    if (p.age >= p.life) fx.pings.splice(i, 1);
  }
}

export function drawFx(ctx, fx, cam, tick, world) {
  void tick;
  for (const s of fx.sparks) {
    const px = (s.x - cam.x) * cam.zoom + cam.viewW / 2;
    const py = (s.y - cam.y) * cam.zoom + cam.viewH / 2;
    ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of fx.pings) {
    const px = (p.x - cam.x) * cam.zoom + cam.viewW / 2;
    const py = (p.y - cam.y) * cam.zoom + cam.viewH / 2;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * 0.8;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, p.r * cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  void world;
}
