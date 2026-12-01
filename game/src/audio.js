// All sound is synthesized with the Web Audio API: no audio files ship with the game.
// The context is made on the first user gesture, so a silent screenshot run never needs one.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  // One short oscillator blip: frequency slides from `from` to `to` over `seconds`.
  function blip(from, to, seconds, type, gainValue, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    // The hook splashes in.
    cast() {
      blip(620, 180, 0.18, 'sine', 0.16);
    },
    // A fish takes the hook.
    hook() {
      blip(300, 520, 0.1, 'square', 0.1);
    },
    // A catch lands: a little rising arpeggio.
    catch(combo) {
      const base = 520 + Math.min(combo, 8) * 40;
      blip(base, base * 1.5, 0.12, 'triangle', 0.16);
      blip(base * 1.5, base * 2, 0.14, 'triangle', 0.14, 0.09);
    },
    // A mine cuts the line.
    mine() {
      blip(160, 40, 0.35, 'sawtooth', 0.22);
    },
    // The line snaps under tension.
    snap() {
      blip(900, 120, 0.12, 'square', 0.12);
    },
    // An eel steals the bait.
    steal() {
      blip(700, 900, 0.16, 'sine', 0.1);
    },
    // A new wave rolls in.
    wave() {
      blip(440, 660, 0.16, 'triangle', 0.12);
      blip(660, 880, 0.16, 'triangle', 0.1, 0.12);
    },
    // The last hook is gone.
    over() {
      blip(392, 370, 0.25, 'triangle', 0.14);
      blip(370, 311, 0.25, 'triangle', 0.14, 0.22);
      blip(311, 233, 0.5, 'triangle', 0.14, 0.44);
    },
  };
}
