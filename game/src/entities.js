// The things that move: the courier on foot, the horse cart (E to ride, E to step down) and the
// villagers who wander near home and say one line when the courier comes close.
import { RADIUS, SPEED } from './config.js';
import { createRandom } from './rng.js';
import { blockedAt, CART_HOME } from './scatter.js';
import { onRoad } from './world.js';

export const VILLAGERS = [
  { name: 'Mayor Ottilie', x: 2060, y: 1230, r: 60, look: { coat: '#7a2f6a', hat: '#2a2030', band: '#ffd24a' },
    line: (q) => (q.lit ? 'You did it! Stonebridge will sing of the Courier.' : 'Stonebridge counts on you, courier. Relight the lighthouse!') },
  { name: 'Bram the Baker', x: 2160, y: 1215, r: 40, look: { coat: '#f2efe6', hair: '#6b3f1d' },
    line: () => 'Fresh ember-loaves! Even my ovens miss the beacon.' },
  { name: 'Pell', x: 2228, y: 1312, r: 30, look: { coat: '#4f8a3a', hat: '#c49158', band: '#3a2414' },
    line: () => 'Old Russet pulls the cart. Press E beside her to ride!' },
  { name: 'Mirri', x: 1940, y: 1320, r: 70, look: { coat: '#e06a3a', hair: '#e0b040' },
    line: (q) => `I saw six lost letters blowing round the Vale! You found ${q.letters}.` },
  { name: 'Wren', x: 2150, y: 900, r: 70, look: { coat: '#3f6a8a', hair: '#2a1a10' },
    line: () => 'The shrine sits deep in Pinewood. Keep to the road north.' },
  { name: 'Fisher Junie', x: 1690, y: 1200, r: 50, look: { coat: '#2f8a8a', hat: '#e8c04a', band: '#2f6fb0' },
    line: () => 'The Old Plank Bridge is the only dry way over Mirror Lake.' },
  { name: 'Farmer Hobb', x: 1990, y: 2060, r: 80, look: { coat: '#8a5a2a', hat: '#e8c04a', band: '#7a2f2a' },
    line: () => "Pumpkins love Mt Cinder's ash. Keep clear of the crater!" },
  { name: 'Keeper Odalys', x: 640, y: 1010, r: 40, look: { coat: '#1f3a5a', hat: '#1c1c22', band: '#cfd6e0' },
    line: (q) => (q.lit ? 'The Vale is lit! Ships will find Ember Coast tonight.' : q.shards >= 3 ? 'All three shards! Carry them up to the lamp room door.' : 'Bring me three Ember Shards and the beacon will burn again.') },
  { name: 'Old Tomas', x: 3020, y: 2010, r: 50, look: { coat: '#6a6a72', hair: '#d8d8d8' },
    line: () => 'That tower fell in the Long Storm. Something still glows inside.' },
  { name: 'Sentry Dace', x: 3040, y: 930, r: 40, look: { coat: '#9a3a2a', hat: '#4a4a4a', band: '#ffb238' },
    line: () => 'Mt Cinder rumbles. Only lava up there, courier.' },
];

export function createPlayer() {
  return { x: 2075, y: 1360, facing: 0, phase: 0, moving: false, riding: false, step: 0, distance: 0 };
}

export function createCart() {
  return { x: CART_HOME.x, y: CART_HOME.y, angle: CART_HOME.angle, speed: 0, wheel: 0, gait: 0 };
}

export function createVillagers() {
  const rand = createRandom(4242);
  return VILLAGERS.map((v) => ({
    ...v, hx: v.x, hy: v.y, tx: v.x, ty: v.y, wait: rand.range(0, 3), facing: 0, phase: 0, moving: false, rand,
  }));
}

/** Move a body by (dx, dy), sliding along whatever blocks it; returns true if it moved at all. */
export function moveBody(scatter, body, dx, dy, r) {
  let moved = false;
  if (dx !== 0 && !blockedAt(scatter, body.x + dx, body.y, r)) {
    body.x += dx;
    moved = true;
  }
  if (dy !== 0 && !blockedAt(scatter, body.x, body.y + dy, r)) {
    body.y += dy;
    moved = true;
  }
  return moved;
}

/** Advance the courier on foot. Returns 'step' on each footfall. */
export function updateWalker(scatter, player, dir, dt) {
  const len = Math.hypot(dir.x, dir.y);
  player.moving = false;
  if (len === 0) return null;
  const speed = onRoad(player.x, player.y) ? SPEED.walkRoad : SPEED.walk;
  const vx = (dir.x / len) * speed * dt;
  const vy = (dir.y / len) * speed * dt;
  const x0 = player.x;
  const y0 = player.y;
  moveBody(scatter, player, vx, vy, RADIUS.player);
  player.facing = Math.abs(dir.x) > Math.abs(dir.y) ? (dir.x < 0 ? 1 : 2) : dir.y < 0 ? 3 : 0;
  const d = Math.hypot(player.x - x0, player.y - y0);
  player.distance += d;
  if (d < 0.01) return null;
  player.moving = true;
  const before = Math.floor(player.phase / Math.PI);
  player.phase += dt * 11;
  return Math.floor(player.phase / Math.PI) !== before ? 'step' : null;
}

function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/** Steer and drive the cart toward the held direction. Returns 'bump' when it hits something. */
export function updateCart(scatter, cart, player, dir, dt) {
  const len = Math.hypot(dir.x, dir.y);
  const road = onRoad(cart.x, cart.y);
  const top = road ? SPEED.cartRoad : SPEED.cart;
  let want = 0;
  if (len > 0) {
    const target = Math.atan2(dir.y, dir.x);
    const diff = angleDiff(cart.angle, target);
    const turn = SPEED.cartTurn * dt * (0.5 + Math.min(1, Math.abs(cart.speed) / 140));
    cart.angle += Math.max(-turn, Math.min(turn, diff));
    want = top * Math.max(0.25, Math.cos(diff));
  }
  const rate = want > cart.speed ? SPEED.cartAccel : SPEED.cartAccel * 1.6;
  cart.speed += Math.max(-rate * dt, Math.min(rate * dt, want - cart.speed));
  let event = null;
  if (cart.speed > 1) {
    const dx = Math.cos(cart.angle) * cart.speed * dt;
    const dy = Math.sin(cart.angle) * cart.speed * dt;
    const nose = { x: cart.x + Math.cos(cart.angle) * 88, y: cart.y + Math.sin(cart.angle) * 88 };
    if (blockedAt(scatter, nose.x + dx, nose.y + dy, 12) || !moveBody(scatter, cart, dx, dy, RADIUS.cart)) {
      if (cart.speed > 120) event = 'bump';
      cart.speed *= 0.2;
    }
    player.distance += cart.speed * dt;
  }
  cart.wheel += (cart.speed * dt) / 10;
  cart.gait += (cart.speed * dt) / 9;
  player.x = cart.x;
  player.y = cart.y;
  return event;
}

/** Find a free spot beside the cart for the courier to step down to. */
export function dismountSpot(scatter, cart) {
  const side = cart.angle + Math.PI / 2;
  const tries = [[side, 46], [side + Math.PI, 46], [cart.angle + Math.PI, 56], [side, 70], [side + Math.PI, 70], [cart.angle, 110]];
  for (const [a, d] of tries) {
    const x = cart.x + Math.cos(a) * d;
    const y = cart.y + Math.sin(a) * d;
    if (!blockedAt(scatter, x, y, RADIUS.player)) return { x, y };
  }
  return null;
}

/** Villagers stroll between random points near home and stop to face a courier who comes close. */
export function updateVillagers(scatter, villagers, player, dt) {
  for (const v of villagers) {
    const near = Math.hypot(player.x - v.x, player.y - v.y) < RADIUS.talk;
    v.moving = false;
    if (near) {
      const dx = player.x - v.x;
      const dy = player.y - v.y;
      v.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
      continue;
    }
    if (v.wait > 0) {
      v.wait -= dt;
      continue;
    }
    const dx = v.tx - v.x;
    const dy = v.ty - v.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      v.wait = v.rand.range(1.5, 4);
      const a = v.rand.range(0, Math.PI * 2);
      v.tx = v.hx + Math.cos(a) * v.r * v.rand.next();
      v.ty = v.hy + Math.sin(a) * v.r * v.rand.next();
      continue;
    }
    const step = Math.min(d, 48 * dt);
    if (!moveBody(scatter, v, (dx / d) * step, (dy / d) * step, 9)) {
      v.tx = v.x;
      v.ty = v.y;
    }
    v.moving = true;
    v.phase += dt * 8;
    v.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
  }
}

/** The villager close enough to talk to, if any. */
export function nearestVillager(villagers, player) {
  let best = null;
  let bestD = RADIUS.talk;
  for (const v of villagers) {
    const d = Math.hypot(player.x - v.x, player.y - v.y);
    if (d < bestD) {
      best = v;
      bestD = d;
    }
  }
  return best;
}
