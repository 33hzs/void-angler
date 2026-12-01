// The screenshot scenes behind ?shot=start|play|deep|end. Each one plays the real rules
// forward from a fresh world for a fixed time, steered by a simple autopilot (aim at a fish,
// cast when lined up, steer the hook onto it, pulse the reel under tension), so the frame is
// what a real game looks like and the same seed always gives the same frame.
import { DEEP_Y, FIELD, SKIFF, STEP } from './config.js';
import { EVENT_HIT, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const DEEP_LIMIT_SECONDS = 300;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

// The autopilot's aim: the angle from the rod tip to a point.
function angleTo(x, y) {
  return Math.atan2(x - SKIFF.rodTipX, y - SKIFF.rodTipY);
}

// The fish the pilot wants most: the whale first, else the lowest unhooked fish.
function pickTarget(state) {
  let best = null;
  for (const fish of state.fish) {
    if (!fish.active || fish.hooked) continue;
    if (fish.kind === 'whale') return fish;
    if (best === null || fish.y > best.y) best = fish;
  }
  return best;
}

// One autopilot decision: where to aim, whether to cast, whether to hold the reel.
// `driver` carries state between steps: the time until which the pilot holds off
// casting after a mine cut the line, so it does not dive straight back into it.
function autopilot(state, careless, driver) {
  const hook = state.hook;
  const input = { aim: 0, steer: 0, reel: false, cast: false, pointerX: FIELD.width / 2 };
  if (state.over) return input;
  if (hook.mode === 'idle') {
    if (driver && state.time < driver.cooldownUntil) return input;
    let target = null;
    if (careless) {
      // A hurried player casts at whatever is nearest the skiff, mines included.
      let nearest = null;
      for (const mine of state.mines) {
        const d = Math.abs(mine.x - SKIFF.rodTipX) + mine.y;
        if (nearest === null || d < nearest.d) nearest = { d, x: mine.x, y: mine.y };
      }
      target = nearest;
    } else {
      target = pickTarget(state);
    }
    if (!target) return input;
    input.aim = angleTo(target.x, target.y);
    input.pointerX = target.x;
    // Cast when lined up (the world takes the aim from this input on the cast step).
    input.cast = true;
    return input;
  }
  // The hook is out: dodge any mine in its path first, then steer.
  // Sinking, the danger is below; reeling or fighting, it is above.
  // (The reel decision is made here too, so a dodge never stops the reel.)
  if (hook.mode === 'hooked') {
    // Pulse the reel: hold until the tension climbs, ease off to let it fall.
    input.reel = hook.tension < (careless ? 0.95 : 0.7);
  }
  const upward = hook.mode !== 'sinking';
  let dodge = null;
  for (const mine of state.mines) {
    const dy = upward ? hook.y - mine.y : mine.y - hook.y;
    if (dy > -10 && dy < (upward ? 200 : 120) && Math.abs(mine.x - hook.x) < 65) {
      dodge = mine;
      break;
    }
  }
  if (dodge) {
    input.pointerX = hook.x + (hook.x <= dodge.x ? -150 : 150);
  } else if (hook.mode === 'sinking') {
    if (careless) {
      let nearest = null;
      for (const mine of state.mines) {
        if (nearest === null || mine.y < nearest.y) nearest = mine;
      }
      if (nearest) input.pointerX = nearest.x;
    } else {
      const target = pickTarget(state);
      if (target) input.pointerX = target.x;
    }
  } else {
    // Hooked with no mine near, or reeling back empty: hold the line's x.
    input.pointerX = hook.x;
  }
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the best score
 * to show, and the aim to draw. Any other name is the title scene.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name !== 'play' && name !== 'deep' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { aim: 0, steer: 0, reel: false, cast: false, pointerX: FIELD.width / 2 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0, aim: 0 };
  }

  const careless = name === 'end';
  const limit = name === 'deep' ? DEEP_LIMIT_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let aim = 0;
  const driver = { cooldownUntil: 0 };
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = autopilot(state, careless, driver);
    aim = input.aim || aim;
    const events = world.step(STEP, input, false);
    if (events & EVENT_HIT) driver.cooldownUntil = state.time + 1.5;
    if (name === 'deep') {
      const hook = state.hook;
      // The shot we want: the golden whale on the line. Nothing else stops the run.
      if (hook.mode === 'hooked' && hook.hooked && hook.hooked.kind === 'whale') {
        return { screen: SCREEN_PLAY, best: state.score, aim };
      }
    }
    if (events & EVENT_OVER) break;
  }
  // A clean frame for the screenshot: no hit flash, no shake, and a staged game
  // over with a positive score is that game's best.
  state.flash = 0;
  state.shake = 0;
  const over = state.over;
  if (over) state.newBest = state.score > 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score, aim };
}
