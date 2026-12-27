/**
 * Signature Motion Piece #1: Key-Drop Mechanical Activation Intro ("KEY-DROP IGNITION")
 *
 * 100% kinematically exact, zero-slip 3-phase GB/T activation sequence (~2.58 s total):
 * - Phase 1 (0.00–0.38 s): Chamfered signal-orange Activation Block (`ACT·01`) drops under
 *   gravity (`t²`) down a machined vertical guide chute onto the rack plunger head, firing
 *   concentric CAD impact rings (`⊕ ENGAGED`) and flipping status `STANDBY → ACTIVATED`.
 * - Phase 2 (0.38–2.02 s, 1.64 s continuous power stroke): Seated block + 20° toothed vertical
 *   rack plunge smoothly downward (`s: 0 → 63.0 mm`), compressing a 6.5-coil helical spring
 *   while driving parametric involute pinion `z₁ = 12` and flywheel gear `z₂ = 20` in STRICT
 *   no-slip kinematic lockstep at EVERY frame:
 *     `θ₁(t) = -s(t) / r_pitch1`  and  `θ₂(t) = -(z₁ / z₂) · θ₁(t)`
 *   Whenever the rack moves, both gears rotate (`σH MESH` contact stress glow proportional to
 *   `|ds/dt|`); the exact instant the rack reaches bottom dead center (`ds/dt = 0`, `LOCKED`),
 *   both gears stop (`RPM = 0`) as the flywheel cam striker arrives at `0°` and kicks open the
 *   right-hand `RELEASE PAWL` (`RELEASE`).
 * - Phase 3 (1.98–2.58 s): Mechanical axial split + left/right drafting-sheet shutters parting
 *   along a `--signal` cutting seam; fires `opts.onRevealStart?.()` once at `exitRaw >= 0.18`
 *   (~2.09 s) and removes overlay with 0 ms timeout on natural completion.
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
  /** Retained for API compatibility (intro plays on every visit and on-demand replay). */
  force?: boolean;
  /** Override localStorage key if needed. */
  storageKey?: string;
  /** Optional debug/preview hook: freeze at a normalized progress [0..1] (disables auto-close). */
  freezeAt?: number;
  /** Ignore prefers-reduced-motion (only for explicit preview/testing). */
  ignoreReducedMotion?: boolean;
  /**
   * Fires once the instant Phase 3 shutters start parting (~2.09 s), on early Skip/ESC,
   * or immediately under prefers-reduced-motion — enabling zero-gap hero handoff.
   */
  onRevealStart?: () => void;
}

const STYLE_ID = 'fx-gear-intro-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Exact mechanical parameters: m = 4.0 mm, alpha = 20°, z1 = 12 (pinion), z2 = 20 (flywheel)
const MODULE_MM = 4;
const SCALE = 2.3; // SVG drawing units per mm
const M_SVG = MODULE_MM * SCALE; // 9.2
const Z1 = 12;
const Z2 = 20;
const PRESSURE_DEG = 20;
const ALPHA_RAD = (PRESSURE_DEG * Math.PI) / 180;
const RATIO = Z2 / Z1; // 1.6667
const PITCH_LINEAR = Math.PI * M_SVG; // 28.903 SVG units per rack tooth
const STROKE_MM = 63.0;
const STROKE_SVG = STROKE_MM * SCALE; // 144.9 SVG units -> θ1 = -150.40°, θ2 = +90.24°

// 3-phase choreography budget: 2580 ms
const TOTAL_MS = 2580;
const DROP_END_MS = 380;
const STROKE_START_MS = 380;
const STROKE_END_MS = 2020; // 1.64 s weighty continuous rack-driven power stroke
const EXIT_START_MS = 1980;

/** Smooth S-curve with brisk mechanical launch and damped spring cushion at bottom dead center. */
function strokeEase(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  // Blend quintic S-curve with slight front-weighted torque pickup; derivative = 0 at t=0 and t=1
  const q = t * t * t * (10 + t * (-15 + 6 * t));
  return Math.pow(q, 0.88);
}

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
  font-size: 10px;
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
 * so pinion tooth k = z1/2 (pointing along -X at angle pi) meshes cleanly with zero overlap
 * across the entire 63 mm plunge stroke.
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
  const halfTip = Math.max(1.4, halfPitch * 0.5 - M_SVG * tanA);
  const halfRoot = halfPitch * 0.5 + 1.25 * M_SVG * tanA;

  // Place tooth centers at yc + (k + 0.5) * p spanning full rack height so teeth never run out
  const centers: number[] = [];
  for (let k = -9; k <= 4; k++) {
    const ty = yc + (k + 0.5) * PITCH_LINEAR;
    if (ty - halfRoot >= topY + 11 && ty + halfRoot <= botY - 8) {
      centers.push(ty);
    }
  }

  // Plunger head flange at top + detent lock notch on left backing wall
  const notchY = topY + 26;
  const pts: string[] = [
    `M${(backX - 5).toFixed(1)} ${topY.toFixed(1)}`,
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
    `L${backX.toFixed(1)} ${(notchY + 9).toFixed(1)}`,
    `L${(backX + 9).toFixed(1)} ${(notchY + 5).toFixed(1)}`,
    `L${(backX + 9).toFixed(1)} ${(notchY - 5).toFixed(1)}`,
    `L${backX.toFixed(1)} ${(notchY - 9).toFixed(1)}`,
    `L${backX.toFixed(1)} ${(topY + 10).toFixed(1)}`,
    `L${(backX - 5).toFixed(1)} ${(topY + 10).toFixed(1)}`,
    'Z',
  );
  return pts.join('');
}

/** Generates a crisp 6-coil helical compression spring path between yTop and yBot. */
function buildSpringPath(cx: number, yTop: number, yBot: number, halfW: number, coils = 6): string {
  const h = Math.max(26, yBot - yTop);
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
 * Runs the 3-phase rack-coupled Key-Drop Mechanical Activation Intro inside `root`.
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
    const yc = 322;
    const x1 = 448;
    const x2 = x1 + g1.pitchRadius + g2.pitchRadius; // 448 + 55.2 + 92.0 = 595.2
    const pitchX12 = x1 + g1.pitchRadius; // 503.2
    const rackPitchX = x1 - g1.pitchRadius; // 392.8 (exact tangent to pinion left pitch circle)
    const rackBackX = 344;
    const rackCx = (rackBackX + (rackPitchX - 1.25 * M_SVG)) * 0.5; // ~362.6
    const rackTop0 = 104;
    const rackBot0 = 342;
    const springSeatY = 528;

    // Chamfered Activation Block dimensions
    const blockW = 44;
    const blockH = 38;
    const blockDropStartY = 16;
    const blockSeatedY = rackTop0 - blockH; // 66 (lands squarely on rack head at y = 104)

    // Precompute exact no-slip end-of-stroke angles
    const maxTheta1Deg = -((STROKE_SVG / g1.pitchRadius) * 180) / Math.PI; // -150.40°
    const maxTheta2Deg = -(maxTheta1Deg / RATIO); // +90.24°
    const phase2Deg = meshingPhaseDeg(Z2); // 171.0°
    // Cam striker arm index so it starts at -90.24° (12 o'clock) and hits RELEASE PAWL at exact 0.0° at end-of-stroke!
    const camIndexDeg = -(phase2Deg + maxTheta2Deg);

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

    const mechRoot = svgEl('g');

    // === LEFT SUB-ASSEMBLY (Guide Chute + Detent Latch + Spring + Toothed Rack + ACT·01 Block) ===
    const leftGroup = svgEl('g');
    leftGroup.append(
      svgEl('line', { x1: rackPitchX.toFixed(1), y1: 42, x2: rackPitchX.toFixed(1), y2: springSeatY + 10, class: 'ki-pitch' }),
      svgEl('line', { x1: rackCx.toFixed(1), y1: 16, x2: rackCx.toFixed(1), y2: springSeatY + 14, class: 'ki-centerline' }),
    );

    const chuteLeftX = rackBackX - 12;
    const chuteRightX = rackCx + blockW * 0.5 + 4;
    leftGroup.append(
      svgEl('path', {
        d: `M${(chuteLeftX - 8).toFixed(1)} 34 L${chuteLeftX.toFixed(1)} 48 L${chuteLeftX.toFixed(1)} ${springSeatY} L${(chuteLeftX - 10).toFixed(1)} ${springSeatY} L${(chuteLeftX - 10).toFixed(1)} 34 Z`,
        class: 'ki-solid',
      }),
      svgEl('path', {
        d: `M${(chuteRightX + 8).toFixed(1)} 34 L${chuteRightX.toFixed(1)} 48 L${chuteRightX.toFixed(1)} 214 L${(chuteRightX + 8).toFixed(1)} 214 Z`,
        class: 'ki-solid',
      }),
      svgEl('line', { x1: 304, y1: springSeatY, x2: 416, y2: springSeatY, stroke: 'var(--ink, #14161A)', 'stroke-width': 1.8 }),
    );
    const groundHatch: string[] = [];
    for (let hx = 310; hx <= 412; hx += 10) {
      groundHatch.push(`M${hx} ${springSeatY}L${hx - 8} ${springSeatY + 10}`);
    }
    leftGroup.appendChild(svgEl('path', { d: groundHatch.join(''), class: 'ki-hatch' }));
    const chuteLbl = svgEl('text', { x: 304, y: 50, 'text-anchor': 'end', class: 'ki-label' });
    chuteLbl.textContent = 'GUIDE CHUTE';
    leftGroup.appendChild(chuteLbl);

    // Helical compression spring underneath rack
    const springPath = svgEl('path', {
      d: buildSpringPath(rackCx, rackBot0, springSeatY, 16),
      class: 'ki-spring',
    });
    leftGroup.appendChild(springPath);

    // Side Detent Latch aligned with rack notch at bottom dead center (s = STROKE_SVG)
    const latchY = rackTop0 + STROKE_SVG + 26;
    const latchHousing = svgEl('rect', {
      x: chuteLeftX - 42,
      y: latchY - 10,
      width: 32,
      height: 20,
      class: 'ki-solid',
    });
    const latchPin = svgEl('path', {
      d: `M${(chuteLeftX - 12).toFixed(1)} ${(latchY - 5).toFixed(1)} L${(chuteLeftX + 8).toFixed(1)} ${(latchY - 5).toFixed(1)} L${(chuteLeftX + 13).toFixed(1)} ${latchY.toFixed(1)} L${(chuteLeftX + 8).toFixed(1)} ${(latchY + 5).toFixed(1)} L${(chuteLeftX - 12).toFixed(1)} ${(latchY + 5).toFixed(1)} Z`,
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

    // Plunging Vertical Toothed Rack (7.5 teeth, continuously meshed throughout 63 mm stroke)
    const rackGroup = svgEl('g');
    rackGroup.append(
      svgEl('path', { d: buildRackPath(rackBackX, rackPitchX, rackTop0, rackBot0, yc), class: 'ki-tooth' }),
      svgEl('rect', {
        x: (rackBackX + 11).toFixed(1),
        y: (rackTop0 + 50).toFixed(1),
        width: 7.5,
        height: 124,
        rx: 3.75,
        class: 'ki-detail',
      }),
    );
    leftGroup.appendChild(rackGroup);

    // Chamfered Signal-Orange Activation Block (`ACT·01`)
    const actBlock = svgEl('g', { transform: `translate(${rackCx.toFixed(1)}, ${blockDropStartY.toFixed(1)})` });
    const hw = blockW * 0.5;
    const ch = 6;
    actBlock.append(
      svgEl('polygon', {
        points: `${-hw + ch},0 ${hw - ch},0 ${hw},${ch} ${hw},${blockH - ch} ${hw - ch},${blockH} ${-hw + ch},${blockH} ${-hw},${blockH - ch} ${-hw},${ch}`,
        class: 'ki-act-body',
      }),
      svgEl('line', { x1: -hw + 5, y1: 8, x2: hw - 5, y2: 8, stroke: 'var(--signal-ink, #14161A)', 'stroke-width': 0.9, opacity: 0.7 }),
      svgEl('line', { x1: -hw + 5, y1: blockH - 8, x2: hw - 5, y2: blockH - 8, stroke: 'var(--signal-ink, #14161A)', 'stroke-width': 0.9, opacity: 0.7 }),
    );
    const actLbl = svgEl('text', { x: 0, y: blockH * 0.5 + 3.5, 'text-anchor': 'middle', class: 'ki-act-ink' });
    actLbl.textContent = 'ACT·01';
    actBlock.appendChild(actLbl);
    leftGroup.appendChild(actBlock);

    // Impact Shockwave Ring + `⊕ ENGAGED` marker at rack head
    const impactGroup = svgEl('g', { transform: `translate(${rackCx.toFixed(1)}, ${rackTop0})`, opacity: '0' });
    const impactRing1 = svgEl('circle', { cx: 0, cy: 0, r: 10, fill: 'none', stroke: 'var(--signal, #FF4F00)', 'stroke-width': 2.2 });
    const impactRing2 = svgEl('circle', { cx: 0, cy: 0, r: 18, fill: 'none', stroke: 'var(--signal, #FF4F00)', 'stroke-width': 1.1, 'stroke-dasharray': '6 4' });
    const impactTxt = svgEl('text', { x: -46, y: -12, 'text-anchor': 'end', class: 'ki-label-accent' });
    impactTxt.textContent = '⊕ ENGAGED';
    impactGroup.append(impactRing1, impactRing2, impactTxt);
    leftGroup.appendChild(impactGroup);

    // Live Vertical Stroke Dimension Line on left (`s 0.0 -> 63.0`)
    const dimX = 266;
    const strokeExtTop = svgEl('line', { x1: dimX - 6, y1: rackTop0, x2: chuteLeftX - 14, y2: rackTop0, class: 'ki-dim-ext' });
    const strokeExtBot = svgEl('line', { x1: dimX - 6, y1: rackTop0, x2: chuteLeftX - 14, y2: rackTop0, class: 'ki-dim-ext' });
    const strokeDimLine = svgEl('line', { x1: dimX, y1: rackTop0, x2: dimX, y2: rackTop0, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 1.4 });
    const strokeDimLbl = svgEl('text', { x: dimX - 10, y: rackTop0 + 4, 'text-anchor': 'end', class: 'ki-label-accent' });
    strokeDimLbl.textContent = 's 0.0';
    leftGroup.append(strokeExtTop, strokeExtBot, strokeDimLine, strokeDimLbl);

    // === REFERENCE LAYER (Datum Axes, Pitch Circles, Line of Action, FEA Flare, Dimensions) ===
    const refLayer = svgEl('g');
    refLayer.append(
      svgEl('line', { x1: 318, y1: yc, x2: 794, y2: yc, class: 'ki-centerline' }),
      svgEl('line', { x1: x1, y1: yc - g1.tipRadius - 32, x2: x1, y2: yc + g2.tipRadius + 46, class: 'ki-centerline' }),
      svgEl('line', { x1: x2, y1: yc - g2.tipRadius - 32, x2: x2, y2: yc + g2.tipRadius + 46, class: 'ki-centerline' }),
      svgEl('circle', { cx: x1, cy: yc, r: g1.baseRadius.toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: x2, cy: yc, r: g2.baseRadius.toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: x1, cy: yc, r: g1.pitchRadius.toFixed(1), class: 'ki-pitch' }),
      svgEl('circle', { cx: x2, cy: yc, r: g2.pitchRadius.toFixed(1), class: 'ki-pitch' }),
    );

    const loaDx = Math.sin(ALPHA_RAD);
    const loaDy = Math.cos(ALPHA_RAD);
    const loaLine = svgEl('line', {
      x1: (pitchX12 - 50 * loaDx).toFixed(1),
      y1: (yc + 50 * loaDy).toFixed(1),
      x2: (pitchX12 + 54 * loaDx).toFixed(1),
      y2: (yc - 54 * loaDy).toFixed(1),
      class: 'ki-loa',
    });
    const feaGroup = svgEl('g', { opacity: '0' });
    const feaHaloCircle = svgEl('circle', { cx: pitchX12.toFixed(1), cy: yc, r: 28, fill: 'url(#ki-fea-halo)' });
    const feaArcLine = svgEl('path', {
      d: `M${(pitchX12 - 20 * loaDx).toFixed(1)} ${(yc + 20 * loaDy).toFixed(1)} L${(pitchX12 + 20 * loaDx).toFixed(1)} ${(yc - 20 * loaDy).toFixed(1)}`,
      stroke: 'url(#ki-fea-grad)',
      'stroke-width': 5.5,
      'stroke-linecap': 'round',
      fill: 'none',
    });
    const feaLbl = svgEl('text', { x: pitchX12.toFixed(1), y: yc + 92, 'text-anchor': 'middle', class: 'ki-label-accent' });
    feaLbl.textContent = 'σH MESH';
    feaGroup.append(feaHaloCircle, feaArcLine, feaLbl);

    refLayer.append(
      loaLine,
      feaGroup,
      svgEl('circle', { cx: rackPitchX.toFixed(1), cy: yc, r: 3.4, fill: 'var(--signal, #FF4F00)' }),
      svgEl('circle', { cx: pitchX12.toFixed(1), cy: yc, r: 3.4, fill: 'var(--signal, #FF4F00)' }),
    );

    // Center-distance dimension line a = 64.00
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

    const z1Lbl = svgEl('text', { x: x1, y: yc - g1.tipRadius - 40, 'text-anchor': 'middle', class: 'ki-label' });
    z1Lbl.textContent = `z₁=${Z1} · Ø${MODULE_MM * Z1}`;
    const z2Lbl = svgEl('text', { x: x2, y: yc - g2.tipRadius - 40, 'text-anchor': 'middle', class: 'ki-label' });
    z2Lbl.textContent = `z₂=${Z2} · Ø${MODULE_MM * Z2}`;
    refLayer.append(z1Lbl, z2Lbl);

    // === PINION z₁ = 12 ===
    const gear1Wrap = svgEl('g', { transform: `translate(${x1}, ${yc})` });
    const gear1Spin = svgEl('g');
    gear1Spin.append(
      svgEl('path', { d: g1.toothPath, class: 'ki-tooth' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.72).toFixed(1), class: 'ki-thin' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.44).toFixed(1), class: 'ki-detail' }),
      svgEl('path', { d: buildKeyedBorePath(g1.rootRadius * 0.24, g1.rootRadius * 0.14, g1.rootRadius * 0.08), class: 'ki-detail' }),
      svgEl('line', { x1: 0, y1: -g1.rootRadius * 0.44, x2: 0, y2: -g1.rootRadius * 0.72, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 2.2 }),
    );
    gear1Wrap.appendChild(gear1Spin);

    // === FLYWHEEL GEAR z₂ = 20 + OUTPUT CAM STRIKER + RELEASE PAWL ===
    const gear2Wrap = svgEl('g', { transform: `translate(${x2}, ${yc})` });
    const gear2Spin = svgEl('g', { transform: `rotate(${phase2Deg.toFixed(3)})` });
    gear2Spin.append(
      svgEl('path', { d: g2.toothPath, class: 'ki-tooth' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.84).toFixed(1), class: 'ki-detail' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.59).toFixed(1), class: 'ki-base' }),
      svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.34).toFixed(1), class: 'ki-detail' }),
      svgEl('path', { d: buildKeyedBorePath(g2.rootRadius * 0.18, g2.rootRadius * 0.11, g2.rootRadius * 0.06), class: 'ki-detail' }),
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      gear2Spin.appendChild(
        svgEl('circle', {
          cx: (g2.rootRadius * 0.59 * Math.cos(a)).toFixed(1),
          cy: (g2.rootRadius * 0.59 * Math.sin(a)).toFixed(1),
          r: (g2.rootRadius * 0.14).toFixed(1),
          class: 'ki-detail',
        })
      );
    }
    // Output cam striker arm indexed so it starts at 12 o'clock (-90.24°) and hits 3 o'clock (0.0°) at bottom dead center!
    const camArm = svgEl('g', { transform: `rotate(${camIndexDeg.toFixed(2)})` });
    camArm.append(
      svgEl('path', {
        d: `M 0 -6.5 L ${(g2.rootRadius * 0.82).toFixed(1)} -3.8 L ${(g2.tipRadius + 10).toFixed(1)} 0 L ${(g2.rootRadius * 0.82).toFixed(1)} 3.8 L 0 6.5 Z`,
        fill: 'var(--signal, #FF4F00)',
        stroke: 'var(--ink, #14161A)',
        'stroke-width': 1.15,
        opacity: 0.92,
      }),
      svgEl('circle', { cx: (g2.rootRadius * 0.72).toFixed(1), cy: 0, r: 3.2, fill: 'var(--paper, #EEEBE4)', stroke: 'var(--ink, #14161A)', 'stroke-width': 1 }),
    );
    gear2Spin.appendChild(camArm);

    const flywheelSweepArc = svgEl('path', {
      d: '',
      fill: 'none',
      stroke: 'var(--signal, #FF4F00)',
      'stroke-width': 3.0,
      'stroke-linecap': 'round',
      opacity: '0',
    });
    gear2Wrap.append(gear2Spin, flywheelSweepArc);

    // Right-hand Spring-Loaded Release Pawl
    const pawlPivotX = x2 + g2.tipRadius + 44; // ~740
    const pawlPivotY = yc - 54;
    const pawlWrap = svgEl('g');
    const pawlArm = svgEl('g', { transform: `translate(${pawlPivotX.toFixed(1)}, ${pawlPivotY.toFixed(1)})` });
    pawlArm.append(
      svgEl('path', {
        d: 'M -6 -6 L 6 -6 L 6 56 L -26 64 L -32 54 L -6 44 Z',
        class: 'ki-solid',
      }),
      svgEl('circle', { cx: 0, cy: 0, r: 8.5, class: 'ki-solid' }),
      svgEl('circle', { cx: 0, cy: 0, r: 3.2, fill: 'var(--signal, #FF4F00)' }),
    );
    const pawlTag = svgEl('text', { x: pawlPivotX.toFixed(1), y: pawlPivotY - 18, 'text-anchor': 'middle', class: 'ki-label' });
    pawlTag.textContent = 'RELEASE PAWL';
    const unlockTag = svgEl('text', { x: pawlPivotX + 6, y: yc + 32, 'text-anchor': 'middle', class: 'ki-label-accent', opacity: '0' });
    unlockTag.textContent = 'UNLOCKED ↗';
    pawlWrap.append(pawlArm, pawlTag, unlockTag);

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

    const applyFrame = (elapsedMs: number) => {
      const clampedMs = Math.max(0, Math.min(TOTAL_MS, elapsedMs));
      const overallP = clampedMs / TOTAL_MS;
      progBarEl.style.width = `${(overallP * 100).toFixed(1)}%`;

      // === Phase 1: Activation Block Gravity Drop & Impact (0 .. 380 ms) ===
      const dropRaw = Math.min(1, clampedMs / DROP_END_MS);
      const dropGravity = dropRaw * dropRaw;
      const blockDropY = blockDropStartY + (blockSeatedY - blockDropStartY) * dropGravity;

      const impactAge = clampedMs - DROP_END_MS;
      if (impactAge >= 0 && impactAge < 300) {
        const ip = impactAge / 300;
        const ie = servoEase(ip);
        impactGroup.setAttribute('opacity', (1 - ip).toFixed(3));
        impactRing1.setAttribute('r', (12 + ie * 42).toFixed(1));
        impactRing2.setAttribute('r', (20 + ie * 58).toFixed(1));
      } else {
        impactGroup.setAttribute('opacity', '0');
      }
      const recoilY =
        impactAge >= 0 && impactAge < 110 ? Math.sin((impactAge / 110) * Math.PI) * 3.2 : 0;
      mechRoot.setAttribute('transform', `translate(0, ${recoilY.toFixed(2)})`);

      // === Phase 2: Continuous Rack-and-Pinion Power Stroke (380 .. 2020 ms, 1.64 s!) ===
      const strokeDurSec = (STROKE_END_MS - STROKE_START_MS) / 1000;
      const strokeRaw =
        clampedMs <= STROKE_START_MS
          ? 0
          : Math.min(1, (clampedMs - STROKE_START_MS) / (STROKE_END_MS - STROKE_START_MS));
      const sNorm = strokeEase(strokeRaw);
      const strokeY = STROKE_SVG * sNorm;
      const strokeMmNow = STROKE_MM * sNorm;

      // STRICT NO-SLIP KINEMATIC COUPLING AT EVERY FRAME:
      // θ1(t) = -s(t) / r_pitch1,  θ2(t) = -(z1 / z2) * θ1(t)
      // Once strokeRaw === 1 (s === S_max), ds/dt === 0 so BOTH gears are strictly stationary!
      const theta1Rad = -(strokeY / g1.pitchRadius);
      const theta1Deg = (theta1Rad * 180) / Math.PI;
      const theta2Deg = -(theta1Deg / RATIO);

      // Exact instantaneous ds/dt & pinion RPM (strictly 0 when rack is stationary!)
      const eps = 0.008;
      const dsNormDt =
        strokeRaw > 0.001 && strokeRaw < 0.999
          ? (strokeEase(Math.min(1, strokeRaw + eps)) - strokeEase(Math.max(0, strokeRaw - eps))) /
            (2 * eps * strokeDurSec)
          : 0;
      const dsSvgPerSec = STROKE_SVG * Math.max(0, dsNormDt);
      const omega1RadPerSec = dsSvgPerSec / g1.pitchRadius;
      const rpm = Math.round((omega1RadPerSec * 60) / (Math.PI * 2));

      // Move seated activation block + toothed rack + compress spring in exact sync
      const activeBlockY = dropRaw < 1 ? blockDropY : blockSeatedY + strokeY;
      actBlock.setAttribute('transform', `translate(${rackCx.toFixed(1)}, ${activeBlockY.toFixed(1)})`);
      rackGroup.setAttribute('transform', `translate(0, ${strokeY.toFixed(2)})`);
      springPath.setAttribute('d', buildSpringPath(rackCx, rackBot0 + strokeY, springSeatY, 16));

      // Live vertical stroke dimension bar
      const dimBotY = rackTop0 + strokeY;
      strokeExtBot.setAttribute('y1', dimBotY.toFixed(1));
      strokeExtBot.setAttribute('y2', dimBotY.toFixed(1));
      strokeDimLine.setAttribute('y2', dimBotY.toFixed(1));
      strokeDimLbl.setAttribute('y', ((rackTop0 + dimBotY) * 0.5 + 4).toFixed(1));
      strokeDimLbl.textContent = `s ${strokeMmNow.toFixed(1)}`;

      // Rotate pinion & flywheel strictly coupled to rack displacement s(t)
      gear1Spin.setAttribute('transform', `rotate(${theta1Deg.toFixed(2)})`);
      gear2Spin.setAttribute('transform', `rotate(${(phase2Deg + theta2Deg).toFixed(2)})`);

      // Side detent latch snaps cleanly into rack notch right at bottom dead center (1880 .. 2020 ms)
      const latchRaw = Math.max(0, Math.min(1, (clampedMs - 1880) / 140));
      const latchEase = servoEase(latchRaw);
      latchPin.setAttribute('transform', `translate(${(latchEase * 13).toFixed(1)}, 0)`);
      latchTag.setAttribute('opacity', latchEase > 0.55 ? '1' : '0');

      // Phase 3 exit fraction
      const exitRaw =
        clampedMs <= EXIT_START_MS
          ? 0
          : Math.min(1, (clampedMs - EXIT_START_MS) / (TOTAL_MS - EXIT_START_MS));
      const exitEase = servoEase(exitRaw);

      // FEA Hertzian contact-stress glow strictly proportional to |ds/dt|
      if (omega1RadPerSec > 0.15 && exitRaw < 0.4) {
        const intensity = Math.min(1, omega1RadPerSec / 3.0);
        const pulse = 0.84 + 0.16 * Math.sin(clampedMs * 0.028);
        feaGroup.setAttribute('opacity', (Math.min(1, 0.25 + intensity * 0.95) * (1 - exitEase * 2.5)).toFixed(3));
        const half = 14 + intensity * 28 * pulse;
        feaArcLine.setAttribute(
          'd',
          `M${(pitchX12 - half * loaDx).toFixed(1)} ${(yc + half * loaDy).toFixed(1)} L${(pitchX12 + half * loaDx).toFixed(1)} ${(yc - half * loaDy).toFixed(1)}`
        );
        feaHaloCircle.setAttribute('r', (20 + intensity * 24 * pulse).toFixed(1));
      } else {
        feaGroup.setAttribute('opacity', '0');
      }

      // Flywheel angular sweep arc around hub (sweeps -90.24° -> 0° matching cam striker!)
      if (theta2Deg > 2 && exitRaw < 0.65) {
        flywheelSweepArc.setAttribute('opacity', (0.85 * (1 - exitEase * 1.5)).toFixed(3));
        flywheelSweepArc.setAttribute('d', buildSweepArc(0, 0, g2.rootRadius * 0.44, -90.24, theta2Deg));
      } else {
        flywheelSweepArc.setAttribute('opacity', '0');
      }

      // Release pawl kicks open right as flywheel cam striker arrives at 0° near end-of-stroke (1820 .. 2020 ms)
      const pawlRaw = Math.max(0, Math.min(1, (clampedMs - 1820) / 180));
      const pawlKick = servoEase(pawlRaw) * -32;
      pawlArm.setAttribute('transform', `translate(${pawlPivotX.toFixed(1)}, ${pawlPivotY.toFixed(1)}) rotate(${pawlKick.toFixed(1)})`);
      unlockTag.setAttribute('opacity', pawlRaw > 0.35 ? (1 - exitEase * 1.8).toFixed(2) : '0');

      // Status pill progression: STANDBY -> ACTIVATED -> DRIVE -> RELEASE
      if (clampedMs < DROP_END_MS) {
        statusBadge.textContent = 'STANDBY';
        statusBadge.classList.remove('is-hot');
      } else if (clampedMs < 760) {
        statusBadge.textContent = 'ACTIVATED';
        statusBadge.classList.add('is-hot');
      } else if (clampedMs < 1840) {
        statusBadge.textContent = 'DRIVE';
        statusBadge.classList.add('is-hot');
      } else {
        statusBadge.textContent = 'RELEASE';
        statusBadge.classList.add('is-hot');
      }

      // === Phase 3: Axial Split & Drafting-Sheet Shutter Reveal (1980 .. 2580 ms) ===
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

      // Bottom telemetry readout (strictly synchronized with rack kinematics)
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
