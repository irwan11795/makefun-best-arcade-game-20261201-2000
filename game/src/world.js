// SUNSET DRAG — race state: the tree, the countdown, the launch, the
// shifts, the score and the result. Deterministic: every random draw comes
// from the world's seeded RNG (the rival's plan). Audio is optional (null in
// shot mode). Written fresh for the drag-race entry.

import { DRIVERS, RACE, SCORE, NITRO, ENGINE, TRACK, LANE_Y, BEST_KEY } from './config.js';
import { createCar, launchCar, requestShift, stepCar, aiInput, createAiPlan, gripOf } from './physics.js';
import { createParticles, addSmoke, addFlame, addSpeedLine, addConfetti, addText, addSkid, updateParticles } from './particles.js';
import { mulberry32, clamp, fmtTime } from './rng.js';

const DT = 1 / 60;

function laneY(car) {
  return LANE_Y[car.lane];
}

export function createWorld(opts = {}) {
  const rng = mulberry32(opts.seed ?? 7);
  const shotMode = !!opts.shotMode;
  const world = {
    rng,
    particles: createParticles(rng),
    shotMode,
    screen: 'title', // title | countdown | race | over
    paused: false,
    cars: [],
    player: null,
    rival: null,
    aiPlan: createAiPlan(rng),
    raceTime: 0,
    countdownT: 0,
    lightsOn: 0, // red lights lit on the tree (0..3)
    green: false,
    score: 0,
    best: 0,
    credits: RACE.credits,
    noCredits: false,
    flash: null, // { text, sub, t, dur, color } — big centre announcement
    shake: 0,
    results: null,
    blinkT: 0, // deterministic blink clock (PRESS R prompt)
    // Objectives (display + result): what the checklist shows.
    launchPerfect: false,
    perfectShifts: 0,
    nitroBurned: false,
    topSpeed280: false,
    won: false,
    // Live stats for the result panel.
    reactionT: 0,
    // Display-only counters.
    shiftDeniedT: 0, // cooldown for the "TOO EARLY" floater
    speedLineT: 0,
  };

  if (!shotMode) {
    try {
      world.best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    } catch {
      world.best = 0;
    }
  }

  for (const d of DRIVERS) {
    const car = createCar(d);
    world.cars.push(car);
    if (d.player) world.player = car;
    else world.rival = car;
  }
  return world;
}

export function startCountdown(world) {
  world.screen = 'countdown';
  world.countdownT = 0;
  world.lightsOn = 0;
  world.green = false;
}

export function resetRace(world) {
  const fresh = createWorld({ seed: 7, shotMode: world.shotMode });
  fresh.credits = world.credits;
  fresh.best = world.best;
  for (const k of Object.keys(fresh)) world[k] = fresh[k];
  world.screen = 'countdown';
  world.countdownT = 0;
  world.lightsOn = 0;
  world.green = false;
}

function flash(world, text, sub, dur, color) {
  world.flash = { text, sub: sub || '', t: 0, dur: dur || 1.4, color: color || '#ffd166' };
}

function positions(world) {
  return [...world.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}

// Gap to the rival in seconds (negative = the rival is ahead).
function gapSeconds(world) {
  const p = world.player;
  const r = world.rival;
  const denom = Math.max(8, p.speed);
  return (p.dist - r.dist) / denom;
}

function doLaunch(world, car, launchRpm, reactionT, audio) {
  const quality = launchCar(car, launchRpm);
  car.reactionT = reactionT;
  if (car === world.player) {
    world.reactionT = reactionT;
    if (quality === 'PERFECT') {
      world.launchPerfect = true;
      world.score += SCORE.perfectLaunch;
      car.nitro = clamp(car.nitro + NITRO.perfectLaunchCharge, 0, NITRO.max);
      flash(world, 'PERFECT LAUNCH!', `+${SCORE.perfectLaunch}`, 1.5, '#7dff8a');
      if (audio) audio.chime();
    } else if (quality === 'SPIN') {
      flash(world, 'WHEELSPIN!', 'too much rev — grip lost', 1.3, '#ff6b6b');
    } else if (quality === 'BOG') {
      flash(world, 'BOGGED DOWN', 'too little rev off the line', 1.3, '#ff6b6b');
    }
  }
  // Rubber on the asphalt + a smoke burst at the rear wheels.
  const x = (car.dist - 2.3) * TRACK.pxPerM;
  const y = laneY(car);
  addSkid(world.particles, x - 30, y + 4, x + 10, y + 4);
  addSkid(world.particles, x - 30, y - 6, x + 10, y - 6);
  addSmoke(world.particles, x, y - 8, true);
  addSmoke(world.particles, x - 14, y - 6, true);
  if (quality === 'SPIN') {
    addSmoke(world.particles, x, y - 8, true);
    addSmoke(world.particles, x - 24, y - 4, true);
  }
}

function finishRace(world, audio) {
  const p = world.player;
  const r = world.rival;
  const order = positions(world);
  const pos = order.indexOf(p) + 1;
  world.won = pos === 1;
  let bonus = world.won ? SCORE.win : SCORE.lose;
  let bonusText = world.won ? `WIN +${SCORE.win}` : `P2 +${SCORE.lose}`;
  if (p.topKmh >= SCORE.topSpeedTarget) {
    world.topSpeed280 = true;
    bonus += SCORE.topSpeedBonus;
    bonusText += ` · TOP SPEED +${SCORE.topSpeedBonus}`;
  }
  if (p.nitroBurned) {
    world.nitroBurned = true;
    bonus += SCORE.nitroBurnedBonus;
    bonusText += ` · NITRO +${SCORE.nitroBurnedBonus}`;
  }
  world.score += bonus;
  world.results = {
    position: pos,
    totalTime: p.finishTime,
    rivalTime: r.finishTime,
    reactionT: world.reactionT,
    launch: p.launchQuality,
    perfectShifts: p.perfectShifts,
    shifts: p.shifts.length,
    topKmh: p.topKmh,
    score: world.score,
    bonusText,
  };
  if (!world.shotMode) {
    try {
      if (world.score > world.best) {
        world.best = world.score;
        localStorage.setItem(BEST_KEY, String(world.best));
      }
    } catch { /* ignore */ }
  } else {
    world.best = world.score;
  }
  const px = p.dist * TRACK.pxPerM;
  for (let i = 0; i < 3; i++) addConfetti(world.particles, px - 60 + i * 60, laneY(p) - 60);
  if (audio) audio.fanfare();
  world.screen = 'over';
}

export function stepWorld(world, input, dt, audio) {
  if (world.paused) return;
  world.blinkT += dt;
  if (world.flash) {
    world.flash.t += dt;
    if (world.flash.t >= world.flash.dur) world.flash = null;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 10);
  if (world.shiftDeniedT > 0) world.shiftDeniedT -= dt;

  if (world.screen === 'title' || world.screen === 'over') {
    updateParticles(world.particles, dt);
    return;
  }

  // ---- countdown: three red lights, then green ----
  if (world.screen === 'countdown') {
    world.countdownT += dt;
    const p = world.player;
    // Revving on the line: hold gas to build launch rpm.
    if (input.gas) p.launchRpm = clamp(p.launchRpm + ENGINE.launchRevRate * dt, 0, ENGINE.redline);
    else p.launchRpm = clamp(p.launchRpm - ENGINE.launchDecayRate * dt, 0, ENGINE.redline);
    p.rpm = p.launchRpm > 0 ? p.launchRpm : ENGINE.idleRpm;
    const lit = Math.min(RACE.lights, Math.floor(world.countdownT / RACE.lightStep));
    if (lit > world.lightsOn) {
      world.lightsOn = lit;
      if (audio) audio.beep(false);
    }
    if (world.countdownT >= RACE.lightStep * RACE.lights) {
      world.screen = 'race';
      world.raceTime = 0;
      world.green = true;
      if (audio) audio.beep(true);
      // The player launches at green if the gas is already down.
      if (input.gas) doLaunch(world, p, p.launchRpm, 0, audio);
      // The rival launches on its reaction time (handled in the race step).
    }
    updateParticles(world.particles, dt);
    return;
  }

  // ---- race ----
  world.raceTime += dt;
  const p = world.player;
  const r = world.rival;

  // 1. Launches (a driver who slept at green launches on first gas).
  if (!p.launched && input.gas) doLaunch(world, p, p.launchRpm, world.raceTime, audio);
  const rInput = aiInput(r, world.aiPlan, world.raceTime, p.dist);
  if (!r.launched && rInput.gas) doLaunch(world, r, 4800, world.raceTime, audio);

  // 2. Nitro edge + shifts (player from the caller, rival from its brain).
  const events = {};
  if (input.shift) {
    requestShift(p, events);
    if (events.shift) {
      const s = events.shift;
      if (s.quality === 'PERFECT') {
        world.perfectShifts++;
        world.score += SCORE.perfectShift;
        addText(world.particles, p.dist * TRACK.pxPerM, laneY(p) - 110, `PERFECT SHIFT +${SCORE.perfectShift}`, '#7dff8a', 26);
        flash(world, 'PERFECT SHIFT!', `GEAR ${s.gear} · +${SCORE.perfectShift}`, 2.0, '#7dff8a'); // dur 2.0 (was 0.9): the announcement must survive to the
        // later cover freeze (~375 m, ~1.4 s after the 4→5 shift) so the
        // cover keeps its headline while the RPM needle is up at ~5.5k.
        // Display-only: no score/physics change, deterministic.
        if (audio) audio.chime();
      } else if (s.quality === 'GOOD') {
        world.score += SCORE.goodShift;
        addText(world.particles, p.dist * TRACK.pxPerM, laneY(p) - 110, `SHIFT +${SCORE.goodShift}`, '#ffd166', 24);
      } else {
        addText(world.particles, p.dist * TRACK.pxPerM, laneY(p) - 110, 'EARLY SHIFT', '#ff6b6b', 22);
      }
    } else if (events.shiftDenied && world.shiftDeniedT <= 0) {
      world.shiftDeniedT = 1.0;
      addText(world.particles, p.dist * TRACK.pxPerM, laneY(p) - 110, 'TOO EARLY', '#ff6b6b', 22);
    }
  }
  if (rInput.shift) requestShift(r, {});

  // 3. Physics per car.
  const pEvents = {};
  stepCar(p, { gas: input.gas ? 1 : 0, brake: input.brake ? 1 : 0, nitroPressed: !!input.nitroPressed }, dt, pEvents);
  if (pEvents.nitroOn) {
    flash(world, 'NITRO!', 'SHIFT → NITRO', 0.9, '#ff9f1c');
    world.shake = 5;
    if (audio) audio.nitro();
  }
  stepCar(r, { gas: rInput.gas, brake: 0, nitroPressed: !!rInput.nitroPressed }, dt, {});

  // Live mirror: the checklist ticks NITRO BURN the moment the player burns
  // nitro, not only at the finish (finishRace sets world.nitroBurned too).
  if (p.nitroBurned) world.nitroBurned = true;

  // 4. Finish lines + results.
  if (p.finished && !p.finishRecorded) {
    p.finishRecorded = true;
    p.finishTime = world.raceTime;
  }
  if (r.finished && !r.finishRecorded) {
    r.finishRecorded = true;
    r.finishTime = world.raceTime;
  }
  if (p.finished && r.finished && world.screen === 'race') {
    finishRace(world, audio);
    updateParticles(world.particles, dt);
    return;
  }

  // 5. Effects: launch smoke, nitro flames, speed lines.
  for (const car of world.cars) {
    const x = (car.dist - 2.3) * TRACK.pxPerM;
    const y = laneY(car);
    if (car.wheelspinT > 0) addSmoke(world.particles, x, y - 8, true);
    if (car.nitroActive) {
      addFlame(world.particles, x - 6, y - 16, -1);
      addFlame(world.particles, x - 10, y - 12, -1);
      if (car === p) world.shake = Math.max(world.shake, 2);
    }
  }
  if (p.speed > 55 || p.nitroActive) {
    world.speedLineT -= dt;
    if (world.speedLineT <= 0) {
      world.speedLineT = 0.12;
      const camX = cameraX(world);
      // Spawn just off the right edge in world px (particles render at
      // x - cam.x + DRAW_OFF, so screen 1290..1400 needs world camX+1150..).
      addSpeedLine(world.particles, camX + 1150 + world.rng() * 110, 120 + world.rng() * 380, 120 + world.rng() * 140);
    }
  }

  // 6. Best score follows the score in shot mode.
  if (world.shotMode) world.best = world.score;

  updateParticles(world.particles, dt);

  // 7. Engine audio.
  if (audio) audio.setEngine(clamp(p.rpm / ENGINE.redline, 0, 1), input.gas ? 1 : 0, p.nitroActive);
}

// Camera x in world pixels: follow the midpoint of the two cars, clamped so
// the strip's start and finish both frame nicely. Cars draw centred 140 px
// ahead of their dist mark (see render.js DRAW_OFF), so the camera maths
// uses the same offset.
export function cameraX(world) {
  const mid = ((world.player.dist + world.rival.dist) / 2) * TRACK.pxPerM + 140;
  const maxCam = Math.max(0, TRACK.length * TRACK.pxPerM + 140 - 1280);
  return clamp(mid - 640, 0, maxCam);
}

// Display-only rival row: name, number, colour, gap vs the player, status,
// intent. Intent comes from speed/gap/nitro only — the rival never drafts.
export function rivalRow(world) {
  const p = world.player;
  const r = world.rival;
  const gap = gapSeconds(world);
  let status;
  let intent;
  if (!r.launched) { status = 'ON THE LINE'; intent = 'WAITING FOR GREEN'; }
  else if (r.nitroActive) {
    status = 'ON NITRO';
    // "Burning past you" only when she is actually ahead; behind, she is
    // chasing on nitro, not passing.
    intent = gap < -0.05 ? 'BURNING PAST YOU' : 'CHASING YOU';
  }
  else if (gap < -0.3 && r.speed > p.speed) { status = 'PULLING AWAY'; intent = 'STAYING AHEAD'; }
  else if (gap < -0.05) { status = 'AHEAD'; intent = 'DEFENDING THE LEAD'; }
  else if (gap > 0.3 && p.speed > r.speed) { status = 'CLOSING IN'; intent = 'WILL OVERTAKE'; }
  else if (gap > 0.05) { status = 'BEHIND'; intent = 'CHASING YOU'; }
  else { status = 'DEAD LEVEL'; intent = 'NOSE TO NOSE'; }
  return { name: r.name, number: r.number, color: r.color, gap, status, intent };
}

export function playerPosition(world) {
  return positions(world).indexOf(world.player) + 1;
}

export function raceClock(world) {
  return fmtTime(world.raceTime);
}

export { gripOf };
