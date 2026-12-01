// Mouse and keyboard, read as the game needs them: aim, cast, reel, pause, confirm.
// The pointer aims wherever it is over the canvas; the arrow keys aim too, and either
// a click or Space casts and reels. Actions are edge-triggered and consumed once.
import { AIM_KEY_SPEED, AIM_MAX, AIM_MIN, FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  let aim = 0;
  let pointerX = FIELD.width / 2;
  let pointerY = FIELD.height / 2;
  let pointerDown = false;
  let reelHeld = false;
  let castEdge = false;
  let queuedActions = 0;
  const keys = new Set();

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function aimFromPointer() {
    // Aim from the rod tip toward the pointer, clamped to the water below the surface.
    const dx = pointerX - FIELD.width / 2;
    const dy = Math.max(20, pointerY - 64);
    aim = Math.max(AIM_MIN, Math.min(AIM_MAX, Math.atan2(dx, dy)));
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event);
    pointerX = point.x;
    pointerY = point.y;
    aimFromPointer();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event);
    pointerX = point.x;
    pointerY = point.y;
    aimFromPointer();
    pointerDown = true;
    reelHeld = true;
    castEdge = true;
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
    reelHeld = false;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    reelHeld = false;
    pointerDown = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      queuedActions |= ACTION_CONFIRM;
      reelHeld = true;
      castEdge = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') queuedActions |= ACTION_PAUSE;
    if (event.code === 'KeyM') queuedActions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') reelHeld = false;
  });

  return {
    // The aim angle right now, from straight down.
    aim() {
      return aim;
    },
    // Steer: -1, 0 or 1 from the arrow keys, plus the pointer's pull while reeling.
    steer(dt) {
      let steer = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;
      if (steer !== 0) {
        aim = Math.max(AIM_MIN, Math.min(AIM_MAX, aim + steer * AIM_KEY_SPEED * dt));
      }
      return steer;
    },
    // Held while the pointer is down or Space is held: the reel.
    reel() {
      return reelHeld || pointerDown;
    },
    // A click (pointer down edge) or Space/Enter casts; consumed once.
    takeCast() {
      const cast = castEdge;
      castEdge = false;
      return cast;
    },
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    // Where the pointer is in field coordinates, for the aim preview.
    pointer() {
      return { x: pointerX, y: pointerY };
    },
  };
}
