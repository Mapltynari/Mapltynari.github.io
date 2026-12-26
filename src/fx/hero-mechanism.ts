/**
 * Signature Motion Piece: Live Interactive Parametric CAD Kinematic Mechanism
 *
 * Mounts inside the hero middle schematic bay: a live GB/T-styled involute
 * pinion-driven crank-slider linkage with:
 * - True parametric involute meshing pinion (z1 = 12) + crank gear (z2 = 20)
 * - Exact analytical crank-slider kinematics (crank radius R, rod length L)
 * - Live closed midpoint coupler-curve locus + trailing comet arc
 * - Dynamic instantaneous velocity vector arrows (vA at crank pin, vB at wrist pin)
 * - Live stroke dimension line & 45° hatched guideway
 * - Cursor interaction (phase & speed modulation) + scroll coupling (`setScrollPhase`)
 * - Automatic offscreen/hidden rAF pause + sharp static showcase under `prefers-reduced-motion`
 * - Styled exclusively via CSS custom properties (--paper, --ink, --ink-2, --rule,
 *   --signal, --signal-text, --fea-*) for seamless light / blueprint-dark themes.
 */

import { buildKeyedBorePath, buildSpurGear, meshingPhaseDeg } from './involute';

export interface HeroMechanismOptions {
  /** Element to listen on for mouse/pointer interaction (defaults to closest section or el). */
  interactionRoot?: HTMLElement;
}

export interface HeroMechanismHandle {
  destroy(): void;
  setScrollPhase(p: number): void;
}

const STYLE_ID = 'fx-hero-mechanism-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Kinematic parameters (SVG drawing units = mm at 1:1)
const MOD = 3.2;
const Z_PINION = 12;
const Z_CRANK = 20;
const RATIO = Z_CRANK / Z_PINION; // 1.667
const R_PINION = (MOD * Z_PINION) / 2; // 19.2
const R_CRANK = (MOD * Z_CRANK) / 2; // 32.0
const CENTER_DIST = R_PINION + R_CRANK; // 51.2

const YC = 128;
const X_PINION = 72;
const X_CRANK = X_PINION + CENTER_DIST; // 123.2
const CRANK_R = 25; // Eccentric crank pin radius
const ROD_L = 132; // Connecting rod length
const SLIDER_MIN_X = X_CRANK + ROD_L - CRANK_R; // BDC = 230.2
const SLIDER_MAX_X = X_CRANK + ROD_L + CRANK_R; // TDC = 280.2
const STROKE_MM = CRANK_R * 2; // 50.0 mm
const COUPLER_T = 0.44; // Point M along connecting rod for egg-shaped locus

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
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

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.fx-hmech {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.fx-hmech-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 9.5px;
  letter-spacing: 0.06em;
  color: var(--ink-2, #5B5F66);
  line-height: 1.2;
}

.fx-hmech-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--signal-text, #A83200);
  font-weight: 700;
}

.fx-hmech-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--signal, #FF4F00);
}

.fx-hmech-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.fx-hmech-svg .hm-axis {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.85;
  stroke-dasharray: 12 3.5 2 3.5;
  opacity: 0.72;
}

.fx-hmech-svg .hm-gear {
  fill: var(--paper, #EEEBE4);
  fill-opacity: 0.35;
  stroke: var(--ink, #14161A);
  stroke-width: 1.25;
  stroke-linejoin: round;
}

.fx-hmech-svg .hm-pitch {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 0.95;
  stroke-dasharray: 7 3 1.5 3;
  opacity: 0.88;
}

.fx-hmech-svg .hm-thin {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 0.95;
  opacity: 0.8;
}

.fx-hmech-svg .hm-dim {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.85;
}

.fx-hmech-svg .hm-hatch {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.7;
  opacity: 0.52;
}

.fx-hmech-svg .hm-locus-full {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.85;
  stroke-dasharray: 3 3;
  opacity: 0.55;
}

.fx-hmech-svg .hm-locus-trail {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.75;
  stroke-linecap: round;
  opacity: 0.9;
}

.fx-hmech-svg .hm-rod {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.55;
  stroke-linejoin: round;
}

.fx-hmech-svg .hm-slider {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.55;
}

.fx-hmech-svg .hm-pin {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.35;
}

.fx-hmech-svg .hm-pin-hot {
  fill: var(--signal, #FF4F00);
  stroke: var(--ink, #14161A);
  stroke-width: 1.1;
}

.fx-hmech-svg .hm-vec {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.8;
  stroke-linecap: round;
}

.fx-hmech-svg .hm-vec-head {
  fill: var(--signal, #FF4F00);
}

.fx-hmech-svg .hm-vec-sub {
  fill: none;
  stroke: var(--fea-2, #22B5BF);
  stroke-width: 1.35;
  stroke-linecap: round;
}

.fx-hmech-svg .hm-vec-sub-head {
  fill: var(--fea-2, #22B5BF);
}

.fx-hmech-svg .hm-lbl {
  fill: var(--ink-2, #5B5F66);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 8.5px;
  letter-spacing: 0.04em;
}

.fx-hmech-svg .hm-lbl-sig {
  fill: var(--signal-text, #A83200);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 8.8px;
  font-weight: 700;
}

.fx-hmech-readout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding-top: 4px;
  border-top: 1px dashed var(--rule, rgba(20,22,26,0.16));
  font-size: 9.5px;
  color: var(--ink-2, #5B5F66);
}

.fx-hmech-readout b {
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-hmech-readout .hm-sig {
  color: var(--signal-text, #A83200);
  font-weight: 700;
}
`;
  document.head.appendChild(style);
}

interface KinematicsSample {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  mx: number;
  my: number;
  rodDeg: number;
  strokeS: number;
  velB: number;
  velAx: number;
  velAy: number;
}

function solveKinematics(theta: number, omega: number): KinematicsSample {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const ax = X_CRANK + CRANK_R * cosT;
  const ay = YC + CRANK_R * sinT;
  const dy = CRANK_R * sinT;
  const dxRod = Math.sqrt(Math.max(1, ROD_L * ROD_L - dy * dy));
  const bx = ax + dxRod;
  const by = YC;
  const mx = ax + (bx - ax) * COUPLER_T;
  const my = ay + (by - ay) * COUPLER_T;
  const rodDeg = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const strokeS = bx - SLIDER_MIN_X;
  const velB = -CRANK_R * omega * sinT * (1 + (CRANK_R * cosT) / dxRod);
  const velAx = -CRANK_R * omega * sinT;
  const velAy = CRANK_R * omega * cosT;
  return { ax, ay, bx, by, mx, my, rodDeg, strokeS, velB, velAx, velAy };
}

function arrowHeadPoints(x: number, y: number, ux: number, uy: number, len = 7.5, halfW = 2.6): string {
  const bx = x - ux * len;
  const by = y - uy * len;
  const px = -uy * halfW;
  const py = ux * halfW;
  return `${x.toFixed(1)},${y.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`;
}

/**
 * Mounts the live interactive CAD crank-slider kinematic mechanism inside `el`.
 */
export function mountHeroMechanism(
  el: HTMLElement,
  opts: HeroMechanismOptions = {}
): HeroMechanismHandle {
  injectStyles();

  const reduceMotion = prefersReducedMotion();
  const interactionRoot =
    opts.interactionRoot ?? (el.closest('section') as HTMLElement | null) ?? el;

  el.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'fx-hmech';
  root.setAttribute('aria-hidden', 'true');

  // Top micro-header
  const topBar = document.createElement('div');
  topBar.className = 'fx-hmech-bar';
  topBar.innerHTML = `
    <span>KINEMATIC // PINION CRANK-SLIDER · i=${RATIO.toFixed(2)}</span>
    <span class="fx-hmech-live"><i class="fx-hmech-dot"></i>${reduceMotion ? 'STATIC DWG' : 'LIVE CAD'}</span>
  `;

  // Main parametric SVG (tightly framed around the mechanism for bold presence in hero bay)
  const svg = svgEl('svg', {
    viewBox: '20 30 344 176',
    class: 'fx-hmech-svg',
    fill: 'none',
  });

  // Datum centerlines
  svg.append(
    svgEl('line', { x1: 24, y1: YC, x2: 368, y2: YC, class: 'hm-axis' }),
    svgEl('line', { x1: X_PINION, y1: 68, x2: X_PINION, y2: 188, class: 'hm-axis' }),
    svgEl('line', { x1: X_CRANK, y1: 52, x2: X_CRANK, y2: 196, class: 'hm-axis' }),
  );

  // Build true involute spur gears
  const gPinion = buildSpurGear({ moduleMm: MOD, scale: 1, teeth: Z_PINION, flankSamples: 7 });
  const gCrank = buildSpurGear({ moduleMm: MOD, scale: 1, teeth: Z_CRANK, flankSamples: 7 });
  const crankPhaseDeg = meshingPhaseDeg(Z_CRANK);

  // Pitch circles & crank pin locus circle
  svg.append(
    svgEl('circle', { cx: X_PINION, cy: YC, r: R_PINION.toFixed(2), class: 'hm-pitch' }),
    svgEl('circle', { cx: X_CRANK, cy: YC, r: R_CRANK.toFixed(2), class: 'hm-pitch' }),
    svgEl('circle', {
      cx: X_CRANK,
      cy: YC,
      r: CRANK_R,
      class: 'hm-locus-full',
    }),
  );

  // Precompute full closed coupler locus path (72 samples)
  const locusPts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const k = solveKinematics(a, 1);
    locusPts.push(`${i === 0 ? 'M' : 'L'}${k.mx.toFixed(1)} ${k.my.toFixed(1)}`);
  }
  svg.appendChild(svgEl('path', { d: `${locusPts.join('')}Z`, class: 'hm-locus-full' }));

  // Live coupler trail comet path
  const trailPath = svgEl('path', { d: '', class: 'hm-locus-trail' });
  svg.appendChild(trailPath);

  // Fixed precision guideway (45° section-hatched upper & lower guide blocks)
  const guideX0 = SLIDER_MIN_X - 24;
  const guideX1 = SLIDER_MAX_X + 26;
  const guideTopY = YC - 22;
  const guideBotY = YC + 22;
  const guideGroup = svgEl('g');
  guideGroup.append(
    svgEl('line', { x1: guideX0, y1: guideTopY, x2: guideX1, y2: guideTopY, class: 'hm-thin' }),
    svgEl('line', { x1: guideX0, y1: guideBotY, x2: guideX1, y2: guideBotY, class: 'hm-thin' }),
    svgEl('line', { x1: guideX0, y1: guideTopY - 8, x2: guideX1, y2: guideTopY - 8, class: 'hm-dim' }),
    svgEl('line', { x1: guideX0, y1: guideBotY + 8, x2: guideX1, y2: guideBotY + 8, class: 'hm-dim' }),
  );
  // 45° hatching ticks in guideway rails
  const hatchSegs: string[] = [];
  for (let x = guideX0 + 4; x <= guideX1 - 4; x += 8) {
    hatchSegs.push(`M${x.toFixed(1)} ${guideTopY}L${(x + 7).toFixed(1)} ${guideTopY - 8}`);
    hatchSegs.push(`M${x.toFixed(1)} ${guideBotY + 8}L${(x + 7).toFixed(1)} ${guideBotY}`);
  }
  guideGroup.appendChild(svgEl('path', { d: hatchSegs.join(''), class: 'hm-hatch' }));

  // Stroke limit datum ticks (BDC & TDC)
  guideGroup.append(
    svgEl('line', { x1: SLIDER_MIN_X.toFixed(1), y1: YC + 32, x2: SLIDER_MIN_X.toFixed(1), y2: YC + 62, class: 'hm-dim' }),
    svgEl('line', { x1: SLIDER_MAX_X.toFixed(1), y1: YC + 32, x2: SLIDER_MAX_X.toFixed(1), y2: YC + 62, class: 'hm-dim' }),
  );
  const bdcTxt = svgEl('text', { x: (SLIDER_MIN_X - 2).toFixed(1), y: YC + 72, 'text-anchor': 'middle', class: 'hm-lbl' });
  bdcTxt.textContent = '0.0';
  const tdcTxt = svgEl('text', { x: SLIDER_MAX_X.toFixed(1), y: YC + 72, 'text-anchor': 'middle', class: 'hm-lbl' });
  tdcTxt.textContent = `${STROKE_MM.toFixed(1)}`;
  guideGroup.append(bdcTxt, tdcTxt);
  svg.appendChild(guideGroup);

  // Rotating Pinion (z1 = 12)
  const pinionGroup = svgEl('g', { transform: `translate(${X_PINION}, ${YC})` });
  const pinionSpin = svgEl('g');
  pinionSpin.append(
    svgEl('path', { d: gPinion.toothPath, class: 'hm-gear' }),
    svgEl('circle', { cx: 0, cy: 0, r: (gPinion.rootRadius * 0.56).toFixed(2), class: 'hm-thin' }),
    svgEl('path', { d: buildKeyedBorePath(5.2, 2.8, 1.5), class: 'hm-thin' }),
  );
  pinionGroup.appendChild(pinionSpin);

  // Rotating Crank Gear (z2 = 20)
  const crankGroup = svgEl('g', { transform: `translate(${X_CRANK}, ${YC})` });
  const crankSpin = svgEl('g');
  crankSpin.append(
    svgEl('path', { d: gCrank.toothPath, class: 'hm-gear' }),
    svgEl('circle', { cx: 0, cy: 0, r: (gCrank.rootRadius * 0.78).toFixed(2), class: 'hm-thin' }),
    svgEl('circle', { cx: 0, cy: 0, r: 9.5, class: 'hm-thin' }),
    svgEl('path', { d: buildKeyedBorePath(5.5, 3.0, 1.6), class: 'hm-thin' }),
  );
  // 4 machined holes on crank gear web
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    crankSpin.appendChild(
      svgEl('circle', {
        cx: (16 * Math.cos(ang)).toFixed(2),
        cy: (16 * Math.sin(ang)).toFixed(2),
        r: 3.4,
        class: 'hm-thin',
      })
    );
  }
  crankGroup.appendChild(crankSpin);

  // Pitch contact marker
  const pitchContact = svgEl('circle', {
    cx: (X_PINION + R_PINION).toFixed(2),
    cy: YC,
    r: 2.6,
    fill: 'var(--signal, #FF4F00)',
  });

  // Dynamic Linkage Layer: crank arm, connecting rod, slider block, pins
  const crankArm = svgEl('line', {
    x1: X_CRANK,
    y1: YC,
    x2: X_CRANK + CRANK_R,
    y2: YC,
    stroke: 'var(--ink, #14161A)',
    'stroke-width': 2.8,
    'stroke-linecap': 'round',
  });

  // Connecting rod as precision machined tapered link
  const rodGroup = svgEl('g');
  const rodShape = svgEl('path', {
    d: `M 0 -5 L ${ROD_L} -3.8 A 3.8 3.8 0 0 1 ${ROD_L} 3.8 L 0 5 A 5 5 0 0 1 0 -5 Z`,
    class: 'hm-rod',
  });
  const rodSlot = svgEl('line', {
    x1: 14,
    y1: 0,
    x2: ROD_L - 14,
    y2: 0,
    class: 'hm-axis',
  });
  rodGroup.append(rodShape, rodSlot);

  // Reciprocating precision slider piston block
  const sliderGroup = svgEl('g');
  sliderGroup.append(
    svgEl('rect', { x: -21, y: -18, width: 42, height: 36, class: 'hm-slider' }),
    svgEl('line', { x1: -21, y1: -11, x2: 21, y2: -11, class: 'hm-dim' }),
    svgEl('line', { x1: -21, y1: 11, x2: 21, y2: 11, class: 'hm-dim' }),
  );

  const pinA = svgEl('circle', { cx: 0, cy: 0, r: 4.2, class: 'hm-pin-hot' });
  const pinARing = svgEl('circle', {
    cx: 0,
    cy: 0,
    r: 9,
    fill: 'none',
    stroke: 'var(--signal, #FF4F00)',
    'stroke-width': 0.9,
    opacity: 0,
  });
  const pinB = svgEl('circle', { cx: 0, cy: 0, r: 4.0, class: 'hm-pin' });
  const couplerDot = svgEl('circle', { cx: 0, cy: 0, r: 2.8, fill: 'var(--signal, #FF4F00)' });

  // Dynamic stroke dimension bar under slider
  const strokeDimLine = svgEl('line', {
    x1: SLIDER_MIN_X.toFixed(1),
    y1: YC + 52,
    x2: SLIDER_MIN_X.toFixed(1),
    y2: YC + 52,
    stroke: 'var(--signal, #FF4F00)',
    'stroke-width': 1.35,
  });
  const strokeTick = svgEl('line', {
    x1: SLIDER_MIN_X.toFixed(1),
    y1: YC + 22,
    x2: SLIDER_MIN_X.toFixed(1),
    y2: YC + 58,
    class: 'hm-dim',
  });
  const strokeLbl = svgEl('text', {
    x: SLIDER_MIN_X.toFixed(1),
    y: YC + 47,
    'text-anchor': 'middle',
    class: 'hm-lbl-sig',
  });

  // Velocity vector arrows: vB (slider velocity in --signal) and vA (crank tangent in --fea-2)
  const vecBLine = svgEl('line', { class: 'hm-vec' });
  const vecBHead = svgEl('polygon', { class: 'hm-vec-head' });
  const vecBLbl = svgEl('text', { class: 'hm-lbl-sig' });
  vecBLbl.textContent = 'vB';

  const vecALine = svgEl('line', { class: 'hm-vec-sub' });
  const vecAHead = svgEl('polygon', { class: 'hm-vec-sub-head' });

  // Static engineering callout labels
  const lblPinion = svgEl('text', { x: X_PINION, y: 58, 'text-anchor': 'middle', class: 'hm-lbl' });
  lblPinion.textContent = `z₁=${Z_PINION}`;
  const lblCrank = svgEl('text', { x: X_CRANK, y: 44, 'text-anchor': 'middle', class: 'hm-lbl' });
  lblCrank.textContent = `z₂=${Z_CRANK} · R${CRANK_R}`;
  const lblLocus = svgEl('text', { x: X_CRANK + 68, y: 74, class: 'hm-lbl' });
  lblLocus.textContent = 'LOCUS M';

  svg.append(
    pinionGroup,
    crankGroup,
    pitchContact,
    crankArm,
    sliderGroup,
    rodGroup,
    pinARing,
    pinA,
    pinB,
    couplerDot,
    strokeTick,
    strokeDimLine,
    strokeLbl,
    vecALine,
    vecAHead,
    vecBLine,
    vecBHead,
    vecBLbl,
    lblPinion,
    lblCrank,
    lblLocus,
  );

  // Bottom live telemetry strip
  const readout = document.createElement('div');
  readout.className = 'fx-hmech-readout';
  readout.innerHTML = `
    <span>θ <b data-hm-theta>052.0°</b></span>
    <span>s <b data-hm-s>00.0mm</b></span>
    <span>v <b class="hm-sig" data-hm-v>+00.0mm/s</b></span>
    <span>ω <b data-hm-w>1.20rad/s</b></span>
  `;
  const thetaEl = readout.querySelector('[data-hm-theta]') as HTMLElement;
  const sEl = readout.querySelector('[data-hm-s]') as HTMLElement;
  const vEl = readout.querySelector('[data-hm-v]') as HTMLElement;
  const wEl = readout.querySelector('[data-hm-w]') as HTMLElement;

  root.append(topBar, svg, readout);
  el.appendChild(root);

  // Kinematic runtime state
  let destroyed = false;
  let isVisible = true;
  let rafId = 0;
  let lastNow = performance.now();

  let baseTheta = (52 * Math.PI) / 180; // Ideal showcase angle for initial / static frame
  let scrollPhaseTarget = 0;
  let scrollPhaseCurrent = 0;
  let pointerOffsetTarget = 0;
  let pointerOffsetCurrent = 0;
  let speedScaleTarget = 1;
  let speedScaleCurrent = 1;
  let pointerActive = false;

  const renderPhase = (theta: number, omega: number) => {
    const k = solveKinematics(theta, omega);

    // Gears rotate in exact conjugate ratio
    const crankDeg = (theta * 180) / Math.PI;
    const pinionDeg = -crankDeg * RATIO;
    crankSpin.setAttribute('transform', `rotate(${(crankPhaseDeg + crankDeg).toFixed(2)})`);
    pinionSpin.setAttribute('transform', `rotate(${pinionDeg.toFixed(2)})`);

    // Crank arm, rod, slider, pins
    crankArm.setAttribute('x2', k.ax.toFixed(2));
    crankArm.setAttribute('y2', k.ay.toFixed(2));
    rodGroup.setAttribute('transform', `translate(${k.ax.toFixed(2)}, ${k.ay.toFixed(2)}) rotate(${k.rodDeg.toFixed(2)})`);
    sliderGroup.setAttribute('transform', `translate(${k.bx.toFixed(2)}, ${k.by.toFixed(2)})`);
    pinA.setAttribute('cx', k.ax.toFixed(2));
    pinA.setAttribute('cy', k.ay.toFixed(2));
    pinARing.setAttribute('cx', k.ax.toFixed(2));
    pinARing.setAttribute('cy', k.ay.toFixed(2));
    pinARing.setAttribute('opacity', pointerActive ? '0.85' : '0');
    pinB.setAttribute('cx', k.bx.toFixed(2));
    pinB.setAttribute('cy', k.by.toFixed(2));
    couplerDot.setAttribute('cx', k.mx.toFixed(2));
    couplerDot.setAttribute('cy', k.my.toFixed(2));

    // Trailing comet arc along coupler curve (past 1.25 rad)
    const trailSteps = 22;
    const trailParts: string[] = [];
    for (let i = 0; i <= trailSteps; i++) {
      const a = theta - ((trailSteps - i) / trailSteps) * 1.25;
      const sample = solveKinematics(a, omega);
      trailParts.push(`${i === 0 ? 'M' : 'L'}${sample.mx.toFixed(1)} ${sample.my.toFixed(1)}`);
    }
    trailPath.setAttribute('d', trailParts.join(''));

    // Dynamic stroke dimension bar (label anchored cleanly at stroke midpoint, never hitting tick lines)
    strokeDimLine.setAttribute('x2', k.bx.toFixed(1));
    strokeTick.setAttribute('x1', k.bx.toFixed(1));
    strokeTick.setAttribute('x2', k.bx.toFixed(1));
    strokeLbl.setAttribute('x', ((SLIDER_MIN_X + SLIDER_MAX_X) * 0.5).toFixed(1));
    strokeLbl.textContent = `s = ${k.strokeS.toFixed(1)} mm`;

    // Slider velocity vector vB
    const vBScale = 1.15;
    const vBLen = Math.max(-52, Math.min(52, k.velB * vBScale));
    if (Math.abs(vBLen) > 5) {
      const xEnd = k.bx + vBLen;
      const dir = vBLen >= 0 ? 1 : -1;
      vecBLine.setAttribute('x1', k.bx.toFixed(1));
      vecBLine.setAttribute('y1', (YC - 28).toFixed(1));
      vecBLine.setAttribute('x2', xEnd.toFixed(1));
      vecBLine.setAttribute('y2', (YC - 28).toFixed(1));
      vecBHead.setAttribute('points', arrowHeadPoints(xEnd, YC - 28, dir, 0));
      vecBLbl.setAttribute('x', (xEnd + dir * 6).toFixed(1));
      vecBLbl.setAttribute('y', (YC - 25).toFixed(1));
      vecBLbl.setAttribute('text-anchor', dir > 0 ? 'start' : 'end');
      vecBLine.style.display = '';
      vecBHead.style.display = '';
      vecBLbl.style.display = '';
    } else {
      vecBLine.style.display = 'none';
      vecBHead.style.display = 'none';
      vecBLbl.style.display = 'none';
    }

    // Crank pin tangential velocity vector vA
    const vAMag = Math.hypot(k.velAx, k.velAy);
    if (vAMag > 1) {
      const ux = k.velAx / vAMag;
      const uy = k.velAy / vAMag;
      const lenA = Math.min(34, vAMag * 0.9);
      const ax2 = k.ax + ux * lenA;
      const ay2 = k.ay + uy * lenA;
      vecALine.setAttribute('x1', k.ax.toFixed(1));
      vecALine.setAttribute('y1', k.ay.toFixed(1));
      vecALine.setAttribute('x2', ax2.toFixed(1));
      vecALine.setAttribute('y2', ay2.toFixed(1));
      vecAHead.setAttribute('points', arrowHeadPoints(ax2, ay2, ux, uy, 6, 2.2));
      vecALine.style.display = '';
      vecAHead.style.display = '';
    } else {
      vecALine.style.display = 'none';
      vecAHead.style.display = 'none';
    }

    // Telemetry numbers
    const degNorm = (((theta * 180) / Math.PI) % 360 + 360) % 360;
    thetaEl.textContent = `${degNorm.toFixed(1).padStart(5, '0')}°`;
    sEl.textContent = `${k.strokeS.toFixed(1).padStart(4, '0')}mm`;
    const vSign = k.velB >= 0 ? '+' : '-';
    vEl.textContent = `${vSign}${Math.abs(k.velB).toFixed(1).padStart(4, '0')}mm/s`;
    wEl.textContent = `${omega.toFixed(2)}rad/s`;
  };

  // Initial draw (also serves as final static frame under prefers-reduced-motion)
  renderPhase(baseTheta, 1.2);

  if (reduceMotion) {
    return {
      setScrollPhase() {
        // Static under prefers-reduced-motion
      },
      destroy() {
        el.innerHTML = '';
      },
    };
  }

  const onPointerMove = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch') return;
    const rect = interactionRoot.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    pointerActive = true;
    pointerOffsetTarget = (nx - 0.5) * 2.2; // ±1.1 rad interactive phase scrub
    speedScaleTarget = 0.65 + (1 - ny) * 1.45; // 0.65x .. 2.1x speed
  };

  const onPointerLeave = () => {
    pointerActive = false;
    pointerOffsetTarget = 0;
    speedScaleTarget = 1;
  };

  interactionRoot.addEventListener('pointermove', onPointerMove, { passive: true });
  interactionRoot.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const tick = (now: number) => {
    rafId = 0;
    if (destroyed || !isVisible || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    // Servo-damped interpolation for pointer & scroll inputs
    const damp = 1 - Math.exp(-8.5 * dt);
    scrollPhaseCurrent += (scrollPhaseTarget - scrollPhaseCurrent) * damp;
    pointerOffsetCurrent += (pointerOffsetTarget - pointerOffsetCurrent) * damp;
    speedScaleCurrent += (speedScaleTarget - speedScaleCurrent) * damp;

    const omega = 1.15 * speedScaleCurrent;
    baseTheta += omega * dt;
    const totalTheta = baseTheta + scrollPhaseCurrent + pointerOffsetCurrent;

    renderPhase(totalTheta, omega);
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!destroyed && isVisible && !document.hidden && !rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible) startLoop();
      else stopLoop();
    },
    { threshold: 0.01 }
  );
  visObserver.observe(root);

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else if (isVisible) startLoop();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  startLoop();

  return {
    setScrollPhase(p: number) {
      if (!Number.isFinite(p)) return;
      scrollPhaseTarget = p * Math.PI * 3.2;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      visObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      interactionRoot.removeEventListener('pointermove', onPointerMove);
      interactionRoot.removeEventListener('pointerleave', onPointerLeave);
      el.innerHTML = '';
    },
  };
}
