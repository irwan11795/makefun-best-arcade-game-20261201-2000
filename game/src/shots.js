// SUNSET DRAG — shot staging: a deterministic autopilot plays the race from
// a fresh seeded world and freezes it at the right moment for each of the
// four screenshots. Same seed, same staging, same frame, every run.
// Written fresh for the drag-race entry.

import { SEED, ENGINE } from './config.js';
import { createWorld, stepWorld, startCountdown } from './world.js';

const DT = 1 / 60;
const MAX_STEPS = 14000; // ~233 s of race, far beyond a quarter mile

// The autopilot: rev on the line, launch on green, shift in the perfect
// window, burn nitro past 240 m. `gasFrom` is the countdown time (seconds)
// from which the gas is held — it sets the launch rpm (7500 rpm/s of rev):
// 1.05 s of rev lands ~4100 rpm (a hard rev for the grid shot), 1.6 s lands
// ~5250 rpm, and lifting 0.1 s before green leaves ~4350 rpm at green (a
// perfect launch for the race shots).
// Reaction is real, not staged: the autopilot lifts the gas 0.1 s before
// green and only presses it again 0.2 s after green, so the recorded
// reaction time is a genuine ~0.20 s — a human-like number, not 0.00 s.
function autopilotInput(world, gasFrom) {
  const p = world.player;
  if (world.screen === 'countdown') {
    return { gas: world.countdownT >= gasFrom && world.countdownT < 2.3, brake: false, shift: false, nitroPressed: false };
  }
  if (world.screen !== 'race') {
    return { gas: false, brake: false, shift: false, nitroPressed: false };
  }
  if (world.raceTime < 0.2) {
    return { gas: false, brake: false, shift: false, nitroPressed: false };
  }
  const input = { gas: true, brake: false, shift: false, nitroPressed: false };
  if (p.gear >= 1 && p.gear < 5 && p.shiftT <= 0 && p.rpm >= 8300) input.shift = true;
  if (!p.nitroActive && p.nitro >= 40 && p.dist >= 240) input.nitroPressed = true;
  return input;
}

// Step the world with the autopilot until `stopAt(world, step)` is true.
// Returns the step count reached.
function runRace(world, gasFrom, stopAt, maxSteps = MAX_STEPS) {
  startCountdown(world);
  let step = 0;
  while (step < maxSteps) {
    const input = autopilotInput(world, gasFrom);
    stepWorld(world, input, DT, null);
    step++;
    if (stopAt && stopAt(world, step)) break;
    if (world.screen === 'over') break;
  }
  return step;
}

// ---- the four shots ----

function stageGrid(world) {
  // Two red lights lit, the player hard on the revs, both cars on the line.
  runRace(world, 1.05, (w) => w.screen === 'countdown' && w.countdownT >= 1.6, 600);
  return 'start';
}

function stageLaunch(world) {
  // Just after green: the launch smoke still hanging, PERFECT LAUNCH! on
  // screen, both cars a couple of metres off the line.
  runRace(world, 1.6, (w) => w.screen === 'race' && w.raceTime >= 0.45, 600);
  return 'start';
}

function stageCover(world) {
  // Pass 1: find the closest duel in 360–380 m with the player AHEAD.
  // (The old 310–350 m window froze right after the 4→5 shift, when the
  // needle had just dropped to ~3.1k — it read "santai". By 360–380 m the
  // needle has climbed back to ~5.5k at 257 km/h, which reads as flat-out,
  // while the player is still nose-to-nose (gap +4.5…+6 m) and the nitro
  // is burning. The PERFECT SHIFT! flash (dur 2.0 s) is still visible
  // there; at the old window it was the only thing keeping the needle
  // low. Trajectory probe /tmp/probe-cover2.mjs: 4→5 shift at 281.8 m
  // (player still −0.9 m behind), player ahead from ~305 m, rpm 4977 at
  // 361 m, 5548 at 375 m, 6308 at 396 m — gear 4 near redline never
  // coincides with being ahead, so gear 5 at ~5.5k is the dramatic max.)
  let bestStep = -1;
  let bestGap = Infinity;
  runRace(world, 1.6, (w, step) => {
    const p = w.player;
    if (w.screen !== 'race') return false;
    if (p.dist < 360 || p.dist > 380) return false;
    const gap = p.dist - w.rival.dist; // signed: > 0 = player ahead
    if (gap > 0 && gap < bestGap) {
      bestGap = gap;
      bestStep = step;
    }
    return gap > 0 && gap < 5; // nose to nose, player ahead: freeze now
  });
  // Pass 2: replay to the best step, light the nitro, let the flames build.
  const fresh = createWorld({ seed: SEED, shotMode: true });
  const target = bestStep > 0 ? bestStep : 1;
  runRace(fresh, 1.6, (w, step) => step >= target, MAX_STEPS);
  fresh.player.nitro = 85;
  fresh.player.nitroActive = true;
  for (let i = 0; i < 12; i++) {
    stepWorld(fresh, autopilotInput(fresh, 1.6), DT, null);
  }
  for (const k of Object.keys(fresh)) world[k] = fresh[k];
  return 'follow';
}

function stageOver(world) {
  runRace(world, 1.6, (w) => w.screen === 'over', MAX_STEPS);
  // Let the confetti + panel settle (0.5 s), then force the "PRESS R" blink
  // ON: an integer blinkT makes floor(blinkT/0.5) even, so the prompt is
  // visible in the screenshot instead of caught in its off phase.
  for (let i = 0; i < 30; i++) {
    stepWorld(world, autopilotInput(world, 1.85), DT, null);
  }
  world.blinkT = Math.floor(world.blinkT);
  return 'finish';
}

export const SHOTS = {
  cover: stageCover,
  launch: stageLaunch,
  grid: stageGrid,
  over: stageOver,
};

// Stage the named shot into `world` (already created, shotMode).
// Returns the camera mode the shot wants ('start' | 'follow' | 'finish').
export function stageShot(world, name) {
  const fn = SHOTS[name];
  if (!fn) throw new Error(`unknown shot: ${name}`);
  return fn(world);
}
