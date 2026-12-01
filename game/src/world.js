// VOID ANGLER — the world: fish, mines, eels, the hook, waves and scoring.
// Everything advances in fixed steps; all randomness comes from the seeded source,
// so a seed replays the same abyss. Screens never touch this file's state directly.
import {
  DEEP_Y, EEL, FIELD, FISH, HOOK, LIVES, MAX_LINE, MINE, SKIFF, STEP,
  SURFACE_Y, WAVE_BREAK_SECONDS, BANNER_SECONDS, wavePlan,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HOOK = 1;
export const EVENT_CATCH = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_SNAP = 16;
export const EVENT_STEAL = 32;
export const EVENT_ESCAPE = 64;
export const EVENT_WAVE = 128;

const HOOK_IDLE = 'idle';
const HOOK_SINKING = 'sinking';
const HOOK_REELING = 'reeling';
const HOOK_HOOKED = 'hooked';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 1,
    catchesThisWave: 0,
    // 'playing' or 'break' between waves.
    waveState: 'playing',
    waveBreakTimer: 0,
    banner: '',
    bannerTimer: 0,
    flash: 0,
    shake: 0,
    time: 0,
    hook: { mode: HOOK_IDLE, x: SKIFF.rodTipX, y: SKIFF.rodTipY, angle: 0, tension: 0, hooked: null, hookedTime: 0, deep: false },
    fish: [],
    mines: [],
    eels: [],
    particles: [],
    spawnTimer: 0,
    whaleSpawned: false,
    eelTimer: 6,
    over: false,
    overReason: '',
  };

  function plan() {
    return wavePlan(state.wave);
  }

  function spawnFish(kind) {
    const spec = FISH[kind];
    const fromLeft = random.next() < 0.5;
    const y = kind === 'whale'
      ? random.range(360, 470)
      : random.range(SURFACE_Y + 40, FIELD.height - 30);
    const fish = {
      kind,
      x: fromLeft ? -60 : FIELD.width + 60,
      y,
      dir: fromLeft ? 1 : -1,
      speed: spec.speed * plan().speed * random.range(0.85, 1.2),
      radius: spec.radius,
      score: spec.score,
      tension: spec.tension,
      color: spec.color,
      phase: random.range(0, Math.PI * 2),
      wobble: random.range(0.4, 1),
      active: true,
      hooked: false,
    };
    state.fish.push(fish);
    return fish;
  }

  function spawnSchool() {
    const count = 3 + Math.floor(random.next() * 3);
    const fromLeft = random.next() < 0.5;
    const baseY = random.range(SURFACE_Y + 50, FIELD.height - 60);
    for (let i = 0; i < count; i += 1) {
      const fish = spawnFish('school');
      fish.x = fromLeft ? -40 - i * 34 : FIELD.width + 40 + i * 34;
      fish.y = baseY + Math.sin(i * 1.3) * 22;
      fish.speed = FISH.school.speed * plan().speed * random.range(0.9, 1.1);
    }
  }

  function spawnMine() {
    state.mines.push({
      x: random.range(80, FIELD.width - 80),
      y: random.range(SURFACE_Y + 90, FIELD.height - 40),
      vx: random.range(-MINE.speed, MINE.speed),
      vy: random.range(-MINE.speed * 0.5, MINE.speed * 0.5),
      radius: MINE.radius,
      phase: random.range(0, Math.PI * 2),
      active: true,
    });
  }

  function spawnEel() {
    const fromLeft = random.next() < 0.5;
    state.eels.push({
      x: fromLeft ? -80 : FIELD.width + 80,
      y: random.range(SURFACE_Y + 120, FIELD.height - 60),
      dir: fromLeft ? 1 : -1,
      speed: EEL.speed * random.range(0.9, 1.15),
      phase: random.range(0, Math.PI * 2),
      length: EEL.length,
      active: true,
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: random.range(2, 5),
        bubble: false,
      });
    }
  }

  function bubble() {
    state.particles.push({
      x: random.range(20, FIELD.width - 20),
      y: FIELD.height + 6,
      vx: random.range(-8, 8),
      vy: random.range(-46, -24),
      life: random.range(2, 4),
      maxLife: 4,
      color: 'rgba(150, 220, 255, 0.5)',
      size: random.range(1.5, 4),
      bubble: true,
    });
  }

  function setBanner(text) {
    state.banner = text;
    state.bannerTimer = BANNER_SECONDS;
  }

  function mineHit() {
    const hook = state.hook;
    burst(hook.x, hook.y, '#ff5a4d', 26, 260);
    state.flash = 0.35;
    state.shake = 0.4;
    state.lives -= 1;
    state.combo = 1;
    hook.mode = HOOK_IDLE;
    hook.hooked = null;
    hook.tension = 0;
    if (state.lives <= 0) {
      state.over = true;
      state.overReason = 'THE LAST HOOK WAS CUT BY A MINE';
      return EVENT_HIT | EVENT_OVER;
    }
    setBanner('LINE CUT — MINE!');
    return EVENT_HIT;
  }

  function stepFish(dt) {
    const t = state.time;
    for (const fish of state.fish) {
      if (!fish.active || fish.hooked) continue;
      let speed = fish.speed;
      if (fish.kind === 'darter') speed *= 0.6 + 0.9 * Math.max(0, Math.sin(t * 3 + fish.phase));
      fish.x += fish.dir * speed * dt;
      const wobble = fish.kind === 'whale'
        ? Math.sin(t * 0.9 + fish.phase) * 14
        : Math.sin(t * 1.7 + fish.phase) * 8 * fish.wobble;
      fish.y += wobble * dt;
      if (fish.y < SURFACE_Y + 24) fish.y = SURFACE_Y + 24;
      if (fish.y > FIELD.height - 14) fish.y = FIELD.height - 14;
      if ((fish.dir === 1 && fish.x > FIELD.width + 70) || (fish.dir === -1 && fish.x < -70)) {
        fish.active = false;
      }
    }
    state.fish = state.fish.filter((f) => f.active);
  }

  function stepMines(dt) {
    for (const mine of state.mines) {
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      mine.phase += dt * 2;
      if (mine.x < 30 || mine.x > FIELD.width - 30) mine.vx *= -1;
      if (mine.y < SURFACE_Y + 60 || mine.y > FIELD.height - 30) mine.vy *= -1;
    }
  }

  function stepEels(dt) {
    const t = state.time;
    for (const eel of state.eels) {
      eel.x += eel.dir * eel.speed * dt;
      eel.y += Math.sin(t * 4 + eel.phase) * 30 * dt;
      if ((eel.dir === 1 && eel.x > FIELD.width + 90) || (eel.dir === -1 && eel.x < -90)) eel.active = false;
    }
    state.eels = state.eels.filter((e) => e.active);
  }

  function stepParticles(dt) {
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.bubble) p.vy += 320 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (random.next() < dt * 6) bubble();
  }

  function spawnLogic(dt) {
    const p = plan();
    if (state.waveState !== 'playing') return;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = 60 / p.spawnPerMinute;
      const roll = random.next();
      if (roll < p.darterShare) spawnFish('darter');
      else if (roll < p.darterShare + p.ironShare) spawnFish('iron');
      else if (roll < p.darterShare + p.ironShare + 0.22) spawnSchool();
      else spawnFish('guppy');
    }
    if (p.whale && !state.whaleSpawned) {
      state.whaleSpawned = true;
      spawnFish('whale');
    }
    while (state.mines.length < p.mines) spawnMine();
    state.eelTimer -= dt;
    if (state.eelTimer <= 0) {
      state.eelTimer = random.range(9, 15);
      if (state.wave >= 2 && state.eels.length < 2) spawnEel();
    }
  }

  function stepHook(dt, input) {
    const hook = state.hook;
    if (hook.mode === HOOK_IDLE) {
      if (input.cast) {
        hook.mode = HOOK_SINKING;
        hook.angle = input.aim;
        hook.x = SKIFF.rodTipX + Math.sin(hook.angle) * 26;
        hook.y = SKIFF.rodTipY + Math.cos(hook.angle) * 26;
        hook.tension = 0;
        hook.hooked = null;
        return EVENT_NONE;
      }
      return EVENT_NONE;
    }

    if (hook.mode === HOOK_SINKING) {
      // Steer with the keys or by pointing: the hook chases the pointer's x.
      const steerTarget = input.pointerX !== undefined
        ? Math.max(-1, Math.min(1, (input.pointerX - hook.x) / 140))
        : 0;
      const steer = input.steer !== 0 ? input.steer : steerTarget;
      hook.x += steer * HOOK.steerSpeed * dt;
      hook.y += HOOK.sinkSpeed * dt;
      hook.x = Math.max(14, Math.min(FIELD.width - 14, hook.x));
      const line = distance(SKIFF.rodTipX, SKIFF.rodTipY, hook.x, hook.y);
      if (line >= MAX_LINE || hook.y >= FIELD.height - 12) {
        hook.mode = HOOK_REELING;
      }
      return EVENT_NONE;
    }

    if (hook.mode === HOOK_REELING) {
      // The empty hook comes back up, and you can steer it on the way,
      // so a mine drifting into its path is your problem to dodge, not a
      // coin flip: a straight vertical return would be an unfair death.
      const steerTarget = input.pointerX !== undefined
        ? Math.max(-1, Math.min(1, (input.pointerX - hook.x) / 140))
        : 0;
      const steer = input.steer !== 0 ? input.steer : steerTarget;
      hook.x += steer * HOOK.steerSpeed * dt;
      hook.x = Math.max(14, Math.min(FIELD.width - 14, hook.x));
      hook.y -= HOOK.reelSpeed * dt;
      if (hook.y <= SURFACE_Y + 4) {
        hook.mode = HOOK_IDLE;
        hook.hooked = null;
      }
      return EVENT_NONE;
    }

    // HOOK_HOOKED: the fish drags the hook; hold the reel to bring it up.
    // You can still steer sideways while it fights, to dodge a mine.
    const fish = hook.hooked;
    if (!fish || !fish.active) {
      hook.mode = HOOK_IDLE;
      hook.hooked = null;
      return EVENT_NONE;
    }
    hook.hookedTime += dt;
    // The fish struggles sideways and pulls down.
    fish.x += fish.dir * fish.speed * 0.35 * dt;
    fish.x = Math.max(20, Math.min(FIELD.width - 20, fish.x));
    hook.x = fish.x;
    hook.y = fish.y;
    const steerTarget = input.pointerX !== undefined
      ? Math.max(-1, Math.min(1, (input.pointerX - hook.x) / 140))
      : 0;
    const steer = input.steer !== 0 ? input.steer : steerTarget;
    hook.x += steer * 150 * dt;
    hook.x = Math.max(14, Math.min(FIELD.width - 14, hook.x));
    fish.x = hook.x;
    const pull = HOOK.pullBase * (0.4 + fish.tension);
    if (input.reel) {
      hook.tension += HOOK.tensionPerSecond * (0.5 + fish.tension) * dt;
      hook.y -= (HOOK.reelSpeed - pull) * dt;
      fish.y = hook.y;
      if (hook.tension >= HOOK.tensionMax) {
        burst(hook.x, hook.y, '#ffffff', 10, 160);
        fish.hooked = false;
        fish.active = true;
        hook.mode = HOOK_IDLE;
        hook.hooked = null;
        hook.tension = 0;
        setBanner('THE LINE SNAPPED!');
        return EVENT_SNAP;
      }
    } else {
      hook.tension = Math.max(0, hook.tension - HOOK.tensionReliefPerSecond * dt);
      hook.y += pull * 0.55 * dt;
      fish.y = hook.y;
    }
    if (hook.y <= SURFACE_Y + 4) {
      return catchFish(fish);
    }
    if (hook.y >= FIELD.height - 10) {
      hook.y = FIELD.height - 10;
      fish.y = hook.y;
    }
    if (hook.hookedTime > 4) {
      fish.hooked = false;
      hook.mode = HOOK_IDLE;
      hook.hooked = null;
      hook.tension = 0;
      setBanner('IT WRIGGLED FREE!');
      return EVENT_ESCAPE;
    }
    return EVENT_NONE;
  }

  function catchFish(fish) {
    const hook = state.hook;
    const deep = hook.deep;
    const value = fish.score * state.combo * (deep ? 2 : 1);
    state.score += value;
    state.combo = Math.min(state.combo + 1, 9);
    state.catchesThisWave += 1;
    burst(fish.x, SURFACE_Y + 10, fish.color, 18, 220);
    fish.active = false;
    hook.mode = HOOK_IDLE;
    hook.hooked = null;
    hook.tension = 0;
    if (deep) setBanner(`DEEP CATCH ×2 — ${value}`);
    else if (state.combo > 2) setBanner(`COMBO ×${state.combo - 1}`);
    state.fish = state.fish.filter((f) => f.active);
    if (state.catchesThisWave >= plan().quota) {
      state.waveState = 'break';
      state.waveBreakTimer = WAVE_BREAK_SECONDS;
      setBanner(`WAVE ${state.wave} CLEAR!`);
      return EVENT_CATCH | EVENT_WAVE;
    }
    return EVENT_CATCH;
  }

  function stepCollisions() {
    const hook = state.hook;
    if (hook.mode === HOOK_IDLE) return EVENT_NONE;
    // A mine cuts the line whenever the hook is in the water.
    for (const mine of state.mines) {
      if (distance(hook.x, hook.y, mine.x, mine.y) < HOOK.radius + mine.radius - 2) {
        if (hook.hooked) hook.hooked.hooked = false;
        return mineHit();
      }
    }
    // An eel steals the bait: the cast ends, no life lost.
    for (const eel of state.eels) {
      const along = Math.abs(hook.x - eel.x) < eel.length / 2 + 6;
      const near = Math.abs(hook.y - eel.y) < 16;
      if (along && near) {
        if (hook.hooked) hook.hooked.hooked = false;
        hook.mode = HOOK_IDLE;
        hook.hooked = null;
        hook.tension = 0;
        setBanner('THE EEL STOLE YOUR BAIT!');
        return EVENT_STEAL;
      }
    }
    // Hooking a fish: only while the hook is sinking.
    if (hook.mode === HOOK_SINKING) {
      for (const fish of state.fish) {
        if (!fish.active || fish.hooked) continue;
        if (distance(hook.x, hook.y, fish.x, fish.y) < HOOK.radius + fish.radius) {
          fish.hooked = true;
          hook.hooked = fish;
          hook.hookedTime = 0;
          hook.deep = fish.y > DEEP_Y;
          hook.mode = HOOK_HOOKED;
          return EVENT_HOOK;
        }
      }
    }
    return EVENT_NONE;
  }

  function stepWave(dt) {
    if (state.waveState !== 'break') return EVENT_NONE;
    state.waveBreakTimer -= dt;
    if (state.waveBreakTimer <= 0) {
      state.wave += 1;
      state.catchesThisWave = 0;
      state.whaleSpawned = false;
      state.waveState = 'playing';
      state.spawnTimer = 0.5;
      setBanner(`WAVE ${state.wave}`);
      return EVENT_WAVE;
    }
    return EVENT_NONE;
  }

  return {
    state,
    reset() {
      state.score = 0;
      state.lives = LIVES;
      state.wave = 1;
      state.combo = 1;
      state.catchesThisWave = 0;
      state.waveState = 'playing';
      state.waveBreakTimer = 0;
      state.banner = '';
      state.bannerTimer = 0;
      state.flash = 0;
      state.shake = 0;
      state.time = 0;
      state.hook = { mode: HOOK_IDLE, x: SKIFF.rodTipX, y: SKIFF.rodTipY, angle: 0, tension: 0, hooked: null, hookedTime: 0, deep: false };
      state.fish = [];
      state.mines = [];
      state.eels = [];
      state.particles = [];
      state.spawnTimer = 0.4;
      state.whaleSpawned = false;
      state.eelTimer = 6;
      state.over = false;
      state.overReason = '';
      // Open water: a few fish already swimming so the first frame is alive.
      spawnFish('guppy');
      spawnFish('guppy');
      spawnSchool();
      spawnMine();
      spawnMine();
    },
    // One fixed step. `input` is { aim, steer, reel, cast, pointerX }.
    // `attract` runs the demo behind the title screen: fish swim, nothing scores.
    step(dt, input, attract = false) {
      let events = EVENT_NONE;
      state.time += dt;
      if (state.bannerTimer > 0) state.bannerTimer -= dt;
      if (state.flash > 0) state.flash -= dt;
      if (state.shake > 0) state.shake -= dt;
      stepFish(dt);
      stepMines(dt);
      stepEels(dt);
      stepParticles(dt);
      if (!attract && !state.over) {
        spawnLogic(dt);
        events |= stepWave(dt);
        events |= stepHook(dt, input);
        events |= stepCollisions();
      } else if (attract) {
        // Keep the title water full without scoring or hazards in play.
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = 60 / 30;
          const roll = random.next();
          if (roll < 0.2) spawnSchool();
          else spawnFish(random.pick(['guppy', 'guppy', 'darter', 'iron']));
        }
      }
      return events;
    },
  };
}

export { STEP };
