// SUNSET DRAG — the drag model. One car, one step: a straight 1/4 mile,
// five gears, a launch, a shift light and nitro. No steering, no corners —
// the whole race is launch timing, shift timing and nerve.
// Written fresh for the drag-race entry (best-arcade-game-20261201-2000).

import { GEARS, ENGINE, NITRO, TRACK } from './config.js';
import { clamp } from './rng.js';

const MS_TO_KMH = 3.6;

// Gear floors in km/h: gear g starts where gear g-1 tops out.
function gearFloor(g) {
  return g <= 1 ? 0 : GEARS[g - 2].top;
}

function gearTop(g) {
  return GEARS[g - 1].top;
}

// RPM from speed inside a gear: 1800 at the floor, 9000 at the ceiling.
function rpmFor(gear, speedKmh) {
  if (gear < 1) return ENGINE.idleRpm;
  const lo = gearFloor(gear);
  const hi = gearTop(gear);
  const t = clamp((speedKmh - lo) / Math.max(1, hi - lo), 0, 1.15);
  return ENGINE.floorRpm + t * (ENGINE.redline - ENGINE.floorRpm);
}

export function createCar(driver) {
  return {
    driver,
    name: driver.name,
    color: driver.color,
    dark: driver.dark,
    light: driver.light,
    number: driver.number,
    lane: driver.lane,
    scale: driver.scale,
    topMul: driver.topMul,
    body: driver.body,
    dist: 0, // metres down the strip
    speed: 0, // m/s
    gear: 0, // 0 = neutral (on the line), 1..5
    rpm: ENGINE.idleRpm,
    launchRpm: 0, // revs built on the line during the countdown
    wheelspinT: 0, // seconds of wheelspin left (bad launch)
    bogT: 0, // seconds of bog-down left (lazy launch)
    shiftT: 0, // seconds of clutch left (no drive while shifting)
    nitro: NITRO.start,
    nitroActive: false,
    nitroBurned: false,
    launched: false,
    finished: false,
    finishTime: 0,
    reactionT: 0,
    launchQuality: null, // 'PERFECT' | 'SPIN' | 'BOG' | 'OK'
    shifts: [], // { gear, rpm, quality }
    perfectShifts: 0,
    goodShifts: 0,
    topKmh: 0,
    heat: 0, // display only: engine heat 0..100
    wheelAngle: 0, // spoke rotation (radians), driven by distance
  };
}

// The launch: the car leaves the line at green with whatever revs it built.
// Returns the launch quality. Called once, by the world, at green (or at the
// first gas press after green for a sleeping driver).
export function launchCar(car, launchRpm) {
  car.launched = true;
  car.gear = 1;
  car.launchRpm = launchRpm;
  if (launchRpm >= ENGINE.launchPerfectLo && launchRpm <= ENGINE.launchPerfectHi) {
    car.launchQuality = 'PERFECT';
  } else if (launchRpm > ENGINE.launchPerfectHi) {
    car.launchQuality = 'SPIN';
    car.wheelspinT = 0.9;
  } else if (launchRpm > 0) {
    car.launchQuality = 'BOG';
    car.bogT = 0.7;
  } else {
    car.launchQuality = 'OK';
    car.bogT = 0.5;
  }
  return car.launchQuality;
}

// A shift request (SHIFT key or the AI). Judged by the rpm at the press.
// events.shift = { gear, rpm, quality } on success; events.shiftDenied = true
// when the press is too early to move (below 2500 rpm or already shifting).
export function requestShift(car, events) {
  if (car.gear < 1 || car.gear >= 5 || car.shiftT > 0 || car.finished) return;
  if (car.rpm < 2500) {
    if (events) events.shiftDenied = true;
    return;
  }
  let quality;
  if (car.rpm >= ENGINE.perfectLo && car.rpm <= ENGINE.perfectHi) quality = 'PERFECT';
  else if (car.rpm >= ENGINE.goodLo) quality = 'GOOD';
  else quality = 'EARLY';
  car.shifts.push({ gear: car.gear, rpm: Math.round(car.rpm), quality });
  if (quality === 'PERFECT') {
    car.perfectShifts++;
    car.nitro = clamp(car.nitro + NITRO.perfectShiftCharge, 0, NITRO.max);
  } else if (quality === 'GOOD') {
    car.goodShifts++;
    car.nitro = clamp(car.nitro + NITRO.goodShiftCharge, 0, NITRO.max);
  }
  car.gear++;
  car.shiftT = ENGINE.shiftTime;
  if (events) events.shift = { gear: car.gear, rpm: Math.round(car.rpm), quality };
}

// input: { gas 0..1, brake 0..1, nitroPressed bool }.
// events: { shift?, shiftDenied?, nitroOn? } — filled in by requestShift and here.
export function stepCar(car, input, dt, events) {
  if (!car.launched || car.finished) return;

  // Nitro: edge activation, then drain.
  if (input.nitroPressed && !car.nitroActive && car.nitro >= NITRO.minToUse) {
    car.nitroActive = true;
    car.nitroBurned = true;
    if (events) events.nitroOn = true;
  }
  if (car.nitroActive) {
    car.nitro -= NITRO.drain * dt;
    if (car.nitro <= 0) {
      car.nitro = 0;
      car.nitroActive = false;
    }
  }

  // Timers.
  if (car.wheelspinT > 0) car.wheelspinT -= dt;
  if (car.bogT > 0) car.bogT -= dt;
  if (car.shiftT > 0) car.shiftT -= dt;

  // Drive force.
  let accel = 0;
  const speedKmh = car.speed * MS_TO_KMH;
  if (input.gas > 0 && car.shiftT <= 0 && car.gear >= 1) {
    const g = GEARS[car.gear - 1];
    const falloff = 1 - 0.35 * clamp((car.rpm - ENGINE.floorRpm) / (ENGINE.redline - ENGINE.floorRpm), 0, 1);
    accel = g.accel * falloff;
    if (car.nitroActive) accel *= NITRO.accelMult;
    if (car.wheelspinT > 0) accel *= 0.45;
    if (car.bogT > 0) accel *= 0.55;
    if (car.rpm >= ENGINE.limiter) accel = 0; // rev limiter: no more pull
  }
  if (input.brake > 0) accel -= 25 * input.brake;

  // Aero drag grows with the square of speed; the gear ceiling caps the rest.
  accel -= 0.0004 * car.speed * car.speed;
  car.speed += accel * dt;
  if (car.speed < 0) car.speed = 0;
  const topKmh = gearTop(car.gear) * (car.nitroActive ? 1.2 : 1.0) * car.topMul;
  const topMs = Math.min(topKmh / MS_TO_KMH, 86); // absolute cap ~310 km/h
  if (car.speed > topMs) car.speed = topMs;

  car.dist += car.speed * dt;
  car.wheelAngle += (car.speed / 0.33) * dt; // spokes turn with the road
  car.rpm = rpmFor(car.gear, car.speed * MS_TO_KMH);
  const kmh = car.speed * MS_TO_KMH;
  if (kmh > car.topKmh) car.topKmh = kmh;

  // Engine heat: climbs at high revs, cools off it. Display only.
  if (car.rpm > 8000) car.heat = clamp(car.heat + 6 * dt, 0, 100);
  else car.heat = clamp(car.heat - 10 * dt, 0, 100);

  if (car.dist >= TRACK.length) {
    car.dist = TRACK.length;
    car.finished = true;
  }
}

// Grip for the HUD bar: 100 when hooked up, low while spinning or bogging.
export function gripOf(car) {
  if (car.wheelspinT > 0) return 45;
  if (car.bogT > 0) return 70;
  return 100;
}

// --- the rival's brain: deterministic, drawn from the world's seeded RNG ---

export function createAiPlan(rng) {
  return {
    reaction: 0.19 + rng() * 0.05, // seconds after green before the gas
    shiftAt: [0, 0, 0, 0].map(() => 8150 + rng() * 300), // target rpm per shift
    nitroAt: 270, // metres: burn nitro from here when behind
    gasOn: false,
  };
}

// The AI's input for this step. Pure function of the car + plan + race clock.
export function aiInput(car, plan, raceTime, playerDist) {
  const input = { gas: 0, brake: 0, nitroPressed: false, shift: false };
  if (!car.launched) {
    if (raceTime >= plan.reaction) {
      input.gas = 1;
      plan.gasOn = true;
    }
    return input;
  }
  input.gas = 1;
  // Shift when the needle crosses this shift's target rpm.
  const shiftIndex = car.gear - 1; // gear 1 -> first shift
  if (car.gear >= 1 && car.gear < 5 && car.shiftT <= 0 && car.rpm >= plan.shiftAt[shiftIndex]) {
    input.shift = true;
  }
  if (!car.nitroActive && car.nitro >= NITRO.minToUse && car.dist >= plan.nitroAt && car.dist < playerDist) {
    input.nitroPressed = true;
  }
  return input;
}
