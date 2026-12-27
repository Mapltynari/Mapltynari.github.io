/**
 * Signature Motion Piece #1: Parametric Involute Meshing Spur Gears Intro (Kinetic Edition)
 *
 * 3-phase cinematic blueprint opening (<= 2.25 s total):
 * - Phase 1 (0–0.45 s): Plotter-pen stroke-dashoffset draw-in of centerlines, pitch
 *   circles, true GB/T 1357 involute gear profiles (m = 4, z1 = 18, z2 = 27, alpha = 20°),
 *   and crisp specification readout tick-in.
 * - Phase 2 (0.45–1.55 s): Torque engagement & full pinion revolution (360° / -240°) with
 *   an animated FEA Hertzian contact-stress arc pulsing along the 20° line of action and
 *   live θ₁ / θ₂ / RPM telemetry.
 * - Phase 3 (1.55–2.22 s): Mechanical split disassembly — both gears translate outward
 *   radially along the center-distance axis while left/right drafting-sheet shutters part
 *   along a vivid --signal cutting seam to reveal the hero underneath.
 *
 * - Skippable anytime via button or ESC
 * - Plays automatically on every page load / refresh (supports `{ force: true }` for on-demand replay)
 * - Disabled under `prefers-reduced-motion: reduce` (unless `{ ignoreReducedMotion: true }`)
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
  /** Play even if the visitor has already seen the intro in localStorage (e.g. Replay button). */
  force?: boolean;
  /** Override localStorage key if needed. */
  storageKey?: string;
  /** Optional debug/preview hook: freeze at a normalized progress [0..1] (disables auto-close). */
  freezeAt?: number;
  /** Ignore prefers-reduced-motion (only for explicit preview/testing). */
  ignoreReducedMotion?: boolean;
  /**
   * Fires once the instant Phase 3 shutters start parting (~1.67 s), on early Skip/ESC,
   * or immediately under prefers-reduced-motion — enabling zero-gap hero handoff.
   */
  onRevealStart?: () => void;
}

const STYLE_ID = 'fx-gear-intro-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Mechanical specification: standard full-depth 20° involute spur gear pair
const MODULE_MM = 4;
const Z1 = 18;
const Z2 = 27;
const PRESSURE_DEG = 20;
const SCALE = 3.2; // SVG units per mm
const CENTER_DIST_MM = (MODULE_MM * (Z1 + Z2)) / 2; // 90.00 mm
const RATIO = Z2 / Z1; // 1.500

// Total choreography budget: 2220 ms (<= 2300 ms)
const TOTAL_MS = 2220;
const DRAW_END_MS = 450;
const ROTATE_START_MS = 420;
const ROTATE_END_MS = 1550;
const EXIT_START_MS = 1550;
const PINION_SWEEP_DEG = 360; // 1 full pinion revolution -> gear turns -240°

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
    // Ignore storage restriction in private mode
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
  transition: opacity 160ms cubic-bezier(.2,.7,0,1);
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
  inset: clamp(12px, 2vw, 24px);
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
  gap: 16px;
  padding: clamp(22px, 3vw, 38px) clamp(24px, 3.6vw, 44px);
  font-size: clamp(10px, 1vw, 12px);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-2, #5B5F66);
}

.fx-intro-bot {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: clamp(22px, 3vw, 38px) clamp(24px, 3.6vw, 44px);
  font-size: clamp(10px, 1vw, 12px);
  letter-spacing: 0.06em;
  color: var(--ink-2, #5B5F66);
}

.fx-intro-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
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
}

.fx-intro-skip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 12px;
  letter-spacing: 0.08em;
  cursor: pointer;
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
  padding: 0 clamp(16px, 3vw, 48px);
  min-height: 0;
}

.fx-intro-svg {
  width: min(94vw, 1080px);
  max-height: 70vh;
  height: auto;
  overflow: visible;
  display: block;
}

.fx-intro-svg .fx-tooth {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 1.9;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.fx-intro-svg .fx-detail {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 1.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fx-intro-svg .fx-thin {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.9;
  stroke-linecap: round;
}

.fx-intro-svg .fx-centerline {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.85;
  stroke-dasharray: 16 4 2.5 4;
  opacity: 0.85;
}

.fx-intro-svg .fx-pitch {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.15;
  stroke-dasharray: 10 4 2 4;
  opacity: 0.9;
}

.fx-intro-svg .fx-base {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.7;
  stroke-dasharray: 3 4;
  opacity: 0.55;
}

.fx-intro-svg .fx-loa {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.15;
  stroke-dasharray: 5 3;
}

.fx-intro-svg .fx-dim-line {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 0.95;
}

.fx-intro-svg .fx-dim-ext {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.75;
}

.fx-intro-svg .fx-dim-arrow {
  fill: var(--ink, #14161A);
}

.fx-intro-svg .fx-label {
  fill: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.fx-intro-svg .fx-label-accent {
  fill: var(--signal-text, #A83200);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.fx-intro-telemetry {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  align-items: center;
}

.fx-intro-telemetry .fx-val {
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-intro-telemetry .fx-sig {
  color: var(--signal-text, #A83200);
  font-weight: 600;
}

.fx-intro-bar {
  width: clamp(90px, 16vw, 180px);
  height: 4px;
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

@media (max-width: 640px) {
  .fx-intro-top,
  .fx-intro-bot {
    padding: 18px 20px;
    font-size: 10px;
  }
  .fx-intro-hide-sm {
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

function createArrowPolygon(x: number, y: number, dirX: number, dirY: number, len = 8, halfW = 2.6): SVGPolygonElement {
  const bx = x - dirX * len;
  const by = y - dirY * len;
  const px = -dirY * halfW;
  const py = dirX * halfW;
  const pts = `${x.toFixed(2)},${y.toFixed(2)} ${(bx + px).toFixed(2)},${(by + py).toFixed(2)} ${(bx - px).toFixed(2)},${(by - py).toFixed(2)}`;
  return svgEl('polygon', { points: pts, class: 'fx-dim-arrow' });
}

interface DrawableStroke {
  el: SVGGeometryElement;
  length: number;
}

function prepDrawable(el: SVGGeometryElement): DrawableStroke {
  const length = Math.max(1, el.getTotalLength());
  el.style.strokeDasharray = `${length}`;
  el.style.strokeDashoffset = `${length}`;
  return { el, length };
}

/**
 * Runs the 3-phase parametric involute spur-gear opening sequence inside `root`.
 * Plays automatically on every page load/refresh; resolves once the sequence
 * finishes, is skipped via button/ESC, or is bypassed under prefers-reduced-motion.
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

    const centerDistSvg = g1.pitchRadius + g2.pitchRadius; // 288
    const totalW = g1.tipRadius + centerDistSvg + g2.tipRadius;
    const vbW = 1000;
    const vbH = 560;
    const yc = 274;
    const x1 = (vbW - totalW) / 2 + g1.tipRadius;
    const x2 = x1 + centerDistSvg;
    const pitchX = x1 + g1.pitchRadius;
    const alphaRad = (PRESSURE_DEG * Math.PI) / 180;

    // Container overlay + split drafting-sheet shutters
    const overlay = document.createElement('div');
    overlay.className = 'fx-intro';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '机械图纸开场动画：渐开线齿轮啮合演示');

    const shutterL = document.createElement('div');
    shutterL.className = 'fx-intro-shutter fx-intro-shutter--l';
    const shutterR = document.createElement('div');
    shutterR.className = 'fx-intro-shutter fx-intro-shutter--r';
    const seam = document.createElement('div');
    seam.className = 'fx-intro-seam';
    const frame = document.createElement('div');
    frame.className = 'fx-intro-frame';
    overlay.append(shutterL, shutterR, seam, frame);

    // Top drafting header bar
    const topBar = document.createElement('div');
    topBar.className = 'fx-intro-top';
    topBar.innerHTML = `
      <div class="fx-intro-meta">
        <span class="fx-intro-tag">DWG // TMC-2026-000</span>
        <strong>INVOLUTE SPUR PAIR · GB/T 1357</strong>
        <span class="fx-intro-hide-sm">SCALE 3.2:1 · UNIT MM</span>
      </div>
    `;

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'fx-intro-skip';
    skipBtn.setAttribute('aria-label', '跳过开场动画');
    skipBtn.innerHTML = '<span>跳过 SKIP ↗</span><kbd>ESC</kbd>';
    topBar.appendChild(skipBtn);
    overlay.appendChild(topBar);

    // Center SVG technical drawing stage
    const stage = document.createElement('div');
    stage.className = 'fx-intro-stage';

    const svg = svgEl('svg', {
      viewBox: `0 0 ${vbW} ${vbH}`,
      class: 'fx-intro-svg',
      'aria-hidden': 'true',
    });

    // FEA Hertzian contact-stress gradient along the 20° line of action
    const defs = svgEl('defs');
    const feaGrad = svgEl('linearGradient', {
      id: 'fx-intro-fea-grad',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
    });
    const stops: Array<[string, string]> = [
      ['0%', 'var(--fea-1, #2B59C3)'],
      ['28%', 'var(--fea-2, #22B5BF)'],
      ['52%', 'var(--fea-4, #F2C230)'],
      ['76%', 'var(--fea-5, #E5432A)'],
      ['100%', 'var(--fea-1, #2B59C3)'],
    ];
    for (const [offset, color] of stops) {
      feaGrad.appendChild(svgEl('stop', { offset, 'stop-color': color }));
    }
    const feaHalo = svgEl('radialGradient', {
      id: 'fx-intro-fea-halo',
      cx: '50%',
      cy: '50%',
      r: '50%',
    });
    feaHalo.append(
      svgEl('stop', { offset: '0%', 'stop-color': 'var(--fea-5, #E5432A)', 'stop-opacity': '0.52' }),
      svgEl('stop', { offset: '42%', 'stop-color': 'var(--fea-4, #F2C230)', 'stop-opacity': '0.26' }),
      svgEl('stop', { offset: '72%', 'stop-color': 'var(--fea-2, #22B5BF)', 'stop-opacity': '0.12' }),
      svgEl('stop', { offset: '100%', 'stop-color': 'var(--fea-1, #2B59C3)', 'stop-opacity': '0' }),
    );
    defs.append(feaGrad, feaHalo);
    svg.appendChild(defs);

    // Reference / annotation layer
    const refLayer = svgEl('g', { class: 'fx-layer-ref' });

    const hAxis = svgEl('line', {
      x1: (x1 - g1.tipRadius - 42).toFixed(1),
      y1: yc,
      x2: (x2 + g2.tipRadius + 42).toFixed(1),
      y2: yc,
      class: 'fx-centerline',
    });
    const vAxis1 = svgEl('line', {
      x1: x1.toFixed(1),
      y1: (yc - g1.tipRadius - 30).toFixed(1),
      x2: x1.toFixed(1),
      y2: (yc + g2.tipRadius + 48).toFixed(1),
      class: 'fx-centerline',
    });
    const vAxis2 = svgEl('line', {
      x1: x2.toFixed(1),
      y1: (yc - g2.tipRadius - 30).toFixed(1),
      x2: x2.toFixed(1),
      y2: (yc + g2.tipRadius + 48).toFixed(1),
      class: 'fx-centerline',
    });
    refLayer.append(hAxis, vAxis1, vAxis2);

    const pitch1 = svgEl('circle', { cx: x1.toFixed(2), cy: yc, r: g1.pitchRadius.toFixed(2), class: 'fx-pitch' });
    const pitch2 = svgEl('circle', { cx: x2.toFixed(2), cy: yc, r: g2.pitchRadius.toFixed(2), class: 'fx-pitch' });
    const base1 = svgEl('circle', { cx: x1.toFixed(2), cy: yc, r: g1.baseRadius.toFixed(2), class: 'fx-base' });
    const base2 = svgEl('circle', { cx: x2.toFixed(2), cy: yc, r: g2.baseRadius.toFixed(2), class: 'fx-base' });
    refLayer.append(base1, base2, pitch1, pitch2);

    // Line of action tangent to both base circles through pitch point P
    const loaLen1 = Math.max(g1.pitchRadius * Math.sin(alphaRad) + 28, 128);
    const loaLen2 = g2.pitchRadius * Math.sin(alphaRad) + 22;
    const loaDx = Math.sin(alphaRad);
    const loaDy = Math.cos(alphaRad);
    const loaX1 = pitchX - loaLen1 * loaDx;
    const loaY1 = yc - loaLen1 * loaDy;
    const loaX2 = pitchX + loaLen2 * loaDx;
    const loaY2 = yc + loaLen2 * loaDy;

    const loaLine = svgEl('line', {
      x1: loaX1.toFixed(2),
      y1: loaY1.toFixed(2),
      x2: loaX2.toFixed(2),
      y2: loaY2.toFixed(2),
      class: 'fx-loa',
    });

    // Animated FEA contact-stress arc & Hertzian pulse along the 20° line of action
    const feaGroup = svgEl('g', { opacity: '0' });
    const feaHaloCircle = svgEl('circle', {
      cx: pitchX.toFixed(2),
      cy: yc,
      r: 42,
      fill: 'url(#fx-intro-fea-halo)',
    });
    const feaStressArc1 = svgEl('path', {
      d: `M${(pitchX - 28 * loaDx).toFixed(2)} ${(yc - 28 * loaDy).toFixed(2)} L${(pitchX + 28 * loaDx).toFixed(2)} ${(yc + 28 * loaDy).toFixed(2)}`,
      stroke: 'url(#fx-intro-fea-grad)',
      'stroke-width': 6.5,
      'stroke-linecap': 'round',
      fill: 'none',
    });
    const feaPulseRing = svgEl('circle', {
      cx: pitchX.toFixed(2),
      cy: yc,
      r: 14,
      fill: 'none',
      stroke: 'url(#fx-intro-fea-grad)',
      'stroke-width': 2.0,
    });
    const feaTag = svgEl('text', {
      x: (pitchX - 6).toFixed(1),
      y: (yc + 128).toFixed(1),
      'text-anchor': 'middle',
      class: 'fx-label-accent',
    });
    feaTag.textContent = 'σH CONTACT';
    feaGroup.append(feaHaloCircle, feaStressArc1, feaPulseRing, feaTag);

    // Vertical common tangent at pitch point P + α = 20° arc in open upper V-valley
    const pitchTangent = svgEl('line', {
      x1: pitchX.toFixed(2),
      y1: (yc - 134).toFixed(2),
      x2: pitchX.toFixed(2),
      y2: (yc + 84).toFixed(2),
      class: 'fx-dim-ext',
    });
    const arcR = 114;
    const arcEndX = pitchX - arcR * Math.sin(alphaRad);
    const arcEndY = yc - arcR * Math.cos(alphaRad);
    const alphaArc = svgEl('path', {
      d: `M${pitchX.toFixed(2)} ${(yc - arcR).toFixed(2)} A${arcR} ${arcR} 0 0 0 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`,
      class: 'fx-loa',
      'stroke-dasharray': 'none',
    });
    const alphaText = svgEl('text', {
      x: (pitchX - 24).toFixed(1),
      y: (yc - 122).toFixed(1),
      'text-anchor': 'middle',
      class: 'fx-label-accent',
    });
    alphaText.textContent = `α = ${PRESSURE_DEG}°`;

    const pitchDot = svgEl('circle', {
      cx: pitchX.toFixed(2),
      cy: yc,
      r: 3.6,
      fill: 'var(--signal, #FF4F00)',
    });
    const pitchRing = svgEl('circle', {
      cx: pitchX.toFixed(2),
      cy: yc,
      r: 8.5,
      fill: 'none',
      stroke: 'var(--signal, #FF4F00)',
      'stroke-width': 0.9,
      opacity: 0.75,
    });
    refLayer.append(pitchTangent, loaLine, feaGroup, alphaArc, alphaText, pitchRing, pitchDot);

    // Dimensions layer (center distance a = 90.00, Ø72, Ø108)
    const dimLayer = svgEl('g', { class: 'fx-layer-dims' });
    const dimY = yc + g2.tipRadius + 38;
    dimLayer.append(
      svgEl('line', { x1: x1.toFixed(1), y1: (yc + g1.tipRadius + 8).toFixed(1), x2: x1.toFixed(1), y2: (dimY + 8).toFixed(1), class: 'fx-dim-ext' }),
      svgEl('line', { x1: x2.toFixed(1), y1: (yc + g2.tipRadius + 8).toFixed(1), x2: x2.toFixed(1), y2: (dimY + 8).toFixed(1), class: 'fx-dim-ext' }),
      svgEl('line', { x1: x1.toFixed(1), y1: dimY.toFixed(1), x2: x2.toFixed(1), y2: dimY.toFixed(1), class: 'fx-dim-line' }),
      createArrowPolygon(x1, dimY, -1, 0),
      createArrowPolygon(x2, dimY, 1, 0),
    );
    const dimALabel = svgEl('text', {
      x: ((x1 + x2) / 2).toFixed(1),
      y: (dimY - 7).toFixed(1),
      'text-anchor': 'middle',
      class: 'fx-label',
    });
    dimALabel.textContent = `a = ${CENTER_DIST_MM.toFixed(2)}`;
    dimLayer.appendChild(dimALabel);

    // Pinion pitch diameter callout (top-left)
    const p1Ang = (-135 * Math.PI) / 180;
    const p1Sx = x1 + g1.pitchRadius * Math.cos(p1Ang);
    const p1Sy = yc + g1.pitchRadius * Math.sin(p1Ang);
    const p1Ex = p1Sx - 38;
    const p1Ey = p1Sy - 34;
    dimLayer.append(
      svgEl('polyline', {
        points: `${p1Sx.toFixed(1)},${p1Sy.toFixed(1)} ${p1Ex.toFixed(1)},${p1Ey.toFixed(1)} ${(p1Ex - 82).toFixed(1)},${p1Ey.toFixed(1)}`,
        class: 'fx-dim-line',
      }),
      createArrowPolygon(p1Sx, p1Sy, Math.cos(p1Ang + Math.PI), Math.sin(p1Ang + Math.PI), 7, 2.2),
    );
    const d1Txt = svgEl('text', { x: (p1Ex - 80).toFixed(1), y: (p1Ey - 6).toFixed(1), class: 'fx-label' });
    d1Txt.textContent = `Ø${MODULE_MM * Z1} (z₁=${Z1})`;
    dimLayer.appendChild(d1Txt);

    // Gear pitch diameter callout (top-right)
    const p2Ang = (-42 * Math.PI) / 180;
    const p2Sx = x2 + g2.pitchRadius * Math.cos(p2Ang);
    const p2Sy = yc + g2.pitchRadius * Math.sin(p2Ang);
    const p2Ex = p2Sx + 36;
    const p2Ey = p2Sy - 32;
    dimLayer.append(
      svgEl('polyline', {
        points: `${p2Sx.toFixed(1)},${p2Sy.toFixed(1)} ${p2Ex.toFixed(1)},${p2Ey.toFixed(1)} ${(p2Ex + 90).toFixed(1)},${p2Ey.toFixed(1)}`,
        class: 'fx-dim-line',
      }),
      createArrowPolygon(p2Sx, p2Sy, Math.cos(p2Ang + Math.PI), Math.sin(p2Ang + Math.PI), 7, 2.2),
    );
    const d2Txt = svgEl('text', { x: (p2Ex + 6).toFixed(1), y: (p2Ey - 6).toFixed(1), class: 'fx-label' });
    d2Txt.textContent = `Ø${MODULE_MM * Z2} (z₂=${Z2})`;
    dimLayer.appendChild(d2Txt);

    // Gear 1 (Pinion, z1 = 18)
    const gear1Wrap = svgEl('g', { transform: `translate(${x1.toFixed(2)}, ${yc})` });
    const gear1Spin = svgEl('g');
    const gear1ToothEl = svgEl('path', { d: g1.toothPath, class: 'fx-tooth' });
    const gear1Web = svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.76).toFixed(2), class: 'fx-thin' });
    const gear1Hub = svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.44).toFixed(2), class: 'fx-detail' });
    const gear1Bore = svgEl('path', {
      d: buildKeyedBorePath(g1.rootRadius * 0.24, g1.rootRadius * 0.14, g1.rootRadius * 0.08),
      class: 'fx-detail',
    });
    const g1HoleBcd = g1.rootRadius * 0.6;
    const g1HoleR = g1.rootRadius * 0.11;
    gear1Spin.append(
      gear1ToothEl,
      gear1Web,
      svgEl('circle', { cx: 0, cy: 0, r: g1HoleBcd.toFixed(2), class: 'fx-base' }),
      gear1Hub,
      gear1Bore,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      gear1Spin.appendChild(
        svgEl('circle', {
          cx: (g1HoleBcd * Math.cos(a)).toFixed(2),
          cy: (g1HoleBcd * Math.sin(a)).toFixed(2),
          r: g1HoleR.toFixed(2),
          class: 'fx-detail',
        })
      );
    }
    gear1Wrap.appendChild(gear1Spin);

    // Gear 2 (Driven gear, z2 = 27)
    const phase2Deg = meshingPhaseDeg(Z2);
    const gear2Wrap = svgEl('g', { transform: `translate(${x2.toFixed(2)}, ${yc})` });
    const gear2Spin = svgEl('g', { transform: `rotate(${phase2Deg.toFixed(3)})` });
    const gear2ToothEl = svgEl('path', { d: g2.toothPath, class: 'fx-tooth' });
    const gear2RimInner = svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.84).toFixed(2), class: 'fx-detail' });
    const gear2Hub = svgEl('circle', { cx: 0, cy: 0, r: (g2.rootRadius * 0.34).toFixed(2), class: 'fx-detail' });
    const gear2Bore = svgEl('path', {
      d: buildKeyedBorePath(g2.rootRadius * 0.18, g2.rootRadius * 0.105, g2.rootRadius * 0.06),
      class: 'fx-detail',
    });
    const g2HoleBcd = g2.rootRadius * 0.59;
    const g2HoleR = g2.rootRadius * 0.145;
    gear2Spin.append(
      gear2ToothEl,
      gear2RimInner,
      svgEl('circle', { cx: 0, cy: 0, r: g2HoleBcd.toFixed(2), class: 'fx-base' }),
      gear2Hub,
      gear2Bore,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      gear2Spin.appendChild(
        svgEl('circle', {
          cx: (g2HoleBcd * Math.cos(a)).toFixed(2),
          cy: (g2HoleBcd * Math.sin(a)).toFixed(2),
          r: g2HoleR.toFixed(2),
          class: 'fx-detail',
        })
      );
    }
    gear2Wrap.appendChild(gear2Spin);

    svg.append(refLayer, gear1Wrap, gear2Wrap, dimLayer);
    stage.appendChild(svg);
    overlay.appendChild(stage);

    // Bottom telemetry bar (spec ticks + θ₁/θ₂/RPM)
    const botBar = document.createElement('div');
    botBar.className = 'fx-intro-bot';
    botBar.innerHTML = `
      <div class="fx-intro-telemetry">
        <span>m=<b class="fx-val" data-fx-m>0.0</b></span>
        <span>z₁=<b class="fx-val" data-fx-z1>00</b> / z₂=<b class="fx-val" data-fx-z2>00</b></span>
        <span>i=<b class="fx-val" data-fx-i>0.000</b></span>
        <span class="fx-intro-hide-sm">a=<b class="fx-val" data-fx-a>00.00mm</b></span>
        <span class="fx-sig" data-fx-angles>θ₁ 000.0° / θ₂  000.0° · 000 RPM</span>
      </div>
      <div class="fx-intro-bar" aria-hidden="true"><i data-fx-prog></i></div>
    `;
    overlay.appendChild(botBar);

    const mEl = botBar.querySelector('[data-fx-m]') as HTMLElement;
    const z1El = botBar.querySelector('[data-fx-z1]') as HTMLElement;
    const z2El = botBar.querySelector('[data-fx-z2]') as HTMLElement;
    const iEl = botBar.querySelector('[data-fx-i]') as HTMLElement;
    const aEl = botBar.querySelector('[data-fx-a]') as HTMLElement;
    const anglesEl = botBar.querySelector('[data-fx-angles]') as HTMLElement;
    const progBarEl = botBar.querySelector('[data-fx-prog]') as HTMLElement;

    root.appendChild(overlay);

    // Prepare SVG strokes for plotter-pen draw-in / un-draw animation
    const drawables: DrawableStroke[] = [
      prepDrawable(gear1ToothEl),
      prepDrawable(gear2ToothEl),
      prepDrawable(gear1Web),
      prepDrawable(gear1Hub),
      prepDrawable(gear1Bore),
      prepDrawable(gear2RimInner),
      prepDrawable(gear2Hub),
      prepDrawable(gear2Bore),
    ];
    const extraInnerEls: SVGElement[] = [
      ...Array.from(gear1Spin.querySelectorAll('circle')),
      ...Array.from(gear2Spin.querySelectorAll('circle')),
    ].filter((el) => el !== gear1Web && el !== gear1Hub && el !== gear2RimInner && el !== gear2Hub);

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

      // Phase 1: Plotter-pen draw-in & spec tick-in (0 .. DRAW_END_MS)
      const drawT = Math.min(1, clampedMs / DRAW_END_MS);
      const drawEase = servoEase(drawT);

      mEl.textContent = (MODULE_MM * drawEase).toFixed(1);
      z1El.textContent = String(Math.round(Z1 * drawEase)).padStart(2, '0');
      z2El.textContent = String(Math.round(Z2 * drawEase)).padStart(2, '0');
      iEl.textContent = (RATIO * drawEase).toFixed(3);
      aEl.textContent = `${(CENTER_DIST_MM * drawEase).toFixed(2)}mm`;

      // Phase 2: Torque engagement & meshing rotation (ROTATE_START_MS .. ROTATE_END_MS)
      const rotDur = ROTATE_END_MS - ROTATE_START_MS;
      const rotRaw =
        clampedMs <= ROTATE_START_MS ? 0 : Math.min(1, (clampedMs - ROTATE_START_MS) / rotDur);
      const rotEase = servoEase(rotRaw);
      const theta1 = PINION_SWEEP_DEG * rotEase;
      const theta2 = -(theta1 / RATIO);

      // Numerical derivative for live instantaneous RPM & FEA contact stress intensity
      const eps = 0.015;
      const rotVel =
        rotRaw > 0 && rotRaw < 1
          ? (servoEase(Math.min(1, rotRaw + eps)) - servoEase(Math.max(0, rotRaw - eps))) / (2 * eps)
          : 0;
      // 1 rev in ~1.13s -> ~53 RPM average, peaks ~145 RPM during torque ramp
      const rpm = Math.round(Math.max(0, rotVel * (60 / (rotDur / 1000))));
      const stressIntensity = Math.min(1, rotVel * 0.45);

      // Phase 3: Mechanical split disassembly + shutter reveal (EXIT_START_MS .. TOTAL_MS)
      const exitRaw =
        clampedMs <= EXIT_START_MS
          ? 0
          : Math.min(1, (clampedMs - EXIT_START_MS) / (TOTAL_MS - EXIT_START_MS));
      const exitEase = servoEase(exitRaw);

      // Stroke dashoffset: draws in 1->0, then retracts cleanly on split
      const strokeReveal = drawEase * (1 - exitEase * 0.9);
      for (const item of drawables) {
        item.el.style.strokeDashoffset = (item.length * (1 - strokeReveal)).toFixed(2);
      }
      const innerOpacity = Math.max(0, Math.min(1, (drawEase - 0.25) / 0.75)) * (1 - exitEase);
      for (const el of extraInnerEls) {
        el.style.opacity = innerOpacity.toFixed(3);
      }

      // FEA contact-stress arc pulsing along the 20° line of action during torque engagement
      if (rotRaw > 0 && exitRaw < 0.45) {
        const pulse = 0.8 + 0.2 * Math.sin(clampedMs * 0.026);
        const feaAlpha = Math.min(1, 0.35 + stressIntensity * 1.3) * (1 - exitEase * 2.2);
        feaGroup.setAttribute('opacity', Math.max(0, feaAlpha).toFixed(3));
        const arcHalf = 18 + stressIntensity * 42 * pulse;
        feaStressArc1.setAttribute(
          'd',
          `M${(pitchX - arcHalf * loaDx).toFixed(2)} ${(yc - arcHalf * loaDy).toFixed(2)} L${(pitchX + arcHalf * loaDx).toFixed(2)} ${(yc + arcHalf * loaDy).toFixed(2)}`
        );
        feaHaloCircle.setAttribute('r', (28 + stressIntensity * 30 * pulse).toFixed(1));
        feaPulseRing.setAttribute('r', (12 + ((clampedMs * 0.06) % 26)).toFixed(1));
        feaPulseRing.setAttribute('opacity', (1 - ((clampedMs * 0.06) % 26) / 26).toFixed(2));
      } else {
        feaGroup.setAttribute('opacity', '0');
      }

      // Reference circles & dimensions
      const refOpacity = Math.min(1, drawEase * 1.4) * (1 - exitEase * 1.35);
      refLayer.style.opacity = Math.max(0, refOpacity).toFixed(3);

      const dimIn = Math.max(0, Math.min(1, (clampedMs - 200) / 240));
      const dimOpacity = servoEase(dimIn) * (1 - exitEase * 1.45);
      dimLayer.style.opacity = Math.max(0, dimOpacity).toFixed(3);
      dimLayer.setAttribute('transform', `translate(0, ${(exitEase * 28).toFixed(2)})`);

      // Phase 3 split: gears separate radially outward + drafting-sheet shutters slide apart
      const sep = exitEase * 138;
      gear1Wrap.setAttribute('transform', `translate(${(x1 - sep).toFixed(2)}, ${yc})`);
      gear2Wrap.setAttribute('transform', `translate(${(x2 + sep).toFixed(2)}, ${yc})`);
      gear1Wrap.style.opacity = Math.max(0, 1 - exitEase * 1.05).toFixed(3);
      gear2Wrap.style.opacity = Math.max(0, 1 - exitEase * 1.05).toFixed(3);

      // Shutter split starts after initial cutting-seam flash
      if (exitRaw >= 0.18 && !isFrozen) {
        overlay.style.pointerEvents = 'none';
        fireRevealOnce();
      }
      const seamGrow = Math.min(1, exitRaw / 0.25);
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

      // Conjugate gear rotations
      gear1Spin.setAttribute('transform', `rotate(${theta1.toFixed(3)})`);
      gear2Spin.setAttribute('transform', `rotate(${(phase2Deg + theta2).toFixed(3)})`);

      // Live angle + RPM telemetry
      const t1Str = theta1.toFixed(1).padStart(5, '0');
      const t2Abs = Math.abs(theta2).toFixed(1).padStart(5, '0');
      const t2Sign = theta2 < -0.05 ? '-' : ' ';
      anglesEl.textContent = `θ₁ ${t1Str}° / θ₂ ${t2Sign}${t2Abs}° · ${String(rpm).padStart(3, '0')} RPM`;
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
