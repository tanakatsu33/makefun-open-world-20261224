// Maps that match the world: one painting of the whole vale (sea, lake, forest from the real tree
// positions, hills, volcano, fields, roads, bridge, town) baked at two sizes, then drawn as the
// corner minimap and the full-screen map with landmark icons, labels, the route and the courier.
import { FONT, WORLD } from './config.js';
import { HOUSES, LIGHTHOUSE, SHARD_SITES } from './scatter.js';
import { BRIDGE, FIELDS, HILL, LANDMARKS, ROAD_HALF, SEGMENTS, TOWN, VOLCANO } from './world.js';
import { lakePath, seaPath } from './terrain.js';

function paintVale(ctx, scale, scatter) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#86b860';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = '#a4cc78';
  for (let k = 3; k >= 1; k -= 1) {
    ctx.beginPath();
    ctx.ellipse(HILL.x, HILL.y, (HILL.r * k) / 3, (HILL.r * k) / 3 / 1.15, 0, 0, Math.PI * 2);
    ctx.fillStyle = ['#c0e090', '#acd47e', '#98c66c'][k - 1];
    ctx.fill();
  }
  const vg = ctx.createRadialGradient(VOLCANO.x, VOLCANO.y, 40, VOLCANO.x, VOLCANO.y, VOLCANO.r);
  vg.addColorStop(0, '#4a3a34');
  vg.addColorStop(0.7, '#7a6a5e');
  vg.addColorStop(1, 'rgba(122,106,94,0)');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.arc(VOLCANO.x, VOLCANO.y, VOLCANO.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(VOLCANO.x, VOLCANO.y, VOLCANO.crater + 10, 0, Math.PI * 2);
  ctx.fill();
  for (const f of FIELDS) {
    ctx.fillStyle = f.crop === 'wheat' ? '#e0c060' : f.crop === 'cabbage' ? '#5fa048' : '#d8883a';
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }
  for (const p of scatter.props) {
    if (p.kind === 'pine' || p.kind === 'oak') {
      ctx.fillStyle = p.kind === 'pine' ? '#2f6a3a' : '#4a8a3a';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 20, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#7a5a30';
  ctx.lineWidth = ROAD_HALF * 2 + 22;
  ctx.beginPath();
  for (const s of SEGMENTS) {
    ctx.moveTo(s[0], s[1]);
    ctx.lineTo(s[2], s[3]);
  }
  ctx.stroke();
  ctx.strokeStyle = '#e8c890';
  ctx.lineWidth = ROAD_HALF * 2 + 4;
  ctx.stroke();
  seaPath(ctx, 40);
  ctx.fillStyle = '#e8d6a0';
  ctx.fill();
  seaPath(ctx, 0);
  ctx.fillStyle = '#2f7fc1';
  ctx.fill();
  lakePath(ctx, 1.06);
  ctx.fillStyle = '#e2cf98';
  ctx.fill();
  lakePath(ctx, 1);
  ctx.fillStyle = '#3a8acb';
  ctx.fill();
  ctx.fillStyle = '#9a6a36';
  ctx.fillRect(BRIDGE.x0, BRIDGE.y - BRIDGE.half, BRIDGE.x1 - BRIDGE.x0, BRIDGE.half * 2);
  ctx.fillStyle = '#cfc4ae';
  ctx.beginPath();
  ctx.arc(TOWN.x, TOWN.y, TOWN.plaza, 0, Math.PI * 2);
  ctx.fill();
  for (const h of HOUSES) {
    ctx.fillStyle = h.roof;
    ctx.fillRect(h.x, h.y - 20, h.w, h.h + 20);
  }
  ctx.restore();
}

/** Bake the vale painting at the minimap and full-map sizes. */
export function createMaps(scatter) {
  const make = (scale) => {
    const c = document.createElement('canvas');
    c.width = Math.round(WORLD.width * scale);
    c.height = Math.round(WORLD.height * scale);
    paintVale(c.getContext('2d'), scale, scatter);
    return { canvas: c, scale };
  };
  return { mini: make(0.12), full: make(0.3) };
}

function icon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1c1610';
  const shape = (fill) => {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  ctx.beginPath();
  if (kind === 'lighthouse') {
    ctx.moveTo(-5, 10);
    ctx.lineTo(-3, -10);
    ctx.lineTo(3, -10);
    ctx.lineTo(5, 10);
    ctx.closePath();
    shape('#e8e0d0');
    ctx.fillStyle = '#cf3b2c';
    ctx.fillRect(-4, -2, 8, 5);
    ctx.beginPath();
    ctx.arc(0, -13, 4, 0, Math.PI * 2);
    shape('#ffd24a');
  } else if (kind === 'tower') {
    ctx.rect(-7, -8, 14, 18);
    shape('#9a9286');
    ctx.fillStyle = '#9a9286';
    ctx.fillRect(-7, -12, 4, 4);
    ctx.fillRect(3, -12, 4, 4);
  } else if (kind === 'shrine') {
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    shape('#ff9a2a');
  } else if (kind === 'stones') {
    for (const [dx, dy] of [[-7, 2], [0, -4], [7, 2]]) {
      ctx.beginPath();
      ctx.rect(dx - 2.5, dy - 6, 5, 12);
      shape('#a8a296');
    }
  } else if (kind === 'volcano') {
    ctx.moveTo(-12, 9);
    ctx.lineTo(-3, -8);
    ctx.lineTo(3, -8);
    ctx.lineTo(12, 9);
    ctx.closePath();
    shape('#6b5a52');
    ctx.fillStyle = '#ff6a1a';
    ctx.fillRect(-3, -10, 6, 4);
  } else if (kind === 'town') {
    ctx.moveTo(-9, 9);
    ctx.lineTo(-9, -2);
    ctx.lineTo(0, -10);
    ctx.lineTo(9, -2);
    ctx.lineTo(9, 9);
    ctx.closePath();
    shape('#f2e2c0');
    ctx.fillStyle = '#b8442f';
    ctx.fillRect(-2, 2, 4, 7);
  } else if (kind === 'farm') {
    ctx.rect(-9, -7, 18, 14);
    shape('#e0c060');
  } else {
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    shape('#ffffff');
  }
  ctx.restore();
}

function label(ctx, text, x, y, size, color = '#fff6e0') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 4);
  ctx.strokeStyle = 'rgba(20,14,8,0.95)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function routeLine(ctx, route, ox, oy, s, width, dash) {
  if (!route) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  route.points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(ox + x * s, oy + y * s) : ctx.lineTo(ox + x * s, oy + y * s)));
  ctx.strokeStyle = 'rgba(30,16,4,0.9)';
  ctx.lineWidth = width + 3;
  ctx.setLineDash(dash.map((d) => d));
  ctx.stroke();
  ctx.strokeStyle = '#ffe680';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function playerArrow(ctx, x, y, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.7, -size * 0.7);
  ctx.lineTo(-size * 0.3, 0);
  ctx.lineTo(-size * 0.7, size * 0.7);
  ctx.closePath();
  ctx.fillStyle = '#ff3b3b';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function compass(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.fill();
  ctx.strokeStyle = '#5a3a18';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fillStyle = '#b8442f';
  ctx.fill();
  ctx.restore();
  label(ctx, 'N', x, y - 34, 16);
}

function facingAngle(game) {
  if (game.player.riding) return game.cart.angle;
  return [Math.PI / 2, Math.PI, 0, -Math.PI / 2][game.player.facing];
}

/** The corner minimap: a window of the vale around the courier. */
export function drawMinimap(ctx, maps, game, x, y, w, h) {
  const m = maps.mini;
  const s = m.scale;
  const px = game.player.x * s;
  const py = game.player.y * s;
  const sx = Math.max(0, Math.min(m.canvas.width - w, px - w / 2));
  const sy = Math.max(0, Math.min(m.canvas.height - h, py - h / 2));
  ctx.save();
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(m.canvas, sx, sy, w, h, x, y, w, h);
  const ox = x - sx;
  const oy = y - sy;
  routeLine(ctx, game.quest.route, ox, oy, s, 3, [6, 5]);
  for (const lm of LANDMARKS) {
    if (lm.icon === 'lake' || lm.icon === 'bridge') continue;
    icon(ctx, lm.icon, ox + lm.x * s, oy + lm.y * s, 1);
  }
  for (const site of SHARD_SITES) {
    if (game.quest.shards.has(site.id)) continue;
    ctx.fillStyle = '#ff8a1e';
    ctx.beginPath();
    ctx.arc(ox + site.x * s, oy + site.y * s - 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  playerArrow(ctx, ox + px, oy + py, facingAngle(game), 10);
  ctx.restore();
  ctx.strokeStyle = '#e8c890';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  label(ctx, 'M — Map', x + w - 40, y + h - 8, 13);
}

/** The full-screen map: the whole vale, every landmark labelled, route, shards and courier. */
export function drawFullMap(ctx, maps, game, w, h) {
  const m = maps.full;
  ctx.fillStyle = 'rgba(16,10,6,0.88)';
  ctx.fillRect(0, 0, w, h);
  const scale = Math.min((w - 60) / m.canvas.width, (h - 110) / m.canvas.height);
  const mw = m.canvas.width * scale;
  const mh = m.canvas.height * scale;
  const mx = (w - mw) / 2;
  const my = 74;
  ctx.fillStyle = '#d8c08a';
  ctx.fillRect(mx - 12, my - 12, mw + 24, mh + 24);
  ctx.drawImage(m.canvas, mx, my, mw, mh);
  ctx.strokeStyle = '#5a3a18';
  ctx.lineWidth = 4;
  ctx.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);
  const s = m.scale * scale;
  routeLine(ctx, game.quest.route, mx, my, s, 5, [12, 8]);
  for (const lm of LANDMARKS) {
    const ix = mx + lm.x * s;
    const iy = my + lm.y * s;
    if (lm.icon !== 'lake' && lm.icon !== 'bridge') icon(ctx, lm.icon, ix, iy, 1.8);
    const found = game.quest.discovered.has(lm.id);
    const ly = lm.ly ?? (lm.icon === 'bridge' ? -12 : 36);
    label(ctx, lm.name, ix + (lm.lx ?? 0), iy + ly, 19, found ? '#fff6e0' : '#ffd890');
  }
  for (const site of SHARD_SITES) {
    const done = game.quest.shards.has(site.id);
    const sx = mx + site.x * s + 26;
    const sy = my + site.y * s - 20;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 11);
    ctx.lineTo(sx + 8, sy);
    ctx.lineTo(sx, sy + 11);
    ctx.lineTo(sx - 8, sy);
    ctx.closePath();
    ctx.fillStyle = done ? '#6a6a6a' : '#ff8a1e';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (done) label(ctx, '✓', sx, sy + 6, 16, '#8aff8a');
  }
  if (game.quest.lit) {
    const top = { x: mx + LIGHTHOUSE.x * s, y: my + LIGHTHOUSE.y * s };
    ctx.fillStyle = 'rgba(255,240,160,0.35)';
    ctx.beginPath();
    ctx.arc(top.x, top.y, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  const ppx = mx + game.player.x * s;
  const ppy = my + game.player.y * s;
  ctx.strokeStyle = '#ff3b3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ppx, ppy, 18 + Math.sin(game.time * 4) * 3, 0, Math.PI * 2);
  ctx.stroke();
  playerArrow(ctx, ppx, ppy, facingAngle(game), 14);
  label(ctx, game.player.riding ? 'You (cart)' : 'You', ppx, ppy - 24, 17, '#ffb0a0');
  label(ctx, 'MAP OF EMBER VALE', w / 2, 46, 34, '#ffb238');
  compass(ctx, mx + mw - 46, my + mh - 52);
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('— — route to objective     ◆ Ember Shard     ➤ you', mx, h - 14);
  ctx.textAlign = 'right';
  ctx.fillText('M / Tab to close', mx + mw, h - 14);
}
