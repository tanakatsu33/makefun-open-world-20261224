// The fixed layout of Ember Vale: where the sea, Mirror Lake, the hills, the forest, the volcano,
// the town and the farms lie, the road network that joins them, and the terrain queries
// (water, biome, distance to road) every other module asks.
import { WORLD } from './config.js';
import { fbm } from './rng.js';

export const SEA = { base: 235 };
export const LAKE = { x: 1200, y: 1360, r: 330, sy: 1.38 };
export const HILL = { x: 540, y: 1000, r: 290 };
export const VOLCANO = { x: 3420, y: 560, r: 450, crater: 108 };
export const FOREST = { x: 2520, y: 600, rx: 720, ry: 420 };
export const TOWN = { x: 2050, y: 1300, plaza: 175 };
export const BRIDGE_Y = 1250;
export const BRIDGE_HALF = 40;

export const FIELDS = [
  { x: 1640, y: 1800, w: 290, h: 220, crop: 'wheat' },
  { x: 2080, y: 1780, w: 320, h: 230, crop: 'cabbage' },
  { x: 1500, y: 2110, w: 280, h: 250, crop: 'pumpkin' },
  { x: 2000, y: 2110, w: 360, h: 250, crop: 'wheat' },
];

export const LANDMARKS = [
  { id: 'town', name: 'Stonebridge Town', x: 2050, y: 1300, radius: 360, icon: 'town' },
  { id: 'lighthouse', name: 'Ember Lighthouse', x: 540, y: 960, radius: 320, icon: 'lighthouse' },
  { id: 'tower', name: 'Ruined Tower', x: 3230, y: 2290, radius: 300, icon: 'tower' },
  { id: 'shrine', name: 'Pine Forest Shrine', x: 2560, y: 600, radius: 280, icon: 'shrine' },
  { id: 'cairn', name: 'Reedshore Stones', x: 620, y: 1500, radius: 260, icon: 'stones', lx: -40, ly: 40 },
  { id: 'volcano', name: 'Mt Cinder', x: 3420, y: 560, radius: 520, icon: 'volcano' },
  { id: 'lake', name: 'Mirror Lake', x: 1220, y: 1560, radius: 420, icon: 'lake', ly: 0 },
  { id: 'bridge', name: 'Old Plank Bridge', x: 1200, y: 1250, radius: 200, icon: 'bridge' },
  { id: 'farms', name: "Hobb's Farms", x: 1950, y: 2080, radius: 380, icon: 'farm' },
];

export function landmark(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// ---- water ----

export function seaEdge(y) {
  return SEA.base + 50 * Math.sin(y * 0.0042 + 0.5) + 26 * Math.sin(y * 0.013);
}

export function lakeRadius(theta) {
  return LAKE.r * (1 + 0.1 * Math.sin(3 * theta + 1) + 0.06 * Math.sin(5 * theta + 2));
}

/** How far inside the lake a point is, in lake radii (below 1 is water). */
export function lakeDepth(x, y) {
  const dx = x - LAKE.x;
  const dy = (y - LAKE.y) / LAKE.sy;
  return Math.hypot(dx, dy) / lakeRadius(Math.atan2(dy, dx));
}

function lakeRowExtent(y) {
  let left = LAKE.x;
  let right = LAKE.x;
  while (lakeDepth(left, y) < 1 || lakeDepth(left, y - BRIDGE_HALF) < 1 || lakeDepth(left, y + BRIDGE_HALF) < 1) left -= 4;
  while (lakeDepth(right, y) < 1 || lakeDepth(right, y - BRIDGE_HALF) < 1 || lakeDepth(right, y + BRIDGE_HALF) < 1) right += 4;
  return { left, right };
}

const extent = lakeRowExtent(BRIDGE_Y);
export const BRIDGE = { x0: extent.left - 46, x1: extent.right + 46, y: BRIDGE_Y, half: BRIDGE_HALF };

export function onBridge(x, y) {
  return x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(y - BRIDGE.y) < BRIDGE.half;
}

export function isWater(x, y) {
  if (onBridge(x, y)) return false;
  return x < seaEdge(y) || lakeDepth(x, y) < 1;
}

// ---- roads: a graph of named nodes; every road is a run of nodes ----

export const NODES = {
  town: [2050, 1300],
  tw1: [1760, 1278],
  bridgeE: [BRIDGE.x1 + 30, BRIDGE_Y],
  bridgeW: [BRIDGE.x0 - 30, BRIDGE_Y],
  ws1: [700, 1215],
  lh1: [650, 1120],
  lighthouse: [545, 1060],
  cj: [690, 1330],
  cairn: [640, 1470],
  tn1: [2085, 1030],
  tn2: [2280, 830],
  shrine: [2545, 640],
  vt1: [2840, 760],
  vt2: [3080, 900],
  te1: [2420, 1420],
  te2: [2800, 1720],
  te3: [3090, 2080],
  tower: [3200, 2240],
  ts1: [2025, 1700],
  ts2: [1925, 2150],
  ts3: [1760, 2640],
  sl1: [1600, 1660],
  sl2: [1420, 1990],
  sl3: [1000, 2130],
  sl4: [690, 1860],
  beach: [360, 1560],
};

export const ROADS = [
  ['town', 'tw1', 'bridgeE', 'bridgeW', 'ws1', 'lh1', 'lighthouse'],
  ['ws1', 'cj', 'cairn'],
  ['town', 'tn1', 'tn2', 'shrine'],
  ['tn2', 'vt1', 'vt2'],
  ['town', 'te1', 'te2', 'te3', 'tower'],
  ['town', 'ts1', 'ts2', 'ts3'],
  ['tw1', 'sl1', 'sl2', 'sl3', 'sl4', 'cairn'],
  ['sl4', 'beach'],
];

/** Every road segment as [x0, y0, x1, y1]. */
export const SEGMENTS = [];
for (const road of ROADS) {
  for (let i = 1; i < road.length; i += 1) {
    const a = NODES[road[i - 1]];
    const b = NODES[road[i]];
    SEGMENTS.push([a[0], a[1], b[0], b[1]]);
  }
}

export function segmentDistance(px, py, s) {
  const dx = s[2] - s[0];
  const dy = s[3] - s[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - s[0]) * dx + (py - s[1]) * dy) / len2));
  return Math.hypot(px - (s[0] + t * dx), py - (s[1] + t * dy));
}

export function roadDistance(x, y) {
  let best = Infinity;
  for (const s of SEGMENTS) best = Math.min(best, segmentDistance(x, y, s));
  return best;
}

export const ROAD_HALF = 27;

export function onRoad(x, y) {
  return onBridge(x, y) || roadDistance(x, y) < ROAD_HALF + 4;
}

// ---- regions ----

export function forestFactor(x, y) {
  const nx = (x - FOREST.x) / FOREST.rx;
  const ny = (y - FOREST.y) / FOREST.ry;
  return Math.hypot(nx, ny) + (fbm(x, y, 220, 31) - 0.5) * 0.5;
}

export function volcanoFactor(x, y) {
  return Math.hypot(x - VOLCANO.x, y - VOLCANO.y) / VOLCANO.r;
}

export function hillFactor(x, y) {
  return Math.hypot(x - HILL.x, (y - HILL.y) * 1.15) / HILL.r;
}

export function inField(x, y, pad = 0) {
  return FIELDS.some((f) => x > f.x - pad && x < f.x + f.w + pad && y > f.y - pad && y < f.y + f.h + pad);
}

export function inTown(x, y) {
  return Math.hypot(x - TOWN.x, y - TOWN.y) < 420;
}

/** The region's name for a point, for the location banner. */
export function regionName(x, y) {
  if (onBridge(x, y)) return 'Old Plank Bridge';
  if (volcanoFactor(x, y) < 1) return 'Mt Cinder';
  if (hillFactor(x, y) < 1) return 'Lighthouse Hill';
  if (inTown(x, y)) return 'Stonebridge Town';
  if (forestFactor(x, y) < 1) return 'Pinewood';
  if (inField(x, y, 120)) return "Hobb's Farms";
  if (Math.hypot(x - 3230, y - 2290) < 320) return 'Ruined Tower';
  if (Math.hypot(x - 620, y - 1500) < 260) return 'Reedshore';
  if (x < seaEdge(y) + 160) return 'Ember Coast';
  if (lakeDepth(x, y) < 1.35) return 'Mirror Lake';
  return 'Ember Vale';
}

export function clampToWorld(p, r) {
  p.x = Math.max(r, Math.min(WORLD.width - r, p.x));
  p.y = Math.max(r, Math.min(WORLD.height - r, p.y));
}
