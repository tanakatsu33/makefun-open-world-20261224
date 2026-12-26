// Deterministic placement of everything that stands on the ground: town buildings, the three
// shard sites, the lighthouse, trees, rocks, fences, signposts and lost letters. Each prop may
// carry a collider; props and colliders are bucketed in a grid for fast view and collision queries.
import { WORLD } from './config.js';
import { createRandom } from './rng.js';
import {
  BRIDGE, FIELDS, HILL, LAKE, TOWN, VOLCANO, forestFactor, hillFactor, inField, isWater,
  lakeDepth, lakeRadius, roadDistance, seaEdge, volcanoFactor,
} from './world.js';

const CELL = 250;
const COLS = Math.ceil(WORLD.width / CELL);
const ROWS = Math.ceil(WORLD.height / CELL);

export const HOUSES = [
  { x: 1790, y: 1030, w: 160, h: 110, roof: '#b8442f', name: 'The Ember Inn' },
  { x: 1690, y: 1120, w: 110, h: 90, roof: '#4f6fa8' },
  { x: 2185, y: 1010, w: 140, h: 105, roof: '#7a4a9a' },
  { x: 2340, y: 1120, w: 120, h: 95, roof: '#b8442f' },
  { x: 1740, y: 1370, w: 130, h: 100, roof: '#3f8a5a' },
  { x: 1850, y: 1480, w: 140, h: 100, roof: '#c0772e' },
  { x: 2130, y: 1490, w: 140, h: 100, roof: '#4f6fa8' },
  { x: 2310, y: 1480, w: 125, h: 95, roof: '#9a3a3a' },
  { x: 2450, y: 1880, w: 150, h: 115, roof: '#8c2f22', name: 'Barn' },
];

export const STALLS = [
  { x: 1960, y: 1175, color: '#d8453b' },
  { x: 2150, y: 1170, color: '#2f7fc1' },
  { x: 2215, y: 1245, color: '#e0a526' },
  { x: 1890, y: 1220, color: '#3f9a52' },
];

export const WELL = { x: 1985, y: 1345 };
export const CART_HOME = { x: 2180, y: 1378, angle: 0.31 };

export const SHARD_SITES = [
  { id: 'tower', name: 'Ruined Tower', x: 3230, y: 2290 },
  { id: 'shrine', name: 'Pine Forest Shrine', x: 2560, y: 590 },
  { id: 'cairn', name: 'Reedshore Stones', x: 620, y: 1505 },
];

export const LIGHTHOUSE = { x: 540, y: 960, door: { x: 540, y: 1050 } };

export const LETTERS = [
  { x: 3020, y: 1010 }, { x: 2600, y: 2060 }, { x: 1180, y: 2230 },
  { x: 330, y: 1300 }, { x: 1760, y: 640 }, { x: 3600, y: 1600 },
];

function createGrid() {
  const cells = [];
  for (let i = 0; i < COLS * ROWS; i += 1) cells.push([]);
  return cells;
}

function cellIndex(cx, cy) {
  return Math.max(0, Math.min(ROWS - 1, cy)) * COLS + Math.max(0, Math.min(COLS - 1, cx));
}

export function buildScatter() {
  const rand = createRandom(WORLD.seed);
  const props = [];
  const colliders = [];
  const blocked = [];

  const addCollider = (c) => colliders.push(c);
  const add = (prop) => {
    props.push(prop);
    return prop;
  };
  const near = (x, y, r) => blocked.some((b) => Math.hypot(b.x - x, b.y - y) < r + b.r);
  const reserve = (x, y, r) => blocked.push({ x, y, r });

  // Town.
  for (const h of HOUSES) {
    add({ kind: 'house', x: h.x, y: h.y + h.h, house: h });
    addCollider({ type: 'rect', x: h.x, y: h.y, w: h.w, h: h.h });
    reserve(h.x + h.w / 2, h.y + h.h / 2, Math.max(h.w, h.h) * 0.75);
  }
  for (const s of STALLS) {
    add({ kind: 'stall', x: s.x, y: s.y + 22, stall: s });
    addCollider({ type: 'rect', x: s.x - 36, y: s.y - 20, w: 72, h: 42 });
  }
  add({ kind: 'well', x: WELL.x, y: WELL.y });
  addCollider({ type: 'circle', x: WELL.x, y: WELL.y, r: 26 });
  reserve(TOWN.x, TOWN.y, 380);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.38;
    const x = TOWN.x + Math.cos(a) * 195;
    const y = TOWN.y + Math.sin(a) * 175;
    if (roadDistance(x, y) < 40) continue;
    add({ kind: 'lamp', x, y });
    addCollider({ type: 'circle', x, y, r: 6 });
  }
  const crates = [[1915, 1255], [2245, 1300], [1925, 1160], [2105, 1430]];
  for (const [x, y] of crates) {
    add({ kind: 'crate', x, y });
    addCollider({ type: 'rect', x: x - 12, y: y - 12, w: 24, h: 24 });
  }

  // Lighthouse on its hill.
  add({ kind: 'lighthouse', x: LIGHTHOUSE.x, y: LIGHTHOUSE.y + 40 });
  addCollider({ type: 'circle', x: LIGHTHOUSE.x, y: LIGHTHOUSE.y + 10, r: 50 });
  const cottage = { x: 625, y: 850, w: 100, h: 82, roof: '#4f6fa8' };
  add({ kind: 'house', x: cottage.x, y: cottage.y + cottage.h, house: cottage });
  addCollider({ type: 'rect', x: cottage.x, y: cottage.y, w: cottage.w, h: cottage.h });
  reserve(HILL.x, HILL.y, 200);

  // Ruined tower: a broken ring of wall with its gap facing the road.
  const tower = SHARD_SITES[0];
  const gap = Math.atan2(2080 - tower.y, 3090 - tower.x);
  const stones = [];
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    let diff = Math.abs(((a - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (diff < 0.5) continue;
    const height = 30 + ((i * 37) % 5) * 14 + (diff > 2.2 ? 60 : 0);
    stones.push({ a, height });
    addCollider({ type: 'circle', x: tower.x + Math.cos(a) * 74, y: tower.y + Math.sin(a) * 74, r: 16 });
  }
  add({ kind: 'towerBack', x: tower.x, y: tower.y - 40, stones, cx: tower.x, cy: tower.y });
  add({ kind: 'towerFront', x: tower.x, y: tower.y + 74, stones, cx: tower.x, cy: tower.y });
  reserve(tower.x, tower.y, 170);
  for (let i = 0; i < 14; i += 1) {
    const a = rand.range(0, Math.PI * 2);
    const d = rand.range(100, 170);
    add({ kind: 'rubble', x: tower.x + Math.cos(a) * d, y: tower.y + Math.sin(a) * d, s: rand.range(0.6, 1.2) });
  }

  // Pine Forest Shrine: four pillars around a pedestal in a clearing.
  const shrine = SHARD_SITES[1];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = shrine.x + Math.cos(a) * 72;
    const y = shrine.y + Math.sin(a) * 58;
    add({ kind: 'pillar', x, y });
    addCollider({ type: 'circle', x, y, r: 12 });
  }
  add({ kind: 'pedestal', x: shrine.x, y: shrine.y + 8 });
  reserve(shrine.x, shrine.y, 150);

  // Reedshore Stones: a ring of standing stones open toward the road.
  const cairn = SHARD_SITES[2];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    if (Math.abs(a + Math.PI / 2) < 0.4) continue;
    const x = cairn.x + Math.cos(a) * 78;
    const y = cairn.y + Math.sin(a) * 64;
    add({ kind: 'stone', x, y, h: 34 + (i % 3) * 10 });
    addCollider({ type: 'circle', x, y, r: 12 });
  }
  reserve(cairn.x, cairn.y, 140);

  // Fences round the fields, with a gate gap on the side facing the road.
  for (const f of FIELDS) {
    const leftRoad = roadDistance(f.x - 30, f.y + f.h / 2) < roadDistance(f.x + f.w + 30, f.y + f.h / 2);
    const gapX = leftRoad ? f.x : f.x + f.w;
    add({ kind: 'fence', x: f.x, y: f.y, x2: f.x + f.w, y2: f.y });
    add({ kind: 'fence', x: f.x, y: f.y + f.h, x2: f.x + f.w, y2: f.y + f.h });
    for (const sx of [f.x, f.x + f.w]) {
      if (sx === gapX) {
        add({ kind: 'fence', x: sx, y: f.y + f.h * 0.38, x0: sx, y0: f.y, x2: sx, y2: f.y + f.h * 0.38 });
        add({ kind: 'fence', x: sx, y: f.y + f.h, x0: sx, y0: f.y + f.h * 0.62, x2: sx, y2: f.y + f.h });
      } else add({ kind: 'fence', x: sx, y: f.y + f.h, x0: sx, y0: f.y, x2: sx, y2: f.y + f.h });
    }
    reserve(f.x + f.w / 2, f.y + f.h / 2, Math.max(f.w, f.h) * 0.62);
  }
  const hay = [[2480, 2060], [2530, 2080], [1870, 2420], [2380, 1820]];
  for (const [x, y] of hay) {
    add({ kind: 'hay', x, y });
    addCollider({ type: 'circle', x, y, r: 16 });
  }

  // Signposts at the main junctions.
  const signs = [
    { x: 1760, y: 1235, text: 'Lighthouse' },
    { x: 2110, y: 1060, text: 'Pinewood' },
    { x: 2450, y: 1380, text: 'Ruins' },
    { x: 760, y: 1180, text: 'Beacon Hill' },
    { x: 1640, y: 1700, text: 'Lake Loop' },
  ];
  for (const s of signs) add({ kind: 'sign', x: s.x, y: s.y, text: s.text });

  // Fishing jetty props near the bridge, boats on the lake.
  add({ kind: 'boat', x: 1060, y: 1530, a: 0.4 });
  add({ kind: 'boat', x: 1330, y: 1640, a: -0.7 });
  add({ kind: 'boat', x: 150, y: 900, a: 1.2 });

  const okGround = (x, y, roadPad) =>
    !isWater(x, y) && !isWater(x + 18, y) && !isWater(x - 18, y) && !isWater(x, y + 18) &&
    x > seaEdge(y) + 70 && lakeDepth(x, y) > 1.08 && roadDistance(x, y) > roadPad &&
    !inField(x, y, 30);

  // The pine forest: dense jittered grid inside the forest shape.
  for (let gy = FOREST_Y0; gy < FOREST_Y1; gy += 50) {
    for (let gx = FOREST_X0; gx < FOREST_X1; gx += 50) {
      const x = gx + rand.range(-18, 18);
      const y = gy + rand.range(-18, 18);
      const f = forestFactor(x, y);
      if (f > 1 || volcanoFactor(x, y) < 0.95) continue;
      if (f > 0.75 && rand.next() < 0.5) continue;
      if (!okGround(x, y, 58) || near(x, y, 20)) continue;
      add({ kind: 'pine', x, y, s: rand.range(0.85, 1.3), tone: rand.next() });
      addCollider({ type: 'circle', x, y: y - 4, r: 13 });
    }
  }

  // Scattered trees over the open land, thicker toward the map's edges.
  for (let gy = 60; gy < WORLD.height - 30; gy += 120) {
    for (let gx = 60; gx < WORLD.width - 30; gx += 120) {
      const x = gx + rand.range(-50, 50);
      const y = gy + rand.range(-50, 50);
      const edge = Math.min(x, y, WORLD.width - x, WORLD.height - y) < 180;
      const chance = edge ? 0.85 : 0.2;
      const roll = rand.next();
      if (roll > chance) continue;
      if (forestFactor(x, y) < 1.05 || hillFactor(x, y) < 0.7 || volcanoFactor(x, y) < 0.8) continue;
      if (!okGround(x, y, 60) || near(x, y, 30)) continue;
      const pine = rand.next() < (y < 1200 ? 0.55 : 0.25);
      add({ kind: pine ? 'pine' : 'oak', x, y, s: rand.range(0.85, 1.25), tone: rand.next() });
      addCollider({ type: 'circle', x, y: y - 4, r: pine ? 13 : 16 });
    }
  }

  // Dead trees and boulders on the volcano's flanks; rocks elsewhere.
  for (let i = 0; i < 70; i += 1) {
    const a = rand.range(0, Math.PI * 2);
    const d = rand.range(VOLCANO.crater + 90, VOLCANO.r * 1.05);
    const x = VOLCANO.x + Math.cos(a) * d;
    const y = VOLCANO.y + Math.sin(a) * d * 0.85;
    if (roadDistance(x, y) < 50 || x > WORLD.width - 30 || y < 30) continue;
    const dead = rand.next() < 0.35;
    add({ kind: dead ? 'deadtree' : 'rock', x, y, s: rand.range(0.8, 1.6), tone: rand.next() });
    addCollider({ type: 'circle', x, y: y - 2, r: dead ? 9 : 14 });
  }
  for (let i = 0; i < 150; i += 1) {
    const x = rand.range(80, WORLD.width - 80);
    const y = rand.range(80, WORLD.height - 80);
    if (!okGround(x, y, 50) || near(x, y, 30) || volcanoFactor(x, y) < 1.1) continue;
    const s = rand.range(0.6, 1.3);
    add({ kind: 'rock', x, y, s, tone: rand.next() });
    if (s > 0.9) addCollider({ type: 'circle', x, y: y - 2, r: 12 * s });
  }
  // Reeds on the lake shore.
  for (let i = 0; i < 90; i += 1) {
    const a = rand.range(0, Math.PI * 2);
    const rad = lakeRadius(a) * rand.range(0.96, 1.05);
    const px = LAKE.x + Math.cos(a) * rad;
    const py = LAKE.y + Math.sin(a) * rad * LAKE.sy;
    if (Math.abs(py - BRIDGE.y) < 70 || roadDistance(px, py) < 40) continue;
    add({ kind: 'reeds', x: px, y: py, s: rand.range(0.8, 1.2) });
  }

  // Grid buckets: props by their foot point, colliders by every cell they touch.
  const propCells = createGrid();
  for (const p of props) propCells[cellIndex(Math.floor(p.x / CELL), Math.floor(p.y / CELL))].push(p);
  const colliderCells = createGrid();
  for (const c of colliders) {
    const x0 = c.type === 'circle' ? c.x - c.r : c.x;
    const y0 = c.type === 'circle' ? c.y - c.r : c.y;
    const x1 = c.type === 'circle' ? c.x + c.r : c.x + c.w;
    const y1 = c.type === 'circle' ? c.y + c.r : c.y + c.h;
    for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy += 1) {
      for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx += 1) colliderCells[cellIndex(cx, cy)].push(c);
    }
  }

  return {
    props,
    colliders,
    /** Props whose foot lies in the rectangle, grown by a margin for tall art. */
    propsIn(x0, y0, x1, y1, out) {
      out.length = 0;
      const cx0 = Math.floor((x0 - 150) / CELL);
      const cy0 = Math.floor((y0 - 60) / CELL);
      const cx1 = Math.floor((x1 + 150) / CELL);
      const cy1 = Math.floor((y1 + 320) / CELL);
      for (let cy = Math.max(0, cy0); cy <= Math.min(ROWS - 1, cy1); cy += 1) {
        for (let cx = Math.max(0, cx0); cx <= Math.min(COLS - 1, cx1); cx += 1) {
          for (const p of propCells[cy * COLS + cx]) out.push(p);
        }
      }
      return out;
    },
    collidersNear(x, y) {
      return colliderCells[cellIndex(Math.floor(x / CELL), Math.floor(y / CELL))];
    },
  };
}

const FOREST_X0 = 1700;
const FOREST_X1 = 3350;
const FOREST_Y0 = 120;
const FOREST_Y1 = 1120;

/** True when a circle of radius r at (x, y) hits water, a collider or the world's edge. */
export function blockedAt(scatter, x, y, r) {
  if (x < r || y < r || x > WORLD.width - r || y > WORLD.height - r) return true;
  if (isWater(x, y) || isWater(x + r, y) || isWater(x - r, y) || isWater(x, y + r) || isWater(x, y - r * 0.6)) return true;
  if (Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < VOLCANO.crater + 20) return true;
  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      for (const c of scatter.collidersNear(x + ox * r, y + oy * r)) {
        if (c.type === 'circle') {
          if (Math.hypot(x - c.x, y - c.y) < r + c.r) return true;
        } else {
          const nx = Math.max(c.x, Math.min(x, c.x + c.w));
          const ny = Math.max(c.y, Math.min(y, c.y + c.h));
          if (Math.hypot(x - nx, y - ny) < r) return true;
        }
      }
    }
  }
  return false;
}
