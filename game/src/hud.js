// Screen-space overlays: the quest tracker, the speech bubble of a nearby villager, the
// interaction prompt, the location banner, toasts, the edge pointer toward the objective,
// and the title, pause and win screens.
import { FONT } from './config.js';
import { objective, trackerLines } from './quests.js';
import { toScreen } from './render.js';
import { LETTERS } from './scatter.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(24,16,10,0.84)';
  ctx.fill();
  ctx.strokeStyle = '#e8b45a';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff6e0', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = 'rgba(16,10,4,0.95)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function shardIcon(ctx, x, y, size, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.62, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * 0.62, y);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff9a2a' : 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#ffe07a' : 'rgba(255,230,180,0.6)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** The quest tracker panel in the top-left corner. */
export function drawTracker(ctx, game) {
  const q = game.quest;
  const { title, line } = trackerLines(q);
  const x = 18;
  const y = 18;
  const w = 470;
  const h = 132;
  panel(ctx, x, y, w, h);
  text(ctx, "THE COURIER'S ROAD", x + 18, y + 28, 15, '#e8b45a');
  text(ctx, `${title} — ${line}`, x + 18, y + 60, 21);
  for (let i = 0; i < 3; i += 1) shardIcon(ctx, x + 32 + i * 34, y + 96, 15, i < q.shards.size);
  const dist = q.route ? Math.round(q.route.length / 10) : 0;
  if (objective(q)) text(ctx, `${dist} m by road`, x + 140, y + 103, 17, '#ffe680');
  text(ctx, `✉ ${q.letters.size}/${LETTERS.length}`, x + w - 18, y + 103, 17, '#cfe8ff', 'right');
}

export function drawLocation(ctx, game, w) {
  if (game.regionTimer <= 0) return;
  const a = Math.min(1, game.regionTimer / 0.6);
  ctx.globalAlpha = a;
  text(ctx, game.region, w / 2, 58, 30, '#ffe6b0', 'center');
  ctx.globalAlpha = 1;
}

export function drawToasts(ctx, game, w, h) {
  game.toasts.forEach((t, i) => {
    const a = Math.min(1, t.life / 0.5);
    ctx.globalAlpha = a;
    ctx.font = `bold 22px ${FONT}`;
    const tw = ctx.measureText(t.text).width + 40;
    panel(ctx, w / 2 - tw / 2, h * 0.2 + i * 52, tw, 42, 10);
    text(ctx, t.text, w / 2, h * 0.2 + i * 52 + 29, 22, t.color || '#ffe680', 'center');
    ctx.globalAlpha = 1;
  });
}

/** Speech bubble over the villager the courier stands beside. */
export function drawBubble(ctx, cam, w, h, villager, line) {
  const p = toScreen(cam, w, h, villager.x, villager.y - 92);
  ctx.font = `bold 18px ${FONT}`;
  const tw = Math.min(520, ctx.measureText(line).width + 30);
  const bx = Math.max(10, Math.min(w - tw - 10, p.x - tw / 2));
  const by = p.y - 62;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 56, 12);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - 10, by + 55);
  ctx.lineTo(p.x, by + 70);
  ctx.lineTo(p.x + 10, by + 55);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.fillStyle = '#8a3a10';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(villager.name, bx + 14, by + 20);
  ctx.fillStyle = '#1c1610';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(line, bx + 14, by + 43, tw - 24);
}

export function drawPrompt(ctx, w, h, str) {
  if (!str) return;
  ctx.font = `bold 22px ${FONT}`;
  const tw = ctx.measureText(str).width + 46;
  panel(ctx, w / 2 - tw / 2, h - 92, tw, 46, 23);
  text(ctx, str, w / 2, h - 61, 22, '#ffe680', 'center');
}

/** An arrow at the screen edge pointing to an off-screen objective. */
export function drawEdgePointer(ctx, cam, w, h, game) {
  const goal = objective(game.quest);
  if (!goal) return;
  const p = toScreen(cam, w, h, goal.x, goal.y - 40);
  if (p.x > 40 && p.x < w - 40 && p.y > 40 && p.y < h - 40) return;
  const cx = w / 2;
  const cy = h / 2;
  const a = Math.atan2(p.y - cy, p.x - cx);
  const m = 46;
  const t = Math.min(Math.abs((w / 2 - m) / Math.cos(a)), Math.abs((h / 2 - m) / Math.sin(a)));
  const ex = cx + Math.cos(a) * t;
  const ey = cy + Math.sin(a) * t;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-12, -18);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-12, 18);
  ctx.closePath();
  ctx.fillStyle = '#ffb238';
  ctx.fill();
  ctx.strokeStyle = '#1c1610';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawControlsHint(ctx, h) {
  text(ctx, 'WASD/Arrows move · E ride/talk · M map · P pause', 18, h - 18, 15, 'rgba(255,246,224,0.9)');
}

/** The title screen over the slowly panning world. */
export function drawTitle(ctx, w, h, time) {
  ctx.fillStyle = 'rgba(14,10,6,0.55)';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  text(ctx, 'EMBER VALE', cx, h * 0.24, 86, '#ffb238', 'center');
  text(ctx, "The Courier's Road", cx, h * 0.24 + 50, 32, '#fff6e0', 'center');
  const pw = Math.min(640, w - 40);
  panel(ctx, cx - pw / 2, h * 0.24 + 80, pw, 270);
  const lines = [
    'The Ember Lighthouse has gone dark. As the Vale\'s courier,',
    'gather 3 Ember Shards and carry them up Lighthouse Hill.',
    '',
    'WASD / Arrows — walk          E — ride the horse cart / talk',
    'M or Tab — map of the Vale    P / Esc — pause    R — restart',
    'Follow the dotted route · roads are faster · find 6 lost letters',
  ];
  lines.forEach((l, i) => text(ctx, l, cx, h * 0.24 + 120 + i * 34, 19, i < 2 ? '#fff6e0' : '#ffe6b0', 'center', i < 2 ? 'normal' : 'bold'));
  const pulse = 0.6 + Math.sin(time * 4) * 0.4;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press Enter or click to begin', cx, h * 0.24 + 400, 28, '#ffe680', 'center');
  ctx.globalAlpha = 1;
}

export function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,8,6,0.6)';
  ctx.fillRect(0, 0, w, h);
  text(ctx, 'PAUSED', w / 2, h / 2 - 20, 64, '#ffb238', 'center');
  text(ctx, 'P / Esc to resume · R to restart · M for the map', w / 2, h / 2 + 30, 22, '#fff6e0', 'center');
}

/** The win banner once the beacon burns again. */
export function drawWin(ctx, w, h, game) {
  const bw = Math.min(720, w - 40);
  const bx = w / 2 - bw / 2;
  const by = h - 236;
  panel(ctx, bx, by, bw, 210, 16);
  text(ctx, 'The Vale is lit!', w / 2, by + 66, 60, '#ffb238', 'center');
  text(ctx, "QUEST COMPLETE — The Courier's Road", w / 2, by + 108, 24, '#fff6e0', 'center');
  const mins = Math.floor(game.playTime / 60);
  const secs = Math.floor(game.playTime % 60).toString().padStart(2, '0');
  const km = (game.player.distance / 1000).toFixed(1);
  text(ctx, `Time ${mins}:${secs} · Travelled ${km} km · Letters ${game.quest.letters.size}/${LETTERS.length}`, w / 2, by + 146, 20, '#ffe6b0', 'center');
  text(ctx, 'Enter — keep exploring     R — new journey', w / 2, by + 184, 18, '#cfe8ff', 'center');
}
