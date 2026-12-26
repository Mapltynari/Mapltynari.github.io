/**
 * Parametric true involute spur gear geometry (GB/T 1357 / ISO 53 standard full-depth).
 * Pure math — zero external dependencies.
 */

export interface SpurGearSpec {
  /** Real module in mm (for annotations), e.g. 4 */
  moduleMm: number;
  /** Drawing scale (SVG units per mm), e.g. 3.2 */
  scale: number;
  /** Number of teeth (z >= 14 recommended to avoid severe undercut at 20 deg) */
  teeth: number;
  /** Pressure angle in degrees (standard: 20) */
  pressureAngleDeg?: number;
  /** Involute curve samples per flank */
  flankSamples?: number;
}

export interface SpurGearGeometry {
  /** Module in SVG drawing units */
  m: number;
  /** Teeth count */
  z: number;
  /** Pressure angle in radians */
  alpha: number;
  /** Pitch radius (SVG units) */
  pitchRadius: number;
  /** Base radius (SVG units) */
  baseRadius: number;
  /** Addendum / tip radius (SVG units) */
  tipRadius: number;
  /** Dedendum / root radius (SVG units) */
  rootRadius: number;
  /** Closed SVG path `d` for the outer involute tooth profile centered at (0, 0) */
  toothPath: string;
}

const DEG2RAD = Math.PI / 180;

/** Standard involute function: inv(phi) = tan(phi) - phi */
export function involute(phiRad: number): number {
  return Math.tan(phiRad) - phiRad;
}

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString();
}

function polar(r: number, theta: number): [number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/**
 * Generates an exact parametric involute spur gear profile centered at (0, 0),
 * with tooth k = 0 centered along +X (angle = 0).
 */
export function buildSpurGear(spec: SpurGearSpec): SpurGearGeometry {
  const m = spec.moduleMm * spec.scale;
  const z = spec.teeth;
  const alpha = (spec.pressureAngleDeg ?? 20) * DEG2RAD;
  const samples = Math.max(6, spec.flankSamples ?? 10);

  const pitchRadius = (m * z) / 2;
  const baseRadius = pitchRadius * Math.cos(alpha);
  const tipRadius = pitchRadius + m; // ha = 1.0 * m
  const rootRadius = Math.max(m, pitchRadius - 1.25 * m); // hf = 1.25 * m

  const tau = (Math.PI * 2) / z;
  const halfPitchAngle = Math.PI / (2 * z);
  const halfBaseAngle = halfPitchAngle + involute(alpha);

  const startRadius = Math.max(baseRadius, rootRadius);
  const phiStart = startRadius > baseRadius ? Math.acos(baseRadius / startRadius) : 0;
  const phiTip = Math.acos(Math.min(1, baseRadius / tipRadius));

  // Precompute single-flank polar offsets (r, deltaTheta) from root/base to tip
  const flankPoints: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const phi = phiStart + (phiTip - phiStart) * t;
    const r = baseRadius / Math.cos(phi);
    const dTheta = halfBaseAngle - involute(phi);
    flankPoints.push([r, dTheta]);
  }

  // Root fillet angular lead on root circle (kept safely inside tooth space)
  const filletHalfOffset =
    rootRadius < baseRadius
      ? Math.min(tau / 2 - 0.004, halfBaseAngle + (0.22 * m) / rootRadius)
      : halfBaseAngle - involute(phiStart);

  const commands: string[] = [];

  for (let k = 0; k < z; k++) {
    const tc = k * tau;
    const [fInX, fInY] = polar(rootRadius, tc - filletHalfOffset);

    if (k === 0) {
      commands.push(`M${fmt(fInX)} ${fmt(fInY)}`);
    } else {
      // Root circle arc from previous tooth's exit fillet to this tooth's entry fillet
      commands.push(`A${fmt(rootRadius)} ${fmt(rootRadius)} 0 0 1 ${fmt(fInX)} ${fmt(fInY)}`);
    }

    // Entry root fillet up to base circle (if root < base)
    if (rootRadius < baseRadius) {
      const [ctrlX, ctrlY] = polar(rootRadius, tc - halfBaseAngle);
      const [bX, bY] = polar(baseRadius, tc - halfBaseAngle);
      commands.push(`Q${fmt(ctrlX)} ${fmt(ctrlY)} ${fmt(bX)} ${fmt(bY)}`);
    }

    // Left (lower-angle) involute flank ascending from base/start to tip
    for (let i = rootRadius < baseRadius ? 1 : 0; i < flankPoints.length; i++) {
      const [r, dTheta] = flankPoints[i];
      const [x, y] = polar(r, tc - dTheta);
      commands.push(`L${fmt(x)} ${fmt(y)}`);
    }

    // Tip land circular arc across addendum circle
    const [tipR, tipDTheta] = flankPoints[flankPoints.length - 1];
    const [tipEndX, tipEndY] = polar(tipR, tc + tipDTheta);
    commands.push(`A${fmt(tipRadius)} ${fmt(tipRadius)} 0 0 1 ${fmt(tipEndX)} ${fmt(tipEndY)}`);

    // Right (higher-angle) involute flank descending from tip to base/start
    for (let i = flankPoints.length - 2; i >= 0; i--) {
      const [r, dTheta] = flankPoints[i];
      const [x, y] = polar(r, tc + dTheta);
      commands.push(`L${fmt(x)} ${fmt(y)}`);
    }

    // Exit root fillet back down to root circle
    if (rootRadius < baseRadius) {
      const [ctrlX, ctrlY] = polar(rootRadius, tc + halfBaseAngle);
      const [fOutX, fOutY] = polar(rootRadius, tc + filletHalfOffset);
      commands.push(`Q${fmt(ctrlX)} ${fmt(ctrlY)} ${fmt(fOutX)} ${fmt(fOutY)}`);
    }
  }

  // Close final root arc back to tooth 0 entry point
  const [startX, startY] = polar(rootRadius, -filletHalfOffset);
  commands.push(`A${fmt(rootRadius)} ${fmt(rootRadius)} 0 0 1 ${fmt(startX)} ${fmt(startY)}Z`);

  return {
    m,
    z,
    alpha,
    pitchRadius,
    baseRadius,
    tipRadius,
    rootRadius,
    toothPath: commands.join(''),
  };
}

/**
 * Generates an SVG path for a cylindrical bore with a GB/T 1096 (DIN 6885) parallel keyway
 * cut along the top (-Y in SVG).
 */
export function buildKeyedBorePath(boreRadius: number, keyWidth: number, keyDepth: number): string {
  const halfW = Math.min(keyWidth / 2, boreRadius * 0.6);
  const yIntercept = -Math.sqrt(boreRadius * boreRadius - halfW * halfW);
  const yTop = -boreRadius - keyDepth;

  // Start at top-right intercept, sweep clockwise almost full circle to top-left intercept,
  // then trace the rectangular keyway slot across the top.
  return [
    `M${fmt(halfW)} ${fmt(yIntercept)}`,
    `A${fmt(boreRadius)} ${fmt(boreRadius)} 0 1 1 ${fmt(-halfW)} ${fmt(yIntercept)}`,
    `L${fmt(-halfW)} ${fmt(yTop)}`,
    `L${fmt(halfW)} ${fmt(yTop)}`,
    'Z',
  ].join('');
}

/**
 * Exact meshing initial angle (in degrees) for gear 2 sitting at +X from gear 1
 * (where gear 1 has tooth 0 centered along +X).
 * Placing a tooth space of gear 2 at angle pi guarantees conjugate contact with zero overlap.
 */
export function meshingPhaseDeg(z2: number): number {
  return 180 - 180 / z2;
}

/**
 * Exact solver for CSS cubic-bezier(x1, y1, x2, y2) at time t in [0, 1].
 * Used to match the site's servo easing curve: cubic-bezier(0.2, 0.7, 0, 1).
 */
export function createCubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDerivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Newton-Raphson with binary-search fallback
    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - t;
      if (Math.abs(err) < 1e-6) return sampleY(u);
      const d = sampleDerivX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 12; i++) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
    return sampleY(u);
  };
}

/** Site-standard servo easing: fast start, crisp damped stop (no bounce). */
export const servoEase = createCubicBezier(0.2, 0.7, 0, 1);
