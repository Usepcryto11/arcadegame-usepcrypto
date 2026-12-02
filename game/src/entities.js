// The things that live in the arena: the Keeper, the shadow wisps, light bolts,
// shadow orbs, light shards, blessings and the sparks they all leave behind.
// Each factory takes the world's seeded random, so a fixed seed replays exactly.

import { BOLT, COLORS, ENEMY, FIELD, ORB, PLAYER, POWER } from './config.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0,
    radius: PLAYER.radius,
    aim: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    trail: [],
  };
}

export function makeEnemy(kind, x, y, wave, random) {
  const spec = ENEMY[kind];
  const hpScale = kind === 'brute' ? Math.floor(wave / 5) : 0;
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: spec.radius,
    hp: spec.hp + hpScale,
    maxHp: spec.hp + hpScale,
    speed: spec.speed * (1 + Math.min(0.6, wave * 0.03)) * (0.9 + random() * 0.2),
    score: spec.score,
    color: spec.color,
    wobble: random() * Math.PI * 2,
    wobbleSpeed: 2 + random() * 2,
    lungeTimer: 1.2 + random() * 1.5,
    lunging: 0,
    telegraph: 0,
    shootTimer: 1.5 + random() * 1.5,
    flash: 0,
    seed: random(),
  };
}

export function makeBolt(x, y, angle, spread) {
  const speed = PLAYER.boltSpeed * (spread ? 0.94 : 1);
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: BOLT.radius,
    damage: BOLT.damage,
    life: BOLT.life,
  };
}

export function makeOrb(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * ORB.speed,
    vy: Math.sin(angle) * ORB.speed,
    radius: ORB.radius,
    life: ORB.life,
  };
}

export function makeShard(x, y, random) {
  return {
    x, y,
    vx: (random() - 0.5) * 60,
    vy: (random() - 0.5) * 60,
    radius: 7,
    value: 25,
    life: 8,
    bob: random() * Math.PI * 2,
  };
}

export function makePowerup(x, y, random) {
  const kinds = ['spread', 'shield', 'swift'];
  const kind = kinds[Math.floor(random() * kinds.length)];
  return {
    kind, x, y,
    vx: 0, vy: 0,
    radius: 14,
    life: 10,
    label: POWER[kind].label,
    bob: random() * Math.PI * 2,
  };
}

export function burst(particles, x, y, color, count, speed, life) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      radius: 1.5 + Math.random() * 2.5,
      color,
      life: life * (0.5 + Math.random() * 0.5),
      maxLife: life,
    });
  }
}

export function addFloater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color: color || COLORS.text, life: 1.0, maxLife: 1.0 });
}

export function clampToField(e, margin) {
  const m = margin === undefined ? e.radius : margin;
  e.x = Math.max(m, Math.min(FIELD.width - m, e.x));
  e.y = Math.max(m, Math.min(FIELD.height - m, e.y));
}
