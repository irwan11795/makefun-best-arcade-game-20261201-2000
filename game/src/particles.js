// SUNSET DRAG — particles: tyre smoke, nitro flame, speed lines, confetti
// and floating score text. All jitter comes from the world's seeded RNG, so
// a staged shot replays exactly. Written fresh for the drag-race entry.

import { clamp } from './rng.js';

export function createParticles(rng) {
  return {
    rng,
    smoke: [], // {x, y, r, vx, vy, life, max}
    flames: [], // {x, y, vx, vy, life, max, size}
    lines: [], // {x, y, len, life, max} — horizontal speed streaks
    confetti: [], // {x, y, vx, vy, life, max, color, rot, vr}
    texts: [], // {x, y, text, color, life, max, size}
    skids: [], // {x1, y1, x2, y2, life, max} — launch rubber on the asphalt
  };
}

function spawn(list, item, cap) {
  if (list.length < cap) list.push(item);
}

export function addSmoke(p, x, y, big) {
  const r = p.rng;
  for (let i = 0; i < (big ? 3 : 1); i++) {
    spawn(p.smoke, {
      x: x + (r() - 0.5) * 26,
      y: y + (r() - 0.5) * 10,
      r: 10 + r() * (big ? 16 : 9),
      vx: -14 - r() * 22,
      vy: -26 - r() * 30,
      life: 0,
      max: 0.9 + r() * 0.7,
      seed: Math.floor(r() * 10000), // fixed per puff: the clump pattern
      // in drawParticles derives from this, so a puff keeps its shape
      // while it drifts (and a staged shot replays exactly).
    }, 140);
  }
}

export function addFlame(p, x, y, dir) {
  const r = p.rng;
  spawn(p.flames, {
    x, y,
    vx: dir * (120 + r() * 90),
    vy: (r() - 0.5) * 36,
    life: 0,
    max: 0.22 + r() * 0.16,
    size: 9 + r() * 9,
  }, 120);
}

export function addSpeedLine(p, x, y, len) {
  spawn(p.lines, { x, y, len, life: 0, max: 0.35 + p.rng() * 0.2 }, 60);
}

export function addConfetti(p, x, y) {
  const colors = ['#ffd166', '#ff5e7a', '#4dd8ff', '#7dff8a', '#ffffff'];
  for (let i = 0; i < 14; i++) {
    const r = p.rng;
    spawn(p.confetti, {
      x: x + (r() - 0.5) * 60,
      y: y - r() * 20,
      vx: (r() - 0.5) * 160,
      vy: -60 - r() * 140,
      life: 0,
      max: 1.4 + r() * 1.0,
      color: colors[Math.floor(r() * colors.length)],
      rot: r() * Math.PI,
      vr: (r() - 0.5) * 12,
    }, 200);
  }
}

export function addText(p, x, y, text, color, size) {
  spawn(p.texts, { x, y, text, color, life: 0, max: 1.5, size: size || 30 }, 12);
}

export function addSkid(p, x1, y1, x2, y2) {
  spawn(p.skids, { x1, y1, x2, y2, life: 0, max: 6 }, 80);
}

export function updateParticles(p, dt) {
  const step = (list, fn) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      it.life += dt;
      if (it.life >= it.max) {
        list.splice(i, 1);
        continue;
      }
      fn(it, dt);
    }
  };
  step(p.smoke, (s, d) => {
    s.x += s.vx * d;
    s.y += s.vy * d;
    s.r += 26 * d;
    s.vy -= 8 * d;
  });
  step(p.flames, (f, d) => {
    f.x += f.vx * d;
    f.y += f.vy * d;
    f.vx *= 0.94;
  });
  step(p.lines, (l, d) => {
    l.x -= 900 * d;
  });
  step(p.confetti, (c, d) => {
    c.x += c.vx * d;
    c.y += c.vy * d;
    c.vy += 260 * d;
    c.vx *= 0.99;
    c.rot += c.vr * d;
  });
  step(p.texts, (t, d) => {
    t.y -= 42 * d;
  });
  step(p.skids, (s, d) => {
    // Skid marks fade slowly; life is their age.
  });
}

export function particleAlpha(it) {
  return clamp(1 - it.life / it.max, 0, 1);
}
