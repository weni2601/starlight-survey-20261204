// STARLIGHT SURVEY — keyboard and mouse input.
// Keys are read as a held set; Space is an edge (one scan per press).
// A mouse click sets an autopilot waypoint in world coordinates.

import { VIEW_H, VIEW_W } from './config.js';

export function createInput(canvas, toWorld) {
  const keys = new Set();
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    scanPressed: false, // consumed by the game loop each frame
    surveyHeld: false,
    mouseTarget: null,
    enterPressed: false,
    restartPressed: false,
    clicked: false,
  };
  let scanQueued = false;
  let enterQueued = false;
  let restartQueued = false;
  let clickQueued = false;

  function sync() {
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.surveyHeld = keys.has('KeyE');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Space' && !e.repeat) scanQueued = true;
    if (e.code === 'Enter' && !e.repeat) enterQueued = true;
    if (e.code === 'KeyR' && !e.repeat) restartQueued = true;
    keys.add(e.code);
    sync();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });
  canvas.addEventListener('mousedown', (e) => {
    clickQueued = true;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const cy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    const w = toWorld(cx, cy);
    if (w) {
      input.mouseTarget = { x: w.x, y: w.y };
    }
  });

  // Called once per frame by the loop: moves queued edges into the
  // input object and clears them after the game has read them.
  input.beginFrame = () => {
    input.scanPressed = scanQueued;
    input.enterPressed = enterQueued;
    input.restartPressed = restartQueued;
    input.clicked = clickQueued;
    scanQueued = false;
    enterQueued = false;
    restartQueued = false;
    clickQueued = false;
  };
  return input;
}
