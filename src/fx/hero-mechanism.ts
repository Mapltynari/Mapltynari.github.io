/**
 * Signature Motion Piece: Live Interactive 3-DOF Articulated Robotic Arm (IK Loop)
 *
 * Mounts inside the hero middle schematic bay: an authentic GB/T-styled planar
 * 3-DOF robotic arm driven by exact analytical 2-link Inverse Kinematics +
 * vertical wrist orientation (`J1` shoulder harmonic drive -> tapered upper arm
 * `L1` with lightening holes -> `J2` elbow -> forearm `L2` -> `J3` wrist ->
 * animated 2-finger parallel gripper):
 * - Continuous quintic S-curve pick-and-place cycle between `STA-A` and `STA-B`
 *   with carried workpiece, fading `--signal` TCP locus trail, and `v_TCP` vector
 * - Interactive cursor target reticle `⌖` when hovering directly over `el`
 *   (clamped inside reachable workspace; blends smoothly back to autonomous loop)
 * - Scroll coupling via `setScrollPhase(p)`
 * - Live tabular-nums engineering telemetry: `θ₁`, `θ₂`, `TCP (X, Y)`, `CLAMP/OPEN`
 * - Zero external dependencies; pauses rAF when offscreen/hidden; crisp static
 *   mid-transfer showcase frame under `prefers-reduced-motion: reduce`
 * - Styled exclusively via CSS custom properties (--paper, --ink, --ink-2, --rule,
 *   --signal, --signal-text, --fea-*).
 */

export interface HeroMechanismOptions {
  /** Optional interaction root (kept for API compatibility; arm tracks pointer directly over `el`). */
  interactionRoot?: HTMLElement;
}

export interface HeroMechanismHandle {
  destroy(): void;
  setScrollPhase(p: number): void;
}

const STYLE_ID = 'fx-hero-mechanism-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

// Drawing geometry & robot kinematics (viewBox 0 0 368 206; 1 unit = 1 mm)
const VB_W = 368;
const VB_H = 206;
const X1 = 88; // Shoulder J1 pivot X (SVG)
const Y1 = 148; // Shoulder J1 pivot Y (SVG)
const Y_GROUND = 184; // 45° hatched datum plane Y (SVG)

const L1 = 98; // Upper arm length (mm)
const L2 = 90; // Forearm length (mm)
const L_TCP = 24; // Vertical offset from J3 wrist pivot down to TCP center
const R_MIN = Math.abs(L1 - L2) + 18; // 26 mm safe inner radius
const R_MAX = L1 + L2 - 6; // 182 mm safe outer wrist reach

// Workcell station coordinates in robot world space (origin at J1, +X right, +Y up)
const STA_A_X = 86; // SVG X = 174
const STA_B_X = 172; // SVG X = 260
const TCP_PICK_Y = -20; // SVG Y = 168 (block center sitting on fixture surface y = 175)
const TCP_HOVER_Y = 12;
const TCP_LIFT_Y = 24;
const CYCLE_SEC = 8.4;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Quintic S-curve smoothstep (zero velocity & zero acceleration at endpoints). */
function quintic(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t * t * t * (10 + t * (-15 + 6 * t));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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
  gap: 5px;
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
  white-space: nowrap;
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
  cursor: crosshair;
}

.fx-hmech-svg .ra-axis {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.8;
  stroke-dasharray: 10 3.5 2 3.5;
  opacity: 0.65;
}

.fx-hmech-svg .ra-reach {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.8;
  stroke-dasharray: 4 4;
  opacity: 0.45;
}

.fx-hmech-svg .ra-hatch {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.72;
  opacity: 0.55;
}

.fx-hmech-svg .ra-solid {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.4;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.fx-hmech-svg .ra-thin {
  fill: none;
  stroke: var(--ink, #14161A);
  stroke-width: 0.9;
  stroke-linecap: round;
}

.fx-hmech-svg .ra-dim {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 0.8;
}

.fx-hmech-svg .ra-pitch {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 0.9;
  stroke-dasharray: 6 3 1.5 3;
  opacity: 0.85;
}

.fx-hmech-svg .ra-arc {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1;
  opacity: 0.78;
}

.fx-hmech-svg .ra-trail {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.88;
}

.fx-hmech-svg .ra-vec {
  fill: none;
  stroke: var(--fea-2, #22B5BF);
  stroke-width: 1.5;
  stroke-linecap: round;
}

.fx-hmech-svg .ra-vec-head {
  fill: var(--fea-2, #22B5BF);
}

.fx-hmech-svg .ra-part {
  fill: var(--paper, #EEEBE4);
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.55;
  stroke-linejoin: round;
}

.fx-hmech-svg .ra-part-fill {
  fill: var(--signal, #FF4F00);
  fill-opacity: 0.16;
}

.fx-hmech-svg .ra-reticle {
  fill: none;
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.1;
}

.fx-hmech-svg .ra-lbl {
  fill: var(--ink-2, #5B5F66);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 8px;
  letter-spacing: 0.04em;
}

.fx-hmech-svg .ra-lbl-sig {
  fill: var(--signal-text, #A83200);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 8px;
  font-weight: 700;
}

.fx-hmech-readout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  padding-top: 4px;
  border-top: 1px dashed var(--rule, rgba(20,22,26,0.16));
  font-size: 9.2px;
  color: var(--ink-2, #5B5F66);
}

.fx-hmech-readout b {
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-hmech-readout .ra-state {
  padding: 0 4px;
  border: 1px solid var(--signal, #FF4F00);
  color: var(--signal-text, #A83200);
  font-weight: 700;
  font-size: 8.5px;
}

.fx-hmech-readout .ra-state.is-clamp {
  background: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}
`;
  document.head.appendChild(style);
}

interface CycleSample {
  tcpX: number;
  tcpY: number;
  /** Gripper jaw opening: 0 = clamped on workpiece, 1 = open */
  jaw: number;
  /** Whether workpiece is currently held by gripper */
  carrying: boolean;
  /** Resting station when not carried */
  blockStation: 'A' | 'B';
}

/**
 * Evaluates a C1-continuous, bidirectional pick-and-place trajectory at cycle phase u in [0, 1).
 * Transfers workpiece STA-A -> STA-B -> STA-A seamlessly with quintic S-curve easing.
 */
function sampleCycle(uRaw: number): CycleSample {
  const u = ((uRaw % 1) + 1) % 1;

  // 1. Descend to STA-A (open)
  if (u < 0.07) {
    const t = quintic(u / 0.07);
    return { tcpX: STA_A_X, tcpY: lerp(TCP_HOVER_Y, TCP_PICK_Y, t), jaw: 1, carrying: false, blockStation: 'A' };
  }
  // 2. Clamp at STA-A
  if (u < 0.13) {
    const t = quintic((u - 0.07) / 0.06);
    return { tcpX: STA_A_X, tcpY: TCP_PICK_Y, jaw: 1 - t, carrying: t > 0.65, blockStation: 'A' };
  }
  // 3. Lift off STA-A
  if (u < 0.21) {
    const t = quintic((u - 0.13) / 0.08);
    return { tcpX: STA_A_X, tcpY: lerp(TCP_PICK_Y, TCP_LIFT_Y, t), jaw: 0, carrying: true, blockStation: 'A' };
  }
  // 4. Curved inspection transfer STA-A -> STA-B (quadratic Bezier arc with quintic timing)
  if (u < 0.38) {
    const t = quintic((u - 0.21) / 0.17);
    const omt = 1 - t;
    const ctrlX = (STA_A_X + STA_B_X) * 0.5;
    const ctrlY = 58;
    const tcpX = omt * omt * STA_A_X + 2 * omt * t * ctrlX + t * t * STA_B_X;
    const tcpY = omt * omt * TCP_LIFT_Y + 2 * omt * t * ctrlY + t * t * TCP_LIFT_Y;
    return { tcpX, tcpY, jaw: 0, carrying: true, blockStation: 'A' };
  }
  // 5. Precision descent onto STA-B
  if (u < 0.45) {
    const t = quintic((u - 0.38) / 0.07);
    return { tcpX: STA_B_X, tcpY: lerp(TCP_LIFT_Y, TCP_PICK_Y, t), jaw: 0, carrying: true, blockStation: 'B' };
  }
  // 6. Release workpiece at STA-B
  if (u < 0.51) {
    const t = quintic((u - 0.45) / 0.06);
    return { tcpX: STA_B_X, tcpY: TCP_PICK_Y, jaw: t, carrying: t < 0.35, blockStation: 'B' };
  }
  // 7. Retract to STA-B hover (open)
  if (u < 0.57) {
    const t = quintic((u - 0.51) / 0.06);
    return { tcpX: STA_B_X, tcpY: lerp(TCP_PICK_Y, TCP_HOVER_Y, t), jaw: 1, carrying: false, blockStation: 'B' };
  }
  // 8. Descend & re-grip at STA-B
  if (u < 0.63) {
    const sub = (u - 0.57) / 0.06;
    if (sub < 0.55) {
      const t = quintic(sub / 0.55);
      return { tcpX: STA_B_X, tcpY: lerp(TCP_HOVER_Y, TCP_PICK_Y, t), jaw: 1, carrying: false, blockStation: 'B' };
    }
    const t = quintic((sub - 0.55) / 0.45);
    return { tcpX: STA_B_X, tcpY: TCP_PICK_Y, jaw: 1 - t, carrying: t > 0.65, blockStation: 'B' };
  }
  // 9. Lift off STA-B
  if (u < 0.7) {
    const t = quintic((u - 0.63) / 0.07);
    return { tcpX: STA_B_X, tcpY: lerp(TCP_PICK_Y, TCP_LIFT_Y, t), jaw: 0, carrying: true, blockStation: 'B' };
  }
  // 10. Curved return arc STA-B -> STA-A
  if (u < 0.87) {
    const t = quintic((u - 0.7) / 0.17);
    const omt = 1 - t;
    const ctrlX = (STA_A_X + STA_B_X) * 0.5;
    const ctrlY = 50;
    const tcpX = omt * omt * STA_B_X + 2 * omt * t * ctrlX + t * t * STA_A_X;
    const tcpY = omt * omt * TCP_LIFT_Y + 2 * omt * t * ctrlY + t * t * TCP_LIFT_Y;
    return { tcpX, tcpY, jaw: 0, carrying: true, blockStation: 'B' };
  }
  // 11. Descend onto STA-A & release
  if (u < 0.94) {
    const sub = (u - 0.87) / 0.07;
    if (sub < 0.6) {
      const t = quintic(sub / 0.6);
      return { tcpX: STA_A_X, tcpY: lerp(TCP_LIFT_Y, TCP_PICK_Y, t), jaw: 0, carrying: true, blockStation: 'A' };
    }
    const t = quintic((sub - 0.6) / 0.4);
    return { tcpX: STA_A_X, tcpY: TCP_PICK_Y, jaw: t, carrying: t < 0.35, blockStation: 'A' };
  }
  // 12. Retract cleanly to STA-A hover (matches u = 0)
  const t = quintic((u - 0.94) / 0.06);
  return { tcpX: STA_A_X, tcpY: lerp(TCP_PICK_Y, TCP_HOVER_Y, t), jaw: 1, carrying: false, blockStation: 'A' };
}

interface IKSolution {
  theta1Rad: number;
  theta2Rad: number;
  j2x: number;
  j2y: number;
  j3x: number;
  j3y: number;
  tcpSvgX: number;
  tcpSvgY: number;
  worldTcpX: number;
  worldTcpY: number;
}

/**
 * Exact analytical 2-link elbow-up IK for vertical-wrist 3-DOF arm.
 * World origin at shoulder J1 (+X right, +Y up); wrist J3 = (tcpX, tcpY + L_TCP).
 */
function solveArmIK(tcpX: number, tcpY: number): IKSolution {
  let wx = tcpX;
  let wy = tcpY + L_TCP;

  let dist = Math.hypot(wx, wy);
  if (dist > R_MAX) {
    const s = R_MAX / dist;
    wx *= s;
    wy *= s;
    dist = R_MAX;
  } else if (dist < R_MIN) {
    const s = R_MIN / Math.max(0.001, dist);
    wx *= s;
    wy *= s;
    dist = R_MIN;
  }

  const cosT2 = Math.max(-0.998, Math.min(0.998, (dist * dist - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
  // Negative theta2 = elbow-up industrial posture
  const theta2Rad = -Math.acos(cosT2);
  const phi = Math.atan2(wy, wx);
  const psi = Math.atan2(L2 * Math.sin(theta2Rad), L1 + L2 * Math.cos(theta2Rad));
  const theta1Rad = phi - psi;

  const j2wx = L1 * Math.cos(theta1Rad);
  const j2wy = L1 * Math.sin(theta1Rad);
  const j3wx = j2wx + L2 * Math.cos(theta1Rad + theta2Rad);
  const j3wy = j2wy + L2 * Math.sin(theta1Rad + theta2Rad);

  return {
    theta1Rad,
    theta2Rad,
    j2x: X1 + j2wx,
    j2y: Y1 - j2wy,
    j3x: X1 + j3wx,
    j3y: Y1 - j3wy,
    tcpSvgX: X1 + j3wx,
    tcpSvgY: Y1 - (j3wy - L_TCP),
    worldTcpX: j3wx,
    worldTcpY: j3wy - L_TCP,
  };
}

function describeArc(cx: number, cy: number, r: number, startRad: number, endRad: number): string {
  // World radians (+CCW) converted to SVG coords (Y down)
  const sx = cx + r * Math.cos(startRad);
  const sy = cy - r * Math.sin(startRad);
  const ex = cx + r * Math.cos(endRad);
  const ey = cy - r * Math.sin(endRad);
  const diff = endRad - startRad;
  const large = Math.abs(diff) > Math.PI ? 1 : 0;
  const sweep = diff >= 0 ? 0 : 1; // CCW in world = sweep 0 in SVG
  return `M${sx.toFixed(1)} ${sy.toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

function arrowHeadPoints(x: number, y: number, ux: number, uy: number, len = 6.5, halfW = 2.3): string {
  const bx = x - ux * len;
  const by = y - uy * len;
  const px = -uy * halfW;
  const py = ux * halfW;
  return `${x.toFixed(1)},${y.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`;
}

/**
 * Mounts the live interactive 3-DOF articulated robotic arm IK showcase inside `el`.
 */
export function mountHeroMechanism(
  el: HTMLElement,
  _opts: HeroMechanismOptions = {}
): HeroMechanismHandle {
  injectStyles();

  const reduceMotion = prefersReducedMotion();

  el.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'fx-hmech';
  root.setAttribute('aria-hidden', 'true');

  // Top engineering strip
  const topBar = document.createElement('div');
  topBar.className = 'fx-hmech-bar';
  topBar.innerHTML = `
    <span>KINEMATIC // 3-DOF ROBOT ARM · IK LOOP</span>
    <span class="fx-hmech-live"><i class="fx-hmech-dot"></i>${reduceMotion ? 'STATIC DWG' : 'LIVE CAD'}</span>
  `;

  // Parametric SVG drawing canvas
  const svg = svgEl('svg', {
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    class: 'fx-hmech-svg',
    fill: 'none',
  });

  // Ground datum + 45° architectural/GB hatching
  const groundGroup = svgEl('g');
  groundGroup.appendChild(
    svgEl('line', { x1: 18, y1: Y_GROUND, x2: 350, y2: Y_GROUND, stroke: 'var(--ink, #14161A)', 'stroke-width': 1.3 })
  );
  const hatchSegs: string[] = [];
  for (let x = 20; x <= 344; x += 8) {
    hatchSegs.push(`M${x} ${Y_GROUND}L${x - 6} ${Y_GROUND + 8}`);
  }
  groundGroup.appendChild(svgEl('path', { d: hatchSegs.join(''), class: 'ra-hatch' }));

  // Vertical shoulder datum centerline & horizontal shoulder axis
  groundGroup.append(
    svgEl('line', { x1: X1, y1: 16, x2: X1, y2: Y_GROUND + 10, class: 'ra-axis' }),
    svgEl('line', { x1: 30, y1: Y1, x2: 338, y2: Y1, class: 'ra-axis' }),
  );

  // Reachable workspace outer arc (Rmax = 182 around J1, cleanly within viewBox)
  const reachArc = svgEl('path', {
    d: describeArc(X1, Y1, R_MAX, -0.14, 0.78),
    class: 'ra-reach',
  });
  const reachLbl = svgEl('text', {
    x: (X1 + R_MAX * Math.cos(0.56) + 5).toFixed(1),
    y: (Y1 - R_MAX * Math.sin(0.56) - 3).toFixed(1),
    class: 'ra-lbl',
  });
  reachLbl.textContent = `Rmax ${L1 + L2}`;
  groundGroup.append(reachArc, reachLbl);

  // STA-A & STA-B precision datum fixtures
  const buildStation = (worldX: number, code: string) => {
    const sx = X1 + worldX;
    const g = svgEl('g');
    g.append(
      svgEl('rect', { x: sx - 18, y: Y_GROUND - 9, width: 36, height: 9, class: 'ra-solid' }),
      svgEl('line', { x1: sx - 12, y1: Y_GROUND - 9, x2: sx - 12, y2: Y_GROUND - 12, class: 'ra-thin' }),
      svgEl('line', { x1: sx + 12, y1: Y_GROUND - 9, x2: sx + 12, y2: Y_GROUND - 12, class: 'ra-thin' }),
      svgEl('line', { x1: sx, y1: Y_GROUND - 14, x2: sx, y2: Y_GROUND + 10, class: 'ra-axis' }),
    );
    const t = svgEl('text', { x: sx, y: Y_GROUND + 19, 'text-anchor': 'middle', class: 'ra-lbl' });
    t.textContent = code;
    g.appendChild(t);
    return g;
  };
  groundGroup.append(buildStation(STA_A_X, 'STA-A'), buildStation(STA_B_X, 'STA-B'));

  // Bolted flanged base pedestal (BASE // J0)
  const baseGroup = svgEl('g');
  baseGroup.append(
    // Base flange
    svgEl('rect', { x: X1 - 34, y: Y_GROUND - 9, width: 68, height: 9, class: 'ra-solid' }),
    // Mounting bolt heads
    svgEl('rect', { x: X1 - 28, y: Y_GROUND - 13, width: 7, height: 4, class: 'ra-solid' }),
    svgEl('rect', { x: X1 + 21, y: Y_GROUND - 13, width: 7, height: 4, class: 'ra-solid' }),
    // Tapered pedestal column up to J1
    svgEl('path', {
      d: `M${X1 - 20} ${Y_GROUND - 9} L${X1 - 15} ${Y1} L${X1 + 15} ${Y1} L${X1 + 20} ${Y_GROUND - 9} Z`,
      class: 'ra-solid',
    }),
    svgEl('line', { x1: X1 - 17, y1: Y_GROUND - 18, x2: X1 + 17, y2: Y_GROUND - 18, class: 'ra-dim' }),
  );
  const baseLbl = svgEl('text', { x: X1, y: Y_GROUND + 19, 'text-anchor': 'middle', class: 'ra-lbl' });
  baseLbl.textContent = 'BASE // J0';
  baseGroup.appendChild(baseLbl);

  // TCP locus trail + subtle velocity vector
  const trailPath = svgEl('path', { d: '', class: 'ra-trail' });
  const vecLine = svgEl('line', { class: 'ra-vec' });
  const vecHead = svgEl('polygon', { class: 'ra-vec-head' });

  // Angle annotation arcs at J1 & J2
  const arcJ1 = svgEl('path', { d: '', class: 'ra-arc' });
  const arcJ2 = svgEl('path', { d: '', class: 'ra-arc' });
  const j1AngleLbl = svgEl('text', { class: 'ra-lbl-sig' });

  // Upper Arm L1 (machined tapered link with 3 lightening holes + centerline)
  const link1Group = svgEl('g');
  link1Group.append(
    svgEl('path', {
      d: `M 0 -9.5 L ${L1} -6.8 A 6.8 6.8 0 0 1 ${L1} 6.8 L 0 9.5 A 9.5 9.5 0 0 1 0 -9.5 Z`,
      class: 'ra-solid',
    }),
    svgEl('line', { x1: 12, y1: 0, x2: L1 - 12, y2: 0, class: 'ra-axis' }),
    svgEl('circle', { cx: 28, cy: 0, r: 3.8, class: 'ra-thin' }),
    svgEl('circle', { cx: 50, cy: 0, r: 3.3, class: 'ra-thin' }),
    svgEl('circle', { cx: 71, cy: 0, r: 2.8, class: 'ra-thin' }),
  );

  // Forearm L2 (slender machined tapered link with lightening slot + centerline)
  const link2Group = svgEl('g');
  link2Group.append(
    svgEl('path', {
      d: `M 0 -6.5 L ${L2} -4.6 A 4.6 4.6 0 0 1 ${L2} 4.6 L 0 6.5 A 6.5 6.5 0 0 1 0 -6.5 Z`,
      class: 'ra-solid',
    }),
    svgEl('line', { x1: 10, y1: 0, x2: L2 - 10, y2: 0, class: 'ra-axis' }),
    svgEl('rect', { x: 24, y: -2.2, width: 40, height: 4.4, rx: 2.2, class: 'ra-thin' }),
  );

  // Concentric harmonic joint J1 (Shoulder)
  const joint1Group = svgEl('g', { transform: `translate(${X1}, ${Y1})` });
  joint1Group.append(
    svgEl('circle', { cx: 0, cy: 0, r: 13.5, class: 'ra-solid' }),
    svgEl('circle', { cx: 0, cy: 0, r: 10.2, class: 'ra-pitch' }),
    svgEl('circle', { cx: 0, cy: 0, r: 6.2, class: 'ra-thin' }),
    svgEl('circle', { cx: 0, cy: 0, r: 2.6, fill: 'var(--signal, #FF4F00)' }),
  );

  // Concentric joint J2 (Elbow)
  const joint2Group = svgEl('g');
  joint2Group.append(
    svgEl('circle', { cx: 0, cy: 0, r: 9.5, class: 'ra-solid' }),
    svgEl('circle', { cx: 0, cy: 0, r: 6.8, class: 'ra-pitch' }),
    svgEl('circle', { cx: 0, cy: 0, r: 3.6, class: 'ra-thin' }),
    svgEl('circle', { cx: 0, cy: 0, r: 1.8, fill: 'var(--ink, #14161A)' }),
  );

  // Wrist J3 + Animated 2-Finger Parallel Gripper (stays vertical downward)
  const wristGroup = svgEl('g');
  wristGroup.append(
    svgEl('circle', { cx: 0, cy: 0, r: 6.2, class: 'ra-solid' }),
    svgEl('circle', { cx: 0, cy: 0, r: 2.6, class: 'ra-thin' }),
    // Actuator housing & parallel guide rail
    svgEl('rect', { x: -5, y: 6, width: 10, height: 8, class: 'ra-solid' }),
    svgEl('rect', { x: -13, y: 14, width: 26, height: 4, class: 'ra-solid' }),
  );
  const jawLeft = svgEl('path', {
    d: 'M -3 0 L 0 0 L 0 12 L -2.5 12 L -2.5 3 L -3 3 Z',
    class: 'ra-solid',
  });
  const jawRight = svgEl('path', {
    d: 'M 0 0 L 3 0 L 3 3 L 2.5 3 L 2.5 12 L 0 12 Z',
    class: 'ra-solid',
  });
  const tcpDot = svgEl('circle', { cx: 0, cy: L_TCP, r: 2.2, fill: 'var(--signal, #FF4F00)' });
  wristGroup.append(jawLeft, jawRight, tcpDot);

  // Workpiece block (16 × 13 mm chamfered mechanical billet with --signal datum)
  const workpieceGroup = svgEl('g');
  workpieceGroup.append(
    svgEl('polygon', {
      points: '-6,-6.5 6,-6.5 8,-4.5 8,6.5 -8,6.5 -8,-4.5',
      class: 'ra-part-fill',
    }),
    svgEl('polygon', {
      points: '-6,-6.5 6,-6.5 8,-4.5 8,6.5 -8,6.5 -8,-4.5',
      class: 'ra-part',
    }),
    svgEl('line', { x1: -4, y1: 0, x2: 4, y2: 0, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 0.9 }),
    svgEl('line', { x1: 0, y1: -3.5, x2: 0, y2: 3.5, stroke: 'var(--signal, #FF4F00)', 'stroke-width': 0.9 }),
  );

  // Interactive hover target reticle `⌖`
  const reticleGroup = svgEl('g', { opacity: '0' });
  reticleGroup.append(
    svgEl('circle', { cx: 0, cy: 0, r: 8, class: 'ra-reticle' }),
    svgEl('line', { x1: -12, y1: 0, x2: -4, y2: 0, class: 'ra-reticle' }),
    svgEl('line', { x1: 4, y1: 0, x2: 12, y2: 0, class: 'ra-reticle' }),
    svgEl('line', { x1: 0, y1: -12, x2: 0, y2: -4, class: 'ra-reticle' }),
    svgEl('line', { x1: 0, y1: 4, x2: 0, y2: 12, class: 'ra-reticle' }),
  );

  // Joint tags
  const j1Tag = svgEl('text', { x: X1 - 24, y: Y1 - 14, class: 'ra-lbl' });
  j1Tag.textContent = 'J1';
  const j2Tag = svgEl('text', { class: 'ra-lbl' });
  j2Tag.textContent = 'J2';

  svg.append(
    groundGroup,
    trailPath,
    baseGroup,
    arcJ1,
    arcJ2,
    link1Group,
    link2Group,
    joint1Group,
    joint2Group,
    workpieceGroup,
    wristGroup,
    vecLine,
    vecHead,
    reticleGroup,
    j1Tag,
    j2Tag,
    j1AngleLbl,
  );

  // Bottom tabular-nums telemetry readout
  const readout = document.createElement('div');
  readout.className = 'fx-hmech-readout';
  readout.innerHTML = `
    <span>θ₁ <b data-ra-t1>+062.4°</b></span>
    <span>θ₂ <b data-ra-t2>-084.2°</b></span>
    <span>TCP <b data-ra-tcp>(128, +32)</b></span>
    <span class="ra-state is-clamp" data-ra-jaw>CLAMP</span>
  `;
  const t1El = readout.querySelector('[data-ra-t1]') as HTMLElement;
  const t2El = readout.querySelector('[data-ra-t2]') as HTMLElement;
  const tcpEl = readout.querySelector('[data-ra-tcp]') as HTMLElement;
  const jawEl = readout.querySelector('[data-ra-jaw]') as HTMLElement;

  root.append(topBar, svg, readout);
  el.appendChild(root);

  // Runtime state
  let destroyed = false;
  let isVisible = true;
  let rafId = 0;
  let lastNow = performance.now();

  let cycleU = 0.285; // Start right in the iconic mid-transfer showcase arc!
  let scrollPhaseTarget = 0;
  let scrollPhaseCurrent = 0;

  let pointerHover = false;
  let hoverBlend = 0;
  let cursorTargetX = 132;
  let cursorTargetY = 26;
  let smoothTcpX = 132;
  let smoothTcpY = 30;
  let prevTcpX = 132;
  let prevTcpY = 30;
  const trailPts: Array<[number, number]> = [];

  const renderState = (
    tcpX: number,
    tcpY: number,
    jaw: number,
    carrying: boolean,
    blockStation: 'A' | 'B',
    vx: number,
    vy: number,
    recordTrail: boolean
  ) => {
    const ik = solveArmIK(tcpX, tcpY);

    // Position links (world angle +CCW maps to SVG rotate(-deg))
    const deg1 = (ik.theta1Rad * 180) / Math.PI;
    const deg2 = (ik.theta2Rad * 180) / Math.PI;
    link1Group.setAttribute('transform', `translate(${X1}, ${Y1}) rotate(${(-deg1).toFixed(2)})`);
    link2Group.setAttribute(
      'transform',
      `translate(${ik.j2x.toFixed(2)}, ${ik.j2y.toFixed(2)}) rotate(${(-(deg1 + deg2)).toFixed(2)})`
    );
    joint2Group.setAttribute('transform', `translate(${ik.j2x.toFixed(2)}, ${ik.j2y.toFixed(2)})`);
    wristGroup.setAttribute('transform', `translate(${ik.j3x.toFixed(2)}, ${ik.j3y.toFixed(2)})`);

    // Parallel gripper jaw opening: clamped = ±8.0 mm (hugs 16mm workpiece), open = ±12.4 mm
    const jawHalf = 8.0 + jaw * 4.4;
    jawLeft.setAttribute('transform', `translate(${(-jawHalf).toFixed(2)}, 18)`);
    jawRight.setAttribute('transform', `translate(${jawHalf.toFixed(2)}, 18)`);

    // Workpiece placement (either clamped inside gripper TCP or resting on STA-A / STA-B)
    const blkX = carrying ? ik.tcpSvgX : X1 + (blockStation === 'A' ? STA_A_X : STA_B_X);
    const blkY = carrying ? ik.tcpSvgY : Y1 - TCP_PICK_Y;
    workpieceGroup.setAttribute('transform', `translate(${blkX.toFixed(2)}, ${blkY.toFixed(2)})`);

    // Joint angle indicator arcs
    arcJ1.setAttribute('d', describeArc(X1, Y1, 24, 0, ik.theta1Rad));
    arcJ2.setAttribute('d', describeArc(ik.j2x, ik.j2y, 17, ik.theta1Rad, ik.theta1Rad + ik.theta2Rad));
    const midA1 = ik.theta1Rad * 0.5;
    j1AngleLbl.setAttribute('x', (X1 + 31 * Math.cos(midA1)).toFixed(1));
    j1AngleLbl.setAttribute('y', (Y1 - 31 * Math.sin(midA1) + 3).toFixed(1));
    j1AngleLbl.textContent = `${Math.round(deg1)}°`;
    j2Tag.setAttribute('x', (ik.j2x - 4).toFixed(1));
    j2Tag.setAttribute('y', (ik.j2y - 13).toFixed(1));

    // TCP locus trail
    if (recordTrail) {
      const last = trailPts[trailPts.length - 1];
      if (!last || Math.hypot(ik.tcpSvgX - last[0], ik.tcpSvgY - last[1]) > 2.2) {
        trailPts.push([ik.tcpSvgX, ik.tcpSvgY]);
        if (trailPts.length > 34) trailPts.shift();
      }
    }
    if (trailPts.length > 1) {
      trailPath.setAttribute(
        'd',
        trailPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
      );
    }

    // Instantaneous TCP velocity vector arrow (subtle cyan FEA vector)
    const speed = Math.hypot(vx, vy);
    if (speed > 8) {
      const ux = vx / speed;
      const uy = -vy / speed; // SVG Y is inverted relative to world Y
      const vLen = Math.min(28, speed * 0.19);
      const x2 = ik.tcpSvgX + ux * vLen;
      const y2 = ik.tcpSvgY + uy * vLen;
      vecLine.setAttribute('x1', ik.tcpSvgX.toFixed(1));
      vecLine.setAttribute('y1', ik.tcpSvgY.toFixed(1));
      vecLine.setAttribute('x2', x2.toFixed(1));
      vecLine.setAttribute('y2', y2.toFixed(1));
      vecHead.setAttribute('points', arrowHeadPoints(x2, y2, ux, uy));
      vecLine.style.display = '';
      vecHead.style.display = '';
    } else {
      vecLine.style.display = 'none';
      vecHead.style.display = 'none';
    }

    // Interactive cursor target reticle
    reticleGroup.setAttribute('opacity', (hoverBlend * 0.92).toFixed(2));
    if (hoverBlend > 0.02) {
      const rx = X1 + cursorTargetX;
      const ry = Y1 - cursorTargetY;
      reticleGroup.setAttribute('transform', `translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`);
    }

    // Live engineering telemetry
    const s1 = deg1 >= 0 ? '+' : '-';
    const s2 = deg2 >= 0 ? '+' : '-';
    t1El.textContent = `${s1}${Math.abs(deg1).toFixed(1).padStart(5, '0')}°`;
    t2El.textContent = `${s2}${Math.abs(deg2).toFixed(1).padStart(5, '0')}°`;
    const sySign = ik.worldTcpY >= 0 ? '+' : '-';
    tcpEl.textContent = `(${Math.round(ik.worldTcpX).toString().padStart(3, '0')},${sySign}${Math.abs(Math.round(ik.worldTcpY)).toString().padStart(2, '0')})`;

    const isClamped = hoverBlend > 0.5 ? false : jaw < 0.45;
    jawEl.textContent = hoverBlend > 0.5 ? 'TRACK' : isClamped ? 'CLAMP' : 'OPEN';
    jawEl.classList.toggle('is-clamp', isClamped || hoverBlend > 0.5);
  };

  // Pre-seed graceful locus trail behind initial showcase posture (t = 0.285)
  for (let i = 20; i >= 0; i--) {
    const sample = sampleCycle(cycleU - i * 0.006);
    const ik = solveArmIK(sample.tcpX, sample.tcpY);
    trailPts.push([ik.tcpSvgX, ik.tcpSvgY]);
  }
  const initSample = sampleCycle(cycleU);
  smoothTcpX = initSample.tcpX;
  smoothTcpY = initSample.tcpY;
  prevTcpX = initSample.tcpX;
  prevTcpY = initSample.tcpY;
  renderState(initSample.tcpX, initSample.tcpY, initSample.jaw, initSample.carrying, initSample.blockStation, 54, 18, false);

  if (reduceMotion) {
    return {
      setScrollPhase() {
        // Static mid-transfer CAD drawing under prefers-reduced-motion
      },
      destroy() {
        el.innerHTML = '';
      },
    };
  }

  // Direct pointer tracking over the arm canvas (el)
  const onPointerMove = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch') return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const svgX = ((ev.clientX - rect.left) / rect.width) * VB_W;
    const svgY = ((ev.clientY - rect.top) / rect.height) * VB_H;

    // Convert to world coordinates and clamp neatly inside safe workspace envelope
    let wx = Math.max(36, Math.min(206, svgX - X1));
    let wy = Math.max(TCP_PICK_Y, Math.min(68, Y1 - svgY));
    const wristDist = Math.hypot(wx, wy + L_TCP);
    if (wristDist > R_MAX - 4) {
      const s = (R_MAX - 4) / wristDist;
      wx *= s;
      wy = (wy + L_TCP) * s - L_TCP;
    }
    cursorTargetX = wx;
    cursorTargetY = Math.max(TCP_PICK_Y, wy);
    pointerHover = true;
  };

  const onPointerLeave = () => {
    pointerHover = false;
  };

  el.addEventListener('pointermove', onPointerMove, { passive: true });
  el.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const tick = (now: number) => {
    rafId = 0;
    if (destroyed || !isVisible || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    // Advance autonomous pick-and-place phase + smooth scroll modulation
    const damp = 1 - Math.exp(-7.5 * dt);
    scrollPhaseCurrent += (scrollPhaseTarget - scrollPhaseCurrent) * damp;
    cycleU = (cycleU + dt / CYCLE_SEC) % 1;

    const auto = sampleCycle(cycleU + scrollPhaseCurrent);

    // Smooth blend between autonomous pick-and-place and interactive cursor tracking
    const hoverTarget = pointerHover ? 1 : 0;
    hoverBlend += (hoverTarget - hoverBlend) * (1 - Math.exp(-6.5 * dt));
    if (Math.abs(hoverBlend - hoverTarget) < 0.004) hoverBlend = hoverTarget;

    const desiredX = lerp(auto.tcpX, cursorTargetX, hoverBlend);
    const desiredY = lerp(auto.tcpY, cursorTargetY, hoverBlend);

    // Servo-damped TCP tracking
    const trackDamp = hoverBlend > 0.02 ? 1 - Math.exp(-11 * dt) : 1;
    smoothTcpX += (desiredX - smoothTcpX) * trackDamp;
    smoothTcpY += (desiredY - smoothTcpY) * trackDamp;

    const vx = (smoothTcpX - prevTcpX) / dt;
    const vy = (smoothTcpY - prevTcpY) / dt;
    prevTcpX = smoothTcpX;
    prevTcpY = smoothTcpY;

    const jaw = hoverBlend > 0.45 ? 0.65 : auto.jaw;
    const carrying = hoverBlend > 0.45 ? false : auto.carrying;

    renderState(smoothTcpX, smoothTcpY, jaw, carrying, auto.blockStation, vx, vy, true);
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
      scrollPhaseTarget = p * 0.45;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      visObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.innerHTML = '';
    },
  };
}
