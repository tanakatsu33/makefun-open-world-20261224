// Every tuning number, colour and font in one place.

export const WORLD = { width: 4000, height: 3000, seed: 1226 };
export const STEP = 1 / 60;
export const CHUNK = 1000;

export const SPEED = {
  walk: 150,
  walkRoad: 185,
  cart: 205,
  cartRoad: 330,
  cartAccel: 260,
  cartTurn: 3.2,
};

export const RADIUS = { player: 11, cart: 22, talk: 90, mount: 80, pickup: 46, deliver: 130 };

/** Camera zoom on foot and on the cart (the cart pulls back to frame the road ahead). */
export const ZOOM = { foot: 1.2, cart: 0.95 };

/** Seconds for a full day; t=0 is dawn. */
export const DAY_LENGTH = 300;

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const COLORS = {
  grass: [96, 158, 72],
  grassDark: [70, 128, 58],
  meadow: [122, 176, 80],
  forest: [48, 96, 52],
  sand: [226, 206, 150],
  ash: [92, 82, 78],
  rock: [120, 108, 100],
  hill: [128, 182, 92],
  water: '#2f7fc1',
  waterDeep: '#1d5c99',
  shallow: '#5fb0de',
  road: '#c49a63',
  roadEdge: '#8a6a40',
  lava: '#ff6a1a',
  ember: '#ffb238',
  ui: '#fff6e0',
  uiDark: 'rgba(24, 18, 14, 0.82)',
  accent: '#ffb238',
  route: '#fff2b0',
};
