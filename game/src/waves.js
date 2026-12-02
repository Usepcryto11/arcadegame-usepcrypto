// The wave director: each night is a budget of wisps spent on a queue, spawned at
// the arena's edges. Later nights cost more, arrive faster, and unlock new kinds:
// darters from night 2, brutes from night 3, weavers from night 4.

import { ENEMY, FIELD, WAVES } from './config.js';
import { makeEnemy } from './entities.js';

export function waveBudget(wave) {
  return WAVES.baseBudget + wave * WAVES.budgetPerWave;
}

export function spawnInterval(wave) {
  return Math.max(WAVES.spawnIntervalMin, WAVES.spawnInterval - wave * 0.05);
}

function pickKind(wave, random) {
  const roll = random();
  if (wave >= 4 && roll < 0.14) return 'weaver';
  if (wave >= 3 && roll < 0.3) return 'brute';
  if (wave >= 2 && roll < 0.55) return 'darter';
  return 'wisp';
}

export function buildQueue(wave, random) {
  let budget = waveBudget(wave);
  const queue = [];
  while (budget > 0) {
    const kind = pickKind(wave, random);
    const cost = ENEMY[kind].cost;
    if (cost > budget && queue.length > 0) {
      queue.push('wisp');
      budget -= 1;
      continue;
    }
    queue.push(kind);
    budget -= cost;
  }
  // Shuffle so the night does not arrive in kind order.
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  return queue;
}

export function spawnPoint(random) {
  // Any edge, at least 40px out of the corners so nothing spawns on the Keeper.
  const side = Math.floor(random() * 4);
  const m = 30;
  if (side === 0) return { x: m + random() * (FIELD.width - 2 * m), y: -24 };
  if (side === 1) return { x: m + random() * (FIELD.width - 2 * m), y: FIELD.height + 24 };
  if (side === 2) return { x: -24, y: m + random() * (FIELD.height - 2 * m) };
  return { x: FIELD.width + 24, y: m + random() * (FIELD.height - 2 * m) };
}

export function spawnNext(state) {
  const kind = state.waveQueue.shift();
  if (!kind) return;
  const p = spawnPoint(state.random);
  state.enemies.push(makeEnemy(kind, p.x, p.y, state.wave, state.random));
}
