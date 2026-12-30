/**
 * Procedural Web Audio Tactile Mechanical Soundscape (~2 KB, ZERO external audio files)
 *
 * Synthesizes subtle, dry, precision instrument micro-sounds inspired by a
 * Mitutoyo micrometer, Leica mechanical shutter, and CNC encoder detent.
 *
 * - Strictly OFF by default (only persisted to localStorage when user enables it).
 * - Lazily creates a single AudioContext on user gesture / first play when enabled.
 * - Gracefully no-ops when Web Audio API is unavailable or blocked.
 */

const SOUND_STORAGE_KEY = 'tmc-v8-mech-sound';

let enabled = false;
let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

// Restore only if user previously opted in explicitly
try {
  enabled = window.localStorage.getItem(SOUND_STORAGE_KEY) === '1';
} catch {
  enabled = false;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = Boolean(on);
  try {
    if (enabled) window.localStorage.setItem(SOUND_STORAGE_KEY, '1');
    else window.localStorage.removeItem(SOUND_STORAGE_KEY);
  } catch {
    // Ignore private-mode storage restrictions
  }
  if (enabled) {
    ensureContext();
    playDetent();
  }
}

export function toggleSound(): boolean {
  setSoundEnabled(!enabled);
  return enabled;
}

function ensureContext(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!audioCtx) {
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.22);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

/** Delicate micrometer click — nav hover/switch, vernier notch, command palette step. */
export function playTick(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2450, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.016);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.042, t + 0.0018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.024);
  } catch {
    // Graceful no-op
  }
}

/** Crisp machined-steel detent snap — TPMS switches, BOM rows, tabs, mode selectors. */
export function playDetent(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;

    // Metallic body resonance
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.032);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.075, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);

    // High-passed micro-transient snap
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3600, t);
    hp.Q.setValueAtTime(2.4, t);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.048, t);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);
    src.connect(hp);
    hp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.018);
  } catch {
    // Graceful no-op
  }
}

/** Damped relay + Leica shutter sweep — blueprint exposure theme toggle, drawer open. */
export function playShutter(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;

    // First curtain click
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(680, t + 0.075);
    bp.Q.setValueAtTime(1.5, t);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.068, t + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.095);

    // Subtle damped mechanical thump
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.065);
    oGain.gain.setValueAtTime(0.055, t);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.075);
  } catch {
    // Graceful no-op
  }
}

/** Dry mechanical split-flap clack — hero drum roll character lock. */
export function playClack(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, t);
    bp.Q.setValueAtTime(1.8, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.065, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.028);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(185, t + 0.026);
    og.gain.setValueAtTime(0.045, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.034);
  } catch {
    // Graceful no-op
  }
}

/** Pneumatic actuator puff + solenoid click — 3D sorting cell workpiece drop/feed. */
export function playFeed(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;

    // Brief pneumatic air puff
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2600, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.042, t + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.072);

    // Solenoid latch click 14ms later
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1120, t + 0.012);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.044);
    og.gain.setValueAtTime(0.0001, t + 0.012);
    og.gain.linearRampToValueAtTime(0.055, t + 0.015);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t + 0.012);
    osc.stop(t + 0.052);
  } catch {
    // Graceful no-op
  }
}

/**
 * Pressurized air-blade whoosh + machined steel detent snap (~170 ms) —
 * P3R/P5R-inspired diagonal drawer slashes, theme prism wipes, CAD/TPMS scans.
 * Strictly silent unless user enabled mechanical sound.
 */
export function playSlash(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;

    // 1. Pressurized air-blade bandpass noise sweep (0 → 168 ms)
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, t);
    bp.frequency.exponentialRampToValueAtTime(4200, t + 0.052);
    bp.frequency.exponentialRampToValueAtTime(640, t + 0.165);
    bp.Q.setValueAtTime(2.5, t);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.068, t + 0.018);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.168);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.175);

    // 2. Machined steel detent arrest snap at blade peak (~46 ms)
    const snapT = t + 0.046;
    const oscHi = ctx.createOscillator();
    const gHi = ctx.createGain();
    oscHi.type = 'triangle';
    oscHi.frequency.setValueAtTime(2150, snapT);
    oscHi.frequency.exponentialRampToValueAtTime(540, snapT + 0.036);
    gHi.gain.setValueAtTime(0.0001, snapT);
    gHi.gain.linearRampToValueAtTime(0.052, snapT + 0.0022);
    gHi.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.04);
    oscHi.connect(gHi);
    gHi.connect(ctx.destination);
    oscHi.start(snapT);
    oscHi.stop(snapT + 0.044);

    // 3. Damped mechanical latch impulse
    const oscLo = ctx.createOscillator();
    const gLo = ctx.createGain();
    oscLo.type = 'sine';
    oscLo.frequency.setValueAtTime(300, snapT);
    oscLo.frequency.exponentialRampToValueAtTime(102, snapT + 0.056);
    gLo.gain.setValueAtTime(0.0001, snapT);
    gLo.gain.linearRampToValueAtTime(0.042, snapT + 0.003);
    gLo.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.06);
    oscLo.connect(gLo);
    gLo.connect(ctx.destination);
    oscLo.start(snapT);
    oscLo.stop(snapT + 0.064);
  } catch {
    // Graceful no-op
  }
}
