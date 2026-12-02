// GLOAMKEEPER — the rules. One fixed step (1/60s) advances the world: the Keeper
// moves, aims and fires; wisps hunt; bolts and orbs fly; kills pay score times the
// combo multiplier; a wave clears into a bonus and the next night. The screens are
// title, play, paused and over; the world never touches the DOM.

import { BOLT, COLORS, COMBO, DROP, ENEMY, FIELD, ORB, PLAYER, POWER, SHOT_SEED, STEP, WAVES } from './config.js';
import { createRandom } from './random.js';
import { addFloater, burst, clampToField, makeBolt, makeEnemy, makeOrb, makePlayer, makePowerup, makeShard } from './entities.js';
import { buildQueue, spawnInterval, spawnNext } from './waves.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_HURT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;

export function comboMultiplier(combo) {
  return 1 + Math.min(combo, 16) * COMBO.step;
}

export function createWorld(seed) {
  const world = {
    state: null,
    reset(nextSeed) {
      const random = createRandom(nextSeed === undefined ? SHOT_SEED : nextSeed);
      const best = world.state ? world.state.best : 0;
      world.state = {
        random,
        screen: SCREEN_TITLE,
        time: 0,
        score: 0,
        best,
        lives: PLAYER.startLives,
        wave: 1,
        combo: 0,
        comboTimer: 0,
        player: makePlayer(FIELD.width / 2, FIELD.height / 2 + 80),
        enemies: [],
        bolts: [],
        orbs: [],
        shards: [],
        powerups: [],
        particles: [],
        floaters: [],
        waveQueue: [],
        spawnTimer: 0,
        banner: null,
        bannerTimer: 0,
        shake: 0,
        spreadTimer: 0,
        swiftTimer: 0,
        shield: false,
        dashReady: true,
        stats: { kills: 0, shotsFired: 0, shotsHit: 0 },
        muted: false,
      };
      // A few wisps drift behind the title screen, harmless.
      for (let i = 0; i < 5; i += 1) {
        const e = makeEnemy('wisp', 120 + random() * (FIELD.width - 240), 100 + random() * 320, 1, random);
        e.speed *= 0.4;
        world.state.enemies.push(e);
      }
      return world.state;
    },
  };
  world.reset(seed);
  return world;
}

function startWave(state, audio) {
  state.waveQueue = buildQueue(state.wave, state.random);
  state.spawnTimer = 0.7;
  state.banner = { text: `NIGHT ${state.wave}`, sub: state.wave === 1 ? 'the dark is coming — hold the light' : '' };
  state.bannerTimer = 2.2;
  if (audio) audio.waveStart();
}

export function startGame(world, audio, wave, seed) {
  const best = world.state.best;
  world.reset(seed === undefined ? Date.now() % 2147483647 : seed);
  const state = world.state;
  state.best = best;
  state.screen = SCREEN_PLAY;
  if (wave) state.wave = wave;
  startWave(state, audio);
}

function hurtPlayer(world, state, fromX, fromY, audio) {
  const p = state.player;
  if (p.invulnerable > 0 || state.screen !== SCREEN_PLAY) return EVENT_NONE;
  if (state.shield) {
    state.shield = false;
    p.invulnerable = 1.2;
    burst(state.particles, p.x, p.y, '#7ee7ff', 18, 260, 0.6);
    addFloater(state.floaters, p.x, p.y - 30, 'SHIELD HELD', '#7ee7ff');
    if (audio) audio.kill();
    return EVENT_NONE;
  }
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  p.invulnerable = PLAYER.invulnerableTime;
  state.shake = 16;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  p.vx += (dx / len) * 420;
  p.vy += (dy / len) * 420;
  burst(state.particles, p.x, p.y, COLORS.danger, 26, 340, 0.7);
  if (audio) audio.hurt();
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.score);
    if (audio) audio.gameOver();
    return EVENT_OVER;
  }
  return EVENT_HURT;
}

function killEnemy(world, state, enemy, audio) {
  const mult = comboMultiplier(state.combo);
  const gained = Math.round(enemy.score * mult);
  state.score += gained;
  state.combo += 1;
  state.comboTimer = COMBO.window;
  state.stats.kills += 1;
  addFloater(state.floaters, enemy.x, enemy.y - 10, `+${gained}`, mult > 1 ? COLORS.lantern : COLORS.text);
  burst(state.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'brute' ? 30 : 16, 300, 0.6);
  if (enemy.kind === 'brute') {
    for (let i = 0; i < 2; i += 1) {
      const w = makeEnemy('wisp', enemy.x + (i === 0 ? -24 : 24), enemy.y, state.wave, state.random);
      w.speed *= 1.25;
      state.enemies.push(w);
    }
  }
  const roll = state.random();
  if (roll < DROP.powerChance) {
    state.powerups.push(makePowerup(enemy.x, enemy.y, state.random));
  } else if (roll < DROP.powerChance + DROP.shardChance) {
    state.shards.push(makeShard(enemy.x, enemy.y, state.random));
  }
  if (audio) audio.kill();
}

function stepPlay(world, state, dt, input, audio) {
  const p = state.player;
  state.time += dt;

  // --- timers ---
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.spreadTimer > 0) state.spreadTimer -= dt;
  if (state.swiftTimer > 0) state.swiftTimer -= dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.dashCooldown > 0) {
    p.dashCooldown -= dt;
    if (p.dashCooldown <= 0) state.dashReady = true;
  }

  // --- aim: mouse position in game coordinates, or the autopilot's target ---
  if (input.aimX !== undefined && input.aimY !== undefined) {
    p.aim = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  }

  // --- dash ---
  if (input.dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const dx = input.moveX !== 0 || input.moveY !== 0 ? input.moveX : Math.cos(p.aim);
    const dy = input.moveX !== 0 || input.moveY !== 0 ? input.moveY : Math.sin(p.aim);
    const len = Math.hypot(dx, dy) || 1;
    p.vx = (dx / len) * PLAYER.dashSpeed;
    p.vy = (dy / len) * PLAYER.dashSpeed;
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invulnerable = Math.max(p.invulnerable, 0.3);
    state.dashReady = false;
    burst(state.particles, p.x, p.y, COLORS.lantern, 10, 180, 0.35);
    if (audio) audio.dash();
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
  } else {
    p.vx += input.moveX * PLAYER.accel * dt;
    p.vy += input.moveY * PLAYER.accel * dt;
    p.vx *= Math.pow(PLAYER.drag, dt * 60);
    p.vy *= Math.pow(PLAYER.drag, dt * 60);
    const speed = Math.hypot(p.vx, p.vy);
    const max = state.swiftTimer > 0 ? PLAYER.maxSpeed * 1.25 : PLAYER.maxSpeed;
    if (speed > max) {
      p.vx = (p.vx / speed) * max;
      p.vy = (p.vy / speed) * max;
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToField(p, p.radius);
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.pop();

  // --- fire ---
  p.fireTimer -= dt;
  if (input.firing && p.fireTimer <= 0) {
    const interval = state.swiftTimer > 0 ? 0.1 : PLAYER.fireInterval;
    p.fireTimer = interval;
    state.stats.shotsFired += 1;
    const spread = state.spreadTimer > 0;
    const angles = spread ? [-0.18, 0, 0.18] : [0];
    for (const off of angles) {
      state.bolts.push(makeBolt(p.x + Math.cos(p.aim) * 22, p.y + Math.sin(p.aim) * 22, p.aim + off, spread));
    }
    if (audio) audio.shoot();
  }

  // --- spawn the night's queue ---
  if (state.waveQueue.length > 0 && state.enemies.length < WAVES.maxAlive) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnNext(state);
      state.spawnTimer = spawnInterval(state.wave);
    }
  }

  // --- enemies ---
  let event = EVENT_NONE;
  for (const e of state.enemies) {
    if (e.flash > 0) e.flash -= dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    if (e.kind === 'wisp') {
      e.wobble += e.wobbleSpeed * dt;
      const px = -ny * Math.sin(e.wobble) * 0.6;
      const py = nx * Math.sin(e.wobble) * 0.6;
      e.vx = (nx + px) * e.speed;
      e.vy = (ny + py) * e.speed;
    } else if (e.kind === 'darter') {
      if (e.telegraph > 0) {
        e.telegraph -= dt;
        e.vx *= 0.9;
        e.vy *= 0.9;
        if (e.telegraph <= 0) {
          e.lunging = 0.45;
          e.vx = nx * 430;
          e.vy = ny * 430;
        }
      } else if (e.lunging > 0) {
        e.lunging -= dt;
        if (e.lunging <= 0) e.lungeTimer = 1.4 + state.random() * 1.6;
      } else {
        e.lungeTimer -= dt;
        e.vx = nx * e.speed;
        e.vy = ny * e.speed;
        if (e.lungeTimer <= 0 && dist < 420) e.telegraph = 0.4;
      }
    } else if (e.kind === 'brute') {
      e.vx = nx * e.speed;
      e.vy = ny * e.speed;
    } else if (e.kind === 'weaver') {
      const want = 260;
      const toward = dist > want + 30 ? 1 : dist < want - 30 ? -1 : 0;
      e.vx = nx * e.speed * toward + -ny * 40;
      e.vy = ny * e.speed * toward + nx * 40;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && dist < 560) {
        e.shootTimer = 2.2 + state.random() * 0.8;
        state.orbs.push(makeOrb(e.x, e.y, Math.atan2(dy, dx)));
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Math.max(-50, Math.min(FIELD.width + 50, e.x));
    e.y = Math.max(-50, Math.min(FIELD.height + 50, e.y));
  }
  // Gentle separation so wisps do not stack into one blob.
  for (let i = 0; i < state.enemies.length; i += 1) {
    for (let j = i + 1; j < state.enemies.length; j += 1) {
      const a = state.enemies[i];
      const b = state.enemies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + b.radius - 4;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
      }
    }
  }

  // --- bolts ---
  for (const b of state.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bolts = state.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

  // --- bolt vs enemy ---
  const dead = new Set();
  for (const b of state.bolts) {
    for (const e of state.enemies) {
      if (dead.has(e)) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.radius + b.radius) {
        b.life = 0;
        state.stats.shotsHit += 1;
        e.hp -= b.damage;
        e.flash = 0.12;
        e.x += (b.vx / 760) * 6;
        e.y += (b.vy / 760) * 6;
        if (e.hp <= 0) {
          dead.add(e);
          killEnemy(world, state, e, audio);
        }
        break;
      }
    }
  }
  state.bolts = state.bolts.filter((b) => b.life > 0);
  if (dead.size > 0) state.enemies = state.enemies.filter((e) => !dead.has(e));

  // --- orbs ---
  for (const o of state.orbs) {
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.life -= dt;
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < p.radius + o.radius - 2) {
      o.life = 0;
      event |= hurtPlayer(world, state, o.x, o.y, audio);
    }
  }
  state.orbs = state.orbs.filter((o) => o.life > 0 && o.x > -30 && o.x < FIELD.width + 30 && o.y > -30 && o.y < FIELD.height + 30);
  if (state.screen !== SCREEN_PLAY) return event;

  // --- enemy touch ---
  for (const e of state.enemies) {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < p.radius + e.radius - 4) {
      event |= hurtPlayer(world, state, e.x, e.y, audio);
      if (state.screen !== SCREEN_PLAY) return event;
      // The wisp that bit the Keeper dissolves; brutes and weavers stay.
      if (e.kind === 'wisp' || e.kind === 'darter') {
        burst(state.particles, e.x, e.y, e.color, 14, 260, 0.5);
        state.enemies = state.enemies.filter((x) => x !== e);
      }
      break;
    }
  }

  // --- shards: drift, magnet, collect ---
  for (const s of state.shards) {
    s.life -= dt;
    s.bob += dt * 3;
    const d = Math.hypot(p.x - s.x, p.y - s.y) || 1;
    if (d < 120) {
      s.vx += ((p.x - s.x) / d) * 900 * dt;
      s.vy += ((p.y - s.y) / d) * 900 * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.94;
    s.vy *= 0.94;
    if (d < p.radius + 12) {
      s.life = 0;
      state.score += DROP.shardValue;
      addFloater(state.floaters, s.x, s.y - 8, `+${DROP.shardValue}`, COLORS.shard);
      if (audio) audio.shard();
    }
  }
  state.shards = state.shards.filter((s) => s.life > 0);

  // --- blessings: magnet, collect, apply ---
  for (const u of state.powerups) {
    u.life -= dt;
    u.bob += dt * 3;
    const d = Math.hypot(p.x - u.x, p.y - u.y) || 1;
    if (d < 140) {
      u.vx += ((p.x - u.x) / d) * 700 * dt;
      u.vy += ((p.y - u.y) / d) * 700 * dt;
    }
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.vx *= 0.94;
    u.vy *= 0.94;
    if (d < p.radius + 16) {
      u.life = 0;
      if (u.kind === 'spread') state.spreadTimer = POWER.spread.duration;
      if (u.kind === 'swift') state.swiftTimer = POWER.swift.duration;
      if (u.kind === 'shield') state.shield = true;
      addFloater(state.floaters, p.x, p.y - 34, u.label, '#7ee7ff');
      burst(state.particles, p.x, p.y, '#7ee7ff', 20, 280, 0.6);
      if (audio) audio.powerup();
    }
  }
  state.powerups = state.powerups.filter((u) => u.life > 0);

  // --- particles and floaters ---
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // --- wave clear: queue spent and arena empty ---
  if (state.waveQueue.length === 0 && state.enemies.length === 0) {
    const bonus = WAVES.clearBonusBase + WAVES.clearBonusPerWave * state.wave;
    state.score += bonus;
    addFloater(state.floaters, FIELD.width / 2, FIELD.height / 2 - 60, `NIGHT ${state.wave} CLEAR  +${bonus}`, COLORS.lantern);
    state.wave += 1;
    if (audio) audio.waveClear();
    startWave(state, audio);
    return event | EVENT_WAVE_CLEAR;
  }
  return event;
}

/** Advance the world one fixed step. `input` is {moveX, moveY, aimX, aimY, firing, dash}. */
export function stepWorld(world, dt, input, audio) {
  const state = world.state;
  if (state.screen === SCREEN_PAUSED) return EVENT_NONE;
  if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) {
    // Ambient drift behind the screens; particles fade.
    for (const e of state.enemies) {
      e.wobble += e.wobbleSpeed * dt;
      e.x += Math.sin(e.wobble) * 12 * dt;
      e.y += Math.cos(e.wobble * 0.7) * 10 * dt;
    }
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    return EVENT_NONE;
  }
  return stepPlay(world, state, dt, input, audio);
}

export { STEP };
