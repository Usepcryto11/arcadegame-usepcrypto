// GLOAMKEEPER — every tuning number and colour in one place.
// The Keeper defends the last lantern in a void sea. Shadow wisps drift in from the
// dark in waves ("nights"); light bolts burn them, chained kills build a combo, and
// fallen light shards and rare blessings keep the lantern alive.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const SHOT_SEED = 1337;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 340,
  drag: 0.86,
  fireInterval: 0.16,
  boltSpeed: 760,
  boltRadius: 5,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 2.4,
  invulnerableTime: 1.6,
  startLives: 3,
};

export const BOLT = { radius: 5, damage: 1, life: 1.1 };

export const ENEMY = {
  wisp: { radius: 15, hp: 1, speed: 95, score: 100, cost: 1, color: '#b388ff' },
  darter: { radius: 13, hp: 1, speed: 130, score: 150, cost: 2, color: '#ff5d8f' },
  brute: { radius: 30, hp: 3, speed: 48, score: 300, cost: 4, color: '#ff9f43' },
  weaver: { radius: 17, hp: 2, speed: 62, score: 250, cost: 3, color: '#4dd0e1' },
};

export const ORB = { radius: 7, speed: 210, life: 6 };

export const COMBO = { window: 2.5, step: 0.25, max: 5 };

export const DROP = { shardChance: 0.35, shardValue: 25, powerChance: 0.07 };

export const POWER = {
  spread: { duration: 12, label: 'SPREAD SHOT' },
  shield: { duration: 0, label: 'AEGIS SHIELD' },
  swift: { duration: 10, label: 'SWIFT LIGHT' },
};

export const COLORS = {
  bg0: '#070512',
  bg1: '#120a2e',
  lantern: '#ffd76a',
  lanternCore: '#fff3c4',
  bolt: '#ffe9a8',
  text: '#f4efff',
  dim: '#a89fd0',
  hudLine: 'rgba(244,239,255,0.16)',
  danger: '#ff5d5d',
  shard: '#8affd1',
  wave: '#7ee7ff',
};

export const WAVES = {
  baseBudget: 6,
  budgetPerWave: 4,
  spawnInterval: 0.9,
  spawnIntervalMin: 0.28,
  maxAlive: 26,
  clearBonusBase: 500,
  clearBonusPerWave: 100,
  betweenSeconds: 2.5,
};
