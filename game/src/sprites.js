// Character and item art: the courier (hat, coat and satchel, four facings, walk cycle), the
// horse cart, villagers, Ember Shards, lost letters and the bouncing objective marker.

const SKIN = '#f0c39a';

function ink(ctx, w = 2) {
  ctx.strokeStyle = '#1c1610';
  ctx.lineWidth = w;
  ctx.stroke();
}

/**
 * A walking person at foot point (x, y). look: coat, hat, band, satchel (bool), hair.
 * facing: 0 down, 1 left, 2 right, 3 up. phase drives the walk cycle; moving swings limbs.
 */
export function drawPerson(ctx, x, y, look, facing, phase, moving, scale = 1.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const swing = moving ? Math.sin(phase) : 0;
  const bob = moving ? Math.abs(Math.cos(phase)) * 1.5 : 0;
  ctx.fillStyle = 'rgba(15,25,10,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#3b2a20';
  if (facing === 1 || facing === 2) {
    ctx.fillRect(-4 + swing * 4, -10, 5, 10);
    ctx.fillRect(-1 - swing * 4, -10, 5, 10);
  } else {
    ctx.fillRect(-6, -10 + (swing > 0 ? -swing * 2 : 0), 5, 10);
    ctx.fillRect(1, -10 + (swing < 0 ? swing * 2 : 0), 5, 10);
  }
  ctx.translate(0, -bob);
  // Satchel behind when facing up.
  if (look.satchel && facing === 3) {
    ctx.fillStyle = '#8a5424';
    ctx.fillRect(-9, -24, 18, 13);
  }
  // Coat.
  ctx.beginPath();
  ctx.moveTo(-9, -9);
  ctx.lineTo(-8, -26);
  ctx.quadraticCurveTo(0, -30, 8, -26);
  ctx.lineTo(9, -9);
  ctx.closePath();
  ctx.fillStyle = look.coat;
  ctx.fill();
  ink(ctx, 1.8);
  // Arms.
  ctx.fillStyle = look.coat;
  ctx.fillRect(-12, -25 + swing * 3, 4, 12);
  ctx.fillRect(8, -25 - swing * 3, 4, 12);
  ctx.fillStyle = SKIN;
  ctx.fillRect(-12, -14 + swing * 3, 4, 3);
  ctx.fillRect(8, -14 - swing * 3, 4, 3);
  // Satchel and strap.
  if (look.satchel && facing !== 3) {
    ctx.strokeStyle = '#5a3414';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, -27);
    ctx.lineTo(7, -14);
    ctx.stroke();
    const sx = facing === 1 ? -2 : facing === 2 ? -10 : 2;
    ctx.fillStyle = '#a0632a';
    ctx.fillRect(sx, -17, 11, 10);
    ctx.fillStyle = '#7a4418';
    ctx.fillRect(sx, -17, 11, 4);
    ctx.beginPath();
    ctx.rect(sx, -17, 11, 10);
    ink(ctx, 1.4);
  }
  // Head.
  ctx.fillStyle = look.hair && facing === 3 ? look.hair : SKIN;
  ctx.beginPath();
  ctx.arc(0, -35, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 1.6);
  if (facing !== 3) {
    ctx.fillStyle = '#1c1610';
    const ex = facing === 1 ? -3 : facing === 2 ? 3 : 0;
    if (facing === 0) {
      ctx.fillRect(-4, -35, 2, 3);
      ctx.fillRect(2, -35, 2, 3);
    } else ctx.fillRect(ex - 1, -35, 2, 3);
    ctx.fillStyle = 'rgba(220,90,70,0.5)';
    ctx.fillRect(facing === 2 ? 1 : -6, -31, 5, 2);
  }
  // Hat or hair.
  if (look.hat) {
    ctx.fillStyle = look.hat;
    ctx.beginPath();
    ctx.ellipse(0, -40, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.beginPath();
    ctx.moveTo(-8, -40);
    ctx.lineTo(-7, -50);
    ctx.quadraticCurveTo(0, -54, 7, -50);
    ctx.lineTo(8, -40);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1.6);
    ctx.fillStyle = look.band || '#c83a2a';
    ctx.fillRect(-8, -44, 16, 3.5);
    if (look.feather) {
      ctx.strokeStyle = look.feather;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(5, -44);
      ctx.quadraticCurveTo(14, -52, 12, -60);
      ctx.stroke();
    }
  } else if (look.hair) {
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.arc(0, -38, 9, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The cart is drawn larger than life so it reads in a shrunk screenshot. */
export const CART_SCALE = 1.25;

export const COURIER_LOOK = { coat: '#2f6fb0', hat: '#6b3f1d', band: '#e0442c', satchel: true, feather: '#ffb238' };

/** The horse cart at (x, y) heading `angle`; rider draws the courier on the bench. */
export function drawCart(ctx, cart, time, rider) {
  ctx.save();
  ctx.translate(cart.x, cart.y);
  ctx.rotate(cart.angle);
  ctx.scale(CART_SCALE, CART_SCALE);
  // Dust kicked up behind the wheels at speed.
  if (cart.speed > 60) {
    const k = Math.min(1, cart.speed / 300);
    for (let i = 0; i < 7; i += 1) {
      const life = (i / 7 + time * 1.7) % 1;
      const side = i % 2 ? 1 : -1;
      ctx.fillStyle = `rgba(214,190,150,${0.5 * k * (1 - life)})`;
      ctx.beginPath();
      ctx.arc(-34 - life * 70, side * (22 + life * 10), 6 + life * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const roll = cart.wheel;
  const gait = Math.sin(cart.gait);
  // Shadow.
  ctx.fillStyle = 'rgba(15,25,10,0.35)';
  ctx.beginPath();
  ctx.ellipse(18, 8, 64, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Horse: legs, body, neck, head, mane, tail.
  ctx.fillStyle = '#3a2414';
  for (const [lx, ly, ph] of [[48, -10, 0], [48, 10, Math.PI], [72, -10, Math.PI], [72, 10, 0]]) {
    const off = Math.sin(cart.gait + ph) * 5;
    ctx.fillRect(lx + off - 3, ly - 2, 8, 5);
  }
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.ellipse(60, 0, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 2);
  ctx.fillStyle = '#8f5a30';
  ctx.beginPath();
  ctx.ellipse(56, -3, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.ellipse(88, gait * 1.2, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, 2);
  ctx.fillStyle = '#f3ead8';
  ctx.fillRect(94, -2 + gait * 1.2, 6, 4);
  ctx.fillStyle = '#2a170a';
  ctx.fillRect(70, -3, 18, 6);
  ctx.fillRect(80, -9 + gait, 4, 4);
  ctx.fillRect(80, 5 + gait, 4, 4);
  ctx.strokeStyle = '#2a170a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(37, 0);
  ctx.quadraticCurveTo(28, gait * 6, 24, gait * 4 + 2);
  ctx.stroke();
  // Shafts and harness.
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(66, -12);
  ctx.moveTo(18, 14);
  ctx.lineTo(66, 12);
  ctx.stroke();
  ctx.strokeStyle = '#c83a2a';
  ctx.beginPath();
  ctx.moveTo(52, -11);
  ctx.lineTo(52, 11);
  ctx.stroke();
  // Wheels.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2d1c0e';
    ctx.fillRect(-20, side * 25 - 5, 32, 10);
    ctx.fillStyle = '#a8743e';
    for (let k = 0; k < 4; k += 1) {
      const sx = -20 + (((roll * 10 + k * 8) % 32) + 32) % 32;
      ctx.fillRect(sx, side * 25 - 5, 2.5, 10);
    }
  }
  // Cart bed with parcels.
  ctx.fillStyle = '#9a6a36';
  ctx.fillRect(-34, -22, 56, 44);
  ctx.beginPath();
  ctx.rect(-34, -22, 56, 44);
  ink(ctx, 2.5);
  ctx.fillStyle = '#6b4424';
  ctx.fillRect(-34, -22, 56, 6);
  ctx.fillRect(-34, 16, 56, 6);
  ctx.fillRect(-34, -22, 6, 44);
  const parcels = [[-26, -14, 18, 14, '#d9b27a'], [-24, 2, 16, 12, '#c9935a'], [-8, -12, 14, 12, '#e6c58e']];
  for (const [px, py, pw, ph, color] of parcels) {
    ctx.fillStyle = color;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#7a4a26';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();
  }
  // Bench and rider (seen from above: hat brim and crown).
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(10, -16, 10, 32);
  if (rider) {
    ctx.fillStyle = COURIER_LOOK.coat;
    ctx.beginPath();
    ctx.ellipse(14, 0, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.fillStyle = '#a0632a';
    ctx.fillRect(4, 6, 9, 9);
    ctx.fillStyle = COURIER_LOOK.hat;
    ctx.beginPath();
    ctx.arc(15, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ink(ctx, 1.8);
    ctx.fillStyle = COURIER_LOOK.band;
    ctx.beginPath();
    ctx.arc(15, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5428';
    ctx.beginPath();
    ctx.arc(15, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2414';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(54, -10);
    ctx.moveTo(22, 6);
    ctx.lineTo(54, 10);
    ctx.stroke();
  }
  ctx.restore();
}

/** An Ember Shard floating over (x, y) with a tall light pillar so it shows from afar. */
export function drawShard(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 5;
  const pillar = ctx.createLinearGradient(0, y - 260, 0, y);
  pillar.addColorStop(0, 'rgba(255,170,60,0)');
  pillar.addColorStop(1, 'rgba(255,170,60,0.45)');
  ctx.fillStyle = pillar;
  ctx.fillRect(x - 12, y - 260, 24, 260);
  ctx.fillStyle = 'rgba(255,150,40,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const cy = y - 40 + bob;
  const glow = ctx.createRadialGradient(x, cy, 4, x, cy, 42);
  glow.addColorStop(0, 'rgba(255,220,120,0.9)');
  glow.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, cy - 24);
  ctx.lineTo(x + 13, cy - 4);
  ctx.lineTo(x, cy + 20);
  ctx.lineTo(x - 13, cy - 4);
  ctx.closePath();
  ctx.fillStyle = '#ff8a1e';
  ctx.fill();
  ink(ctx, 2.5);
  ctx.beginPath();
  ctx.moveTo(x, cy - 24);
  ctx.lineTo(x + 13, cy - 4);
  ctx.lineTo(x, cy - 2);
  ctx.closePath();
  ctx.fillStyle = '#ffe07a';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, cy - 2);
  ctx.lineTo(x - 13, cy - 4);
  ctx.lineTo(x, cy + 20);
  ctx.closePath();
  ctx.fillStyle = '#d8501a';
  ctx.fill();
}

export function drawLetter(ctx, x, y, time) {
  const bob = Math.sin(time * 2.5 + x) * 3;
  ctx.fillStyle = 'rgba(15,25,10,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const cy = y - 22 + bob;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x - 13, cy - 9, 26, 18);
  ctx.beginPath();
  ctx.rect(x - 13, cy - 9, 26, 18);
  ink(ctx, 2);
  ctx.beginPath();
  ctx.moveTo(x - 13, cy - 9);
  ctx.lineTo(x, cy + 2);
  ctx.lineTo(x + 13, cy - 9);
  ink(ctx, 1.5);
  ctx.fillStyle = '#d0302a';
  ctx.beginPath();
  ctx.arc(x, cy + 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** A big bouncing arrow over the current objective. */
export function drawMarker(ctx, x, y, time, label) {
  const b = Math.abs(Math.sin(time * 4)) * 10;
  const ty = y - b;
  ctx.beginPath();
  ctx.moveTo(x - 18, ty - 34);
  ctx.lineTo(x + 18, ty - 34);
  ctx.lineTo(x + 18, ty - 20);
  ctx.lineTo(x + 28, ty - 20);
  ctx.lineTo(x, ty);
  ctx.lineTo(x - 28, ty - 20);
  ctx.lineTo(x - 18, ty - 20);
  ctx.closePath();
  ctx.fillStyle = '#ffb238';
  ctx.fill();
  ink(ctx, 3.5);
  if (label) {
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1c1610';
    ctx.strokeText(label, x, ty - 44);
    ctx.fillStyle = '#fff2c0';
    ctx.fillText(label, x, ty - 44);
  }
}
