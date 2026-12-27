/**
 * Signature Motion Piece #1: Key-Drop Mechanical Activation Intro ("KEY-DROP IGNITION")
 *
 * 4-phase GB/T technical-drawing activation sequence (~2.65 s total):
 * - Phase 1 (0.00–0.48 s): A chamfered signal-orange Activation Block (`ACT // 01`) drops
 *   under gravity down a vertical machined guideway chute onto a spring-supported rack
 *   plunger head, triggering a concentric CAD impact ring (`⊕ ENGAGED`) and flipping status
 *   from `STANDBY` to `ACTIVATED`.
 * - Phase 2 (0.42–1.24 s): Seated block + vertical toothed rack plunge smoothly down
 *   (`s: 0 → 42.0 mm`), compressing a 6.5-coil helical spring while driving a true GB/T 1357
 *   involute pinion (`z₁ = 14`) with exact zero-slip pitch-line kinematics (`Δθ₁ = -Δs / r₁`)
 *   and meshing flywheel gear (`z₂ = 24`) with a pulsing FEA Hertzian contact-stress flare (`σH`),
 *   before a side detent latch snaps shut (`LOCKED`).
 * - Phase 3 (1.22–2.02 s): Flywheel torque revolution (`DRIVE`) with live RPM ramp, angular
 *   sweep arc around the flywheel hub, and output cam lobe striking the right-hand spring-loaded
 *   release pawl (`RELEASE`).
 * - Phase 4 (2.00–2.65 s): Mechanical axial split + left/right drafting-sheet shutters parting
 *   along a `--signal` cutting seam; fires `opts.onRevealStart?.()` once at `exitRaw >= 0.18`
 *   (~2.12 s) and removes overlay with 0 ms timeout on natural completion.
 *
 * - Plays automatically on every page load / refresh; skippable anytime via button or ESC
 * - Bypassed under `prefers-reduced-motion: reduce` (unless `{ ignoreReducedMotion: true }`)
 * - Styled exclusively via CSS custom properties (--paper, --ink, --ink-2, --rule,
 *   --signal, --signal-text, --signal-ink, --fea-1..5).
 */

import {
  buildKeyedBorePath,
  buildSpurGear,
  meshingPhaseDeg,
  servoEase,
} from './involute';

export const GEAR_INTRO_STORAGE_KEY = 'tmc-v7-gear-intro-seen';

export interface GearIntroOptions {
  /** Retained for API compatibility (intro now plays on every visit and on-demand replay). */
  force?: boolean;
  /** Override localStorage key if needed. */
  storageKey?: string;
  /** Optional debug/preview hook: freeze at a normalized progress [0..1] (disables auto-close). */
  freezeAt?: number;
  /** Ignore prefers-reduced-motion (only for explicit preview/testing). */
  ignoreReducedMotion?: boolean;
  /**
   * Fires once the instant Phase 4 shutters start parting (~2.12 s), on early Skip/ESC,
   * or immediately under prefers-reduced-motion — enabling zero-gap hero handoff.
   */
  onRevealStart?: () => void;
}

const STYLE_ID = 'fx-gear-intro-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Exact mechanical parameters: m = 4 mm, alpha = 20°, z1 = 14 (pinion), z2 = 24 (flywheel)
const MODULE_MM = 4;
const SCALE = 2.6; // SVG drawing units per mm
const M_SVG = MODULE_MM * SCALE; // 10.4
const Z1 = 14;
const Z2 = 24;
const PRESSURE_DEG = 20;
const ALPHA_RAD = (PRESSURE_DEG * Math.PI) / 180;
const RATIO = Z2 / Z1; // 1.7143
const PITCH_LINEAR = Math.PI * M_SVG; // 32.673 SVG units per rack tooth
const STROKE_MM = 42.0;
const STROKE_SVG = STROKE_MM * SCALE; // 109.2 SVG units

// 4-phase choreography budget: 2650 ms
const TOTAL_MS = 2650;
const DROP_END_MS = 380;
const STROKE_START_MS = 420;
const STROKE_END_MS = 1240;
const REV_START_MS = 1220;
const REV_END_MS = 2020;
const EXIT_START_MS = 2000;
const FLYWHEEL_EXTRA_DEG = 260; // Phase 3 power sweep on flywheel z2

export function hasSeenGearIntro(storageKey = GEAR_INTRO_STORAGE_KEY): boolean {
  try {
    return window.localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function resetGearIntro(storageKey = GEAR_INTRO_STORAGE_KEY): void {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage restriction
  }
}

function markSeen(storageKey: string): void {
  try {
    window.localStorage.setItem(storageKey, '1');
  } catch {
    // Ignore storage restriction
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.fx-intro {
  position: fixed;
  inset: 0;
  z-index: 9990;
  display: grid;
  grid-template-rows: auto 1fr auto;
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  user-select: none;
  opacity: 1;
  transition: opacity 120ms cubic-bezier(.2,.7,0,1);
}

.fx-intro-shutter {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 50%;
  background-color: var(--paper, #EEEBE4);
  background-image:
    linear-gradient(to right, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to right, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px);
  background-size: 20px 20px, 20px 20px, 100px 100px, 100px 100px;
  pointer-events: none;
  will-change: transform;
}

.fx-intro-shutter--l {
  left: 0;
  border-right: 1px solid transparent;
}

.fx-intro-shutter--r {
  right: 0;
  border-left: 1px solid transparent;
}

.fx-intro-seam {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  margin-left: -1px;
  background: var(--signal, #FF4F00);
  pointer-events: none;
  opacity: 0;
  transform: scaleY(0);
  transform-origin: center center;
  z-index: 3;
}

.fx-intro-frame {
  position: absolute;
  inset: clamp(10px, 1.8vw, 22px);
  border: 1px solid var(--ink, #14161A);
  pointer-events: none;
  opacity: 0.72;
  z-index: 1;
}

.fx-intro-frame::after {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px solid var(--rule, rgba(20,22,26,0.12));
}

.fx-intro-top {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: clamp(18px, 2.6vw, 34px) clamp(20px, 3.2vw, 40px);
  font-size: clamp(10px, 0.95vw, 12px);
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--ink-2, #5B5F66);
}

.fx-intro-bot {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: clamp(18px, 2.6vw, 34px) clamp(20px, 3.2vw, 40px);
  font-size: clamp(10px, 0.95vw, 12px);
  letter-spacing: 0.06em;
  color: var(--ink-2, #5B5F66);
}

.fx-intro-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  min-width: 0;
}

.fx-intro-meta strong {
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-intro-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 7px;
  border: 1px solid var(--signal, #FF4F00);
  color: var(--signal-text, #A83200);
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.fx-intro-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 82px;
  padding: 2px 8px;
  border: 1px solid var(--ink-2, #5B5F66);
  color: var(--ink, #14161A);
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
  transition: background-color 120ms, color 120ms, border-color 120ms;
}

.fx-intro-status.is-hot {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

.fx-intro-skip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
  padding: 7px 13px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 12px;
  letter-spacing: 0.08em;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms cubic-bezier(.2,.7,0,1),
              color 120ms cubic-bezier(.2,.7,0,1),
              border-color 120ms cubic-bezier(.2,.7,0,1);
}

.fx-intro-skip:hover,
.fx-intro-skip:focus-visible {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  outline: none;
}

.fx-intro-skip kbd {
  font: inherit;
  font-size: 10px;
  padding: 1px 4px;
  border: 1px solid currentColor;
  opacity: 0.8;
}

.fx-intro-stage {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 clamp(10px, 2.5vw, 40px);
  min-height: 0;
}

.fx-intro-svg {
  width: min(96vw, 1080px);
  max-height: 72vh;
  height: auto;
  overflow: visible;
  display: block;
}

.fx-intro-svg .ki-tooth {
  fill: var(--paper, #EEEBE4);
  fill-opacity: 0.72;
  stroke: var(--ink, #14161A);
  stroke-width: 1.85;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.fx-intro-svg .ki-solid {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.55;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.fx-intro-svg .ki-detail {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fx-intro-svg .ki-thin {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.9;
  stroke-linecap: round;
}

.fx-intro-svg .ki-hatch {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.8;
  opacity: 0.65;
}

.fx-intro-svg .ki-centerline {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.85;
  stroke-dasharray: 14 4 2.5 4;
  opacity: 0.82;
}

.fx-intro-svg .ki-pitch {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.1;
  stroke-dasharray: 10 4 2 4;
  opacity: 0.88;
}

.fx-intro-svg .ki-base {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.7;
  stroke-dasharray: 3 4;
  opacity: 0.5;
}

.fx-intro-svg .ki-loa {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.1;
  stroke-dasharray: 5 3;
}

.fx-intro-svg .ki-spring {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fx-intro-svg .ki-act-body {
  fill: var(--signal, #FF4F00);
  stroke: var(--ink, #14161A);
  stroke-width: 1.75;
  stroke-linejoin: round;
}

.fx-intro-svg .ki-act-ink {
  fill: var(--signal-ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.fx-intro-svg .ki-dim-line {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 0.95;
}

.fx-intro-svg .ki-dim-ext {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.75;
}

.fx-intro-svg .ki-dim-arrow {
  fill: var(--ink, #14161A);
}

.fx-intro-svg .ki-label {
  fill: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.fx-intro-svg .ki-label-accent {
  fill: var(--signal-text, #A83200);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.fx-intro-telemetry {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  align-items: center;
}

.fx-intro-telemetry .fx-val {
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-intro-telemetry .fx-sig {
  color: var(--signal-text, #A83200);
  font-weight: 700;
}

.fx-intro-bar {
  width: clamp(80px, 16vw, 180px);
  height: 4px;
  flex: none;
  background: var(--rule, rgba(20,22,26,0.12));
  overflow: hidden;
}

.fx-intro-bar > i {
  display: block;
  height: 100%;
  width: 0%;
  background: linear-gradient(
    90deg,
    var(--fea-1, #2B59C3) 0%,
    var(--fea-2, #22B5BF) 25%,
    var(--fea-3, #6CC24A) 50%,
    var(--fea-4, #F2C230) 75%,
    var(--fea-5, #E5432A) 100%
  );
}

@media (max-width: 680px) {
  .fx-intro-top,
  .fx-intro-bot {
    padding: 16px 18px;
    font-size: 9.5px;
  }
  .fx-intro-hide-sm {
    display: none;
  }
  .fx-intro-skip {
    padding: 5px 9px;
    font-size: 11px;
  }
  .fx-intro-skip kbd {
    display: none;
  }
}
`;
  document.head.appendChild(style);
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createArrowPolygon(x: number, y: number, dirX: number, dirY: number, len = 7.5, halfW = 2.4): SVGPolygonElement {
  const bx = x - dirX * len;
  const by = y - dirY * len;
  const px = -dirY * halfW;
  const py = dirX * halfW;
  const pts = `${x.toFixed(2)},${y.toFixed(2)} ${(bx + px).toFixed(2)},${(by + py).toFixed(2)} ${(bx - px).toFixed(2)},${(by - py).toFixed(2)}`;
  return svgEl('polygon', { points: pts, class: 'ki-dim-arrow' });
}

/**
 * Generates an authentic GB/T 20° trapezoidal toothed vertical rack profile.
 * Teeth face RIGHT (+X) with pitch line at x = pitchX, and a tooth SPACE centered at y = yc
 * so pinion tooth k = 7 (pointing along -X at angle pi) meshes cleanly with zero overlap.
 */
function buildRackPath(
  backX: number,
  pitchX: number,
  topY: number,
  botY: number,
  yc: number
): string {
  const xTip = pitchX + M_SVG; // Addendum (+1.0 m)
  const xRoot = pitchX - 1.25 * M_SVG; // Dedendum (-1.25 m)
  const halfPitch = PITCH_LINEAR * 0.5;
  const tanA = Math.tan(ALPHA_RAD);
  const halfTip = Math.max(1.5, halfPitch * 0.5 - M_SVG * tanA);
  const halfRoot = halfPitch * 0.5 + 1.25 * M_SVG * tanA;

  // Build tooth centers at yc + (k + 0.5) * p inside [topY + 14, botY - 14]
  const centers: number[] = [];
  for (let k = -6; k <= 6; k++) {
    const ty = yc + (k + 0.5) * PITCH_LINEAR;
    if (ty - halfRoot >= topY + 10 && ty + halfRoot <= botY - 10) {
      centers.push(ty);
    }
  }

  // Plunger head flange at top + detent notch on left backing wall
  const notchY = topY + 26;
  const pts: string[] = [
    `M${(backX - 6).toFixed(1)} ${topY.toFixed(1)}`,
    `L${(xRoot + 6).toFixed(1)} ${topY.toFixed(1)}`,
    `L${(xRoot + 6).toFixed(1)} ${(topY + 10).toFixed(1)}`,
    `L${xRoot.toFixed(1)} ${(topY + 10).toFixed(1)}`,
  ];

  for (const ty of centers) {
    pts.push(
      `L${xRoot.toFixed(1)} ${(ty - halfRoot).toFixed(1)}`,
      `L${xTip.toFixed(1)} ${(ty - halfTip).toFixed(1)}`,
      `L${xTip.toFixed(1)} ${(ty + halfTip).toFixed(1)}`,
      `L${xRoot.toFixed(1)} ${(ty + halfRoot).toFixed(1)}`,
    );
  }

  pts.push(
    `L${xRoot.toFixed(1)} ${botY.toFixed(1)}`,
    `L${backX.toFixed(1)} ${botY.toFixed(1)}`,
    // Detent lock notch on left wall of rack
    `L${backX.toFixed(1)} ${(notchY + 10).toFixed(1)}`,
    `L${(backX + 10).toFixed(1)} ${(notchY + 6).toFixed(1)}`,
    `L${(backX + 10).toFixed(1)} ${(notchY - 6).toFixed(1)}`,
    `L${backX.toFixed(1)} ${(notchY - 10).toFixed(1)}`,
    `L${backX.toFixed(1)} ${(topY + 10).toFixed(1)}`,
    `L${(backX - 6).toFixed(1)} ${(topY + 10).toFixed(1)}`,
    'Z',
  );
  return pts.join('');
}

/** Generates a crisp 6.5-coil helical compression spring path between yTop and yBot. */
function buildSpringPath(cx: number, yTop: number, yBot: number, halfW: number, coils = 6): string {
  const h = Math.max(24, yBot - yTop);
  const endStub = Math.min(8, h * 0.12);
  const bodyTop = yTop + endStub;
  const bodyBot = yBot - endStub;
  const bodyH = Math.max(12, bodyBot - bodyTop);
  const steps = coils * 2;
  const dy = bodyH / steps;

  const d: string[] = [
    `M${(cx - halfW * 0.7).toFixed(1)} ${yTop.toFixed(1)}`,
    `L${(cx + halfW * 0.7).toFixed(1)} ${yTop.toFixed(1)}`,
    `M${cx.toFixed(1)} ${yTop.toFixed(1)}`,
    `L${cx.toFixed(1)} ${bodyTop.toFixed(1)}`,
  ];
  for (let i = 0; i < steps; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const x = cx + dir * halfW;
    const y = bodyTop + (i + 0.5) * dy;
    d.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  d.push(
    `L${cx.toFixed(1)} ${bodyBot.toFixed(1)}`,
    `L${cx.toFixed(1)} ${yBot.toFixed(1)}`,
    `M${(cx - halfW * 0.85).toFixed(1)} ${yBot.toFixed(1)}`,
    `L${(cx + halfW * 0.85).toFixed(1)} ${yBot.toFixed(1)}`,
  );
  return d.join('');
}

function buildSweepArc(cx: number, cy: number, r: number, startDeg: number, sweepDeg: number): string {
  const clamped = Math.max(0.5, Math.min(359.5, Math.abs(sweepDeg)));
  const a0 = (startDeg * Math.PI) / 180;
  const a1 = ((startDeg + clamped) * Math.PI) / 180;
  const sx = cx + r * Math.cos(a0);
  const sy = cy + r * Math.sin(a0);
  const ex = cx + r * Math.cos(a1);
  const ey = cy + r * Math.sin(a1);
  const large = clamped > 180 ? 1 : 0;
  return `M${sx.toFixed(1)} ${sy.toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 ${large} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

/**
 * Runs the 4-phase Key-Drop Mechanical Activation Intro inside `root`.
 * Plays automatically on every page load/refresh; resolves once complete, skipped,
 * or bypassed under prefers-reduced-motion.
 */
export function runGearIntro(root: HTMLElement, opts: GearIntroOptions = {}): Promise<void> {
  const storageKey = opts.storageKey ?? GEAR_INTRO_STORAGE_KEY;
  const freezeAt = opts.freezeAt;
  const isFrozen = typeof freezeAt === 'number' && Number.isFinite(freezeAt);

  if (!isFrozen && !opts.ignoreReducedMotion && prefersReducedMotion()) {
    opts.onRevealStart?.();
    return Promise.resolve();
  }

  injectStyles();

  return new Promise<void>((resolve) => {
    const g1 = buildSpurGear({ moduleMm: MODULE_MM, scale: SCALE, teeth: Z1, pressureAngleDeg: PRESSURE_DEG });
    const g2 = buildSpurGear({ moduleMm: MODULE_MM, scale: SCALE, teeth: Z2, pressureAngleDeg: PRESSURE_DEG });

    const vbW = 1000;
    const vbH = 560;
    const yc = 296;
    const x1 = 420;
    const x2 = x1 + g1.pitchRadius + g2.pitchRadius; // 420 + 72.8 + 124.8 = 617.6
    const pitchX12 = x1 + g1.pitchRadius; // Pinion-flywheel mesh pitch point
    const rackPitchX = x1 - g1.pitchRadius; // 347.2 (exact tangent to pinion left pitch circle)
    const rackBackX = 296;
    const rackCx = (rackBackX + (rackPitchX - 1.25 * M_SVG)) * 0.5; // ~315.1
    const rackTop0 = 178;
    const rackBot0 = 352;
    const springSeatY = 504;

    // Activation block dimensions (chamfered signal-orange key module)
    const blockW = 48;
    const blockH = 44;
    const blockDropStartY = 26;
    const blockSeatedY = rackTop0 - blockH; // 134 (lands flush on rack plunger head!)

    // Container overlay + split drafting-sheet shutters
    const overlay = document.createElement('div');
    overlay.className = 'fx-intro';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '机械激活机构开场动画');

    const shutterL = document.createElement('div');
    shutterL.className = 'fx-intro-shutter fx-intro-shutter--l';
    const shutterR = document.createElement('div');
    shutterR.className = 'fx-intro-shutter fx-intro-shutter--r';
    const seam = document.createElement('div');
    seam.className = 'fx-intro-seam';
    const frame = document.createElement('div');
    frame.className = 'fx-intro-frame';
    overlay.append(shutterL, shutterR, seam, frame);

    // Top bar
    const topBar = document.createElement('div');
    topBar.className = 'fx-intro-top';
    topBar.innerHTML = `
      <div class="fx-intro-meta">
        <span class="fx-intro-tag">DWG // TMC-2026-000</span>
        <strong class="fx-intro-hide-sm">ACTUATION MECHANISM · RACK &amp; INVOLUTE TRAIN</strong>
        <span class="fx-intro-status" data-ki-status>STANDBY</span>
      </div>
    `;
    const statusBadge = topBar.querySelector('[data-ki-status]') as HTMLElement;

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'fx-intro-skip';
    skipBtn.setAttribute('aria-label', '跳过开场动画');
    skipBtn.innerHTML = '<span>跳过 SKIP ↗</span><kbd>ESC</kbd>';
    topBar.appendChild(skipBtn);
    overlay.appendChild(topBar);

    // Center SVG drawing stage
    const stage = document.createElement('div');
    stage.className = 'fx-intro-stage';

    const svg = svgEl('svg', {
      viewBox: `0 0 ${vbW} ${vbH}`,
      class: 'fx-intro-svg',
      'aria-hidden': 'true',
    });

    // FEA Hertzian contact-stress gradients
    const defs = svgEl('defs');
    const feaGrad = svgEl('linearGradient', { id: 'ki-fea-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    for (const [offset, col] of [
      ['0%', 'var(--fea-1, #2B59C3)'],
      ['28%', 'var(--fea-2, #22B5BF)'],
      ['54%', 'var(--fea-4, #F2C230)'],
      ['78%', 'var(--fea-5, #E5432A)'],
      ['100%', 'var(--fea-1, #2B59C3)'],
    ]) {
      feaGrad.appendChild(svgEl('stop', { offset, 'stop-color': col }));
    }
    const feaHalo = svgEl('radialGradient', { id: 'ki-fea-halo', cx: '50%', cy: '50%', r: '50%' });
    feaHalo.append(
      svgEl('stop', { offset: '0%', 'stop-color': 'var(--fea-5, #E5432A)', 'stop-opacity': '0.52' }),
      svgEl('stop', { offset: '45%', 'stop-color': 'var(--fea-4, #F2C230)', 'stop-opacity': '0.26' }),
      svgEl('stop', { offset: '75%', 'stop-color': 'var(--fea-2, #22B5BF)', 'stop-opacity': '0.12' }),
      svgEl('stop', { offset: '100%', 'stop-color': 'var(--fea-1, #2B59C3)', 'stop-opacity': '0' }),
    );
    defs.append(feaGrad, feaHalo);
    svg.appendChild(defs);

    // Master shake/recoil wrapper for subtle physical impact beat
    const mechRoot = svgEl('g');

    // === LEFT SUB-ASSEMBLY (Guideway Chute + Detent Latch + Spring Seat + Rack + Activation Block) ===
    const leftGroup = svgEl('g');

    // Vertical rack pitch line & centerlines
    leftGroup.append(
      svgEl('line', { x1: rackPitchX.toFixed(1), y1: 72, x2: rackPitchX.toFixed(1), y2: springSeatY + 12, class: 'ki-pitch' }),
      svgEl('line', { x1: rackCx.toFixed(1), y1: 28, x2: rackCx.toFixed(1), y2: springSeatY + 16, class: 'ki-centerline' }),
    );

    // Machined vertical guideway chute walls (left wall with latch bore + upper right funnel cheek)
    const chuteLeftX = rackBackX - 14;
    const chuteRightX = rackCx + blockW * 0.5 + 4;
    leftGroup.append(
      // Left chute rail with 45° ground-mount hatch
      svgEl('path', {
        d: `M${(chuteLeftX - 8).toFixed(1)} 58 L${chuteLeftX.toFixed(1)} 72 L${chuteLeftX.toFixed(1)} ${springSeatY} L${(chuteLeftX - 10).toFixed(1)} ${springSeatY} L${(chuteLeftX - 10).toFixed(1)} 58 Z`,
        class: 'ki-solid',
      }),
      // Upper right guide cheek (stops cleanly above pinion mesh)
      svgEl('path', {
        d: `M${(chuteRightX + 8).toFixed(1)} 58 L${chuteRightX.toFixed(1)} 72 L${chuteRightX.toFixed(1)} 164 L${(chuteRightX + 8).toFixed(1)} 164 Z`,
        class: 'ki-solid',
      }),
      // Bottom spring seat datum & 45° ground hatching
      svgEl('line', { x1: 256, y1: springSeatY, x2: 374, y2: springSeatY, stroke: 'var(--ink, #14161A)', 'stroke-width': 1.8 }),
    );
    const groundHatch: string[] = [];
    for (let hx = 262; hx <= 370; hx += 10) {
      groundHatch.push(`M${hx} ${springSeatY}L${hx - 8} ${springSeatY + 10}`);
    }
    leftGroup.appendChild(svgEl('path', { d: groundHatch.join(''), class: 'ki-hatch' }));
    const chuteLbl = svgEl('text', { x: 254, y: 74, 'text-anchor': 'end', class: 'ki-label' });
    chuteLbl.textContent = 'GUIDE CHUTE';
    leftGroup.appendChild(chuteLbl);

    // Helical compression spring (dynamically updates as rack plunges!)
    const springPath = svgEl('path', {
      d: buildSpringPath(rackCx, rackBot0, springSeatY, 17),
      class: 'ki-spring',
    });
    leftGroup.appendChild(springPath);

    // Side Detent Latch (snaps rightward into rack notch at bottom dead center)
    const latchY = rackTop0 + STROKE_SVG + 26;
    const latchHousing = svgEl('rect', {
      x: chuteLeftX - 42,
      y: latchY - 11,
      width: 32,
      height: 22,
      class: 'ki-solid',
    });
    const latchPin = svgEl('path', {
      d: `M${(chuteLeftX - 12).toFixed(1)} ${(latchY - 6).toFixed(1)} L${(chuteLeftX + 10).toFixed(1)} ${(latchY - 6).toFixed(1)} L${(chuteLeftX + 15).toFixed(1)} ${latchY.toFixed(1)} L${(chuteLeftX + 10).toFixed(1)} ${(latchY + 6).toFixed(1)} L${(chuteLeftX - 12).toFixed(1)} ${(latchY + 6).toFixed(1)} Z`,
      class: 'ki-solid',
    });
    const latchTag = svgEl('text', {
      x: chuteLeftX - 48,
      y: latchY + 4,
      'text-anchor': 'end',
      class: 'ki-label-accent',
      opacity: '0',
    });
    latchTag.textContent = 'LOCKED';
    leftGroup.append(latchPin, latchHousing, latchTag);

    // Plunging Vertical Toothed Rack
    const rackGroup = svgEl('g');
    const rackOutline = svgEl('path', {
      d: buildRackPath(rackBackX, rackPitchX, rackTop0, rackBot0, yc),
      class: 'ki-tooth',
    });
    const rackSlot = svgEl('rect', {
      x: (rackBackX + 12).toFixed(1),
      y: (rackTop0 + 48).toFixed(1),
      width: 8,
      height: 82,
      rx: 4,
      class: 'ki-detail',
    });
    rackGroup.append(rackOutline, rackSlot);
    leftGroup.appendChild(rackGroup);

    // Chamfered Signal-Orange Activation Block (`ACT // 01`)
    const actBlock = svgEl('g', { transform: `translate(${rackCx.toFixed(1)}, ${blockDropStartY.toFixed(1)})` });
    const hw = blockW * 0.5;
    const ch = 7;
    actBlock.append(
      svgEl('polygon', {
        points: `${-hw + ch},0 ${hw - ch},0 ${hw},${ch} ${hw},${blockH - ch} ${hw - ch},${blockH} ${-hw + ch},${blockH} ${-hw},${blockH - ch} ${-hw},${ch}`,
        class: 'ki-act-body',
      }),
      // Internal registration ticks
      svgEl('line', { x1: -hw + 6, y1: 9, x2: hw - 6, y2: 9, stroke: 'var(--signal-ink, #14161A)', 'stroke-width': 0.9, opacity: 0.7 }),
      svgEl('line', { x1: -hw + 6, y1: blockH - 9, x2: hw - 6, y2: blockH - 9, stroke: 'var(--signal-ink, #14161A)', 'stroke-width': 0.9, opacity: 0.7 }),
    );
    const actLbl = svgEl('text', { x: 0, y: blockH * 0.5 + 3.5, 'text-anchor': 'middle', class: 'ki-act-ink' });
    actLbl.textContent = 'ACT·01';
    actBlock.appendChild(actLbl);
    leftGroup.appendChild(actBlock);

    // Impact Shockwave Ring + `⊕ ENGAGED` marker at rack plunger head
    const impactGroup = svgEl('g', { transform: `translate(${rackCx.toFixed(1)}, ${rackTop0})`, opacity: '0' });
    const impactRing1 = svgEl('circle', { cx: 0, cy: 0, r: 10, fill: 'none', stroke: 'var(--signal, #FF4F00)', 'stroke-width': 2.2 });
    const impactRing2 = svgEl('circle', { cx: 0, cy: 0, r: 18, fill: 'none', stroke: 'var(--signal, #FF4F00)', 'stroke-width': 1.1, 'stroke-dasharray': '6 4' });
    const impactTxt = svgEl('text', { x: -46, y: -14, 'text-anchor': 'end', class: 'ki-label-accent' });
    impactTxt.textContent = '⊕ ENGAGED';
    impactGroup.append(impactRing1, impactRing2, impactTxt);
    leftGroup.appendChild(impactGroup);

    // Live Vertical Stroke Dimension Line on far left (`s = 00.0`)
    const dimX = 216;
    const strokeExtTop = svgEl('line', { x1: dimX - 6, y1: rackTop0, x2: chuteLeftX - 14, y2: rackTop0, class: 'ki-dim-ext' });
    const strokeExtBot = svgEl('line', { x1: dimX - 6, y1: rackTop0, x2: chuteLeftX - 14, y2: rackTop0, class: 'ki-dim-ext' });
    const strokeDimLine = svgEl('line', { x1: dimX, y1: rackTop0, x2: dimX, y2: rackTop0, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 1.35 });
    const strokeDimLbl = svgEl('text', { x: dimX - 10, y: rackTop0 + 4, 'text-anchor': 'end', class: 'ki-label-accent' });
    strokeDimLbl.textContent = 's 0.0';
    leftGroup.append(strokeExtTop, strokeExtBot, strokeDimLine, strokeDimLbl);

    // === CENTER / RIGHT REFERENCE LAYER (Datum Axes, Pitch Circles, Line of Action, FEA Flare) ===
    const refLayer = svgEl('g');
    refLayer.append(
      svgEl('line', { x1: 274, y1: yc, x2: 838, y2: yc, class: 'ki-centerline' }),
      svgEl('line', { x1: x1, y1: yc - g1.tipRadius - 32, x2: x1, y2: yc + g2.tipRadius + 46, class: 'ki-centerline' }),
      svgEl('line', { x1: x2, y1: yc - g2.tipRadius - 32, x2: x2, y2: yc + g2.tipRadius + 46, class: 'ki-centerline' }),
      svgEl('circle', { cx: x1, cy: yc, r: g1.baseRadius.toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: x2, cy: yc, r: g2.baseRadius.toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: x1, cy: yc, r: g1.pitchRadius.toFixed(1), class: 'ki-pitch' }),
      svgEl('circle', { cx: x2, cy: yc, r: g2.pitchRadius.toFixed(1), class: 'ki-pitch' }),
    );

    // Line of action between pinion & flywheel (20° slope) + FEA contact-stress flare
    const loaDx = Math.sin(ALPHA_RAD);
    const loaDy = Math.cos(ALPHA_RAD);
    const loaLine = svgEl('line', {
      x1: (pitchX12 - 58 * loaDx).toFixed(1),
      y1: (yc + 58 * loaDy).toFixed(1),
      x2: (pitchX12 + 64 * loaDx).toFixed(1),
      y2: (yc - 64 * loaDy).toFixed(1),
      class: 'ki-loa',
    });
    const feaGroup = svgEl('g', { opacity: '0' });
    const feaHaloCircle = svgEl('circle', { cx: pitchX12.toFixed(1), cy: yc, r: 30, fill: 'url(#ki-fea-halo)' });
    const feaArcLine = svgEl('path', {
      d: `M${(pitchX12 - 22 * loaDx).toFixed(1)} ${(yc + 22 * loaDy).toFixed(1)} L${(pitchX12 + 22 * loaDx).toFixed(1)} ${(yc - 22 * loaDy).toFixed(1)}`,
      stroke: 'url(#ki-fea-grad)',
      'stroke-width': 6,
      'stroke-linecap': 'round',
      fill: 'none',
    });
    const feaLbl = svgEl('text', { x: pitchX12.toFixed(1), y: yc + 104, 'text-anchor': 'middle', class: 'ki-label-accent' });
    feaLbl.textContent = 'σH MESH';
    feaGroup.append(feaHaloCircle, feaArcLine, feaLbl);

    // Pitch contact dots (rack-pinion + pinion-flywheel)
    refLayer.append(
      loaLine,
      feaGroup,
      svgEl('circle', { cx: rackPitchX.toFixed(1), cy: yc, r: 3.4, fill: 'var(--signal, #FF4F00)' }),
      svgEl('circle', { cx: pitchX12.toFixed(1), cy: yc, r: 3.4, fill: 'var(--signal, #FF4F00)' }),
    );

    // Center-distance dimension line a = 76.00
    const dimY = yc + g2.tipRadius + 38;
    refLayer.append(
      svgEl('line', { x1: x1, y1: yc + g1.tipRadius + 10, x2: x1, y2: dimY + 8, class: 'ki-dim-ext' }),
      svgEl('line', { x1: x2, y1: yc + g2.tipRadius + 10, x2: x2, y2: dimY + 8, class: 'ki-dim-ext' }),
      svgEl('line', { x1: x1, y1: dimY, x2: x2, y2: dimY, class: 'ki-dim-line' }),
      createArrowPolygon(x1, dimY, -1, 0),
      createArrowPolygon(x2, dimY, 1, 0),
    );
    const dimALbl = svgEl('text', { x: ((x1 + x2) * 0.5).toFixed(1), y: dimY - 6, 'text-anchor': 'middle', class: 'ki-label' });
    dimALbl.textContent = `a = ${((MODULE_MM * (Z1 + Z2)) / 2).toFixed(2)}`;
    refLayer.appendChild(dimALbl);

    // === PINION z₁ = 14 ===
    const gear1Wrap = svgEl('g', { transform: `translate(${x1}, ${yc})` });
    const gear1Spin = svgEl('g');
    gear1Spin.append(
      svgEl('path', { d: g1.toothPath, class: 'ki-tooth' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.72).toFixed(1), class: 'ki-thin' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.42).toFixed(1), class: 'ki-detail' }),
      svgEl('path', { d: buildKeyedBorePath(g1.rootRadius * 0.23, g1.rootRadius * 0.14, g1.rootRadius * 0.08), class: 'ki-detail' }),
    );
    // Radial torque indicator spoke on pinion
    gear1Spin.appendChild(svgEl('line', { x1: 0, y1: -g1.rootRadius * 0.42, x2: 0, y2: -g1.rootRadius * 0.72, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 2.2 }));
    gear1Wrap.appendChild(gear1Spin);

    // === FLYWHEEL GEAR z₂ = 24 + OUTPUT CAM LOBE + RELEASE LEVER ===
    const phase2Deg = meshingPhaseDeg(Z2);
    const gear2Wrap = svgEl('g', { transform: `translate(${x2}, ${yc})` });
    const gear2Spin = svgEl('g', { transform: `rotate(${phase2Deg.toFixed(3)})` });
    gear2Spin.append(
      svgEl('path', { d: g2.toothPath, class: 'ki-tooth' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.84).toFixed(1), class: 'ki-detail' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.6).toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.34).toFixed(1), class: 'ki-detail' }),
      svgEl('path', { d: buildKeyedBorePath(g2.rootRadius * 0.17, g2.rootRadius * 0.1, g2.rootRadius * 0.06), class: 'ki-detail' }),
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      gear2Spin.appendChild(
        svgEl('circle', {
          cx: (g2.rootRadius * 0.6 * Math.cos(a)).toFixed(1),
          cy: (g2.rootRadius * 0.6 * Math.sin(a)).toFixed(1),
          r: (g2.rootRadius * 0.145).toFixed(1),
          class: 'ki-detail',
        })
      );
    }
    // Output cam striker / radial indicator arm bolted to flywheel
    // Indexed at -122.6° so it arrives at exact 0° (striking the right-hand release pawl) at Phase 3 completion!
    const camArm = svgEl('g', { transform: 'rotate(-122.6)' });
    camArm.append(
      svgEl('path', {
        d: `M 0 -7 L ${(g2.rootRadius * 0.82).toFixed(1)} -4 L ${(g2.tipRadius + 10).toFixed(1)} 0 L ${(g2.rootRadius * 0.82).toFixed(1)} 4 L 0 7 Z`,
        fill: 'var(--signal, #FF4F00)',
        stroke: 'var(--ink, #14161A)',
        'stroke-width': 1.15,
        opacity: 0.92,
      }),
      svgEl('circle', { cx: (g2.rootRadius * 0.72).toFixed(1), cy: 0, r: 3.5, fill: 'var(--paper, #EEEBE4)', stroke: 'var(--ink, #14161A)', 'stroke-width': 1 }),
    );
    gear2Spin.appendChild(camArm);
    // Live angular sweep arc around flywheel hub (non-rotating frame)
    const flywheelSweepArc = svgEl('path', {
      d: '',
      fill: 'none',
      stroke: 'var(--signal, #FF4F00)',
      'stroke-width': 3.2,
      'stroke-linecap': 'round',
      opacity: '0',
    });
    gear2Wrap.append(gear2Spin, flywheelSweepArc);

    // Right-hand Spring-Loaded Release Pawl / Lever
    const pawlPivotX = x2 + g2.tipRadius + 46; // ~799
    const pawlPivotY = yc - 56;
    const pawlWrap = svgEl('g');
    const pawlArm = svgEl('g', { transform: `translate(${pawlPivotX.toFixed(1)}, ${pawlPivotY.toFixed(1)})` });
    pawlArm.append(
      svgEl('path', {
        d: 'M -6 -6 L 6 -6 L 6 58 L -28 66 L -34 56 L -6 46 Z',
        class: 'ki-solid',
      }),
      svgEl('circle', { cx: 0, cy: 0, r: 9, class: 'ki-solid' }),
      svgEl('circle', { cx: 0, cy: 0, r: 3.5, fill: 'var(--signal, #FF4F00)' }),
    );
    const pawlTag = svgEl('text', { x: pawlPivotX.toFixed(1), y: pawlPivotY - 18, 'text-anchor': 'middle', class: 'ki-label' });
    pawlTag.textContent = 'RELEASE PAWL';
    const unlockTag = svgEl('text', { x: pawlPivotX + 8, y: yc + 34, 'text-anchor': 'middle', class: 'ki-label-accent', opacity: '0' });
    unlockTag.textContent = 'UNLOCKED ↗';
    pawlWrap.append(pawlArm, pawlTag, unlockTag);

    // Diameter labels
    const z1Lbl = svgEl('text', { x: x1, y: yc - g1.tipRadius - 40, 'text-anchor': 'middle', class: 'ki-label' });
    z1Lbl.textContent = `z₁=${Z1} · Ø${MODULE_MM * Z1}`;
    const z2Lbl = svgEl('text', { x: x2, y: yc - g2.tipRadius - 40, 'text-anchor': 'middle', class: 'ki-label' });
    z2Lbl.textContent = `z₂=${Z2} · Ø${MODULE_MM * Z2}`;
    refLayer.append(z1Lbl, z2Lbl);

    mechRoot.append(refLayer, leftGroup, gear1Wrap, gear2Wrap, pawlWrap);
    svg.appendChild(mechRoot);
    stage.appendChild(svg);
    overlay.appendChild(stage);

    // Bottom telemetry bar
    const botBar = document.createElement('div');
    botBar.className = 'fx-intro-bot';
    botBar.innerHTML = `
      <div class="fx-intro-telemetry">
        <span>STROKE s=<b class="fx-val" data-ki-s>00.0mm</b></span>
        <span>θ₁=<b class="fx-val" data-ki-t1>-000.0°</b> / θ₂=<b class="fx-val" data-ki-t2>+000.0°</b></span>
        <span class="fx-sig" data-ki-rpm>000 RPM</span>
        <span class="fx-intro-hide-sm">m=${MODULE_MM}.0 · α=${PRESSURE_DEG}°</span>
      </div>
      <div class="fx-intro-bar" aria-hidden="true"><i data-ki-prog></i></div>
    `;
    overlay.appendChild(botBar);

    const sEl = botBar.querySelector('[data-ki-s]') as HTMLElement;
    const t1El = botBar.querySelector('[data-ki-t1]') as HTMLElement;
    const t2El = botBar.querySelector('[data-ki-t2]') as HTMLElement;
    const rpmEl = botBar.querySelector('[data-ki-rpm]') as HTMLElement;
    const progBarEl = botBar.querySelector('[data-ki-prog]') as HTMLElement;

    root.appendChild(overlay);

    let rafId = 0;
    let finished = false;
    let revealFired = false;
    const startTime = performance.now();

    const fireRevealOnce = () => {
      if (revealFired) return;
      revealFired = true;
      opts.onRevealStart?.();
    };

    const cleanup = (mark = true, immediate = false) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      if (mark && !isFrozen) markSeen(storageKey);
      fireRevealOnce();
      if (immediate) {
        overlay.remove();
        resolve();
        return;
      }
      overlay.style.pointerEvents = 'none';
      overlay.style.transitionDuration = '120ms';
      overlay.style.opacity = '0';
      window.setTimeout(() => {
        overlay.remove();
        resolve();
      }, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(true, false);
      }
    };

    skipBtn.addEventListener('click', () => cleanup(true, false));
    window.addEventListener('keydown', onKeyDown);

    // Precompute exact Phase 2 no-slip rotation at full rack stroke
    const strokeTheta1Deg = -((STROKE_SVG / g1.pitchRadius) * 180) / Math.PI; // -85.94°
    const strokeTheta2Deg = -(strokeTheta1Deg / RATIO); // +50.13°
    const revTheta1ExtraDeg = -(FLYWHEEL_EXTRA_DEG * RATIO); // -445.7°

    const applyFrame = (elapsedMs: number) => {
      const clampedMs = Math.max(0, Math.min(TOTAL_MS, elapsedMs));
      const overallP = clampedMs / TOTAL_MS;
      progBarEl.style.width = `${(overallP * 100).toFixed(1)}%`;

      // === Phase 1: Activation Block Drop (0 .. DROP_END_MS) ===
      const dropRaw = Math.min(1, clampedMs / DROP_END_MS);
      const dropGravity = dropRaw * dropRaw; // Gravity t² acceleration
      const blockDropY = blockDropStartY + (blockSeatedY - blockDropStartY) * dropGravity;

      // Impact ring & micro-recoil right after landing (380 .. 680 ms)
      const impactAge = clampedMs - DROP_END_MS;
      if (impactAge >= 0 && impactAge < 320) {
        const ip = impactAge / 320;
        const ie = servoEase(ip);
        impactGroup.setAttribute('opacity', (1 - ip).toFixed(3));
        impactRing1.setAttribute('r', (12 + ie * 44).toFixed(1));
        impactRing2.setAttribute('r', (20 + ie * 62).toFixed(1));
      } else {
        impactGroup.setAttribute('opacity', '0');
      }
      const recoilY =
        impactAge >= 0 && impactAge < 120 ? Math.sin((impactAge / 120) * Math.PI) * 3.5 : 0;
      mechRoot.setAttribute('transform', `translate(0, ${recoilY.toFixed(2)})`);

      // === Phase 2: Rack-and-Pinion Power Stroke (STROKE_START_MS .. STROKE_END_MS) ===
      const strokeRaw =
        clampedMs <= STROKE_START_MS
          ? 0
          : Math.min(1, (clampedMs - STROKE_START_MS) / (STROKE_END_MS - STROKE_START_MS));
      const strokeEase = servoEase(strokeRaw);
      const strokeY = STROKE_SVG * strokeEase;
      const strokeMmNow = STROKE_MM * strokeEase;

      // Seat block onto rack once dropped; both plunge down together
      const activeBlockY = dropRaw < 1 ? blockDropY : blockSeatedY + strokeY;
      actBlock.setAttribute('transform', `translate(${rackCx.toFixed(1)}, ${activeBlockY.toFixed(1)})`);
      rackGroup.setAttribute('transform', `translate(0, ${strokeY.toFixed(2)})`);

      // Compress helical spring physically underneath rack
      springPath.setAttribute('d', buildSpringPath(rackCx, rackBot0 + strokeY, springSeatY, 17));

      // Live vertical stroke dimension bar
      const dimBotY = rackTop0 + strokeY;
      strokeExtBot.setAttribute('y1', dimBotY.toFixed(1));
      strokeExtBot.setAttribute('y2', dimBotY.toFixed(1));
      strokeDimLine.setAttribute('y2', dimBotY.toFixed(1));
      strokeDimLbl.setAttribute('y', ((rackTop0 + dimBotY) * 0.5 + 4).toFixed(1));
      strokeDimLbl.textContent = `s ${strokeMmNow.toFixed(1)}`;

      // Side detent latch snaps into rack notch at bottom dead center (1140 .. 1260 ms)
      const latchRaw = Math.max(0, Math.min(1, (clampedMs - 1140) / 120));
      const latchEase = servoEase(latchRaw);
      latchPin.setAttribute('transform', `translate(${(latchEase * 14).toFixed(1)}, 0)`);
      latchTag.setAttribute('opacity', latchEase > 0.6 ? '1' : '0');

      // === Phase 3: Flywheel Torque Revolution & Cam Release (REV_START_MS .. REV_END_MS) ===
      const revRaw =
        clampedMs <= REV_START_MS
          ? 0
          : Math.min(1, (clampedMs - REV_START_MS) / (REV_END_MS - REV_START_MS));
      const revEase = servoEase(revRaw);

      // Total gear rotations (continuous across Phase 2 -> Phase 3!)
      const theta1Deg = strokeTheta1Deg * strokeEase + revTheta1ExtraDeg * revEase;
      const theta2Deg = strokeTheta2Deg * strokeEase + FLYWHEEL_EXTRA_DEG * revEase;

      gear1Spin.setAttribute('transform', `rotate(${theta1Deg.toFixed(2)})`);
      gear2Spin.setAttribute('transform', `rotate(${(phase2Deg + theta2Deg).toFixed(2)})`);

      // Angular velocity estimate for live RPM & FEA mesh stress glow
      const eps = 0.02;
      const dStroke =
        strokeRaw > 0 && strokeRaw < 1
          ? (servoEase(Math.min(1, strokeRaw + eps)) - servoEase(Math.max(0, strokeRaw - eps))) /
            (2 * eps * ((STROKE_END_MS - STROKE_START_MS) / 1000))
          : 0;
      const dRev =
        revRaw > 0 && revRaw < 1
          ? (servoEase(Math.min(1, revRaw + eps)) - servoEase(Math.max(0, revRaw - eps))) /
            (2 * eps * ((REV_END_MS - REV_START_MS) / 1000))
          : 0;
      const degPerSecPinion = Math.abs(strokeTheta1Deg * dStroke + revTheta1ExtraDeg * dRev);
      const rpm = Math.round((degPerSecPinion / 360) * 60);

      // FEA contact stress flare along pinion-flywheel mesh
      const exitRaw =
        clampedMs <= EXIT_START_MS
          ? 0
          : Math.min(1, (clampedMs - EXIT_START_MS) / (TOTAL_MS - EXIT_START_MS));
      const exitEase = servoEase(exitRaw);

      if (degPerSecPinion > 15 && exitRaw < 0.4) {
        const intensity = Math.min(1, degPerSecPinion / 360);
        const pulse = 0.82 + 0.18 * Math.sin(clampedMs * 0.03);
        feaGroup.setAttribute('opacity', (Math.min(1, 0.3 + intensity * 0.9) * (1 - exitEase * 2.5)).toFixed(3));
        const half = 16 + intensity * 30 * pulse;
        feaArcLine.setAttribute(
          'd',
          `M${(pitchX12 - half * loaDx).toFixed(1)} ${(yc + half * loaDy).toFixed(1)} L${(pitchX12 + half * loaDx).toFixed(1)} ${(yc - half * loaDy).toFixed(1)}`
        );
        feaHaloCircle.setAttribute('r', (22 + intensity * 24 * pulse).toFixed(1));
      } else {
        feaGroup.setAttribute('opacity', '0');
      }

      // Flywheel angular sweep arc around hub during Phase 2 & 3
      if (theta2Deg > 3 && exitRaw < 0.6) {
        flywheelSweepArc.setAttribute('opacity', (0.85 * (1 - exitEase * 1.6)).toFixed(3));
        flywheelSweepArc.setAttribute('d', buildSweepArc(0, 0, g2.rootRadius * 0.44, -90, theta2Deg));
      } else {
        flywheelSweepArc.setAttribute('opacity', '0');
      }

      // Right-hand release pawl kicks open when flywheel cam strikes it (1820 .. 2040 ms)
      const pawlRaw = Math.max(0, Math.min(1, (clampedMs - 1820) / 180));
      const pawlKick = servoEase(pawlRaw) * -32;
      pawlArm.setAttribute('transform', `translate(${pawlPivotX.toFixed(1)}, ${pawlPivotY.toFixed(1)}) rotate(${pawlKick.toFixed(1)})`);
      unlockTag.setAttribute('opacity', pawlRaw > 0.35 ? (1 - exitEase * 1.8).toFixed(2) : '0');

      // Status pill progression: STANDBY -> ACTIVATED -> DRIVE -> RELEASE
      if (clampedMs < DROP_END_MS) {
        statusBadge.textContent = 'STANDBY';
        statusBadge.classList.remove('is-hot');
      } else if (clampedMs < REV_START_MS) {
        statusBadge.textContent = 'ACTIVATED';
        statusBadge.classList.add('is-hot');
      } else if (clampedMs < 1840) {
        statusBadge.textContent = 'DRIVE';
        statusBadge.classList.add('is-hot');
      } else {
        statusBadge.textContent = 'RELEASE';
        statusBadge.classList.add('is-hot');
      }

      // === Phase 4: Mechanical Split + Drafting-Sheet Shutter Reveal (EXIT_START_MS .. TOTAL_MS) ===
      if (exitRaw >= 0.18 && !isFrozen) {
        overlay.style.pointerEvents = 'none';
        fireRevealOnce();
      }

      const sep = exitEase * 136;
      leftGroup.setAttribute('transform', `translate(${(-sep).toFixed(1)}, 0)`);
      gear1Wrap.setAttribute('transform', `translate(${(x1 - sep * 0.45).toFixed(1)}, ${yc})`);
      gear2Wrap.setAttribute('transform', `translate(${(x2 + sep * 0.85).toFixed(1)}, ${yc})`);
      pawlWrap.setAttribute('transform', `translate(${(sep * 1.1).toFixed(1)}, 0)`);

      const mechFade = Math.max(0, 1 - exitEase * 1.15);
      mechRoot.style.opacity = mechFade.toFixed(3);
      refLayer.style.opacity = Math.max(0, 1 - exitEase * 1.5).toFixed(3);

      const seamGrow = Math.min(1, exitRaw / 0.24);
      const shutterSlide = exitRaw <= 0.14 ? 0 : servoEase((exitRaw - 0.14) / 0.86);
      seam.style.opacity = exitRaw > 0 && exitRaw < 0.45 ? (1 - exitRaw / 0.45).toFixed(3) : '0';
      seam.style.transform = `scaleY(${seamGrow.toFixed(3)})`;
      shutterL.style.transform = `translate3d(${(-shutterSlide * 102).toFixed(2)}%, 0, 0)`;
      shutterR.style.transform = `translate3d(${(shutterSlide * 102).toFixed(2)}%, 0, 0)`;
      if (shutterSlide > 0.01) {
        shutterL.style.borderRightColor = 'var(--signal, #FF4F00)';
        shutterR.style.borderLeftColor = 'var(--signal, #FF4F00)';
      }

      const chromeFade = Math.max(0, 1 - exitEase * 1.7);
      topBar.style.opacity = chromeFade.toFixed(3);
      botBar.style.opacity = chromeFade.toFixed(3);
      frame.style.opacity = (0.72 * chromeFade).toFixed(3);

      // Bottom telemetry readout
      sEl.textContent = `${strokeMmNow.toFixed(1).padStart(4, '0')}mm`;
      t1El.textContent = `-${Math.abs(theta1Deg).toFixed(1).padStart(5, '0')}°`;
      t2El.textContent = `+${Math.abs(theta2Deg).toFixed(1).padStart(5, '0')}°`;
      rpmEl.textContent = `${String(rpm).padStart(3, '0')} RPM`;
    };

    if (isFrozen) {
      applyFrame(Math.max(0, Math.min(1, freezeAt)) * TOTAL_MS);
      resolve();
      return;
    }

    const tick = (now: number) => {
      if (finished) return;
      const elapsed = now - startTime;
      applyFrame(elapsed);
      if (elapsed >= TOTAL_MS) {
        cleanup(true, true);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    applyFrame(0);
    rafId = requestAnimationFrame(tick);
  });
}
