// Lanes and the ghost route. Unlocked lanes draw as glowing corridors with
// chevrons that point the way; the ghost route is the planner's own path home
// — a dotted line with its cost on it — so the Return Window is something
// the player sees on the map, not a number in a corner.
import { LANES, LOCATIONS } from '../sim/mapdata.js';
import { worldToScreen } from './camera.js';
import { text, FONT_UI_SM } from './text.js';

export function drawLanes(ctx, world, cam, tick) {
  for (const id of world.discovery.unlockedLanes) {
    const lane = LANES[id];
    if (!lane) continue;
    drawLaneCorridor(ctx, cam, tick, lane);
  }
}

function drawLaneCorridor(ctx, cam, tick, lane) {
  const a = worldToScreen(cam, LOCATIONS[lane.from].x, LOCATIONS[lane.from].y, tick, 0);
  const b = worldToScreen(cam, LOCATIONS[lane.to].x, LOCATIONS[lane.to].y, tick, 0);
  const half = lane.halfWidth * cam.zoom;
  // Soft corridor band.
  ctx.strokeStyle = 'rgba(70, 200, 220, 0.10)';
  ctx.lineWidth = half * 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  // Edges.
  ctx.strokeStyle = 'rgba(70, 200, 220, 0.35)';
  ctx.lineWidth = 1.5;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * half, a.y + ny * half);
  ctx.lineTo(b.x + nx * half, b.y + ny * half);
  ctx.moveTo(a.x - nx * half, a.y - ny * half);
  ctx.lineTo(b.x - nx * half, b.y - ny * half);
  ctx.stroke();
  // Chevrons marching along the centre line (from the tick: they flow).
  const spacing = 46;
  const count = Math.floor(len / spacing);
  const flow = (tick * 0.9) % spacing;
  ctx.fillStyle = 'rgba(120, 230, 255, 0.55)';
  const ang = Math.atan2(dy, dx);
  for (let i = 0; i < count; i += 1) {
    const t = (flow + i * spacing) / len;
    if (t <= 0 || t >= 1) continue;
    const cx = a.x + dx * t;
    const cy = a.y + dy * t;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawGhostRoute(ctx, world, cam, tick) {
  const plan = world.plan;
  if (!plan || !plan.path || plan.path.length < 2) return;
  const color = plan.status === 'OPEN' ? 'rgba(110, 230, 160, 0.85)' : plan.status === 'TIGHT' ? 'rgba(255, 200, 90, 0.9)' : 'rgba(255, 90, 90, 0.9)';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  for (let i = 0; i < plan.path.length; i += 1) {
    const p = worldToScreen(cam, plan.path[i].x, plan.path[i].y, tick, 0);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Label near the ship: the cost of going home, right now.
  const ship = worldToScreen(cam, world.ship.x, world.ship.y, tick, world.shake);
  const label = `PULANG ${plan.fuelUsed.toFixed(0)} FUEL · ${plan.timeUsed.toFixed(0)}s`;
  ctx.font = FONT_UI_SM;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(4, 10, 18, 0.8)';
  ctx.fillRect(ship.x + 14, ship.y - 34, w, 20);
  ctx.strokeStyle = color;
  ctx.strokeRect(ship.x + 14, ship.y - 34, w, 20);
  text(ctx, label, ship.x + 21, ship.y - 20, FONT_UI_SM, '#e8f4ff', 'left');
  ctx.restore();
}
