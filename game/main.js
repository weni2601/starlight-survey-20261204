// STARLIGHT SURVEY — boot and main loop.
// ?shot=start|play|far|end&seed=N renders one frozen scene for the
// screenshots. ?autoplay=1 plays the game with the autopilot (used
// for the play-test). Otherwise it is the real game.

import { DEFAULT_SEED, VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { drawEnd, drawTitle, drawWorld } from './render.js';
import { applyShot, autopilot } from './shots.js';
import { createWorld, restart, score, startGame, update } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || DEFAULT_SEED) || DEFAULT_SEED;
const shotName = params.get('shot');
const autoplay = params.get('autoplay') === '1';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
if (shotName) applyShot(world, shotName);

let cam = { x: 0, y: 0 };
const input = createInput(canvas, (cx, cy) => {
  // Screen point -> world point, using the camera of the last frame.
  return { x: cx + cam.x, y: cy + cam.y };
});

// Test hooks: the play-test reads these through CDP.
window.__game = world;
window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message || e.error)));

let last = performance.now();
let animT = 0;
let shotDrawn = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  animT += dt;
  input.beginFrame();

  if (shotName) {
    // Frozen scene: one deterministic draw, no simulation.
    if (!shotDrawn) {
      drawScene();
      shotDrawn = true;
    }
    requestAnimationFrame(frame);
    return;
  }

  // --- state machine ---
  if (world.state === 'title' && (input.enterPressed || input.clicked)) {
    startGame(world);
  } else if ((world.state === 'complete' || world.state === 'stranded') && (input.restartPressed || input.clicked)) {
    restart(world);
  }

  const live = autoplay ? autopilot(world) : input;
  if (autoplay && world.state === 'title') {
    // Autopilot starts the game by itself for the play-test.
    startGame(world);
  }
  update(world, live, dt);
  // Keep the camera used by click-to-world in sync.
  cam = {
    x: Math.max(0, Math.min(3200 - VIEW_W, world.ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(2000 - VIEW_H, world.ship.y - VIEW_H / 2)),
  };
  drawScene();
  requestAnimationFrame(frame);
}

function drawScene() {
  if (world.state === 'title') {
    drawTitle(ctx, world, animT);
  } else if (world.state === 'complete') {
    drawEnd(ctx, world, animT, 'MISSION COMPLETE', '#7fe3a8', [
      `All 6 worlds surveyed in ${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}`,
      `Samples ${world.samples}  ·  Credits ${world.credits}`,
      `FINAL SCORE  ${score(world)}`,
    ]);
  } else if (world.state === 'stranded') {
    drawEnd(ctx, world, animT, 'OUT OF FUEL', '#ff6b6b', [
      `The Meridian drifts dark — ${world.discoveries} of 6 worlds surveyed`,
      `Samples ${world.samples}  ·  Credits ${world.credits}`,
      `SCORE  ${score(world)}`,
    ]);
  } else {
    drawWorld(ctx, world, animT);
  }
}

requestAnimationFrame(frame);
