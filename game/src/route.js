// Route finding along the road network: Dijkstra from the objective's road node, then the best
// node to join the road from where the courier stands. The result is a polyline from the courier
// to the objective, drawn as the dotted route on the ground, the minimap and the full map.
import { NODES, ROADS } from './world.js';

const names = Object.keys(NODES);
const edges = new Map(names.map((n) => [n, []]));
for (const road of ROADS) {
  for (let i = 1; i < road.length; i += 1) {
    const a = road[i - 1];
    const b = road[i];
    const w = Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
    edges.get(a).push([b, w]);
    edges.get(b).push([a, w]);
  }
}

function dijkstra(source) {
  const dist = new Map(names.map((n) => [n, Infinity]));
  const prev = new Map();
  const open = new Set(names);
  dist.set(source, 0);
  while (open.size > 0) {
    let u = null;
    for (const n of open) if (u === null || dist.get(n) < dist.get(u)) u = n;
    open.delete(u);
    if (dist.get(u) === Infinity) break;
    for (const [v, w] of edges.get(u)) {
      const alt = dist.get(u) + w;
      if (alt < dist.get(v)) {
        dist.set(v, alt);
        prev.set(v, u);
      }
    }
  }
  return { dist, prev };
}

const cache = new Map();

/** Polyline [[x, y], ...] from (x, y) to the objective at road node `goal` and point (gx, gy). */
export function findRoute(x, y, goal, gx, gy) {
  if (!cache.has(goal)) cache.set(goal, dijkstra(goal));
  const { dist, prev } = cache.get(goal);
  const direct = Math.hypot(gx - x, gy - y);
  let start = null;
  let best = Infinity;
  for (const n of names) {
    const cost = Math.hypot(NODES[n][0] - x, NODES[n][1] - y) * 1.6 + dist.get(n);
    if (cost < best) {
      best = cost;
      start = n;
    }
  }
  if (direct < 260 || start === null) return { points: [[x, y], [gx, gy]], length: direct };
  const points = [[x, y]];
  let n = start;
  // Skip the first node when the courier is already past it along the road.
  const next = prev.get(n);
  if (next) {
    const [ax, ay] = NODES[n];
    const [bx, by] = NODES[next];
    const t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
    if (t > 0 && t < 1) n = next;
  }
  while (n) {
    points.push(NODES[n]);
    n = prev.get(n);
  }
  points.push([gx, gy]);
  let length = 0;
  for (let i = 1; i < points.length; i += 1) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return { points, length };
}
