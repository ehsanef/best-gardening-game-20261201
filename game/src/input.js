// Keyboard and pointer input for Sunnybrook Garden.
// Clicks are reported as logical canvas points (the canvas is scaled
// to the window, so client coordinates are mapped back to 1280x720).
// One-shot keys are queued as flags and taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  let actions = 0;
  let click = null;
  let hover = { x: -1, y: -1 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyE') actions |= ACTION_END_DAY;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'Digit1') actions |= 16;
    else if (event.code === 'Digit2') actions |= 32;
    else if (event.code === 'Digit3') actions |= 64;
    else if (event.code === 'Digit4') actions |= 128;
    else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => { hover = toLogical(event); });
  canvas.addEventListener('pointerdown', (event) => { click = toLogical(event); });

  return {
    hover() { return hover; },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
