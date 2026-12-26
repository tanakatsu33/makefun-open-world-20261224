// Fixed, input-free scenes behind ?shot=town|map|bridge|lit for the screenshots. Each one sets
// the real game state (quest progress, courier, cart, clock and camera) and the screen to show,
// so the same URL always paints the same frame.
import { DAY_LENGTH, ZOOM } from './config.js';
import { refreshRoute } from './quests.js';

function setShards(game, ids) {
  for (const id of ids) {
    game.quest.shards.add(id);
    game.quest.discovered.add(id);
  }
}

export function stageShot(name, game, cam) {
  const { player, cart, quest } = game;
  if (name === 'map') {
    setShards(game, ['tower']);
    quest.letters.add(1);
    player.x = 2150;
    player.y = 930;
    player.facing = 3;
    game.dayTime = DAY_LENGTH * 0.2;
    game.time = 3;
    refreshRoute(quest, player);
    Object.assign(cam, { x: player.x, y: player.y, zoom: ZOOM.foot });
    return 'map';
  }
  if (name === 'bridge') {
    setShards(game, ['tower', 'shrine']);
    ['farms', 'bridge', 'lake'].forEach((id) => quest.discovered.add(id));
    quest.letters.add(1).add(4);
    Object.assign(cart, { x: 1010, y: 1250, angle: Math.PI, speed: 320, wheel: 3.3, gait: 2.1 });
    player.riding = true;
    player.x = cart.x;
    player.y = cart.y;
    player.distance = 6800;
    game.dayTime = DAY_LENGTH * 0.42;
    game.time = 7.4;
    game.playTime = 412;
    refreshRoute(quest, player);
    Object.assign(cam, { x: 680, y: 1040, zoom: 0.95 });
    return 'play';
  }
  if (name === 'lit') {
    setShards(game, ['tower', 'shrine', 'cairn']);
    ['farms', 'bridge', 'lake', 'lighthouse', 'volcano'].forEach((id) => quest.discovered.add(id));
    [0, 1, 2, 4].forEach((i) => quest.letters.add(i));
    quest.lit = true;
    quest.litTime = 6;
    Object.assign(cart, { x: 700, y: 1130, angle: -2.6, speed: 0 });
    player.x = 592;
    player.y = 1034;
    player.facing = 3;
    player.distance = 9400;
    game.dayTime = DAY_LENGTH * 0.55;
    game.time = 6.6;
    game.playTime = 618;
    refreshRoute(quest, player);
    Object.assign(cam, { x: 600, y: 905, zoom: 1.0 });
    return 'won';
  }
  // town: the cover, mid-game in Stonebridge beside the cart.
  setShards(game, ['tower']);
  quest.letters.add(1);
  player.x = 2150;
  player.y = 1322;
  player.facing = 0;
  player.phase = 1;
  game.dayTime = DAY_LENGTH * 0.2;
  game.time = 3.3;
  game.playTime = 205;
  refreshRoute(quest, player);
  Object.assign(cam, { x: 2085, y: 1235, zoom: ZOOM.foot });
  return 'play';
}
