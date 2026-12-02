// GLOAMKEEPER — boot and the game loop. A fixed 60Hz step keeps the rules the same
// on every machine; rendering follows each frame. `?shot=title|play|wave|over`
// stages a screenshot scene instead of the title screen.

import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createWorld, startGame, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld();
// A handle for live play-testing from the browser console; the game never reads it.
window.__gloam = { world, startGame, SCREEN_PLAY, SCREEN_OVER };
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let screen = SCREEN_TITLE;
if (shot) {
  // A staged scene is already the product of the real rules, played forward; freeze
  // it so the screenshot shows exactly that frame instead of drifting on.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  world.state.screen = screen;
  render(ctx, world);
} else {
  requestAnimationFrame(frame);
}

let last = performance.now();
let accumulator = 0;

function readKeys() {
  const pressed = input.consumePressed();
  const dash = input.consumeDash();
  // Audio needs a user gesture first; any key or click unlocks it.
  if (pressed.size > 0 || input.firing) audio.unlock();
  if (pressed.has('KeyM')) {
    world.state.muted = audio.toggleMute();
  }
  if (screen === SCREEN_TITLE) {
    if (pressed.has('Enter') || pressed.has('Space') || pressed.has('Mouse0')) {
      audio.unlock();
      startGame(world, audio);
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (pressed.has('KeyR') || pressed.has('Enter') || pressed.has('Mouse0')) {
      audio.unlock();
      startGame(world, audio);
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (pressed.has('KeyP') || pressed.has('Escape')) {
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      world.state.screen = SCREEN_PAUSED;
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      world.state.screen = SCREEN_PLAY;
    }
    return;
  }
  if (pressed.has('KeyR') && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
    audio.unlock();
    startGame(world, audio);
    screen = SCREEN_PLAY;
  }
  return dash;
}

function frame(now) {
  const dash = readKeys();
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    const liveInput = {
      moveX: input.moveX,
      moveY: input.moveY,
      aimX: input.mouseX || world.state.player.x,
      aimY: input.mouseY || world.state.player.y - 100,
      firing: input.firing,
      dash: dash && steps === 0,
    };
    stepWorld(world, STEP, liveInput, audio);
    accumulator -= STEP;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  screen = world.state.screen;
  render(ctx, world);
  requestAnimationFrame(frame);
}
