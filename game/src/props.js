// Art for everything that stands on the ground, drawn in a 3/4 view (height runs up the screen):
// trees, rocks, houses, market stalls, the well, lamps, the lighthouse, the ruined tower, the
// shrine, standing stones, fences, hay, signposts, boats and reeds.
import { FONT } from './config.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,30,15,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.25, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function outline(ctx, w = 2.5) {
  ctx.strokeStyle = 'rgba(20,24,16,0.85)';
  ctx.lineWidth = w;
  ctx.stroke();
}

function drawPine(ctx, p) {
  const s = p.s;
  shadow(ctx, p.x, p.y, 26 * s, 10 * s);
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(p.x - 4 * s, p.y - 16 * s, 8 * s, 16 * s);
  const dark = p.tone < 0.5 ? '#1f5a32' : '#245f2c';
  const mid = p.tone < 0.5 ? '#2f7a44' : '#3a823a';
  const light = p.tone < 0.5 ? '#4f9e5a' : '#62a84c';
  const tiers = [[30, 12, 34], [24, 34, 30], [17, 54, 26]];
  for (const [w, base, h] of tiers) {
    const by = p.y - base * s;
    ctx.beginPath();
    ctx.moveTo(p.x - w * s, by);
    ctx.lineTo(p.x, by - h * s);
    ctx.lineTo(p.x + w * s, by);
    ctx.closePath();
    ctx.fillStyle = mid;
    ctx.fill();
    outline(ctx, 2);
    ctx.beginPath();
    ctx.moveTo(p.x + 2 * s, by - 2);
    ctx.lineTo(p.x, by - h * s + 3);
    ctx.lineTo(p.x + w * s - 3, by - 2);
    ctx.closePath();
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x - w * s + 6, by - 3);
    ctx.lineTo(p.x - 2, by - h * s + 8);
    ctx.lineTo(p.x - 4, by - 3);
    ctx.closePath();
    ctx.fillStyle = light;
    ctx.fill();
  }
}

function drawOak(ctx, p) {
  const s = p.s;
  shadow(ctx, p.x, p.y, 30 * s, 12 * s);
  ctx.fillStyle = '#6b4424';
  ctx.fillRect(p.x - 5 * s, p.y - 26 * s, 10 * s, 26 * s);
  const blobs = [[-14, -40, 19], [14, -42, 19], [0, -56, 22], [0, -36, 18]];
  ctx.beginPath();
  for (const [dx, dy, r] of blobs) {
    ctx.moveTo(p.x + dx * s + r * s, p.y + dy * s);
    ctx.arc(p.x + dx * s, p.y + dy * s, r * s, 0, Math.PI * 2);
  }
  ctx.fillStyle = p.tone < 0.4 ? '#3e8a3a' : p.tone < 0.8 ? '#4c9440' : '#7c9a34';
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = 'rgba(190,235,120,0.4)';
  ctx.beginPath();
  ctx.arc(p.x - 8 * s, p.y - 60 * s, 9 * s, 0, Math.PI * 2);
  ctx.arc(p.x - 18 * s, p.y - 46 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,50,20,0.3)';
  ctx.beginPath();
  ctx.arc(p.x + 12 * s, p.y - 34 * s, 12 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawDeadTree(ctx, p) {
  const s = p.s;
  shadow(ctx, p.x, p.y, 16 * s, 6 * s);
  ctx.strokeStyle = '#3a2f2a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x, p.y - 44 * s);
  ctx.moveTo(p.x, p.y - 26 * s);
  ctx.lineTo(p.x - 16 * s, p.y - 44 * s);
  ctx.moveTo(p.x, p.y - 34 * s);
  ctx.lineTo(p.x + 14 * s, p.y - 52 * s);
  ctx.stroke();
}

function drawRock(ctx, p) {
  const s = p.s;
  shadow(ctx, p.x, p.y, 20 * s, 7 * s);
  ctx.beginPath();
  ctx.moveTo(p.x - 18 * s, p.y);
  ctx.lineTo(p.x - 14 * s, p.y - 16 * s);
  ctx.lineTo(p.x - 2 * s, p.y - 24 * s);
  ctx.lineTo(p.x + 14 * s, p.y - 18 * s);
  ctx.lineTo(p.x + 19 * s, p.y - 2 * s);
  ctx.closePath();
  ctx.fillStyle = p.tone < 0.5 ? '#8f8a84' : '#7c756e';
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(p.x - 12 * s, p.y - 14 * s);
  ctx.lineTo(p.x - 2 * s, p.y - 21 * s);
  ctx.lineTo(p.x + 4 * s, p.y - 14 * s);
  ctx.closePath();
  ctx.fill();
}

function drawHouse(ctx, p, env) {
  const h = p.house;
  const wallH = 46;
  const front = h.y + h.h - wallH;
  shadow(ctx, h.x + h.w / 2, h.y + h.h, h.w * 0.62, 14);
  // Front wall with timber frame.
  ctx.fillStyle = '#efe0c2';
  ctx.fillRect(h.x, front, h.w, wallH);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 4;
  ctx.strokeRect(h.x + 2, front + 2, h.w - 4, wallH - 4);
  const doorX = h.x + h.w / 2 - 11;
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(doorX, h.y + h.h - 32, 22, 32);
  ctx.fillStyle = '#e8b44a';
  ctx.fillRect(doorX + 16, h.y + h.h - 18, 3, 3);
  const glow = env.night > 0.35;
  for (const wx of [h.x + 14, h.x + h.w - 38]) {
    ctx.fillStyle = glow ? '#ffd76a' : '#7fb6d8';
    ctx.fillRect(wx, front + 10, 24, 18);
    ctx.strokeStyle = '#5a3418';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, front + 10, 24, 18);
    ctx.beginPath();
    ctx.moveTo(wx + 12, front + 10);
    ctx.lineTo(wx + 12, front + 28);
    ctx.stroke();
  }
  // Gabled roof: back slope lit, front slope shaded.
  const top = h.y - 34;
  const mid = (top + front) / 2 - 4;
  ctx.fillStyle = h.roof;
  ctx.fillRect(h.x - 8, top, h.w + 16, mid - top);
  ctx.fillStyle = shade(h.roof, -0.28);
  ctx.fillRect(h.x - 8, mid, h.w + 16, front - mid + 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let y = top + 10; y < front; y += 11) {
    ctx.beginPath();
    ctx.moveTo(h.x - 8, y);
    ctx.lineTo(h.x + h.w + 8, y);
    ctx.stroke();
  }
  ctx.fillStyle = shade(h.roof, 0.25);
  ctx.fillRect(h.x - 8, mid - 3, h.w + 16, 6);
  ctx.beginPath();
  ctx.rect(h.x - 8, top, h.w + 16, front - top + 4);
  outline(ctx, 3);
  // Chimney.
  ctx.fillStyle = '#8a5a44';
  ctx.fillRect(h.x + h.w - 34, top - 18, 16, 30);
  ctx.beginPath();
  ctx.rect(h.x + h.w - 34, top - 18, 16, 30);
  outline(ctx, 2);
  if (h.name) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(h.name).width + 14;
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(h.x + h.w / 2 - tw / 2, front - 12, tw, 20);
    ctx.fillStyle = '#ffe2a0';
    ctx.fillText(h.name, h.x + h.w / 2, front + 3);
  }
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawStall(ctx, p) {
  const s = p.stall;
  shadow(ctx, s.x, s.y + 22, 40, 10);
  ctx.fillStyle = '#6b4424';
  ctx.fillRect(s.x - 34, s.y - 40, 5, 62);
  ctx.fillRect(s.x + 29, s.y - 40, 5, 62);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(s.x - 36, s.y, 72, 20);
  const goods = ['#e94b3c', '#f2c94c', '#7bc043', '#f08a24'];
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = goods[(i + s.x) % 4];
    ctx.beginPath();
    ctx.arc(s.x - 26 + i * 10.5, s.y - 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 ? '#fff4e0' : s.color;
    ctx.fillRect(s.x - 42 + i * 14, s.y - 52, 14, 22);
  }
  ctx.beginPath();
  ctx.rect(s.x - 42, s.y - 52, 84, 22);
  outline(ctx, 2.5);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 ? '#fff4e0' : s.color;
    ctx.beginPath();
    ctx.arc(s.x - 35 + i * 14, s.y - 30, 7, 0, Math.PI);
    ctx.fill();
  }
}

function drawWell(ctx, p) {
  shadow(ctx, p.x, p.y + 10, 32, 12);
  ctx.fillStyle = '#8d8a86';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 28, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(p.x - 28, p.y, 56, 16);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 28, 14, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#1f4f7a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,36,32,0.7)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(p.x + i * 11, p.y + 6);
    ctx.lineTo(p.x + i * 11, p.y + 28);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(p.x - 26, p.y - 46, 6, 50);
  ctx.fillRect(p.x + 20, p.y - 46, 6, 50);
  ctx.fillStyle = '#a3402c';
  ctx.beginPath();
  ctx.moveTo(p.x - 38, p.y - 40);
  ctx.lineTo(p.x, p.y - 66);
  ctx.lineTo(p.x + 38, p.y - 40);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 2.5);
  ctx.strokeStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 44);
  ctx.lineTo(p.x, p.y - 18);
  ctx.stroke();
  ctx.fillStyle = '#7a5434';
  ctx.fillRect(p.x - 6, p.y - 20, 12, 10);
}

function drawLamp(ctx, p, env) {
  shadow(ctx, p.x, p.y, 8, 3);
  ctx.fillStyle = '#2b2b30';
  ctx.fillRect(p.x - 2.5, p.y - 46, 5, 46);
  ctx.fillRect(p.x - 6, p.y - 2, 12, 4);
  ctx.fillStyle = env.night > 0.2 ? '#ffe38a' : '#f4d27a';
  ctx.fillRect(p.x - 7, p.y - 60, 14, 14);
  ctx.strokeStyle = '#2b2b30';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 7, p.y - 60, 14, 14);
  ctx.fillStyle = '#2b2b30';
  ctx.beginPath();
  ctx.moveTo(p.x - 10, p.y - 60);
  ctx.lineTo(p.x, p.y - 68);
  ctx.lineTo(p.x + 10, p.y - 60);
  ctx.fill();
}

function drawCrate(ctx, p) {
  shadow(ctx, p.x, p.y + 10, 14, 5);
  ctx.fillStyle = '#a8743e';
  ctx.fillRect(p.x - 12, p.y - 14, 24, 24);
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 12, p.y - 14, 24, 24);
  ctx.beginPath();
  ctx.moveTo(p.x - 12, p.y - 14);
  ctx.lineTo(p.x + 12, p.y + 10);
  ctx.stroke();
}

/** Top of the lighthouse lantern, where the beam starts. */
export function lighthouseTop(p) {
  return { x: p.x, y: p.y - 262 };
}

function drawLighthouse(ctx, p, env) {
  const x = p.x;
  const y = p.y;
  shadow(ctx, x + 40, y, 90, 22);
  // Rocky plinth.
  ctx.fillStyle = '#8b857c';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 62, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  outline(ctx, 2.5);
  // Tapered tower in red and white bands.
  const h = 220;
  const bw = 40;
  const tw = 26;
  const bands = 6;
  for (let i = 0; i < bands; i += 1) {
    const y0 = y - 12 - (h * i) / bands;
    const y1 = y - 12 - (h * (i + 1)) / bands;
    const w0 = bw + ((tw - bw) * i) / bands;
    const w1 = bw + ((tw - bw) * (i + 1)) / bands;
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.lineTo(x + w1, y1);
    ctx.lineTo(x + w0, y0);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#f6f0e4' : '#cf3b2c';
    ctx.fill();
  }
  const sh = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
  sh.addColorStop(0, 'rgba(255,255,255,0.18)');
  sh.addColorStop(0.55, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.beginPath();
  ctx.moveTo(x - bw, y - 12);
  ctx.lineTo(x - tw, y - 12 - h);
  ctx.lineTo(x + tw, y - 12 - h);
  ctx.lineTo(x + bw, y - 12);
  ctx.closePath();
  ctx.fillStyle = sh;
  ctx.fill();
  outline(ctx, 3);
  // Door and windows.
  ctx.fillStyle = '#4a2a14';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 10);
  ctx.lineTo(x - 11, y - 34);
  ctx.arc(x, y - 34, 11, Math.PI, 0);
  ctx.lineTo(x + 11, y - 10);
  ctx.fill();
  ctx.fillStyle = env.lit ? '#ffd76a' : '#2a3a4a';
  ctx.fillRect(x - 6, y - 110, 12, 16);
  ctx.fillRect(x - 5, y - 180, 10, 14);
  // Gallery and lantern room.
  const gy = y - 12 - h;
  ctx.fillStyle = '#2d2d33';
  ctx.fillRect(x - 38, gy - 8, 76, 12);
  ctx.fillStyle = '#44444c';
  for (let i = -34; i <= 34; i += 8) ctx.fillRect(x + i, gy - 20, 3, 12);
  ctx.fillRect(x - 36, gy - 22, 72, 3);
  ctx.fillStyle = env.lit ? '#fff3a0' : '#3a5a78';
  ctx.fillRect(x - 22, gy - 50, 44, 42);
  if (env.lit) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, gy - 30, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2d2d33';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 22, gy - 50, 44, 42);
  ctx.beginPath();
  ctx.moveTo(x - 7, gy - 50);
  ctx.lineTo(x - 7, gy - 8);
  ctx.moveTo(x + 7, gy - 50);
  ctx.lineTo(x + 7, gy - 8);
  ctx.stroke();
  ctx.fillStyle = '#b3302a';
  ctx.beginPath();
  ctx.moveTo(x - 28, gy - 50);
  ctx.quadraticCurveTo(x, gy - 86, x + 28, gy - 50);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 3);
  ctx.fillStyle = '#2d2d33';
  ctx.fillRect(x - 2, gy - 92, 4, 14);
}

function drawTowerPart(ctx, p, front) {
  const { cx, cy, stones } = p;
  if (!front) {
    ctx.fillStyle = '#6d665c';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 80, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,30,0.5)';
    ctx.lineWidth = 2;
    for (let i = -60; i <= 60; i += 20) {
      ctx.beginPath();
      ctx.moveTo(cx + i, cy - 60);
      ctx.lineTo(cx + i, cy + 60);
      ctx.stroke();
    }
  }
  const list = stones
    .filter((st) => (Math.sin(st.a) >= 0) === front)
    .sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
  for (const st of list) {
    const sx = cx + Math.cos(st.a) * 74;
    const sy = cy + Math.sin(st.a) * 66;
    const w = 30;
    const h = st.height;
    ctx.fillStyle = front ? '#9a9286' : '#857d72';
    ctx.fillRect(sx - w / 2, sy - h, w, h);
    ctx.fillStyle = '#b8b0a2';
    ctx.fillRect(sx - w / 2, sy - h - 6, w, 8);
    ctx.strokeStyle = 'rgba(40,36,30,0.55)';
    ctx.lineWidth = 1.5;
    for (let yy = sy - h + 10; yy < sy; yy += 12) {
      ctx.beginPath();
      ctx.moveTo(sx - w / 2, yy);
      ctx.lineTo(sx + w / 2, yy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.rect(sx - w / 2, sy - h - 6, w, h + 6);
    outline(ctx, 2);
    if (h > 80) {
      ctx.fillStyle = 'rgba(70,120,50,0.75)';
      ctx.fillRect(sx - w / 2, sy - h - 6, w, 6);
    }
  }
}

function drawRubble(ctx, p) {
  ctx.fillStyle = '#8a8276';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 12 * p.s, 7 * p.s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  outline(ctx, 1.5);
}

function drawPillar(ctx, p) {
  shadow(ctx, p.x, p.y, 16, 6);
  ctx.fillStyle = '#a49e92';
  ctx.fillRect(p.x - 10, p.y - 70, 20, 70);
  ctx.fillStyle = '#c8c2b4';
  ctx.fillRect(p.x - 14, p.y - 78, 28, 10);
  ctx.fillRect(p.x - 13, p.y - 6, 26, 8);
  ctx.beginPath();
  ctx.rect(p.x - 10, p.y - 70, 20, 70);
  outline(ctx, 2);
  ctx.fillStyle = '#ff9a2a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 42, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPedestal(ctx, p) {
  shadow(ctx, p.x, p.y, 22, 8);
  ctx.fillStyle = '#b5ae9f';
  ctx.fillRect(p.x - 18, p.y - 22, 36, 22);
  ctx.fillStyle = '#d4cdbd';
  ctx.fillRect(p.x - 22, p.y - 28, 44, 8);
  ctx.beginPath();
  ctx.rect(p.x - 22, p.y - 28, 44, 28);
  outline(ctx, 2);
}

function drawStone(ctx, p) {
  shadow(ctx, p.x, p.y, 14, 5);
  ctx.beginPath();
  ctx.moveTo(p.x - 11, p.y);
  ctx.lineTo(p.x - 12, p.y - p.h + 8);
  ctx.quadraticCurveTo(p.x, p.y - p.h - 8, p.x + 12, p.y - p.h + 8);
  ctx.lineTo(p.x + 11, p.y);
  ctx.closePath();
  ctx.fillStyle = '#9b968c';
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = 'rgba(80,130,60,0.7)';
  ctx.fillRect(p.x - 11, p.y - 10, 22, 6);
  ctx.strokeStyle = 'rgba(255,170,60,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y - p.h / 2, 4, 0, Math.PI * 1.6);
  ctx.stroke();
}

function drawFence(ctx, p) {
  const x0 = p.x0 ?? p.x;
  const y0 = p.y0 ?? p.y;
  const len = Math.hypot(p.x2 - x0, p.y2 - y0);
  const n = Math.max(1, Math.round(len / 28));
  ctx.strokeStyle = '#7a4f28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const h of [8, 16]) {
    ctx.moveTo(x0, y0 - h);
    ctx.lineTo(p.x2, p.y2 - h);
  }
  ctx.stroke();
  ctx.fillStyle = '#5a3418';
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((p.x2 - x0) * i) / n;
    const y = y0 + ((p.y2 - y0) * i) / n;
    ctx.fillRect(x - 2.5, y - 22, 5, 22);
  }
}

function drawHay(ctx, p) {
  shadow(ctx, p.x, p.y, 20, 7);
  ctx.fillStyle = '#e0b84a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 14, 19, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  outline(ctx, 2);
  ctx.strokeStyle = 'rgba(140,100,30,0.7)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 14, 11, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSign(ctx, p) {
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(p.x - 3, p.y - 40, 6, 40);
  ctx.font = `bold 12px ${FONT}`;
  const w = ctx.measureText(p.text).width + 18;
  ctx.fillStyle = '#c49158';
  ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y - 48);
  ctx.lineTo(p.x + w / 2, p.y - 48);
  ctx.lineTo(p.x + w / 2 + 8, p.y - 39);
  ctx.lineTo(p.x + w / 2, p.y - 30);
  ctx.lineTo(p.x - w / 2, p.y - 30);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = '#2a1608';
  ctx.textAlign = 'center';
  ctx.fillText(p.text, p.x + 2, p.y - 35);
}

function drawBoat(ctx, p, env) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(env.time * 1.5 + p.x) * 2);
  ctx.rotate(p.a);
  ctx.fillStyle = 'rgba(10,40,70,0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 6, 30, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = '#c49158';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(-3, -9, 6, 18);
  ctx.restore();
}

function drawReeds(ctx, p, env) {
  const sway = Math.sin(env.time * 2 + p.x * 0.05) * 2;
  ctx.strokeStyle = '#4f8a3a';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(p.x + i * 5, p.y);
    ctx.lineTo(p.x + i * 6 + sway, p.y - 22 * p.s - Math.abs(i) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4424';
  ctx.fillRect(p.x - 3 + sway, p.y - 30 * p.s, 5, 10);
  ctx.fillRect(p.x + 8 + sway, p.y - 26 * p.s, 5, 9);
}

const DRAWERS = {
  pine: drawPine,
  oak: drawOak,
  deadtree: drawDeadTree,
  rock: drawRock,
  house: drawHouse,
  stall: drawStall,
  well: drawWell,
  lamp: drawLamp,
  crate: drawCrate,
  lighthouse: drawLighthouse,
  towerBack: (ctx, p) => drawTowerPart(ctx, p, false),
  towerFront: (ctx, p) => drawTowerPart(ctx, p, true),
  rubble: drawRubble,
  pillar: drawPillar,
  pedestal: drawPedestal,
  stone: drawStone,
  fence: drawFence,
  hay: drawHay,
  sign: drawSign,
  boat: drawBoat,
  reeds: drawReeds,
};

/** Draw one prop; env carries the clock, how dark it is and whether the beacon is lit. */
export function drawProp(ctx, p, env) {
  const draw = DRAWERS[p.kind];
  if (draw) draw(ctx, p, env);
}
