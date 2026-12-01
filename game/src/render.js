// VOID ANGLER — everything the eye sees: water, skiff, fish, hook, HUD and screens.
// All art is drawn with canvas paths (no image files): bold shapes, high contrast,
// so the game reads at a glance even shrunk to a contact sheet.
import { DEEP_Y, FIELD, HOOK, SKIFF, SURFACE_Y, wavePlan } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const BODY_FONT = 'bold 15px "Helvetica Neue", Arial, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function drawSky(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
    sky.addColorStop(0, '#0a0d26');
    sky.addColorStop(1, '#141a3d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, SURFACE_Y);
    // Stars.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 26; i += 1) {
      const x = (i * 167.3) % FIELD.width;
      const y = (i * 47.7) % (SURFACE_Y - 14) + 6;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.3 + i));
      ctx.globalAlpha = twinkle * 0.8;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // A low moon over the skiff.
    const moon = ctx.createRadialGradient(830, 26, 4, 830, 26, 30);
    moon.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
    moon.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(795, 0, 70, 60);
  }

  function drawWater(state) {
    const water = ctx.createLinearGradient(0, SURFACE_Y, 0, FIELD.height);
    water.addColorStop(0, '#0d2b52');
    water.addColorStop(0.45, '#082040');
    water.addColorStop(1, '#03081c');
    ctx.fillStyle = water;
    ctx.fillRect(0, SURFACE_Y, FIELD.width, FIELD.height - SURFACE_Y);
    // God rays from the surface.
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#9fd8ff';
    for (let i = 0; i < 4; i += 1) {
      const x = 120 + i * 220 + Math.sin(state.time * 0.4 + i * 2) * 18;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 70, SURFACE_Y);
      ctx.lineTo(x + 190, FIELD.height);
      ctx.lineTo(x + 40, FIELD.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // The deep line: catches below it pay double.
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(255, 215, 94, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, DEEP_Y);
    ctx.lineTo(FIELD.width, DEEP_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 215, 94, 0.75)';
    ctx.font = 'bold 12px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DEEP WATER ×2', 12, DEEP_Y - 8);
    ctx.restore();
    // The surface shimmer.
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = SURFACE_Y + Math.sin(x * 0.05 + state.time * 2.2) * 2.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawSkiff(state, screen, aim) {
    const bob = Math.sin(state.time * 1.4) * 2;
    const y = SURFACE_Y + bob;
    // Hull: warm wood, lit from the moon so it reads against the dark water.
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.moveTo(392, y);
    ctx.lineTo(568, y);
    ctx.lineTo(544, y + 22);
    ctx.lineTo(416, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b98a56';
    ctx.fillRect(396, y, 168, 5);
    // A lantern on the stern.
    const lantern = ctx.createRadialGradient(410, y - 8, 2, 410, y - 8, 26);
    lantern.addColorStop(0, 'rgba(255, 205, 110, 0.85)');
    lantern.addColorStop(1, 'rgba(255, 205, 110, 0)');
    ctx.fillStyle = lantern;
    ctx.fillRect(384, y - 34, 52, 52);
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath();
    ctx.arc(410, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();
    // The angler: a hooded figure with a rod.
    ctx.fillStyle = '#1c2438';
    ctx.beginPath();
    ctx.arc(480, y - 26, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#42548a';
    ctx.beginPath();
    ctx.moveTo(466, y - 2);
    ctx.lineTo(494, y - 2);
    ctx.lineTo(488, y - 18);
    ctx.lineTo(472, y - 18);
    ctx.closePath();
    ctx.fill();
    // The rod, pointing along the aim.
    const rodTipX = SKIFF.rodTipX;
    const rodTipY = SKIFF.rodTipY + bob * 0.4;
    const rodBaseX = 480;
    const rodBaseY = y - 16;
    ctx.strokeStyle = '#c9a06a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rodBaseX, rodBaseY);
    ctx.lineTo(rodTipX, rodTipY);
    ctx.stroke();
    // Aim preview while the hook is idle.
    if (screen === SCREEN_PLAY && state.hook.mode === 'idle') {
      ctx.save();
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      ctx.lineTo(rodTipX + Math.sin(aim) * 130, rodTipY + Math.cos(aim) * 130);
      ctx.stroke();
      ctx.setLineDash([]);
      const px = rodTipX + Math.sin(aim) * 130;
      const py = rodTipY + Math.cos(aim) * 130;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(px, py, 3 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFish(fish, time) {
    const { x, y, radius: r, color, dir } = fish;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    if (fish.kind === 'whale') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.5, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, 0);
      ctx.lineTo(-r * 2.1, -r * 0.55);
      ctx.lineTo(-r * 2.1, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(3, 8, 28, 0.5)';
      ctx.beginPath();
      ctx.ellipse(r * 0.3, r * 0.35, r * 0.9, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0d26';
      ctx.beginPath();
      ctx.arc(r * 0.95, -r * 0.18, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else if (fish.kind === 'iron') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.5);
      ctx.lineTo(r * 0.6, -r * 0.75);
      ctx.lineTo(r, 0);
      ctx.lineTo(r * 0.6, r * 0.75);
      ctx.lineTo(-r, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(10, 10, 20, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.6);
      ctx.lineTo(-r * 0.2, r * 0.6);
      ctx.moveTo(r * 0.35, -r * 0.6);
      ctx.lineTo(r * 0.35, r * 0.6);
      ctx.stroke();
      ctx.fillStyle = '#0a0d26';
      ctx.beginPath();
      ctx.arc(r * 0.55, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Guppy, darter, school: one bright body, one tail, one eye.
      const slim = fish.kind === 'darter' ? 0.55 : 0.72;
      const tail = Math.sin(time * 10 + fish.phase) * r * 0.25;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * slim, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, 0);
      ctx.lineTo(-r * 1.6, -r * 0.6 + tail);
      ctx.lineTo(-r * 1.6, r * 0.6 + tail);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0d26';
      ctx.beginPath();
      ctx.arc(r * 0.5, -r * 0.15, Math.max(1.6, r * 0.12), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMine(mine) {
    const pulse = 0.6 + 0.4 * Math.sin(mine.phase);
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.shadowColor = '#ff3b30';
    ctx.shadowBlur = 10 + pulse * 8;
    ctx.fillStyle = '#1a1d24';
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3a3f4a';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + mine.phase * 0.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.18) * mine.radius * 0.8, Math.sin(a - 0.18) * mine.radius * 0.8);
      ctx.lineTo(Math.cos(a) * (mine.radius + 9), Math.sin(a) * (mine.radius + 9));
      ctx.lineTo(Math.cos(a + 0.18) * mine.radius * 0.8, Math.sin(a + 0.18) * mine.radius * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = `rgba(255, 59, 48, ${0.55 + pulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEel(eel, time) {
    ctx.save();
    ctx.shadowColor = '#c65df0';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#b45ae0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      const x = eel.x - eel.dir * t * eel.length;
      const y = eel.y + Math.sin(time * 6 - t * 4 + eel.phase) * 8;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0d26';
    ctx.beginPath();
    ctx.arc(eel.x + eel.dir * 3, eel.y - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHookAndLine(state) {
    const hook = state.hook;
    if (hook.mode === 'idle') return;
    const tipX = SKIFF.rodTipX;
    const tipY = SKIFF.rodTipY;
    // The line sags while sinking, pulls taut while a fish is on.
    const sag = hook.mode === 'hooked' ? 0 : 26;
    const midX = (tipX + hook.x) / 2;
    const midY = (tipY + hook.y) / 2 + sag;
    ctx.strokeStyle = 'rgba(230, 235, 245, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, hook.x, hook.y);
    ctx.stroke();
    // The hook itself: a little anchor.
    ctx.save();
    ctx.translate(hook.x, hook.y);
    ctx.strokeStyle = hook.mode === 'hooked' ? '#ffd75e' : '#e8ecf5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -HOOK.radius);
    ctx.lineTo(0, HOOK.radius * 0.7);
    ctx.moveTo(-HOOK.radius * 0.8, -HOOK.radius * 0.2);
    ctx.lineTo(HOOK.radius * 0.8, -HOOK.radius * 0.2);
    ctx.moveTo(-HOOK.radius * 0.8, HOOK.radius * 0.7);
    ctx.quadraticCurveTo(-HOOK.radius * 0.8, HOOK.radius * 1.2, 0, HOOK.radius * 0.7);
    ctx.moveTo(HOOK.radius * 0.8, HOOK.radius * 0.7);
    ctx.quadraticCurveTo(HOOK.radius * 0.8, HOOK.radius * 1.2, 0, HOOK.radius * 0.7);
    ctx.stroke();
    ctx.restore();
    // Tension bar while a fish fights the line.
    if (hook.mode === 'hooked') {
      const w = 56;
      const x = hook.x - w / 2;
      const y = hook.y - 34;
      ctx.fillStyle = 'rgba(5, 8, 20, 0.75)';
      ctx.fillRect(x - 2, y - 2, w + 4, 10);
      const t = hook.tension;
      ctx.fillStyle = t < 0.5 ? '#46e0a0' : t < 0.8 ? '#ffd94d' : '#ff5a4d';
      ctx.fillRect(x, y, w * t, 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TENSION', hook.x, y - 5);
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHookIcon(x, y, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = lit ? '#ffd75e' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 5);
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.moveTo(-6, 5);
    ctx.quadraticCurveTo(-6, 9, 0, 5);
    ctx.moveTo(6, 5);
    ctx.quadraticCurveTo(6, 9, 0, 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, best) {
    const p = wavePlan(state.wave);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, 16, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = BODY_FONT;
    ctx.fillText(`CAUGHT ${state.catchesThisWave}/${p.quota}`, 16, 52);
    // Score, dead centre at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = 'bold 11px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('SCORE', FIELD.width / 2, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `30px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 44);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = BODY_FONT;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 62);
    if (state.combo > 1) {
      ctx.fillStyle = '#ffd75e';
      ctx.font = `18px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`COMBO ×${state.combo}`, 16, 74);
    }
    // Lives: hooks in the top-right corner, lit left to right.
    for (let i = 0; i < 3; i += 1) {
      drawHookIcon(FIELD.width - 80 + i * 26, 26, i < state.lives);
    }
    // First-wave hint, gone after a few seconds.
    if (state.wave === 1 && state.time < 7 && state.score === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.font = BODY_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('AIM WITH THE MOUSE · CLICK TO CAST · HOLD TO REEL', FIELD.width / 2, FIELD.height - 18);
    }
    // The banner: wave calls and catch news, big and centred.
    if (state.bannerTimer > 0 && state.banner !== '') {
      const alpha = Math.min(1, state.bannerTimer / 0.6);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffd75e';
      ctx.font = `30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, FIELD.width / 2, 190);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 7, 20, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd75e';
    ctx.font = `58px ${FONT}`;
    ctx.shadowColor = '#ffd75e';
    ctx.shadowBlur = 24;
    ctx.fillText('VOID ANGLER', FIELD.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('Fish the abyss. Mind the mines.', FIELD.width / 2, 204);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = BODY_FONT;
    ctx.fillText('MOUSE — AIM · CLICK — CAST · HOLD — REEL IN', FIELD.width / 2, 268);
    ctx.fillText('GOLD FISH GOOD · MINES CUT YOUR LINE · DEEP CATCH ×2', FIELD.width / 2, 294);
    ctx.fillText('THE GOLDEN WHALE IS WORTH 500 — IF YOUR LINE HOLDS', FIELD.width / 2, 320);
    if (best > 0) {
      ctx.fillStyle = '#ffd75e';
      ctx.font = `20px ${FONT}`;
      ctx.fillText(`BEST ${best}`, FIELD.width / 2, 366);
    }
    if ((Math.round(state.time * 60) % 60) < 39) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `22px ${FONT}`;
      ctx.fillText('CLICK OR PRESS SPACE TO START', FIELD.width / 2, 420);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 7, 20, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `40px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 250);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = BODY_FONT;
    ctx.fillText('P — RESUME · M — MUTE', FIELD.width / 2, 288);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4, 7, 20, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = `46px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 168);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = BODY_FONT;
    ctx.fillText(state.overReason, FIELD.width / 2, 200);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 248);
    ctx.fillStyle = '#ffd75e';
    ctx.font = `52px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 306);
    ctx.fillStyle = '#ffffff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`BEST ${best}`, FIELD.width / 2, 344);
    if (state.newBest) {
      ctx.fillStyle = '#46e0a0';
      ctx.font = `20px ${FONT}`;
      ctx.fillText('★ NEW BEST! ★', FIELD.width / 2, 378);
    }
    if ((Math.round(state.time * 60) % 60) < 39) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `22px ${FONT}`;
      ctx.fillText('SPACE — CAST AGAIN', FIELD.width / 2, 432);
    }
  }

  return {
    draw(state, screen, best, aim) {
      fit();
      ctx.save();
      if (state.shake > 0) {
        const mag = state.shake * 14;
        ctx.translate((Math.sin(state.time * 91) * mag), (Math.cos(state.time * 113) * mag));
      }
      drawSky(state);
      drawWater(state);
      for (const fish of state.fish) {
        if (fish.active) drawFish(fish, state.time);
      }
      for (const mine of state.mines) drawMine(mine);
      for (const eel of state.eels) {
        if (eel.active) drawEel(eel, state.time);
      }
      drawParticles(state);
      drawSkiff(state, screen, aim);
      drawHookAndLine(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(state, best);
      // A mine hit flashes the whole frame red.
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255, 40, 30, ${Math.min(0.4, state.flash * 1.1)})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      ctx.restore();
    },
  };
}
