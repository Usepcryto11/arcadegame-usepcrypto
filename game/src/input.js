// Keyboard and mouse, read once a frame. WASD or arrows to move, mouse to aim, hold
// the mouse button (or Space) to fire, Shift or right-click to dash, P to pause,
// M to mute, R to restart, Enter or click to start from the title screen.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    firing: false,
    dashQueued: false,
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
  };

  function updateMove() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    input.moveX = len > 0 ? x / len : 0;
    input.moveY = len > 0 ? y / len : 0;
  }

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dashQueued = true;
    if (event.code === 'Space') input.firing = true;
    updateMove();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'Space') input.firing = false;
    updateMove();
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.aimX = p.x;
    input.aimY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGameCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.aimX = p.x;
    input.aimY = p.y;
    if (event.button === 0) {
      input.firing = true;
      input.pressed.add('Mouse0');
    }
    if (event.button === 2) input.dashQueued = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.firing = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mouseleave', () => {
    input.firing = false;
  });

  // The world reads these once per step, then main.js clears the edge-triggered set.
  input.consumePressed = function consumePressed() {
    const out = input.pressed;
    input.pressed = new Set();
    return out;
  };
  input.consumeDash = function consumeDash() {
    const out = input.dashQueued;
    input.dashQueued = false;
    return out;
  };
  return input;
}
