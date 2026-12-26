// The ground of Ember Vale, painted once into 1000x1000 chunk canvases at load: textured grass,
// forest floor, the lighthouse hill's contours, Mt Cinder's ash cone and lava, farm fields, the
// dirt roads, the town's cobbled plaza, the sea, Mirror Lake and the wooden bridge.
import { CHUNK, COLORS, WORLD } from './config.js';
import { createRandom, fbm, valueNoise } from './rng.js';
import {
  BRIDGE, FIELDS, HILL, LAKE, ROAD_HALF, SEGMENTS, TOWN, VOLCANO, forestFactor, hillFactor,
  inField, lakeDepth, lakeRadius, seaEdge, volcanoFactor,
} from './world.js';

const TILE = 16;

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/** The ground colour at a point before roads, fields and water are painted over it. */
export function groundColor(x, y) {
  const n = fbm(x, y, 160, 5);
  let c = mix(COLORS.grassDark, COLORS.meadow, clamp01(n * 1.4 - 0.2));
  const ff = forestFactor(x, y);
  if (ff < 1.15) c = mix(c, COLORS.forest, clamp01((1.15 - ff) * 3));
  const hf = hillFactor(x, y);
  if (hf < 1) {
    const band = Math.floor((1 - hf) * 4) / 4;
    c = mix(c, COLORS.hill, 0.35 + band * 0.5);
  }
  const vf = volcanoFactor(x, y);
  if (vf < 1.25) c = mix(c, COLORS.ash, clamp01((1.25 - vf) * 2.2));
  if (vf < 0.7) c = mix(c, COLORS.rock, clamp01((0.7 - vf) * 2));
  const shore = x - seaEdge(y);
  if (shore < 90) c = mix(c, COLORS.sand, clamp01((90 - shore) / 40));
  const ld = lakeDepth(x, y);
  if (ld < 1.14) c = mix(c, COLORS.sand, clamp01((1.14 - ld) * 9));
  return c;
}

function lakePath(ctx, scale = 1) {
  ctx.beginPath();
  for (let i = 0; i <= 180; i += 1) {
    const a = (i / 180) * Math.PI * 2;
    const r = lakeRadius(a) * scale;
    const x = LAKE.x + Math.cos(a) * r;
    const y = LAKE.y + Math.sin(a) * r * LAKE.sy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function seaPath(ctx, offset = 0) {
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  for (let y = -10; y <= WORLD.height + 10; y += 20) ctx.lineTo(seaEdge(y) + offset, y);
  ctx.lineTo(-10, WORLD.height + 10);
  ctx.closePath();
}

/**
 * The ground colours, one pixel per TILE, upscaled with smoothing so biome edges blend softly
 * instead of stepping in blocks.
 */
function paintGroundField(ctx, x0, y0) {
  const n = CHUNK / TILE + 2;
  const small = document.createElement('canvas');
  small.width = n;
  small.height = n;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(n, n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const wx = x0 + (i - 1) * TILE + TILE / 2;
      const wy = y0 + (j - 1) * TILE + TILE / 2;
      const c = groundColor(wx, wy);
      const k = (valueNoise(wx, wy, 5, 11) - 0.5) * 12;
      const o = (j * n + i) * 4;
      img.data[o] = c[0] + k;
      img.data[o + 1] = c[1] + k;
      img.data[o + 2] = c[2] + k * 0.6;
      img.data[o + 3] = 255;
    }
  }
  sctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, n, n, x0 - TILE, y0 - TILE, n * TILE, n * TILE);
  ctx.restore();
}

function paintTiles(ctx, x0, y0, rand) {
  paintGroundField(ctx, x0, y0);
  // Grass blades and specks give the plains a texture that reads at any distance.
  for (let i = 0; i < 2600; i += 1) {
    const x = x0 + rand.next() * CHUNK;
    const y = y0 + rand.next() * CHUNK;
    if (volcanoFactor(x, y) < 1.05 || x < seaEdge(y) + 60 || lakeDepth(x, y) < 1.12) continue;
    const light = rand.next() < 0.5;
    ctx.fillStyle = light ? 'rgba(190,230,120,0.35)' : 'rgba(30,70,30,0.32)';
    ctx.fillRect(x, y, 2, 5 + rand.next() * 4);
    ctx.fillRect(x + 3, y + 2, 2, 4);
  }
  // Flower patches.
  const petals = ['#ffd84a', '#ff7aa8', '#ffffff', '#b58cff', '#ff8a3a'];
  for (let i = 0; i < 36; i += 1) {
    const cx = x0 + rand.next() * CHUNK;
    const cy = y0 + rand.next() * CHUNK;
    if (forestFactor(cx, cy) < 1 || volcanoFactor(cx, cy) < 1.1 || cx < seaEdge(cy) + 90 || lakeDepth(cx, cy) < 1.15 || inField(cx, cy, 10)) continue;
    const color = petals[Math.floor(rand.next() * petals.length)];
    for (let k = 0; k < 14; k += 1) {
      const x = cx + (rand.next() - 0.5) * 60;
      const y = cy + (rand.next() - 0.5) * 40;
      ctx.fillStyle = 'rgba(40,90,30,0.6)';
      ctx.fillRect(x, y + 2, 2, 4);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 1, y + 1, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Pine needles darken the forest floor.
  for (let i = 0; i < 900; i += 1) {
    const x = x0 + rand.next() * CHUNK;
    const y = y0 + rand.next() * CHUNK;
    if (forestFactor(x, y) > 1) continue;
    ctx.fillStyle = rand.next() < 0.5 ? 'rgba(20,50,25,0.45)' : 'rgba(110,80,40,0.35)';
    ctx.fillRect(x, y, 3, 3);
  }
}

function paintHill(ctx) {
  for (let k = 4; k >= 1; k -= 1) {
    const r = (HILL.r * k) / 4;
    ctx.beginPath();
    ctx.ellipse(HILL.x, HILL.y, r, r / 1.15, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40,80,30,0.35)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(HILL.x - 6, HILL.y - 8, r - 6, r / 1.15 - 6, 0, Math.PI * 1.05, Math.PI * 1.7);
    ctx.strokeStyle = 'rgba(230,255,190,0.25)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function paintVolcano(ctx, rand) {
  const v = VOLCANO;
  const g = ctx.createRadialGradient(v.x, v.y, v.crater, v.x, v.y, v.r);
  g.addColorStop(0, '#4a3a36');
  g.addColorStop(0.45, '#6b5a52');
  g.addColorStop(1, 'rgba(110,98,88,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
  ctx.fill();
  // Ridges running down the cone.
  for (let i = 0; i < 46; i += 1) {
    const a = (i / 46) * Math.PI * 2 + rand.range(-0.05, 0.05);
    const r1 = v.r * rand.range(0.6, 0.95);
    ctx.strokeStyle = i % 2 ? 'rgba(30,22,20,0.35)' : 'rgba(170,150,135,0.25)';
    ctx.lineWidth = 3 + rand.next() * 4;
    ctx.beginPath();
    ctx.moveTo(v.x + Math.cos(a) * (v.crater + 15), v.y + Math.sin(a) * (v.crater + 15));
    ctx.quadraticCurveTo(
      v.x + Math.cos(a + 0.08) * r1 * 0.6, v.y + Math.sin(a + 0.08) * r1 * 0.6,
      v.x + Math.cos(a) * r1, v.y + Math.sin(a) * r1,
    );
    ctx.stroke();
  }
  // Lava rivers.
  const flows = [0.9, 2.3, 3.9, 5.1];
  for (const a0 of flows) {
    ctx.beginPath();
    let x = v.x + Math.cos(a0) * v.crater;
    let y = v.y + Math.sin(a0) * v.crater;
    ctx.moveTo(x, y);
    let a = a0;
    for (let s = 0; s < 9; s += 1) {
      a += rand.range(-0.18, 0.18);
      x += Math.cos(a) * 32;
      y += Math.sin(a) * 32;
      ctx.lineTo(x, y);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,90,20,0.35)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = '#e2470f';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = '#ffc040';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // Crater rim and molten pool.
  ctx.fillStyle = '#2b201d';
  ctx.beginPath();
  ctx.arc(v.x, v.y, v.crater + 22, 0, Math.PI * 2);
  ctx.fill();
  const lava = ctx.createRadialGradient(v.x, v.y, 10, v.x, v.y, v.crater);
  lava.addColorStop(0, '#fff07a');
  lava.addColorStop(0.4, '#ff9a1a');
  lava.addColorStop(1, '#c92d0c');
  ctx.fillStyle = lava;
  ctx.beginPath();
  ctx.arc(v.x, v.y, v.crater, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 18; i += 1) {
    const a = rand.range(0, Math.PI * 2);
    const d = rand.range(0, v.crater * 0.85);
    ctx.fillStyle = 'rgba(120,30,10,0.55)';
    ctx.beginPath();
    ctx.ellipse(v.x + Math.cos(a) * d, v.y + Math.sin(a) * d, rand.range(8, 20), rand.range(5, 12), a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintFields(ctx) {
  for (const f of FIELDS) {
    ctx.fillStyle = '#7a5434';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#6a462a';
    for (let y = f.y + 10; y < f.y + f.h - 6; y += 22) ctx.fillRect(f.x + 8, y, f.w - 16, 8);
    for (let y = f.y + 14; y < f.y + f.h - 10; y += 22) {
      for (let x = f.x + 16; x < f.x + f.w - 12; x += 18) {
        if (f.crop === 'wheat') {
          ctx.fillStyle = '#e8c04a';
          ctx.fillRect(x - 3, y - 8, 6, 12);
          ctx.fillStyle = '#f7dc78';
          ctx.fillRect(x - 1, y - 10, 3, 5);
        } else if (f.crop === 'cabbage') {
          ctx.fillStyle = '#4f9a3c';
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#9ad36a';
          ctx.beginPath();
          ctx.arc(x - 1, y - 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#3c7a2c';
          ctx.fillRect(x - 6, y - 1, 12, 3);
          if ((x + y) % 36 < 18) {
            ctx.fillStyle = '#f08a24';
            ctx.beginPath();
            ctx.ellipse(x, y, 8, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#5a3a1a';
            ctx.fillRect(x - 1, y - 8, 2, 4);
          }
        }
      }
    }
  }
}

function paintRoads(ctx, rand) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const stroke = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const s of SEGMENTS) {
      ctx.moveTo(s[0], s[1]);
      ctx.lineTo(s[2], s[3]);
    }
    ctx.stroke();
  };
  stroke(ROAD_HALF * 2 + 10, COLORS.roadEdge);
  stroke(ROAD_HALF * 2, COLORS.road);
  stroke(ROAD_HALF * 2 - 22, '#d4ad76');
  // Cart ruts and pebbles along every segment.
  for (const s of SEGMENTS) {
    const dx = s[2] - s[0];
    const dy = s[3] - s[1];
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    ctx.strokeStyle = 'rgba(120,85,45,0.45)';
    ctx.lineWidth = 3;
    for (const off of [-11, 11]) {
      ctx.beginPath();
      ctx.moveTo(s[0] + nx * off, s[1] + ny * off);
      ctx.lineTo(s[2] + nx * off, s[3] + ny * off);
      ctx.stroke();
    }
    for (let d = 0; d < len; d += 14) {
      const side = rand.range(-ROAD_HALF + 4, ROAD_HALF - 4);
      ctx.fillStyle = rand.next() < 0.5 ? 'rgba(140,105,70,0.6)' : 'rgba(235,210,160,0.6)';
      ctx.fillRect(s[0] + (dx / len) * d + nx * side, s[1] + (dy / len) * d + ny * side, 3, 3);
    }
  }
}

function paintPlaza(ctx, rand) {
  ctx.fillStyle = '#9c917f';
  ctx.beginPath();
  ctx.arc(TOWN.x, TOWN.y, TOWN.plaza + 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bdb19b';
  ctx.beginPath();
  ctx.arc(TOWN.x, TOWN.y, TOWN.plaza, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let y = TOWN.y - TOWN.plaza; y < TOWN.y + TOWN.plaza; y += 14) {
    const shift = ((y / 14) & 1) * 11;
    for (let x = TOWN.x - TOWN.plaza; x < TOWN.x + TOWN.plaza; x += 22) {
      const t = rand.next() * 30;
      ctx.fillStyle = `rgb(${165 + t | 0},${154 + t | 0},${134 + t | 0})`;
      ctx.fillRect(x + shift, y, 20, 12);
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,80,65,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(TOWN.x, TOWN.y, TOWN.plaza, 0, Math.PI * 2);
  ctx.stroke();
}

function paintWater(ctx, rand) {
  // Sea with a sand band and foam.
  seaPath(ctx, 46);
  ctx.fillStyle = '#e8d6a0';
  ctx.fill();
  seaPath(ctx, 8);
  ctx.fillStyle = '#9fd8ee';
  ctx.fill();
  const sea = ctx.createLinearGradient(0, 0, 300, 0);
  sea.addColorStop(0, '#0f3f78');
  sea.addColorStop(1, '#2f86c8');
  seaPath(ctx, 0);
  ctx.fillStyle = sea;
  ctx.fill();
  // Lake: sand ring, shallows, deep centre.
  lakePath(ctx, 1.07);
  ctx.fillStyle = '#e2cf98';
  ctx.fill();
  lakePath(ctx, 1);
  ctx.fillStyle = COLORS.shallow;
  ctx.fill();
  lakePath(ctx, 0.9);
  const lake = ctx.createRadialGradient(LAKE.x, LAKE.y + 60, 30, LAKE.x, LAKE.y, LAKE.r * 1.3);
  lake.addColorStop(0, COLORS.waterDeep);
  lake.addColorStop(1, COLORS.water);
  ctx.fillStyle = lake;
  ctx.fill();
  // Ripple strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 260; i += 1) {
    const x = rand.range(0, 1700);
    const y = rand.range(0, WORLD.height);
    const inLake = lakeDepth(x, y) < 0.92;
    const inSea = x < seaEdge(y) - 20;
    if (!inLake && !inSea) continue;
    ctx.beginPath();
    ctx.arc(x, y, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function paintBridge(ctx) {
  const b = BRIDGE;
  const top = b.y - b.half;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(b.x0, top + 10, b.x1 - b.x0, b.half * 2 + 8);
  for (let x = b.x0; x < b.x1; x += 14) {
    const shade = ((x / 14) | 0) % 3;
    ctx.fillStyle = ['#a8743e', '#b98349', '#9a6a36'][shade];
    ctx.fillRect(x, top, 13, b.half * 2);
    ctx.fillStyle = 'rgba(60,35,15,0.5)';
    ctx.fillRect(x + 12, top, 2, b.half * 2);
  }
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(b.x0, top - 6, b.x1 - b.x0, 8);
  ctx.fillRect(b.x0, b.y + b.half - 2, b.x1 - b.x0, 8);
  for (let x = b.x0; x <= b.x1; x += 70) {
    ctx.fillStyle = '#4e2f16';
    ctx.fillRect(x - 5, top - 12, 10, 14);
    ctx.fillRect(x - 5, b.y + b.half - 6, 10, 14);
  }
}

/** Paint the whole ground into chunk canvases; returns a drawer for any view rectangle. */
export function bakeTerrain() {
  const cols = Math.ceil(WORLD.width / CHUNK);
  const rows = Math.ceil(WORLD.height / CHUNK);
  const chunks = [];
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = CHUNK;
      canvas.height = CHUNK;
      const ctx = canvas.getContext('2d');
      const x0 = cx * CHUNK;
      const y0 = cy * CHUNK;
      ctx.translate(-x0, -y0);
      paintTiles(ctx, x0, y0, createRandom(WORLD.seed + cy * 31 + cx));
      paintHill(ctx);
      paintVolcano(ctx, createRandom(WORLD.seed + 404));
      paintFields(ctx);
      paintRoads(ctx, createRandom(WORLD.seed + 77));
      paintPlaza(ctx, createRandom(WORLD.seed + 91));
      paintWater(ctx, createRandom(WORLD.seed + 13));
      paintBridge(ctx);
      chunks.push({ canvas, x: x0, y: y0 });
    }
  }
  return {
    draw(ctx, x0, y0, x1, y1) {
      for (const c of chunks) {
        if (c.x > x1 || c.y > y1 || c.x + CHUNK < x0 || c.y + CHUNK < y0) continue;
        ctx.drawImage(c.canvas, c.x, c.y);
      }
    },
  };
}

export { lakePath, seaPath };
