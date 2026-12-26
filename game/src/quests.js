// The Courier's Road quest chain: gather three Ember Shards (Ruined Tower, Pine Forest Shrine,
// Reedshore Stones, in any order) and carry them to the Ember Lighthouse to relight it. Also the
// side task of six lost letters and landmark discovery. Pure state; main.js turns events into
// sounds and toasts.
import { RADIUS } from './config.js';
import { LETTERS, LIGHTHOUSE, SHARD_SITES } from './scatter.js';
import { LANDMARKS } from './world.js';
import { findRoute } from './route.js';

export function createQuest() {
  return { shards: new Set(), letters: new Set(), discovered: new Set(['town']), lit: false, litTime: 0, route: null, routeTimer: 0 };
}

/** The current objective: the next shard in the suggested order, then the lighthouse. */
export function objective(q) {
  for (const site of SHARD_SITES) {
    if (!q.shards.has(site.id)) return { kind: 'shard', id: site.id, name: site.name, x: site.x, y: site.y, node: site.id };
  }
  if (!q.lit) return { kind: 'deliver', id: 'lighthouse', name: 'Ember Lighthouse', x: LIGHTHOUSE.door.x, y: LIGHTHOUSE.door.y, node: 'lighthouse' };
  return null;
}

export function trackerLines(q) {
  const goal = objective(q);
  if (!goal) return { title: 'Quest complete!', line: 'The Vale is lit — roam freely' };
  if (goal.kind === 'deliver') return { title: `Ember Shards ${q.shards.size}/3`, line: 'Deliver to Ember Lighthouse' };
  return { title: `Ember Shards ${q.shards.size}/3`, line: `Next: ${goal.name}` };
}

export function refreshRoute(q, player) {
  const goal = objective(q);
  q.route = goal ? findRoute(player.x, player.y, goal.node, goal.x, goal.y) : null;
}

/** Advance the quest for the courier's position; returns a list of events. */
export function updateQuest(q, player, dt) {
  const events = [];
  for (const site of SHARD_SITES) {
    if (q.shards.has(site.id)) continue;
    if (Math.hypot(player.x - site.x, player.y - site.y) < RADIUS.pickup + (player.riding ? 30 : 0)) {
      q.shards.add(site.id);
      events.push({ type: 'shard', name: site.name, count: q.shards.size });
      q.routeTimer = 0;
    }
  }
  LETTERS.forEach((l, i) => {
    if (!q.letters.has(i) && Math.hypot(player.x - l.x, player.y - l.y) < RADIUS.pickup + (player.riding ? 30 : 0)) {
      q.letters.add(i);
      events.push({ type: 'letter', count: q.letters.size });
    }
  });
  for (const lm of LANDMARKS) {
    if (!q.discovered.has(lm.id) && Math.hypot(player.x - lm.x, player.y - lm.y) < lm.radius * 0.7) {
      q.discovered.add(lm.id);
      events.push({ type: 'discover', name: lm.name });
    }
  }
  if (!q.lit && q.shards.size === 3 && Math.hypot(player.x - LIGHTHOUSE.door.x, player.y - LIGHTHOUSE.door.y) < RADIUS.deliver) {
    q.lit = true;
    q.litTime = 0;
    events.push({ type: 'lit' });
  }
  q.routeTimer -= dt;
  if (q.routeTimer <= 0) {
    refreshRoute(q, player);
    q.routeTimer = 0.3;
  }
  return events;
}
