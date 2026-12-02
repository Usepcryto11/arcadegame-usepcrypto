// GLOAMKEEPER — everything the player sees: the void, the lantern glow, the wisps,
// the HUD (score at the top, lantern flames in the corner, the night number) and the
// title, paused and game-over screens. All art is drawn with canvas paths.

import { COLORS, COMBO, FIELD, PLAYER } from './config.js';
import { createRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, comboMultiplier } from './world.js';

const stars = [];
{
  const random = createRandom(99);
  for (let i = 0; i < 140; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 0.5 + random() * 1.6,
      tw: random() * Math.PI * 2,
      speed: 0.4 + random() * 1.2,
    });
  }
}

let nebulaCanvas = null;
function nebula() {
  if (nebulaCanvas) return nebulaCanvas;
  nebulaCanvas = document.createElement('canvas');
  nebulaCanvas.width = FIELD.width;
  nebulaCanvas.height = FIELD.height;
  const c = nebulaCanvas.getContext('2d');
  const blobs = [
    [320, 180, 260, 'rgba(88, 60, 180, 0.20)'],
    [980, 520, 300, 'rgba(30, 90, 140, 0.18)'],
    [1050, 130, 200, 'rgba(150, 60, 120, 0.14)'],
    [180, 580, 220, 'rgba(60, 140, 120, 0.12)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return nebulaCanvas;
}

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.bg1);
  g.addColorStop(1, COLORS.bg0);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.drawImage(nebula(), 0, 0);
  for (const s of stars) {
    const a = 0.35 + 0.35 * Math.sin(time * s.speed + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFlame(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const grad = ctx.createLinearGradient(0, -12, 0, 8);
  if (lit) {
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.5, COLORS.lantern);
    grad.addColorStop(1, '#ff8c42');
  } else {
    grad.addColorStop(0, '#3a3450');
    grad.addColorStop(1, '#241f38');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.bezierCurveTo(7, -4, 9, 2, 6, 7);
  ctx.bezierCurveTo(3, 11, -3, 11, -6, 7);
  ctx.bezierCurveTo(-9, 2, -7, -4, 0, -12);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  // Lantern trail.
  for (let i = p.trail.length - 1; i >= 0; i -= 1) {
    const t = p.trail[i];
    const a = (1 - i / p.trail.length) * 0.16;
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.lantern;
    ctx.beginPath();
    ctx.arc(t.x, t.y, p.radius * (1 - i / p.trail.length) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Glow.
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 90);
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.30)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 90, 0, Math.PI * 2);
  ctx.fill();
  // Blink while invulnerable.
  if (p.invulnerable > 0 && Math.floor(p.invulnerable * 12) % 2 === 0) return;
  // Cloak.
  ctx.fillStyle = '#2c2350';
  ctx.strokeStyle = COLORS.lantern;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 18);
  ctx.quadraticCurveTo(p.x + 16, p.y - 6, p.x + 13, p.y + 14);
  ctx.quadraticCurveTo(p.x, p.y + 20, p.x - 13, p.y + 14);
  ctx.quadraticCurveTo(p.x - 16, p.y - 6, p.x, p.y - 18);
  ctx.fill();
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = '#3d2f6b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.lanternCore;
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.aim) * 3, p.y - 6 + Math.sin(p.aim) * 3, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, held toward the aim.
  const lx = p.x + Math.cos(p.aim) * 20;
  const ly = p.y + Math.sin(p.aim) * 14;
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 2);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 12);
  lg.addColorStop(0, '#fff8dc');
  lg.addColorStop(0.6, COLORS.lantern);
  lg.addColorStop(1, 'rgba(255, 140, 66, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(lx, ly, 12, 0, Math.PI * 2);
  ctx.fill();
  // Shield ring.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(126, 231, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, e, time) {
  const flash = e.flash > 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, e.radius * 2.4);
  glow.addColorStop(0, e.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = flash ? 0.9 : 0.35;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  if (e.kind === 'wisp') {
    // A drifting ember with a tail.
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.25, -e.radius * 0.25, e.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1030';
    ctx.beginPath();
    ctx.arc(-3, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'darter') {
    // A sharp dart; it flashes white while telegraphing its lunge.
    const angle = Math.atan2(e.vy, e.vx);
    ctx.rotate(angle);
    if (e.telegraph > 0) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 30);
      ctx.fillStyle = '#ffffff';
    }
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (e.kind === 'brute') {
    // A heavy hexagon with a burning core; its cracks show its wounds.
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + e.seed;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b0f1e';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Health pips.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < e.maxHp; i += 1) {
      ctx.globalAlpha = i < e.hp ? 0.9 : 0.25;
      ctx.fillRect(-e.maxHp * 6 + i * 12, -e.radius - 12, 9, 4);
    }
    ctx.globalAlpha = 1;
  } else if (e.kind === 'weaver') {
    // A ring that spins smaller sparks around itself.
    ctx.lineWidth = 3;
    ctx.strokeStyle = e.color;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(77, 208, 225, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      const a = time * 2.4 + (i / 3) * Math.PI * 2 + e.seed;
      ctx.fillStyle = '#e8fbff';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (e.radius + 8), Math.sin(a) * (e.radius + 8), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBolt(ctx, b) {
  ctx.strokeStyle = COLORS.bolt;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrb(ctx, o) {
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b0a18';
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.radius * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShard(ctx, s) {
  const bob = Math.sin(s.bob) * 2;
  ctx.save();
  ctx.translate(s.x, s.y + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = COLORS.shard;
  ctx.globalAlpha = Math.min(1, s.life);
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = '#eafff5';
  ctx.fillRect(-2.5, -2.5, 5, 5);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawPowerup(ctx, u) {
  const bob = Math.sin(u.bob) * 3;
  ctx.save();
  ctx.translate(u.x, u.y + bob);
  ctx.globalAlpha = Math.min(1, u.life);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  grad.addColorStop(0, 'rgba(126, 231, 255, 0.5)');
  grad.addColorStop(1, 'rgba(126, 231, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b2233';
  ctx.strokeStyle = '#7ee7ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bff4ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.kind === 'spread' ? '✦' : u.kind === 'shield' ? '◈' : '»', 0, 1);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, state) {
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, large.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`SCORE  ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 44);
  // Combo meter under the score.
  const mult = comboMultiplier(state.combo);
  if (state.combo >= 2) {
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = COLORS.lantern;
    ctx.fillText(`COMBO x${mult.toFixed(2)}  ·  ${state.combo} IN A ROW`, FIELD.width / 2, 70);
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.fillRect(FIELD.width / 2 - 60, 78, 120, 4);
    ctx.fillStyle = COLORS.lantern;
    ctx.fillRect(FIELD.width / 2 - 60, 78, 120 * Math.max(0, state.comboTimer / COMBO.window), 4);
  }
  // Lives, top left: lantern flames.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    drawFlame(ctx, 52 + i * 30, 48, 1.15, i < state.lives);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`NIGHT ${state.wave}`, FIELD.width - 28, 40);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = COLORS.dim;
  const left = state.waveQueue.length + state.enemies.length;
  ctx.fillText(state.bannerTimer > 0 && state.banner ? '' : `${left} SHADOW${left === 1 ? '' : 'S'} LEFT`, FIELD.width - 28, 64);
  // Active blessings, bottom left.
  ctx.textAlign = 'left';
  let by = FIELD.height - 24;
  if (state.spreadTimer > 0) {
    ctx.fillStyle = '#7ee7ff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`✦ SPREAD ${Math.ceil(state.spreadTimer)}s`, 28, by);
    by -= 22;
  }
  if (state.swiftTimer > 0) {
    ctx.fillStyle = '#7ee7ff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`» SWIFT ${Math.ceil(state.swiftTimer)}s`, 28, by);
    by -= 22;
  }
  if (state.shield) {
    ctx.fillStyle = '#7ee7ff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('◈ AEGIS SHIELD', 28, by);
  }
  // Dash readiness, bottom centre.
  ctx.textAlign = 'center';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = state.dashReady ? COLORS.lantern : COLORS.dim;
  ctx.fillText(state.dashReady ? 'DASH READY  [SHIFT]' : 'DASH …', FIELD.width / 2, FIELD.height - 20);
  // Wave banner.
  if (state.bannerTimer > 0 && state.banner) {
    const a = Math.min(1, state.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.lantern;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(state.banner.text, FIELD.width / 2, FIELD.height / 2 - 40);
    if (state.banner.sub) {
      ctx.fillStyle = COLORS.text;
      ctx.font = '19px sans-serif';
      ctx.fillText(state.banner.sub, FIELD.width / 2, FIELD.height / 2 - 6);
    }
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7, 5, 18, 0.78)';
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(7, 5, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 380, 130, 760, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.lantern;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GLOAMKEEPER', FIELD.width / 2, 220);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px sans-serif';
  ctx.fillText('One keeper. One lantern. A sea of shadow.', FIELD.width / 2, 262);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px sans-serif';
  ctx.fillText('Burn the wisps before they snuff the light. Chain kills for combos,', FIELD.width / 2, 306);
  ctx.fillText('gather fallen shards, and survive the night.', FIELD.width / 2, 330);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('WASD / ARROWS — move      MOUSE — aim      HOLD CLICK / SPACE — fire', FIELD.width / 2, 386);
  ctx.fillText('SHIFT / RIGHT-CLICK — dash      P — pause      M — mute      R — restart', FIELD.width / 2, 414);
  ctx.fillStyle = COLORS.lantern;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', FIELD.width / 2, 478);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px sans-serif';
    ctx.fillText(`BEST SCORE  ${state.best.toLocaleString('en-US')}`, FIELD.width / 2, 520);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7, 5, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px sans-serif';
  ctx.fillText('P to resume · R to restart', FIELD.width / 2, FIELD.height / 2 + 30);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(7, 5, 18, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 340, 150, 680, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('THE LIGHT IS OUT', FIELD.width / 2, 236);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px sans-serif';
  ctx.fillText(`The shadows took the lantern on night ${state.wave}.`, FIELD.width / 2, 280);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 340);
  ctx.fillStyle = COLORS.lantern;
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(state.score.toLocaleString('en-US'), FIELD.width / 2, 402);
  ctx.fillStyle = COLORS.text;
  ctx.font = '18px sans-serif';
  ctx.fillText(`NIGHT REACHED  ${state.wave}      WISPS BURNED  ${state.stats.kills}`, FIELD.width / 2, 448);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px sans-serif';
    ctx.fillText(`BEST SCORE  ${state.best.toLocaleString('en-US')}`, FIELD.width / 2, 480);
  }
  ctx.fillStyle = COLORS.lantern;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 522);
}

export function render(ctx, world) {
  const state = world.state;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state.time);
  for (const s of state.shards) drawShard(ctx, s);
  for (const u of state.powerups) drawPowerup(ctx, u);
  for (const e of state.enemies) drawEnemy(ctx, e, state.time);
  for (const o of state.orbs) drawOrb(ctx, o);
  for (const b of state.bolts) drawBolt(ctx, b);
  if (state.screen !== SCREEN_TITLE) drawPlayer(ctx, state);
  drawParticles(ctx, state.particles);
  drawFloaters(ctx, state.floaters);
  ctx.restore();
  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSED) drawHUD(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_PAUSED) drawPaused(ctx);
  if (state.screen === SCREEN_OVER) {
    drawHUD(ctx, state);
    drawOver(ctx, state);
  }
}
