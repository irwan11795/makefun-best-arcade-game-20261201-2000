// SUNSET DRAG — tiny procedural audio: engine hum that follows the revs,
// beeps for the Christmas tree, a chime for a perfect shift, a fanfare for
// the win. WebAudio only, created on the first key press (browsers demand a
// gesture). Silent in shot mode (no audio object is made there).
// Written fresh for the drag-race entry.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let muted = false;

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engine.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engine.start();
    } catch {
      ctx = null;
    }
  }

  function blip(freq, dur, vol, type) {
    if (!ctx || muted) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch { /* ignore */ }
  }

  return {
    init,
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
    },
    // One beep per red light (low), a higher beep for green.
    beep(green) {
      blip(green ? 880 : 440, green ? 0.35 : 0.14, 0.12);
    },
    chime() {
      blip(1320, 0.12, 0.1, 'sine');
      setTimeout(() => blip(1760, 0.16, 0.1, 'sine'), 70);
    },
    nitro() {
      blip(220, 0.4, 0.14, 'sawtooth');
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.22, 0.12, 'triangle'), i * 110));
    },
    // Engine hum: pitch follows rpm (0..1), loud only while the gas is down.
    setEngine(rpmFrac, gas, nitro) {
      if (!ctx || !engine || !engineGain) return;
      const target = muted ? 0 : gas ? 0.05 + rpmFrac * 0.06 : 0.015;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
      engine.frequency.setTargetAtTime(55 + rpmFrac * 165 + (nitro ? 30 : 0), ctx.currentTime, 0.05);
    },
  };
}
