// The world view: a camera that follows the courier (leading the cart and pulling back when
// riding), the baked ground, the dotted route, every prop and character sorted by depth, volcano
// smoke, the day-cycle tint and the lights (lamps, lava, shards and the lighthouse beacon).
import { DAY_LENGTH, ZOOM } from './config.js';
import { drawProp, lighthouseTop } from './props.js';
import { COURIER_LOOK, drawCart, drawLetter, drawMarker, drawPerson, drawShard } from './sprites.js';
import { LETTERS, LIGHTHOUSE, SHARD_SITES } from './scatter.js';
import { LAKE, VOLCANO, lakeDepth } from './world.js';
import { objective } from './quests.js';

export function createCamera() {
  return { x: 2050, y: 1300, zoom: ZOOM.foot };
}

/** Ease the camera toward the courier, leading in the cart's direction of travel. */
export function updateCamera(cam, game, dt) {
  const { player, cart } = game;
  let tx = player.x;
  let ty = player.y - 20;
  let tz = ZOOM.foot;
  if (player.riding) {
    tx += Math.cos(cart.angle) * cart.speed * 0.9;
    ty += Math.sin(cart.angle) * cart.speed * 0.9;
    tz = ZOOM.cart;
  }
  const k = 1 - Math.exp(-dt * 3.5);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.zoom += (tz - cam.zoom) * (1 - Math.exp(-dt * 1.5));
}

/** 0 at full day, 1 at deepest night, from the day clock. */
export function daylight(dayTime) {
  const sun = Math.sin(((dayTime % DAY_LENGTH) / DAY_LENGTH) * Math.PI * 2);
  const night = Math.max(0, Math.min(1, (0.3 - sun) / 0.75));
  return { sun, night };
}

function tintFor(sun) {
  const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  if (sun > 0.35) return null;
  const golden = [255, 196, 150];
  if (sun >= 0) return lerp([255, 255, 255], golden, (0.35 - sun) / 0.35);
  return lerp(golden, [78, 90, 150], Math.min(1, -sun * 2.2));
}

function drawRoute(ctx, route, time) {
  if (!route) return;
  const pts = route.points;
  const spacing = 30;
  let carry = (time * 45) % spacing;
  for (let i = 1; i < pts.length; i += 1) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = spacing - carry; d < len; d += spacing) {
      const x = ax + ((bx - ax) * d) / len;
      const y = ay + ((by - ay) * d) / len;
      ctx.fillStyle = 'rgba(40,24,8,0.75)';
      ctx.beginPath();
      ctx.arc(x, y + 1.5, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff2b0';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    carry = (carry + len) % spacing;
  }
}

function drawSparkles(ctx, x0, y0, x1, y1, time) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i += 1) {
    const x = LAKE.x - 420 + ((i * 97.3 + time * 6) % 840);
    const y = LAKE.y - 480 + ((i * 53.7) % 960);
    if (x < x0 || x > x1 || y < y0 || y > y1 || lakeDepth(x, y) > 0.94) continue;
    const a = Math.sin(time * 3 + i);
    if (a < 0.3) continue;
    ctx.fillRect(x - 6 * a, y, 12 * a, 2);
  }
}

function drawSmoke(ctx, time) {
  for (let i = 0; i < 14; i += 1) {
    const life = ((time * 0.12 + i / 14) % 1);
    const x = VOLCANO.x + Math.sin(i * 2.1 + time * 0.3) * 30 + life * 160;
    const y = VOLCANO.y - 40 - life * 380;
    const r = 30 + life * 80;
    ctx.fillStyle = `rgba(70,62,60,${0.55 * (1 - life)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawBeacon(ctx, game, time) {
  const top = lighthouseTop({ x: LIGHTHOUSE.x, y: LIGHTHOUSE.y + 40 });
  const ty = top.y + 30;
  const grow = Math.min(1, game.quest.litTime / 1.5);
  glow(ctx, top.x, ty, 260 * grow, '255,236,150', 0.85);
  const angle = time * 0.9;
  for (const off of [0, Math.PI]) {
    const a = angle + off;
    const len = 1500 * grow;
    const spread = 0.17;
    const g = ctx.createRadialGradient(top.x, ty, 10, top.x, ty, len);
    g.addColorStop(0, 'rgba(255,240,170,0.75)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(top.x, ty);
    ctx.lineTo(top.x + Math.cos(a - spread) * len, ty + Math.sin(a - spread) * len);
    ctx.lineTo(top.x + Math.cos(a + spread) * len, ty + Math.sin(a + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
}

const visible = [];
const drawList = [];

/** Paint the whole world view for the camera into ctx (canvas size w x h). */
export function renderWorld(ctx, w, h, game, cam) {
  const { scatter, terrain, player, cart, villagers, quest, time } = game;
  const z = cam.zoom;
  const x0 = cam.x - w / 2 / z;
  const y0 = cam.y - h / 2 / z;
  const x1 = cam.x + w / 2 / z;
  const y1 = cam.y + h / 2 / z;
  const { sun, night } = daylight(game.dayTime);
  const env = { time, night, lit: quest.lit };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d5c99';
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);
  terrain.draw(ctx, x0, y0, x1, y1);
  drawSparkles(ctx, x0, y0, x1, y1, time);
  drawRoute(ctx, quest.route, time);

  // Depth-sorted props and characters.
  scatter.propsIn(x0, y0, x1, y1, visible);
  drawList.length = 0;
  for (const p of visible) drawList.push({ y: p.y, draw: () => drawProp(ctx, p, env) });
  for (const v of villagers) {
    if (v.x < x0 - 60 || v.x > x1 + 60 || v.y < y0 - 40 || v.y > y1 + 120) continue;
    drawList.push({ y: v.y, draw: () => drawPerson(ctx, v.x, v.y, v.look, v.facing, v.phase, v.moving, 1.3) });
  }
  for (const s of SHARD_SITES) {
    if (!quest.shards.has(s.id)) drawList.push({ y: s.y + 1, draw: () => drawShard(ctx, s.x, s.y, time) });
  }
  LETTERS.forEach((l, i) => {
    if (!quest.letters.has(i)) drawList.push({ y: l.y, draw: () => drawLetter(ctx, l.x, l.y, time) });
  });
  drawList.push({ y: cart.y + 2, draw: () => drawCart(ctx, cart, time, player.riding) });
  if (!player.riding) {
    drawList.push({ y: player.y, draw: () => drawPerson(ctx, player.x, player.y, COURIER_LOOK, player.facing, player.phase, player.moving, 1.45) });
  }
  drawList.sort((a, b) => a.y - b.y);
  for (const d of drawList) d.draw();

  if (Math.abs(cam.x - VOLCANO.x) < w / z + 400 && Math.abs(cam.y - VOLCANO.y) < h / z + 600) drawSmoke(ctx, time);

  const goal = objective(quest);
  if (goal) drawMarker(ctx, goal.x, goal.y - (goal.kind === 'deliver' ? 300 : 120), time, goal.kind === 'deliver' ? 'Deliver shards' : null);

  // Day tint over everything in the world.
  const tint = tintFor(sun);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (tint) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Lights add on top of the tint.
  ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);
  ctx.globalCompositeOperation = 'lighter';
  for (const p of visible) {
    if (p.kind === 'lamp' && night > 0.05) glow(ctx, p.x, p.y - 54, 110, '255,200,110', 0.55 * night);
    if (p.kind === 'house' && night > 0.3) glow(ctx, p.house.x + p.house.w / 2, p.house.y + p.house.h - 20, 90, '255,190,100', 0.3 * night);
    if (p.kind === 'pillar') glow(ctx, p.x, p.y - 42, 40, '255,150,50', 0.35 + 0.4 * night);
  }
  const pulse = 0.75 + Math.sin(time * 2.2) * 0.15;
  glow(ctx, VOLCANO.x, VOLCANO.y, 360, '255,110,30', 0.45 * pulse + 0.25 * night);
  for (const s of SHARD_SITES) if (!quest.shards.has(s.id)) glow(ctx, s.x, s.y - 40, 120, '255,170,60', 0.35 + 0.4 * night);
  if (quest.lit) drawBeacon(ctx, game, time);
  ctx.globalCompositeOperation = 'source-over';

  return { x0, y0, x1, y1, z };
}

/** World point to screen point for the current camera. */
export function toScreen(cam, w, h, x, y) {
  return { x: (x - cam.x) * cam.zoom + w / 2, y: (y - cam.y) * cam.zoom + h / 2 };
}
