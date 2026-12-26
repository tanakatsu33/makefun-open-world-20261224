// Boot and the game loop. Builds the vale once (props, baked ground, maps), then runs the
// screens: title, play, map, pause and the win banner. ?shot=NAME paints a fixed scene once for
// the screenshots instead of running the loop.
import { DAY_LENGTH, RADIUS, STEP } from './config.js';
import { buildScatter, LIGHTHOUSE } from './scatter.js';
import { bakeTerrain } from './terrain.js';
import { createMaps, drawFullMap, drawMinimap } from './minimap.js';
import {
  createCart, createPlayer, createVillagers, dismountSpot, nearestVillager, updateCart,
  updateVillagers, updateWalker,
} from './entities.js';
import { createQuest, refreshRoute, updateQuest } from './quests.js';
import { createCamera, renderWorld, updateCamera } from './render.js';
import {
  drawBubble, drawControlsHint, drawEdgePointer, drawLocation, drawPause, drawPrompt, drawTitle,
  drawToasts, drawTracker, drawWin,
} from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { onRoad, regionName } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const scatter = buildScatter();
const terrain = bakeTerrain();
const maps = createMaps(scatter);
const cam = createCamera();
const audio = createAudio();

function newGame() {
  const game = {
    scatter, terrain,
    player: createPlayer(),
    cart: createCart(),
    villagers: createVillagers(),
    quest: createQuest(),
    time: 0,
    dayTime: DAY_LENGTH * 0.1,
    playTime: 0,
    toasts: [],
    region: 'Stonebridge Town',
    regionTimer: 0,
    screen: 'title',
    winDelay: -1,
  };
  refreshRoute(game.quest, game.player);
  return game;
}

let game = newGame();

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function toast(text, color) {
  game.toasts.push({ text, color, life: 3.2 });
  if (game.toasts.length > 3) game.toasts.shift();
  status.textContent = text;
}

function promptText() {
  const { player, cart, quest } = game;
  if (player.riding) return Math.abs(cart.speed) < 40 ? 'E — Step down from the cart' : null;
  if (Math.hypot(player.x - cart.x, player.y - cart.y) < RADIUS.mount) return 'E — Ride the cart';
  const nearDoor = Math.hypot(player.x - LIGHTHOUSE.door.x, player.y - LIGHTHOUSE.door.y) < RADIUS.deliver + 60;
  if (nearDoor && !quest.lit) return `The lamp needs 3 Ember Shards (you have ${quest.shards.size})`;
  return null;
}

function toggleRide() {
  const { player, cart } = game;
  if (player.riding) {
    if (Math.abs(cart.speed) > 40) return;
    const spot = dismountSpot(scatter, cart);
    if (!spot) return;
    player.riding = false;
    player.x = spot.x;
    player.y = spot.y;
    cart.speed = 0;
  } else if (Math.hypot(player.x - cart.x, player.y - cart.y) < RADIUS.mount) {
    player.riding = true;
    cart.speed = 0;
    toast('Riding the cart — roads are fastest!', '#cfe8ff');
  }
}

function handleQuestEvents(events) {
  for (const e of events) {
    if (e.type === 'shard') {
      audio.chime();
      toast(`Ember Shard found at ${e.name}! (${e.count}/3)`, '#ffb238');
    } else if (e.type === 'letter') {
      audio.letter();
      toast(`Lost letter found (${e.count}/6)`, '#cfe8ff');
    } else if (e.type === 'discover') {
      toast(`Discovered: ${e.name}`, '#b8f0a0');
    } else if (e.type === 'lit') {
      audio.horn();
      toast('The beacon burns again!', '#ffe680');
      game.winDelay = 2.2;
    }
  }
}

function update(input, dt) {
  game.time += dt;
  game.dayTime += dt;
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
  game.regionTimer -= dt;
  updateVillagers(scatter, game.villagers, game.player, dt);
  if (game.screen === 'play') {
    game.playTime += dt;
    if (input.take('use')) toggleRide();
    const dir = input.direction();
    if (game.player.riding) {
      if (updateCart(scatter, game.cart, game.player, dir, dt) === 'bump') audio.bump();
      audio.rumble(Math.abs(game.cart.speed));
    } else {
      audio.rumble(0);
      if (updateWalker(scatter, game.player, dir, dt) === 'step') audio.step(onRoad(game.player.x, game.player.y));
    }
    handleQuestEvents(updateQuest(game.quest, game.player, dt));
    const region = regionName(game.player.x, game.player.y);
    if (region !== game.region) {
      game.region = region;
      game.regionTimer = 2.5;
    }
    audio.ambience(dt);
  } else {
    audio.rumble(0);
  }
  if (game.winDelay > 0) {
    game.winDelay -= dt;
    if (game.winDelay <= 0) {
      game.screen = 'won';
      status.textContent = 'The Vale is lit! Quest complete.';
    }
  }
  if (game.quest.lit) game.quest.litTime += dt;
  if (game.screen === 'title') {
    cam.x = 2050 + Math.sin(game.time * 0.12) * 380;
    cam.y = 1250 + Math.cos(game.time * 0.09) * 220;
    cam.zoom = 0.9;
  } else updateCamera(cam, game, dt);
}

function handleScreens(input) {
  const s = game.screen;
  if (input.take('restart') && s !== 'title') {
    game = newGame();
    game.screen = 'play';
    toast('A new journey begins in Stonebridge Town', '#ffe680');
    input.clear();
    return;
  }
  if (s === 'title') {
    if (input.take('confirm')) {
      game.screen = 'play';
      toast('Find the Ember Shards — follow the dotted route', '#ffe680');
    }
  } else if (s === 'play') {
    if (input.take('pause')) game.screen = 'pause';
    else if (input.take('map')) game.screen = 'map';
  } else if (s === 'map') {
    if (input.take('map') || input.take('pause') || input.take('confirm')) game.screen = 'play';
  } else if (s === 'pause') {
    if (input.take('pause') || input.take('confirm')) game.screen = 'play';
    else if (input.take('map')) game.screen = 'map';
  } else if (s === 'won') {
    if (input.take('confirm')) game.screen = 'play';
  }
  input.take('confirm');
  if (game.screen !== 'play') input.take('use');
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  renderWorld(ctx, w, h, game, cam);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const s = game.screen;
  if (s === 'title') {
    drawTitle(ctx, w, h, game.time);
    return;
  }
  if (s === 'map') {
    drawFullMap(ctx, maps, game, w, h);
    return;
  }
  const talker = s === 'play' || s === 'won' ? nearestVillager(game.villagers, game.player) : null;
  if (talker && !game.player.riding) drawBubble(ctx, cam, w, h, talker, talker.line(questView()));
  drawEdgePointer(ctx, cam, w, h, game);
  drawTracker(ctx, game);
  const mw = Math.min(260, w * 0.24);
  drawMinimap(ctx, maps, game, w - mw - 22, 22, mw, mw * 0.75);
  drawLocation(ctx, game, w);
  drawToasts(ctx, game, w, h);
  if (s === 'play') drawPrompt(ctx, w, h, promptText());
  drawControlsHint(ctx, h);
  if (s === 'pause') drawPause(ctx, w, h);
  if (s === 'won') drawWin(ctx, w, h, game);
}

function questView() {
  return { lit: game.quest.lit, shards: game.quest.shards.size, letters: game.quest.letters.size };
}

function run() {
  const input = createInput(canvas, () => audio.unlock());
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    handleScreens(input);
    while (acc >= STEP) {
      update(input, STEP);
      acc -= STEP;
    }
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play') game.screen = 'pause';
  });
  status.textContent = 'Ember Vale. Press Enter to begin.';
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  game.screen = stageShot(shot, game, cam);
  if (game.screen === 'play' || game.screen === 'won') {
    game.region = regionName(game.player.x, game.player.y);
  }
  draw();
  window.__shotReady = true;
} else run();
