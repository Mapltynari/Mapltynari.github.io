/**
 * Signature Motion Piece #1: Parametric Involute Meshing Spur Gears Intro
 *
 * Draws two conjugate GB/T 1357 involute spur gears (m = 4, z1 = 18, z2 = 27,
 * alpha = 20 deg, center distance a = 90.00 mm, ratio i = 1.500) as a live
 * technical drawing, rotates them in exact meshing synchrony for one full
 * pinion revolution, and disassembles / un-draws into the hero section.
 *
 * - Total duration: 2.05 s (<= 2.2 s budget)
 * - Plays once per visitor via localStorage (override with `{ force: true }`)
 * - Disabled under `prefers-reduced-motion: reduce`
 * - Styled exclusively through CSS custom properties (--paper, --ink, --ink-2,
 *   --rule, --signal, --fea-*) for seamless light / blueprint-dark themes.
 */

import {
  buildKeyedBorePath,
  buildSpurGear,
  meshingPhaseDeg,
  servoEase,
} from './involute';

export const GEAR_INTRO_STORAGE_KEY = 'tmc-v7-gear-intro-seen';

export interface GearIntroOptions {
  /** Play even if the visitor has already seen the intro in localStorage. */
  force?: boolean;
  /** Override localStorage key if needed. */
  storageKey?: string;
  /** Optional debug/preview hook: freeze at a normalized progress [0..1] (disables auto-close). */
  freezeAt?: number;
  /** Ignore prefers-reduced-motion (only for explicit manual replay / preview). */
  ignoreReducedMotion?: boolean;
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

// Total choreography budget: 2050 ms (<= 2200 ms)
const TOTAL_MS = 2050;
const DRAW_END_MS = 520;
const ROTATE_START_MS = 380;
const ROTATE_END_MS = 1540;
const EXIT_START_MS = 1540;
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
  background-color: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  user-select: none;
  opacity: 1;
  transition: opacity 180ms cubic-bezier(.2,.7,0,1);
}

.fx-intro::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(to right, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to right, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px);
  background-size: 20px 20px, 20px 20px, 100px 100px, 100px 100px;
  opacity: 0.45;
}

.fx-intro-frame {
  position: absolute;
  inset: clamp(12px, 2vw, 24px);
  border: 1px solid var(--ink, #14161A);
  pointer-events: none;
  opacity: 0.72;
}

.fx-intro-frame::after {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px solid var(--rule, rgba(20,22,26,0.12));
}

.fx-intro-bot {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: clamp(22px, 3vw, 38px) clamp(24px, 3.6vw, 44px);
  font-size: clamp(10px, 1vw, 12px);
  letter-spacing: 0.06em;
  color: var(--ink-2, #5B5F66);
}

.fx-intro-top {
  position: relative;
  z-index: 2;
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
  z-index: 1;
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
  stroke-width: 1.1;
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

.fx-intro-svg .fx-label-sub {
  fill: var(--ink-2, #5B5F66);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.05em;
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
  gap: 8px 20px;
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
  height: 3px;
  background: var(--rule, rgba(20,22,26,0.12));
  overflow: hidden;
}

.fx-intro-bar > i {
  display: block;
  height: 100%;
  width: 0%;
  background: var(--signal, #FF4F00);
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
 * Runs the parametric involute spur-gear opening sequence inside `root`.
 * Resolves once the sequence finishes, is skipped, or is bypassed via
 * localStorage / prefers-reduced-motion.
 */
export function runGearIntro(root: HTMLElement, opts: GearIntroOptions = {}): Promise<void> {
  const storageKey = opts.storageKey ?? GEAR_INTRO_STORAGE_KEY;
  const freezeAt = opts.freezeAt;
  const isFrozen = typeof freezeAt === 'number' && Number.isFinite(freezeAt);

  if (!isFrozen && !opts.ignoreReducedMotion && prefersReducedMotion()) {
    return Promise.resolve();
  }
  if (!isFrozen && !opts.force && hasSeenGearIntro(storageKey)) {
    return Promise.resolve();
  }

  injectStyles();

  return new Promise<void>((resolve) => {
    const g1 = buildSpurGear({ moduleMm: MODULE_MM, scale: SCALE, teeth: Z1, pressureAngleDeg: PRESSURE_DEG });
    const g2 = buildSpurGear({ moduleMm: MODULE_MM, scale: SCALE, teeth: Z2, pressureAngleDeg: PRESSURE_DEG });

    const centerDistSvg = g1.pitchRadius + g2.pitchRadius; // 90 * 3.2 = 288
    const totalW = g1.tipRadius + centerDistSvg + g2.tipRadius;
    const vbW = 1000;
    const vbH = 560;
    const yc = 274;
    const x1 = (vbW - totalW) / 2 + g1.tipRadius;
    const x2 = x1 + centerDistSvg;
    const pitchX = x1 + g1.pitchRadius;
    const alphaRad = (PRESSURE_DEG * Math.PI) / 180;

    // Container overlay
    const overlay = document.createElement('div');
    overlay.className = 'fx-intro';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '机械图纸开场动画：渐开线齿轮啮合演示');

    const frame = document.createElement('div');
    frame.className = 'fx-intro-frame';
    overlay.appendChild(frame);

    // Top drafting header bar
    const topBar = document.createElement('div');
    topBar.className = 'fx-intro-top';
    topBar.innerHTML = `
      <div class="fx-intro-meta">
        <span class="fx-intro-tag">DWG // TMC-2026-000</span>
        <strong>INVOLUTE SPUR PAIR · GB/T 1357</strong>
        <span class="fx-intro-hide-sm">SCALE 3.2:1 · UNIT mm</span>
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

    // Static reference / annotation layer
    const refLayer = svgEl('g', { class: 'fx-layer-ref' });

    // Extended horizontal datum axis through both gear centers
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

    // Pitch circles (dash-dot in --signal) + subtle base circles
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
    const loaLine = svgEl('line', {
      x1: (pitchX - loaLen1 * loaDx).toFixed(2),
      y1: (yc - loaLen1 * loaDy).toFixed(2),
      x2: (pitchX + loaLen2 * loaDx).toFixed(2),
      y2: (yc + loaLen2 * loaDy).toFixed(2),
      class: 'fx-loa',
    });
    // Vertical common tangent at pitch point P (to show pressure angle alpha = 20°)
    const pitchTangent = svgEl('line', {
      x1: pitchX.toFixed(2),
      y1: (yc - 134).toFixed(2),
      x2: pitchX.toFixed(2),
      y2: (yc + 84).toFixed(2),
      class: 'fx-dim-ext',
    });
    // Pressure angle arc (alpha = 20°) placed cleanly in the open V-valley above the mesh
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

    // Pitch point engagement marker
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
    refLayer.append(pitchTangent, loaLine, alphaArc, alphaText, pitchRing, pitchDot);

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

    // Gear 1 (Pinion, z1 = 18) container (outer handles disassemble translate, inner handles spin)
    const gear1Wrap = svgEl('g', { transform: `translate(${x1.toFixed(2)}, ${yc})` });
    const gear1Spin = svgEl('g');
    const gear1ToothEl = svgEl('path', { d: g1.toothPath, class: 'fx-tooth' });
    const gear1Web = svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.76).toFixed(2), class: 'fx-thin' });
    const gear1Hub = svgEl('circle', { cx: 0, cy: 0, r: (g1.rootRadius * 0.44).toFixed(2), class: 'fx-detail' });
    const gear1Bore = svgEl('path', {
      d: buildKeyedBorePath(g1.rootRadius * 0.24, g1.rootRadius * 0.14, g1.rootRadius * 0.08),
      class: 'fx-detail',
    });
    // 4 machined lightening holes on pinion web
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

    // Gear 2 (Driven gear, z2 = 27) container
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

    // Bottom telemetry bar
    const botBar = document.createElement('div');
    botBar.className = 'fx-intro-bot';
    botBar.innerHTML = `
      <div class="fx-intro-telemetry">
        <span>m=<b class="fx-val">${MODULE_MM}.0</b></span>
        <span>z₁=<b class="fx-val">${Z1}</b> / z₂=<b class="fx-val">${Z2}</b></span>
        <span>i=<b class="fx-val">${RATIO.toFixed(3)}</b></span>
        <span class="fx-intro-hide-sm">a=<b class="fx-val">${CENTER_DIST_MM.toFixed(2)}mm</b></span>
        <span class="fx-sig" data-fx-angles>θ₁ 000.0° / θ₂ 000.0°</span>
      </div>
      <div class="fx-intro-bar" aria-hidden="true"><i data-fx-prog></i></div>
    `;
    overlay.appendChild(botBar);

    const anglesEl = botBar.querySelector('[data-fx-angles]') as HTMLElement;
    const progBarEl = botBar.querySelector('[data-fx-prog]') as HTMLElement;

    root.appendChild(overlay);

    // Prepare SVG strokes for draw-in / un-draw animation (must be mounted in DOM first)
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
    const startTime = performance.now();

    const cleanup = (mark = true) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      if (mark && !isFrozen) markSeen(storageKey);
      overlay.style.opacity = '0';
      window.setTimeout(() => {
        overlay.remove();
        resolve();
      }, 170);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(true);
      }
    };

    skipBtn.addEventListener('click', () => cleanup(true));
    window.addEventListener('keydown', onKeyDown);

    const applyFrame = (elapsedMs: number) => {
      const clampedMs = Math.max(0, Math.min(TOTAL_MS, elapsedMs));
      const overallP = clampedMs / TOTAL_MS;
      progBarEl.style.width = `${(overallP * 100).toFixed(1)}%`;

      // Phase 1: Stroke draw-in (0 .. DRAW_END_MS)
      const drawT = Math.min(1, clampedMs / DRAW_END_MS);
      const drawEase = servoEase(drawT);

      // Phase 2: Conjugate meshing rotation (ROTATE_START_MS .. ROTATE_END_MS)
      const rotRaw =
        clampedMs <= ROTATE_START_MS
          ? 0
          : Math.min(1, (clampedMs - ROTATE_START_MS) / (ROTATE_END_MS - ROTATE_START_MS));
      const rotEase = servoEase(rotRaw);
      const theta1 = PINION_SWEEP_DEG * rotEase;
      const theta2 = -(theta1 / RATIO);

      // Phase 3: Disassemble & un-draw into hero (EXIT_START_MS .. TOTAL_MS)
      const exitRaw =
        clampedMs <= EXIT_START_MS
          ? 0
          : Math.min(1, (clampedMs - EXIT_START_MS) / (TOTAL_MS - EXIT_START_MS));
      const exitEase = servoEase(exitRaw);

      // Stroke dashoffset: draws in from 1->0, then retracts 0->1 on exit
      const strokeReveal = drawEase * (1 - exitEase);
      for (const item of drawables) {
        item.el.style.strokeDashoffset = (item.length * (1 - strokeReveal)).toFixed(2);
      }
      const innerOpacity = Math.max(0, Math.min(1, (drawEase - 0.25) / 0.75)) * (1 - exitEase);
      for (const el of extraInnerEls) {
        el.style.opacity = innerOpacity.toFixed(3);
      }

      // Annotations & reference circles appear swiftly near end of draw and retract on exit
      const refOpacity = Math.min(1, drawEase * 1.4) * (1 - exitEase * 1.15);
      refLayer.style.opacity = Math.max(0, refOpacity).toFixed(3);

      const dimIn = Math.max(0, Math.min(1, (clampedMs - 220) / 260));
      const dimOpacity = servoEase(dimIn) * (1 - exitEase * 1.25);
      dimLayer.style.opacity = Math.max(0, dimOpacity).toFixed(3);
      dimLayer.setAttribute('transform', `translate(0, ${(exitEase * 24).toFixed(2)})`);

      // Disassemble translation: gears separate outward cleanly along their datum axis
      const sep = exitEase * 68;
      gear1Wrap.setAttribute('transform', `translate(${(x1 - sep).toFixed(2)}, ${yc})`);
      gear2Wrap.setAttribute('transform', `translate(${(x2 + sep).toFixed(2)}, ${yc})`);

      // Conjugate gear rotations
      gear1Spin.setAttribute('transform', `rotate(${theta1.toFixed(3)})`);
      gear2Spin.setAttribute('transform', `rotate(${(phase2Deg + theta2).toFixed(3)})`);

      // Live angle telemetry
      const t1Str = theta1.toFixed(1).padStart(5, '0');
      const t2Abs = Math.abs(theta2).toFixed(1).padStart(5, '0');
      const t2Sign = theta2 < -0.05 ? '-' : ' ';
      anglesEl.textContent = `θ₁ ${t1Str}° / θ₂ ${t2Sign}${t2Abs}°`;

      // Final overlay dissolve into hero
      if (exitRaw > 0.35) {
        const fade = Math.max(0, 1 - (exitRaw - 0.35) / 0.65);
        overlay.style.opacity = fade.toFixed(3);
      } else {
        overlay.style.opacity = '1';
      }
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
        finished = true;
        window.removeEventListener('keydown', onKeyDown);
        markSeen(storageKey);
        overlay.remove();
        resolve();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    applyFrame(0);
    rafId = requestAnimationFrame(tick);
  });
}
