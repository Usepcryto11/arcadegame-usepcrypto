// The screenshot scenes behind ?shot=title|play|wave|over. Each one plays the real
// rules forward from the fixed seed, steered by a simple autopilot (keep a fighting
// distance from the nearest wisp, aim at it, fire, dash out when cornered), so the
// frame is what a real game looks like and the same seed always gives the same frame.

import { FIELD, SHOT_SEED, STEP } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame, stepWorld } from './world.js';

const SAMPLE = STEP;
const TITLE_SECONDS = 4;
const PLAY_SECONDS = 16;
const WAVE_SECONDS = 240;
const OVER_LIMIT_SECONDS = 300;

/** The nearest enemy, or null. */
function nearestEnemy(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best === null ? null : { enemy: best, dist: bestD };
}

/** The nearest shard or blessing, or null. */
function nearestPickup(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const s of [...state.shards, ...state.powerups]) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best === null ? null : { item: best, dist: bestD };
}

/**
 * A competent player: aim at the nearest wisp and fire, hold a fighting distance of
 * about 220px, drift toward a close pickup, dash when something gets too close.
 */
function autopilot(state) {
  const p = state.player;
  const near = nearestEnemy(state);
  const input = { moveX: 0, moveY: 0, aimX: p.x, aimY: p.y - 100, firing: false, dash: false };
  if (near === null) {
    // Nothing to shoot: drift to the centre and wait for the night to arrive.
    const dx = FIELD.width / 2 - p.x;
    const dy = FIELD.height / 2 - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 40) {
      input.moveX = dx / d;
      input.moveY = dy / d;
    }
    return input;
  }
  const e = near.enemy;
  input.aimX = e.x;
  input.aimY = e.y;
  input.firing = near.dist < 520;
  // Desired range: back off when crowded, close in when too far.
  let mx = 0;
  let my = 0;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = near.dist || 1;
  if (near.dist < 150) {
    mx = dx / d;
    my = dy / d;
  } else if (near.dist > 300) {
    mx = -dx / d;
    my = -dy / d;
  }
  // Strafe sideways so the Keeper does not stand still in a firing line.
  const strafe = Math.sin(state.time * 1.7) > 0 ? 1 : -1;
  mx += (-dy / d) * 0.55 * strafe;
  my += (dx / d) * 0.55 * strafe;
  // A close pickup is worth a detour.
  const pick = nearestPickup(state);
  if (pick !== null && pick.dist < 200) {
    mx += ((pick.item.x - p.x) / pick.dist) * 0.8;
    my += ((pick.item.y - p.y) / pick.dist) * 0.8;
  }
  const len = Math.hypot(mx, my);
  if (len > 0) {
    input.moveX = mx / len;
    input.moveY = my / len;
  }
  if (near.dist < 70 && state.dashReady) input.dash = true;
  return input;
}

/** A player who never moves and never fires: the dark finds them quickly. */
function sleepyPilot(state) {
  const p = state.player;
  return { moveX: 0, moveY: 0, aimX: p.x, aimY: p.y - 100, firing: false, dash: false };
}

function runFor(world, seconds, pilot) {
  let event = 0;
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    event = stepWorld(world, SAMPLE, pilot(world.state), null);
    if (event & EVENT_OVER) break;
  }
  return event;
}

/** Enemies actually visible on screen (not still arriving from the edges). */
function visibleEnemies(state) {
  let count = 0;
  for (const e of state.enemies) {
    if (e.x > 60 && e.x < FIELD.width - 60 && e.y > 60 && e.y < FIELD.height - 60) count += 1;
  }
  return count;
}

/** A frame worth showing: wisps in view, bolts in the air, score on the board. */
function frameIsBusy(state) {
  return visibleEnemies(state) >= 4 && state.bolts.length >= 1 && state.score > 0;
}

/** Step the autopilot until a bolt is flying (at most 1.5s), so the frame reads as a fight. */
function waitForBolt(world) {
  for (let i = 0; i < 1.5 / SAMPLE; i += 1) {
    stepWorld(world, SAMPLE, autopilot(world.state), null);
    if (world.state.bolts.length >= 1) return;
    if (world.state.screen === SCREEN_OVER) return;
  }
}

/**
 * Set `world` to the named scene (title, play, wave or over; any other name is title)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    world.reset();
    runFor(world, TITLE_SECONDS, () => ({ moveX: 0, moveY: 0, aimX: 640, aimY: 300, firing: false, dash: false }));
    return { screen: SCREEN_TITLE };
  }
  if (name === 'over') {
    // A real run first: play competently to build a score, then stop fighting, so
    // the game-over screen shows a final score a real game earned.
    startGame(world, null, undefined, SHOT_SEED);
    runFor(world, 18, autopilot);
    runFor(world, OVER_LIMIT_SECONDS, sleepyPilot);
    return { screen: SCREEN_OVER };
  }
  if (name === 'wave') {
    // Play forward competently; if the Keeper falls before night 4, start a fresh
    // game straight into night 4 and play that instead.
    startGame(world, null, undefined, SHOT_SEED);
    runFor(world, WAVE_SECONDS, autopilot);
    if (world.state.screen === SCREEN_OVER || world.state.wave < 4) {
      startGame(world, null, 4, SHOT_SEED);
      runFor(world, 20, autopilot);
    }
    // Keep playing until the frame is busy: wisps in view, bolts in the air.
    for (let i = 0; i < 20 / SAMPLE; i += 1) {
      stepWorld(world, SAMPLE, autopilot(world.state), null);
      if (frameIsBusy(world.state)) break;
      if (world.state.screen === SCREEN_OVER) break;
    }
    if (world.state.screen !== SCREEN_OVER) waitForBolt(world);
    world.state.player.invulnerable = 0;
    return { screen: SCREEN_PLAY };
  }
  // play: a busy mid-fight frame on night 2 or 3, combo usually running.
  startGame(world, null, undefined, SHOT_SEED);
  runFor(world, PLAY_SECONDS, autopilot);
  for (let i = 0; i < 20 / SAMPLE; i += 1) {
    stepWorld(world, SAMPLE, autopilot(world.state), null);
    if (frameIsBusy(world.state)) break;
    if (world.state.screen === SCREEN_OVER) break;
  }
  if (world.state.screen !== SCREEN_OVER) waitForBolt(world);
  world.state.player.invulnerable = 0;
  return { screen: SCREEN_PLAY };
}
