// SUNSET DRAG — seeded randomness + tiny helpers. Written fresh for the
// drag-race entry (best-arcade-game-20261201-2000). Everything random in the
// game comes from one seeded stream, so a race replays exactly.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// "0:07.42" for a race time in seconds.
export function fmtTime(sec) {
  if (!isFinite(sec) || sec <= 0) return '0:00.00';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

// "6,510" for a score.
export function fmtScore(n) {
  return Math.round(n).toLocaleString('en-US');
}

// Signed gap in seconds: negative = the other car is ahead of the player.
export function fmtGap(sec) {
  if (Math.abs(sec) < 0.05) return '0.0s';
  const sign = sec <= 0 ? '−' : '+';
  return `${sign}${Math.abs(sec).toFixed(1)}s`;
}
