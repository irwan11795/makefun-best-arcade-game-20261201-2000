// SUNSET DRAG — keyboard input: held state + edge-triggered actions.
// ↑ / W is the gas (hold to rev on the line, hold to drive), SHIFT / X shifts
// up, SPACE is nitro (and confirm on the title / race-over screens), R resets
// or races again, P pauses, M mutes. Written fresh for the drag-race entry.

const KEYMAP = {
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
  ShiftLeft: 'shift', ShiftRight: 'shift', KeyX: 'shift',
  Space: 'nitro',
  Enter: 'confirm',
  KeyR: 'reset',
  KeyP: 'pause',
  KeyM: 'mute',
};

export function createInput(canvas) {
  const held = {};
  const pressed = {};

  function onKey(e, down) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (down && !held[action]) {
      pressed[action] = true;
      // SPACE is nitro in a race AND confirm on the title / race-over screens
      // (the panels say "PRESS SPACE TO RACE" / "PRESS R TO RACE AGAIN").
      if (action === 'nitro') pressed.confirm = true;
    }
    held[action] = down;
  }

  const kd = (e) => onKey(e, true);
  const ku = (e) => onKey(e, false);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  const click = () => {
    pressed.confirm = true;
  };
  if (canvas) canvas.addEventListener('pointerdown', click);

  return {
    // Held state snapshot.
    held() {
      return {
        gas: !!held.gas,
        brake: !!held.brake,
        shift: !!held.shift,
        nitro: !!held.nitro,
      };
    },
    // Edge-triggered actions since the last call; clears them.
    takeActions() {
      const a = {
        confirm: !!pressed.confirm,
        reset: !!pressed.reset,
        pause: !!pressed.pause,
        mute: !!pressed.mute,
        nitro: !!pressed.nitro,
        shift: !!pressed.shift,
      };
      for (const k of Object.keys(pressed)) pressed[k] = false;
      return a;
    },
    destroy() {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      if (canvas) canvas.removeEventListener('pointerdown', click);
    },
  };
}
