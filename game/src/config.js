// VOID ANGLER — every number the game runs on, in one place.
// The field is a fixed logical 960x540; the canvas scales it to the window.
export const FIELD = { width: 960, height: 540 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'void-angler-best';

// The water starts below the sky band; the skiff floats on this line.
export const SURFACE_Y = 76;
// Below this line a catch pays double: the deep water.
export const DEEP_Y = 400;
// The line can reach this far down from the rod tip.
export const MAX_LINE = 430;

// The skiff sits in the middle of the surface; the rod tip is where casts start.
export const SKIFF = { x: 480, rodTipX: 480, rodTipY: 64 };

// Aim is an angle from straight down, in radians, clamped to this range.
export const AIM_MIN = -1.15;
export const AIM_MAX = 1.15;
export const AIM_KEY_SPEED = 2.4;

// Hook flight: how fast it sinks, how fast it can be steered, how fast it reels.
export const HOOK = {
  sinkSpeed: 300,
  steerSpeed: 340,
  reelSpeed: 420,
  radius: 7,
  // While a fish is hooked, holding the reel builds this much tension a second.
  tensionPerSecond: 0.55,
  // Releasing the reel lets the tension fall this fast.
  tensionReliefPerSecond: 0.9,
  // Tension at this value snaps the line and the fish gets away.
  tensionMax: 1,
  // A hooked fish pulls the hook down this hard, by size (0..1).
  pullBase: 60,
};

// What each kind of fish is worth, how it moves, and how hard it fights.
export const FISH = {
  guppy: { score: 10, radius: 13, speed: 55, tension: 0.15, color: '#46e0d4' },
  darter: { score: 25, radius: 11, speed: 150, tension: 0.3, color: '#ffd94d' },
  school: { score: 5, radius: 9, speed: 80, tension: 0.1, color: '#c9d6ff' },
  iron: { score: 50, radius: 18, speed: 38, tension: 0.55, color: '#ff9a3d' },
  whale: { score: 500, radius: 46, speed: 26, tension: 0.9, color: '#ffd75e' },
};

// A mine costs a life. An eel steals the bait but costs no life.
export const MINE = { radius: 16, speed: 14 };
export const EEL = { radius: 10, speed: 190, length: 64 };

// Waves: how the abyss escalates. Wave n spawns these fish per minute and these mines.
export function wavePlan(wave) {
  return {
    // Fish spawned per minute once the wave is running.
    spawnPerMinute: 26 + wave * 6,
    // Mines drifting at once (cap 7).
    mines: Math.min(1 + wave, 7),
    // Share of darters among spawns, and of ironfish.
    darterShare: Math.min(0.12 + wave * 0.02, 0.3),
    ironShare: Math.min(0.06 + wave * 0.015, 0.2),
    // Whole-field speed multiplier for fish.
    speed: 1 + (wave - 1) * 0.08,
    // Catches that end the wave and bring the next one.
    quota: 6 + wave * 2,
    // The golden whale crosses on wave 3 and every wave after it.
    whale: wave >= 3,
  };
}

// Seconds between waves, and how long the wave banner shows.
export const WAVE_BREAK_SECONDS = 4;
export const BANNER_SECONDS = 2.2;
