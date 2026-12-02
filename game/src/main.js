// SUNSET DRAG — boot + loop. Two modes:
//  - Shot mode (?shot=cover|launch|grid|over): stage the shot with the
//    autopilot, paint 3 frames, set window.__shotReady. Deterministic.
//  - Live mode: keyboard input, procedural audio, fixed-step 1/60 loop.
// Written fresh for the drag-race entry.

import { SEED } from './config.js';
import { mulberry32 } from './rng.js';
import { createWorld, stepWorld, startCountdown, resetRace, playerPosition } from './world.js';
import { buildDecor, createCamera, updateCamera, draw } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || String(SEED), 10) || SEED;

const world = createWorld({ seed, shotMode: !!shotName });
const decor = buildDecor(mulberry32(seed));
const cam = createCamera();

if (shotName) {
  // ---- shot mode: no input, no audio, no animation loop ----
  const camMode = stageShot(world, shotName);
  updateCamera(cam, world, 0, true, camMode);
  for (let i = 0; i < 3; i++) draw(ctx, world, cam, decor);
  window.__shotReady = true;
  window.__shotDebug = {
    shot: shotName,
    screen: world.screen,
    dist: Math.round(world.player.dist),
    rivalDist: Math.round(world.rival.dist),
    gapM: +(world.player.dist - world.rival.dist).toFixed(1),
    position: world.results ? world.results.position : null,
    score: world.score,
    credits: world.credits,
    gear: world.player.gear,
    kmh: Math.round(world.player.speed * 3.6),
    camMode,
    camX: Math.round(cam.x),
  };
} else {
  // ---- live mode ----
  const input = createInput(canvas);
  const audio = createAudio();

  function setStatus() {
    const p = world.player;
    if (world.screen === 'title') {
      status.textContent = 'SUNSET DRAG — press Space to race. Hold Up to rev, SHIFT to shift, Space for nitro, R to race again, P to pause, M to mute.';
    } else if (world.screen === 'over') {
      status.textContent = `Race over — P${world.results.position}, final score ${world.score}. Press R to race again.`;
    } else if (world.screen === 'countdown') {
      status.textContent = `1/4 MILE — GET READY! Hold Up to rev, launch on green. Score ${world.score}.`;
    } else {
      status.textContent = `1/4 MILE — ${Math.round(p.dist)} m, P${playerPosition(world)}/2, gear ${p.gear || 'N'}, ${Math.round(p.speed * 3.6)} KMH, score ${world.score}, nitro ${Math.round(p.nitro)}%.`;
    }
  }

  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    const actions = input.takeActions();

    // Screen transitions (credits: each race costs 1).
    if (world.screen === 'title' && actions.confirm) {
      audio.init();
      if (world.credits > 0) {
        world.credits -= 1;
        startCountdown(world);
        audio.beep(false);
      } else {
        world.noCredits = true;
      }
    } else if (world.screen === 'over' && (actions.confirm || actions.reset)) {
      audio.init();
      if (world.credits > 0) {
        world.credits -= 1;
        resetRace(world);
      } else {
        world.noCredits = true;
      }
    } else if (world.screen === 'race' && actions.reset) {
      resetRace(world);
    }
    if (actions.pause) world.paused = !world.paused;
    if (actions.mute) audio.toggleMute();
    if (actions.confirm) audio.init();

    // Fixed-step simulation (at most 5 steps per frame; drop the rest).
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!world.paused) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        const held = input.held();
        stepWorld(
          world,
          {
            gas: held.gas,
            brake: held.brake,
            shift: actions.shift,
            nitroPressed: actions.nitro,
          },
          STEP,
          audio,
        );
        actions.nitro = false; // edge: only the first sub-step may fire nitro
        actions.shift = false; // edge: only the first sub-step may shift
        acc -= STEP;
        n++;
      }
      if (n === 5) acc = 0;
    }

    updateCamera(cam, world, dt, false);
    draw(ctx, world, cam, decor);
    setStatus();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
