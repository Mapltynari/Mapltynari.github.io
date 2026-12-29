/**
 * Signature Motion Piece: Playable 3D 4-DOF Robotic Arm Conveyor Sorting Cell (Canvas 2D CAD)
 *
 * Zero-dependency 3D weak-perspective CAD engine rendered on a HiDPI <canvas>:
 * - Right-handed Z-up 3D coordinates with 3-face directional CAD shading, backface
 *   culling, painter's depth sorting, floor drop shadows, and crisp ink edge strokes.
 * - Motorized 3D conveyor belt (moving slats, end rollers, guide rails, pick stopper)
 *   + overhead optical laser scanner arch (`SCAN`) that illuminates each passing part.
 * - True 3D 4-DOF articulated robotic arm (`J1` waist yaw + `J2` shoulder + `J3` elbow
 *   + `J4` vertical wrist + animated 3D 2-finger parallel gripper) solved via exact
 *   analytical 3D Inverse Kinematics.
 * - Playable live feeding: click directly on the 3D conveyor canvas OR the fixed-width
 *   `[+ 投料]` micro-button to drop a highlighted 3D workpiece onto the belt (alternating
 *   Type-A steel prism & Type-B orange cylinder) with drop bounce + landing ripple +
 *   on-canvas `A:00 B:00` sorted counter + `[1×/2×]` speed toggle + optional `playFeed()`.
 * - Strict `0.000 px` layout-locked container (`contain: layout style`, fixed single-line
 *   top bar & 22px readout bar) so zero surrounding text ever shifts at any width.
 */

import { playDetent, playFeed } from './mech-audio';

export interface HeroMechanismOptions {
  /** Optional interaction root (kept for API compatibility; 3D orbit tracks pointer over `el`). */
  interactionRoot?: HTMLElement;
}

export interface HeroMechanismHandle {
  destroy(): void;
  setScrollPhase(p: number): void;
}

const STYLE_ID = 'fx-hero-mechanism-styles';

type Vec3 = [number, number, number];
type RGB = [number, number, number];

interface Face3D {
  pts: Vec3[];
  fill: string;
  stroke?: string;
  lineWidth?: number;
  depthBias?: number;
  alpha?: number;
  noCull?: boolean;
}

interface Palette {
  paperRgb: RGB;
  inkRgb: RGB;
  ink2Rgb: RGB;
  signalRgb: RGB;
  fea2Rgb: RGB;
  paper: string;
  ink: string;
  ink2: string;
  rule: string;
  signal: string;
  signalText: string;
  fea2: string;
  isDark: boolean;
}

// 3D Workcell geometry constants (Right-handed Z-up, units in mm)
const ARM_X = 0;
const ARM_Y = 26;
const SHOULDER_Z = 50;
const L1 = 92;
const L2 = 86;
const L_WRIST = 24;

const BELT_Y = -66;
const BELT_HALF_W = 20;
const BELT_Z = 24;
const BELT_X0 = -168;
const BELT_X1 = 158;
const SCAN_X = -72;
const PICK_X = 6;
const PICK_Z = BELT_Z + 9;

const BIN_A: Vec3 = [-106, 36, 14];
const BIN_B: Vec3 = [108, 36, 14];

const CYCLE_SEC = 5.4;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function quintic(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t * t * t * (10 + t * (-15 + 6 * t));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseColorToRgb(raw: string, fallback: RGB): RGB {
  const s = raw.trim();
  if (!s) return fallback;
  if (s.startsWith('#')) {
    const h = s.slice(1);
    if (h.length === 3 || h.length === 4) {
      return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    }
    if (h.length === 6 || h.length === 8) {
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return fallback;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const c = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c, a[2] + (b[2] - a[2]) * c];
}

function rgbStr(c: RGB, alpha = 1): string {
  const r = Math.max(0, Math.min(255, Math.round(c[0])));
  const g = Math.max(0, Math.min(255, Math.round(c[1])));
  const b = Math.max(0, Math.min(255, Math.round(c[2])));
  return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function readPalette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el);
  const rcs = getComputedStyle(document.documentElement);
  const get = (k: string, fb: string) => cs.getPropertyValue(k).trim() || rcs.getPropertyValue(k).trim() || fb;

  const paperRgb = parseColorToRgb(get('--paper', '#EEEBE4'), [238, 235, 228]);
  const inkRgb = parseColorToRgb(get('--ink', '#14161A'), [20, 22, 26]);
  const ink2Rgb = parseColorToRgb(get('--ink-2', '#5B5F66'), [91, 95, 102]);
  const signalRgb = parseColorToRgb(get('--signal', '#FF4F00'), [255, 79, 0]);
  const fea2Rgb = parseColorToRgb(get('--fea-2', '#22B5BF'), [34, 181, 191]);
  const signalText = get('--signal-text', '#A83200');
  const luma = (0.2126 * paperRgb[0] + 0.7152 * paperRgb[1] + 0.0722 * paperRgb[2]) / 255;

  return {
    paperRgb,
    inkRgb,
    ink2Rgb,
    signalRgb,
    fea2Rgb,
    paper: rgbStr(paperRgb),
    ink: rgbStr(inkRgb),
    ink2: rgbStr(ink2Rgb),
    rule: rgbStr(inkRgb, luma < 0.35 ? 0.14 : 0.11),
    signal: rgbStr(signalRgb),
    signalText,
    fea2: rgbStr(fea2Rgb),
    isDark: luma < 0.35,
  };
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

const LIGHT_DIR = norm([-0.42, -0.58, 0.86]);

interface Camera3D {
  eye: Vec3;
  fwd: Vec3;
  right: Vec3;
  up: Vec3;
  cx: number;
  cy: number;
  focal: number;
}

function makeCamera(azRad: number, elRad: number, dist: number, target: Vec3, w: number, h: number): Camera3D {
  const eye: Vec3 = [
    target[0] + dist * Math.cos(elRad) * Math.sin(azRad),
    target[1] - dist * Math.cos(elRad) * Math.cos(azRad),
    target[2] + dist * Math.sin(elRad),
  ];
  const fwd = norm(sub(target, eye));
  const right = norm(cross(fwd, [0, 0, 1]));
  const up = cross(right, fwd);
  const focal = Math.min(w * 1.4, h * 2.38);
  return { eye, fwd, right, up, cx: w * 0.5, cy: h * 0.505, focal };
}

function project(cam: Camera3D, p: Vec3): [number, number, number] {
  const v = sub(p, cam.eye);
  const d = Math.max(10, dot(v, cam.fwd));
  const s = cam.focal / d;
  return [cam.cx + dot(v, cam.right) * s, cam.cy - dot(v, cam.up) * s, d];
}

function shadeColor(base: RGB, darkTone: RGB, lightTone: RGB, normal: Vec3, isDark: boolean): string {
  const ndl = dot(normal, LIGHT_DIR);
  const t = Math.max(0, Math.min(1, ndl * 0.5 + 0.5));
  const mixed = t < 0.5 ? mixRgb(darkTone, base, t * 2) : mixRgb(base, lightTone, (t - 0.5) * 2);
  return rgbStr(mixed, isDark ? 0.98 : 1);
}

function pushBox(
  faces: Face3D[],
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  yawRad: number,
  base: RGB,
  darkT: RGB,
  lightT: RGB,
  stroke: string,
  isDark: boolean,
  lineWidth = 1.05,
  depthBias = 0
): void {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  const pt = (lx: number, ly: number, lz: number): Vec3 => [
    cx + lx * c - ly * s,
    cy + lx * s + ly * c,
    cz + lz,
  ];

  const v = [
    pt(-hx, -hy, -hz),
    pt(hx, -hy, -hz),
    pt(hx, hy, -hz),
    pt(-hx, hy, -hz),
    pt(-hx, -hy, hz),
    pt(hx, -hy, hz),
    pt(hx, hy, hz),
    pt(-hx, hy, hz),
  ];

  const quads: [number, number, number, number][] = [
    [4, 5, 6, 7],
    [0, 3, 2, 1],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [1, 2, 6, 5],
    [3, 0, 4, 7],
  ];

  for (const [a, b, d, e] of quads) {
    const p0 = v[a];
    const p1 = v[b];
    const p2 = v[d];
    const p3 = v[e];
    const n = norm(cross(sub(p1, p0), sub(p2, p0)));
    faces.push({
      pts: [p0, p1, p2, p3],
      fill: shadeColor(base, darkT, lightT, n, isDark),
      stroke,
      lineWidth,
      depthBias,
    });
  }
}

function pushArmBeam(
  faces: Face3D[],
  p0: Vec3,
  p1: Vec3,
  yawRad: number,
  w0: number,
  h0: number,
  w1: number,
  h1: number,
  base: RGB,
  darkT: RGB,
  lightT: RGB,
  stroke: string,
  isDark: boolean,
  depthBias = 0
): void {
  const dir = norm(sub(p1, p0));
  const side: Vec3 = [-Math.sin(yawRad), Math.cos(yawRad), 0];
  const up = norm(cross(side, dir));

  const ring = (p: Vec3, hw: number, hh: number): Vec3[] => [
    [p[0] - side[0] * hw - up[0] * hh, p[1] - side[1] * hw - up[1] * hh, p[2] - side[2] * hw - up[2] * hh],
    [p[0] + side[0] * hw - up[0] * hh, p[1] + side[1] * hw - up[1] * hh, p[2] + side[2] * hw - up[2] * hh],
    [p[0] + side[0] * hw + up[0] * hh, p[1] + side[1] * hw + up[1] * hh, p[2] + side[2] * hw + up[2] * hh],
    [p[0] - side[0] * hw + up[0] * hh, p[1] - side[1] * hw + up[1] * hh, p[2] - side[2] * hw + up[2] * hh],
  ];

  const r0 = ring(p0, w0 * 0.5, h0 * 0.5);
  const r1 = ring(p1, w1 * 0.5, h1 * 0.5);

  const quads: Vec3[][] = [
    [r0[3], r0[2], r1[2], r1[3]],
    [r0[0], r1[0], r1[1], r0[1]],
    [r0[1], r1[1], r1[2], r0[2]],
    [r0[0], r0[3], r1[3], r1[0]],
    [r1[0], r1[3], r1[2], r1[1]],
    [r0[0], r0[1], r0[2], r0[3]],
  ];

  for (const q of quads) {
    const n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    faces.push({
      pts: q,
      fill: shadeColor(base, darkT, lightT, n, isDark),
      stroke,
      lineWidth: 1.05,
      depthBias,
    });
  }
}

function pushCylinder(
  faces: Face3D[],
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  length: number,
  axis: Vec3,
  segs: number,
  base: RGB,
  darkT: RGB,
  lightT: RGB,
  stroke: string,
  isDark: boolean,
  lineWidth = 0.95,
  depthBias = 0
): void {
  const ax = norm(axis);
  const ref: Vec3 = Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u = norm(cross(ax, ref));
  const v = cross(ax, u);
  const hl = length * 0.5;

  const cap0: Vec3[] = [];
  const cap1: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a) * radius;
    const sa = Math.sin(a) * radius;
    const rx = u[0] * ca + v[0] * sa;
    const ry = u[1] * ca + v[1] * sa;
    const rz = u[2] * ca + v[2] * sa;
    cap0.push([cx - ax[0] * hl + rx, cy - ax[1] * hl + ry, cz - ax[2] * hl + rz]);
    cap1.push([cx + ax[0] * hl + rx, cy + ax[1] * hl + ry, cz + ax[2] * hl + rz]);
  }

  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const q: Vec3[] = [cap0[i], cap0[j], cap1[j], cap1[i]];
    const n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    faces.push({
      pts: q,
      fill: shadeColor(base, darkT, lightT, n, isDark),
      stroke,
      lineWidth: lineWidth * 0.72,
      depthBias,
    });
  }

  faces.push({
    pts: cap1,
    fill: shadeColor(base, darkT, lightT, ax, isDark),
    stroke,
    lineWidth,
    depthBias,
  });
  const negAx: Vec3 = [-ax[0], -ax[1], -ax[2]];
  faces.push({
    pts: [...cap0].reverse(),
    fill: shadeColor(base, darkT, lightT, negAx, isDark),
    stroke,
    lineWidth,
    depthBias,
  });
}

interface IK3D {
  j1Yaw: number;
  j2Pitch: number;
  j3Elbow: number;
  shoulder: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  tcp: Vec3;
}

function solveArmIK3D(tcpTarget: Vec3): IK3D {
  const dx = tcpTarget[0] - ARM_X;
  const dy = tcpTarget[1] - ARM_Y;
  const j1Yaw = Math.atan2(dy, dx);
  const rRaw = Math.hypot(dx, dy);
  const dzRaw = tcpTarget[2] + L_WRIST - SHOULDER_Z;

  let r = rRaw;
  let dz = dzRaw;
  const maxReach = L1 + L2 - 5;
  const minReach = Math.abs(L1 - L2) + 16;
  const dRaw = Math.hypot(r, dz);
  if (dRaw > maxReach) {
    const s = maxReach / dRaw;
    r *= s;
    dz *= s;
  } else if (dRaw < minReach) {
    const s = minReach / Math.max(0.001, dRaw);
    r *= s;
    dz *= s;
  }

  const d = Math.hypot(r, dz);
  const cosT3 = Math.max(-0.996, Math.min(0.996, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
  const j3Elbow = -Math.acos(cosT3);
  const phi = Math.atan2(dz, r);
  const psi = Math.atan2(L2 * Math.sin(j3Elbow), L1 + L2 * Math.cos(j3Elbow));
  const j2Pitch = phi - psi;

  const c1 = Math.cos(j1Yaw);
  const s1 = Math.sin(j1Yaw);
  const rElbow = L1 * Math.cos(j2Pitch);
  const zElbow = SHOULDER_Z + L1 * Math.sin(j2Pitch);
  const rWrist = rElbow + L2 * Math.cos(j2Pitch + j3Elbow);
  const zWrist = zElbow + L2 * Math.sin(j2Pitch + j3Elbow);

  const shoulder: Vec3 = [ARM_X, ARM_Y, SHOULDER_Z];
  const elbow: Vec3 = [ARM_X + rElbow * c1, ARM_Y + rElbow * s1, zElbow];
  const wrist: Vec3 = [ARM_X + rWrist * c1, ARM_Y + rWrist * s1, zWrist];
  const tcp: Vec3 = [wrist[0], wrist[1], wrist[2] - L_WRIST];

  return { j1Yaw, j2Pitch, j3Elbow, shoulder, elbow, wrist, tcp };
}

interface WorkpieceRender {
  type: 'A' | 'B';
  pos: Vec3;
  yaw: number;
  highlight?: boolean;
}

interface FedPart {
  type: 'A' | 'B';
  x: number;
  dropAge: number; // 0..0.35s gravity drop onto belt + landing ripple
}

interface CellState {
  cycleIdx: number;
  u: number;
  tcp: Vec3;
  jaw: number;
  stateLabel: 'CONVEY' | 'PICK' | 'SORT-A' | 'SORT-B';
  activeType: 'A' | 'B';
  workpieces: WorkpieceRender[];
  scanIntensity: number;
  scanPartType: 'A' | 'B';
  binAFlash: number;
  binBFlash: number;
  stopperUp: number;
  recordTrail: boolean;
}

function evaluateCell(tSec: number): CellState {
  const totalCycles = tSec / CYCLE_SEC;
  const cycleIdx = Math.floor(totalCycles);
  const u = ((totalCycles % 1) + 1) % 1;

  const activeType: 'A' | 'B' = cycleIdx % 2 === 0 ? 'A' : 'B';
  const nextType: 'A' | 'B' = activeType === 'A' ? 'B' : 'A';
  const targetBin = activeType === 'A' ? BIN_A : BIN_B;
  const sortLabel: 'SORT-A' | 'SORT-B' = activeType === 'A' ? 'SORT-A' : 'SORT-B';

  const readyTcp: Vec3 = [PICK_X, BELT_Y, PICK_Z + 28];
  const pickTcp: Vec3 = [PICK_X, BELT_Y, PICK_Z];
  const liftTcp: Vec3 = [PICK_X, BELT_Y, 86];
  const binHover: Vec3 = [targetBin[0], targetBin[1], 86];
  const binDrop: Vec3 = [targetBin[0], targetBin[1], 36];

  let tcp: Vec3 = [...readyTcp];
  let jaw = 1;
  let stateLabel: CellState['stateLabel'] = 'CONVEY';
  let activePartPos: Vec3 = [PICK_X, BELT_Y, PICK_Z];
  let activePartYaw = 0;
  let binAFlash = 0;
  let binBFlash = 0;
  let stopperUp = 0;
  let recordTrail = false;

  if (u < 0.28) {
    const t = u / 0.28;
    const partX = lerp(-112, PICK_X, t);
    activePartPos = [partX, BELT_Y, PICK_Z];
    tcp = [PICK_X, BELT_Y, PICK_Z + 28 - 4 * Math.sin(t * Math.PI)];
    jaw = 1;
    stateLabel = 'CONVEY';
    stopperUp = u > 0.22 ? quintic((u - 0.22) / 0.06) : 0;
  } else if (u < 0.37) {
    const sub = (u - 0.28) / 0.09;
    stopperUp = 1;
    activePartPos = [PICK_X, BELT_Y, PICK_Z];
    stateLabel = 'PICK';
    if (sub < 0.55) {
      const t = quintic(sub / 0.55);
      tcp = [PICK_X, BELT_Y, lerp(PICK_Z + 28, PICK_Z, t)];
      jaw = 1;
    } else {
      const t = quintic((sub - 0.55) / 0.45);
      tcp = [...pickTcp];
      jaw = 1 - t;
    }
  } else if (u < 0.46) {
    const t = quintic((u - 0.37) / 0.09);
    tcp = [PICK_X, BELT_Y, lerp(PICK_Z, 86, t)];
    activePartPos = [...tcp];
    jaw = 0;
    stateLabel = sortLabel;
    stopperUp = 1 - t;
    recordTrail = true;
  } else if (u < 0.68) {
    const t = quintic((u - 0.46) / 0.22);
    const omt = 1 - t;
    const ctrlX = targetBin[0] * 0.58;
    const ctrlY = -12;
    const ctrlZ = 116;
    tcp = [
      omt * omt * liftTcp[0] + 2 * omt * t * ctrlX + t * t * binHover[0],
      omt * omt * liftTcp[1] + 2 * omt * t * ctrlY + t * t * binHover[1],
      omt * omt * liftTcp[2] + 2 * omt * t * ctrlZ + t * t * binHover[2],
    ];
    activePartPos = [...tcp];
    activePartYaw = t * (activeType === 'A' ? -0.9 : 0.9);
    jaw = 0;
    stateLabel = sortLabel;
    recordTrail = true;
  } else if (u < 0.77) {
    const t = quintic((u - 0.68) / 0.09);
    tcp = [targetBin[0], targetBin[1], lerp(86, 36, t)];
    activePartPos = [...tcp];
    activePartYaw = activeType === 'A' ? -0.9 : 0.9;
    jaw = 0;
    stateLabel = sortLabel;
    recordTrail = true;
  } else if (u < 0.85) {
    const t = quintic((u - 0.77) / 0.08);
    tcp = [...binDrop];
    jaw = t;
    stateLabel = sortLabel;
    const dropZ = lerp(36, 15, quintic(Math.max(0, (t - 0.2) / 0.8)));
    activePartPos = [targetBin[0], targetBin[1], dropZ];
    activePartYaw = activeType === 'A' ? -0.9 : 0.9;
    const flash = Math.sin(Math.min(1, Math.max(0, (t - 0.35) / 0.65)) * Math.PI);
    if (activeType === 'A') binAFlash = flash;
    else binBFlash = flash;
  } else {
    const t = quintic((u - 0.85) / 0.15);
    const omt = 1 - t;
    const ctrlX = targetBin[0] * 0.45;
    const ctrlY = -18;
    const ctrlZ = 94;
    tcp = [
      omt * omt * binDrop[0] + 2 * omt * t * ctrlX + t * t * readyTcp[0],
      omt * omt * binDrop[1] + 2 * omt * t * ctrlY + t * t * readyTcp[1],
      omt * omt * binDrop[2] + 2 * omt * t * ctrlZ + t * t * readyTcp[2],
    ];
    jaw = 1;
    stateLabel = 'CONVEY';
    activePartPos = [targetBin[0], targetBin[1], 15];
    activePartYaw = activeType === 'A' ? -0.9 : 0.9;
    const tailFlash = Math.max(0, 1 - t * 2.4);
    if (activeType === 'A') binAFlash = tailFlash * 0.45;
    else binBFlash = tailFlash * 0.45;
  }

  const workpieces: WorkpieceRender[] = [
    { type: activeType, pos: activePartPos, yaw: activePartYaw },
  ];
  let scanIntensity = 0;
  let scanPartType: 'A' | 'B' = activeType;

  if (u < 0.28) {
    const dScan = Math.abs(activePartPos[0] - SCAN_X);
    if (dScan < 24) {
      scanIntensity = Math.max(scanIntensity, 1 - dScan / 24);
      scanPartType = activeType;
    }
  }

  if (u >= 0.58) {
    const nt = (u - 0.58) / 0.42;
    const nextX = lerp(-166, -112, nt);
    workpieces.push({ type: nextType, pos: [nextX, BELT_Y, PICK_Z], yaw: 0 });
    const dScan = Math.abs(nextX - SCAN_X);
    if (dScan < 24) {
      scanIntensity = Math.max(scanIntensity, 1 - dScan / 24);
      scanPartType = nextType;
    }
  }

  return {
    cycleIdx,
    u,
    tcp,
    jaw,
    stateLabel,
    activeType,
    workpieces,
    scanIntensity,
    scanPartType,
    binAFlash,
    binBFlash,
    stopperUp,
    recordTrail,
  };
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.fx-hmech {
  position: relative;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
  container-type: inline-size;
  contain: layout style;
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.fx-hmech-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 18px;
  min-height: 18px;
  max-height: 18px;
  line-height: 18px;
  font-size: 9px;
  letter-spacing: 0.05em;
  color: var(--ink-2, #5B5F66);
  flex-wrap: nowrap;
  white-space: nowrap;
  overflow: hidden;
  contain: layout style;
}

.fx-hmech-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fx-hmech-tools {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.fx-hmech-micro {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 16px;
  padding: 0;
  box-sizing: border-box;
  border: 1px solid var(--ink, #14161A);
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 8.5px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  flex: none;
  transition: background-color 110ms, color 110ms, border-color 110ms;
}

.fx-hmech-micro--feed {
  width: 48px;
}

.fx-hmech-micro--spd {
  width: 24px;
}

.fx-hmech-micro:hover,
.fx-hmech-micro:focus-visible,
.fx-hmech-micro.is-on {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  outline: none;
}

.fx-hmech-live {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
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

.fx-hmech-canvas-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9.4;
  min-height: 170px;
}

.fx-hmech-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  cursor: pointer;
}

.fx-hmech-readout {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 22px;
  min-height: 22px;
  max-height: 22px;
  padding-top: 4px;
  box-sizing: border-box;
  border-top: 1px dashed var(--rule, rgba(20,22,26,0.16));
  font-size: 9px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  contain: layout style;
  color: var(--ink-2, #5B5F66);
}

.fx-hmech-readout > span {
  flex: 0 0 auto;
  white-space: nowrap;
}

.fx-hmech-readout b {
  display: inline-block;
  text-align: right;
  color: var(--ink, #14161A);
  font-weight: 600;
}

.fx-hmech-readout b[data-s-j1],
.fx-hmech-readout b[data-s-j2],
.fx-hmech-readout b[data-s-j3] {
  min-width: 5ch;
}

.fx-hmech-readout b[data-s-tcp] {
  min-width: 16ch;
}

.fx-hmech-readout .ra-state {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 15px;
  flex: none;
  padding: 0;
  box-sizing: border-box;
  border: 1px solid var(--signal, #FF4F00);
  color: var(--signal-text, #A83200);
  font-weight: 700;
  font-size: 8.5px;
  line-height: 1;
  text-align: center;
}

.fx-hmech-readout .ra-state.is-hot {
  background: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

@container (max-width: 360px) {
  .fx-hmech-readout {
    font-size: 8.5px;
    gap: 5px;
  }
  .fx-hmech-j3 {
    display: none;
  }
  .fx-hmech-live-txt {
    display: none;
  }
}

@container (max-width: 270px) {
  .fx-hmech-j2 {
    display: none;
  }
}
`;
  document.head.appendChild(style);
}

/**
 * Mounts the playable 3D 4-DOF robotic arm conveyor sorting cell inside `el`.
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

  const topBar = document.createElement('div');
  topBar.className = 'fx-hmech-bar';
  topBar.innerHTML = `
    <span class="fx-hmech-title">KINEMATIC // 3D 4-DOF SORTING CELL</span>
    <span class="fx-hmech-tools">
      <button type="button" class="fx-hmech-micro fx-hmech-micro--feed" data-s-feed title="投放新工件到传送带">+ 投料</button>
      <button type="button" class="fx-hmech-micro fx-hmech-micro--spd" data-s-spd aria-pressed="false" title="切换 1× / 2× 分拣速度">1×</button>
      <span class="fx-hmech-live" aria-hidden="true"><i class="fx-hmech-dot"></i><span class="fx-hmech-live-txt">${reduceMotion ? 'STATIC 3D' : 'LIVE 3D'}</span></span>
    </span>
  `;
  const feedBtn = topBar.querySelector('[data-s-feed]') as HTMLButtonElement;
  const spdBtn = topBar.querySelector('[data-s-spd]') as HTMLButtonElement;

  const canvasWrap = document.createElement('div');
  canvasWrap.className = 'fx-hmech-canvas-wrap';
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-hmech-canvas';
  canvas.setAttribute('aria-label', '3D 四自由度机械臂流水线分拣示意，点击画布可投放新工件');
  canvasWrap.appendChild(canvas);

  const readout = document.createElement('div');
  readout.className = 'fx-hmech-readout';
  readout.setAttribute('aria-hidden', 'true');
  readout.innerHTML = `
    <span class="fx-hmech-j1">J1 <b data-s-j1>-042°</b></span>
    <span class="fx-hmech-j2">J2 <b data-s-j2>+056°</b></span>
    <span class="fx-hmech-j3">J3 <b data-s-j3>-078°</b></span>
    <span class="fx-hmech-tcp">TCP <b data-s-tcp>(+042,-028,+088)</b></span>
    <span class="ra-state is-hot" data-s-st>SORT-B</span>
  `;
  const j1El = readout.querySelector('[data-s-j1]') as HTMLElement;
  const j2El = readout.querySelector('[data-s-j2]') as HTMLElement;
  const j3El = readout.querySelector('[data-s-j3]') as HTMLElement;
  const tcpEl = readout.querySelector('[data-s-tcp]') as HTMLElement;
  const stEl = readout.querySelector('[data-s-st]') as HTMLElement;

  root.append(topBar, canvasWrap, readout);
  el.appendChild(root);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      setScrollPhase() {},
      destroy() {
        el.innerHTML = '';
      },
    };
  }

  let palette = readPalette(el);
  let destroyed = false;
  let isVisible = true;
  let rafId = 0;
  let lastNow = performance.now();

  let simTime = CYCLE_SEC * 1.54;
  let beltOffset = 0;
  let speedMult = 1;
  let scrollTiltTarget = 0;
  let scrollTiltCurrent = 0;
  let orbitAzTarget = 0;
  let orbitAzCurrent = 0;
  let orbitElTarget = 0;
  let orbitElCurrent = 0;

  // Interactive feeding state + live sorted counters (drawn inside canvas HUD -> 0px DOM reflow!)
  let sortedA = 2;
  let sortedB = 1;
  let lastCountedCycle = Math.floor(simTime / CYCLE_SEC);
  let nextFeedType: 'A' | 'B' = 'A';
  const fedParts: FedPart[] = [];

  let cssW = 420;
  let cssH = 246;
  const tcpTrail: Vec3[] = [];

  const syncSize = () => {
    const rect = canvasWrap.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width));
    const h = Math.max(150, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = w;
    cssH = h;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawnFedPart = () => {
    const type = nextFeedType;
    nextFeedType = type === 'A' ? 'B' : 'A';
    // Keep at most 3 user-fed parts spaced cleanly along the left belt
    if (fedParts.length >= 3) fedParts.shift();
    fedParts.push({ type, x: -152, dropAge: 0 });
    playFeed();
    if (reduceMotion) {
      if (type === 'A') sortedA++;
      else sortedB++;
      renderFrame(simTime, false);
    }
  };

  feedBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    spawnFedPart();
  });

  canvas.addEventListener('click', () => {
    spawnFedPart();
  });

  spdBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    speedMult = speedMult === 1 ? 2 : 1;
    spdBtn.textContent = `${speedMult}×`;
    spdBtn.classList.toggle('is-on', speedMult === 2);
    spdBtn.setAttribute('aria-pressed', String(speedMult === 2));
    playDetent();
  });

  const renderFrame = (tSec: number, recordTrail: boolean) => {
    if (cssW < 20 || cssH < 20) return;

    const pal = palette;
    const baseAz = -0.34 + orbitAzCurrent;
    const baseEl = 0.49 + orbitElCurrent + scrollTiltCurrent;
    const cam = makeCamera(baseAz, baseEl, 640, [2, -10, 44], cssW, cssH);

    ctx.clearRect(0, 0, cssW, cssH);

    // 1. 3D Floor Grid & X/Y/Z Datum Triad
    ctx.save();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = pal.rule;
    for (let x = -168; x <= 168; x += 28) {
      const a = project(cam, [x, -112, 0]);
      const b = project(cam, [x, 84, 0]);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (let y = -112; y <= 84; y += 28) {
      const a = project(cam, [-168, y, 0]);
      const b = project(cam, [168, y, 0]);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    const tri0 = project(cam, [-118, -96, 0]);
    const triX = project(cam, [-92, -96, 0]);
    const triY = project(cam, [-118, -72, 0]);
    const triZ = project(cam, [-118, -96, 22]);
    ctx.lineWidth = 1.25;
    const drawAxis = (end: [number, number, number], col: string, lbl: string) => {
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tri0[0], tri0[1]);
      ctx.lineTo(end[0], end[1]);
      ctx.stroke();
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.fillText(lbl, end[0] + 3, end[1] + 2);
    };
    drawAxis(triX, pal.signal, 'X');
    drawAxis(triY, pal.fea2, 'Y');
    drawAxis(triZ, pal.ink, 'Z');

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = rgbStr(pal.ink2Rgb, 0.36);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const p = project(cam, [ARM_X + Math.cos(a) * 116, ARM_Y + Math.sin(a) * 116, 0.3]);
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const cell = evaluateCell(tSec);
    // Increment sorted counter once per completed drop (u crosses 0.80)
    if (cell.u >= 0.8 && cell.cycleIdx >= lastCountedCycle) {
      if (cell.activeType === 'A') sortedA = (sortedA + 1) % 100;
      else sortedB = (sortedB + 1) % 100;
      lastCountedCycle = cell.cycleIdx + 1;
    }

    const ik = solveArmIK3D(cell.tcp);

    if (recordTrail) {
      if (cell.recordTrail) {
        const last = tcpTrail[tcpTrail.length - 1];
        if (!last || Math.hypot(ik.tcp[0] - last[0], ik.tcp[1] - last[1], ik.tcp[2] - last[2]) > 3) {
          tcpTrail.push([...ik.tcp]);
          if (tcpTrail.length > 28) tcpTrail.shift();
        }
      } else if (tcpTrail.length > 0) {
        tcpTrail.shift();
      }
    }

    // Check scanner glow for user-fed parts too
    let scanIntensity = cell.scanIntensity;
    let scanPartType = cell.scanPartType;
    const allWorkpieces: WorkpieceRender[] = [...cell.workpieces];
    for (const fp of fedParts) {
      const dropP = Math.min(1, fp.dropAge / 0.24);
      const z = lerp(PICK_Z + 44, PICK_Z, dropP * dropP);
      allWorkpieces.push({ type: fp.type, pos: [fp.x, BELT_Y, z], yaw: 0, highlight: fp.dropAge < 0.6 });
      const dScan = Math.abs(fp.x - SCAN_X);
      if (dScan < 24) {
        scanIntensity = Math.max(scanIntensity, 1 - dScan / 24);
        scanPartType = fp.type;
      }
    }

    // 2. Soft Projected Floor Shadows
    ctx.save();
    ctx.fillStyle = pal.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(20,22,26,0.085)';
    const drawShadowQuad = (pts: Vec3[]) => {
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const s = project(cam, [p[0] + 6, p[1] + 6, 0.2]);
        if (idx === 0) ctx.moveTo(s[0], s[1]);
        else ctx.lineTo(s[0], s[1]);
      });
      ctx.closePath();
      ctx.fill();
    };
    drawShadowQuad([
      [BELT_X0, BELT_Y - BELT_HALF_W, 0],
      [BELT_X1, BELT_Y - BELT_HALF_W, 0],
      [BELT_X1, BELT_Y + BELT_HALF_W, 0],
      [BELT_X0, BELT_Y + BELT_HALF_W, 0],
    ]);
    for (const bin of [BIN_A, BIN_B]) {
      drawShadowQuad([
        [bin[0] - 28, bin[1] - 24, 0],
        [bin[0] + 28, bin[1] - 24, 0],
        [bin[0] + 28, bin[1] + 24, 0],
        [bin[0] - 28, bin[1] + 24, 0],
      ]);
    }
    ctx.strokeStyle = pal.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(20,22,26,0.11)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const sh0 = project(cam, [ARM_X + 6, ARM_Y + 6, 0.3]);
    const sh1 = project(cam, [ik.elbow[0] + 8, ik.elbow[1] + 8, 0.3]);
    const sh2 = project(cam, [ik.wrist[0] + 8, ik.wrist[1] + 8, 0.3]);
    ctx.beginPath();
    ctx.moveTo(sh0[0], sh0[1]);
    ctx.lineTo(sh1[0], sh1[1]);
    ctx.lineTo(sh2[0], sh2[1]);
    ctx.stroke();
    ctx.restore();

    // 3. Build 3D CAD Geometry Faces
    const faces: Face3D[] = [];
    const bodyBase = pal.isDark ? mixRgb(pal.paperRgb, [66, 108, 150], 0.52) : mixRgb(pal.paperRgb, [224, 218, 206], 0.55);
    const bodyDark = pal.isDark ? mixRgb(pal.paperRgb, [28, 48, 72], 0.65) : mixRgb(pal.paperRgb, [175, 168, 154], 0.62);
    const bodyLight = pal.isDark ? mixRgb(pal.paperRgb, [112, 158, 202], 0.55) : ([253, 251, 247] as RGB);

    const steelBase = pal.isDark ? mixRgb(pal.paperRgb, [92, 128, 164], 0.58) : mixRgb(pal.paperRgb, [160, 158, 152], 0.55);
    const steelDark = pal.isDark ? mixRgb(pal.paperRgb, [42, 62, 86], 0.7) : mixRgb(pal.paperRgb, [110, 112, 118], 0.65);
    const steelLight = pal.isDark ? mixRgb(pal.paperRgb, [145, 178, 210], 0.62) : mixRgb(pal.paperRgb, [214, 212, 206], 0.72);

    const beltBase = pal.isDark ? mixRgb(pal.paperRgb, [26, 40, 58], 0.75) : mixRgb(pal.paperRgb, [78, 82, 90], 0.38);
    const beltDark = pal.isDark ? ([10, 17, 26] as RGB) : mixRgb(pal.paperRgb, [56, 60, 68], 0.55);
    const beltLight = pal.isDark ? mixRgb(pal.paperRgb, [54, 78, 106], 0.6) : mixRgb(pal.paperRgb, [120, 124, 130], 0.35);

    const sigBase = pal.signalRgb;
    const sigDark = mixRgb(pal.signalRgb, [85, 22, 0], 0.48);
    const sigLight = mixRgb(pal.signalRgb, [255, 214, 185], 0.45);
    const strokeInk = pal.ink;

    const pushBin = (pos: Vec3, type: 'A' | 'B', flash: number) => {
      const [bx, by] = pos;
      const bw = 54;
      const bd = 44;
      const bh = 22;
      const wt = 3.5;
      const bBase = flash > 0.05 ? mixRgb(bodyBase, sigBase, flash * 0.45) : bodyBase;
      const bStroke = flash > 0.15 ? pal.signal : strokeInk;
      pushBox(faces, bx, by, 2.5, bw, bd, 5, 0, steelBase, steelDark, steelLight, bStroke, pal.isDark, 0.9);
      pushBox(faces, bx, by + bd * 0.5 - wt * 0.5, bh * 0.5, bw, wt, bh, 0, bBase, bodyDark, bodyLight, bStroke, pal.isDark, 0.95);
      pushBox(faces, bx, by - bd * 0.5 + wt * 0.5, bh * 0.5, bw, wt, bh, 0, bBase, bodyDark, bodyLight, bStroke, pal.isDark, 0.95);
      pushBox(faces, bx - bw * 0.5 + wt * 0.5, by, bh * 0.5, wt, bd - wt * 2, bh, 0, bBase, bodyDark, bodyLight, bStroke, pal.isDark, 0.95);
      pushBox(faces, bx + bw * 0.5 - wt * 0.5, by, bh * 0.5, wt, bd - wt * 2, bh, 0, bBase, bodyDark, bodyLight, bStroke, pal.isDark, 0.95);
      const tagCol = type === 'B' ? sigBase : steelBase;
      const tagDark = type === 'B' ? sigDark : steelDark;
      const tagLight = type === 'B' ? sigLight : steelLight;
      pushBox(faces, bx, by - bd * 0.5 - 0.8, 11, 22, 1.5, 6, 0, tagCol, tagDark, tagLight, bStroke, pal.isDark, 0.8, -0.5);
      if (type === 'A') {
        pushBox(faces, bx - 12, by + 6, 11.5, 13, 13, 12, 0.18, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.85, -1);
      } else {
        pushCylinder(faces, bx + 12, by + 6, 12, 6.8, 13, [0, 0, 1], 10, sigBase, sigDark, sigLight, strokeInk, pal.isDark, 0.85, -1);
      }
    };
    pushBin(BIN_A, 'A', cell.binAFlash);
    pushBin(BIN_B, 'B', cell.binBFlash);

    const beltLen = BELT_X1 - BELT_X0;
    const beltCx = (BELT_X0 + BELT_X1) * 0.5;
    for (const lx of [BELT_X0 + 24, BELT_X1 - 24]) {
      for (const ly of [BELT_Y - BELT_HALF_W + 4, BELT_Y + BELT_HALF_W - 4]) {
        pushBox(faces, lx, ly, 8.5, 7, 6, 17, 0, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.85);
      }
    }
    pushBox(faces, beltCx, BELT_Y, BELT_Z - 4.5, beltLen, BELT_HALF_W * 2, 9, 0, beltBase, beltDark, beltLight, strokeInk, pal.isDark, 1.0);
    pushBox(faces, beltCx, BELT_Y + BELT_HALF_W + 1.6, BELT_Z + 0.5, beltLen - 8, 3, 5, 0, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 0.85);
    pushBox(faces, beltCx, BELT_Y - BELT_HALF_W - 1.6, BELT_Z + 0.5, beltLen - 8, 3, 5, 0, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 0.85);
    pushCylinder(faces, BELT_X0 - 2, BELT_Y, BELT_Z - 4.5, 5.2, BELT_HALF_W * 2 + 2, [0, 1, 0], 10, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.85);
    pushCylinder(faces, BELT_X1 + 2, BELT_Y, BELT_Z - 4.5, 5.2, BELT_HALF_W * 2 + 2, [0, 1, 0], 10, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.85);

    if (cell.stopperUp > 0.02) {
      pushBox(faces, PICK_X + 12, BELT_Y, BELT_Z + cell.stopperUp * 4.5, 2.5, 16, 9 * cell.stopperUp, 0, sigBase, sigDark, sigLight, strokeInk, pal.isDark, 0.85, -1);
    }

    pushBox(faces, SCAN_X, BELT_Y + BELT_HALF_W + 4, 52, 7, 6, 58, 0, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.9);
    pushBox(faces, SCAN_X, BELT_Y - BELT_HALF_W - 4, 52, 7, 6, 58, 0, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.9);
    pushBox(faces, SCAN_X, BELT_Y, 80, 12, BELT_HALF_W * 2 + 16, 9, 0, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 1.0);
    const lensCol = scanIntensity > 0.05 ? (scanPartType === 'B' ? sigBase : pal.fea2Rgb) : steelDark;
    pushBox(faces, SCAN_X, BELT_Y, 74.5, 5, BELT_HALF_W * 1.4, 2.2, 0, lensCol, sigDark, sigLight, strokeInk, pal.isDark, 0.75);

    for (const wp of allWorkpieces) {
      const wpStroke = wp.highlight ? pal.signal : strokeInk;
      if (wp.type === 'A') {
        pushBox(faces, wp.pos[0], wp.pos[1], wp.pos[2], 15, 15, 14, wp.yaw, steelBase, steelDark, steelLight, wpStroke, pal.isDark, 1.15, -2.5);
        pushBox(faces, wp.pos[0], wp.pos[1], wp.pos[2] + 7.4, 8, 8, 1.2, wp.yaw, bodyLight, bodyBase, bodyLight, wpStroke, pal.isDark, 0.7, -3);
      } else {
        pushCylinder(faces, wp.pos[0], wp.pos[1], wp.pos[2], 8.2, 15, [0, 0, 1], 10, sigBase, sigDark, sigLight, wpStroke, pal.isDark, 1.1, -2.5);
      }
    }

    pushCylinder(faces, ARM_X, ARM_Y, 5, 32, 10, [0, 0, 1], 8, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 1.05);
    pushCylinder(faces, ARM_X, ARM_Y, 17, 23, 14, [0, 0, 1], 8, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 1.0);
    pushCylinder(faces, ARM_X, ARM_Y, 27, 20, 6, [0, 0, 1], 10, sigBase, sigDark, sigLight, strokeInk, pal.isDark, 0.9);
    pushBox(faces, ARM_X, ARM_Y, 40, 24, 22, 22, ik.j1Yaw, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 1.05);

    const sideAxis: Vec3 = [-Math.sin(ik.j1Yaw), Math.cos(ik.j1Yaw), 0];
    pushCylinder(faces, ik.shoulder[0], ik.shoulder[1], ik.shoulder[2], 12.5, 28, sideAxis, 10, sigBase, sigDark, sigLight, strokeInk, pal.isDark, 0.95, -1);
    pushArmBeam(faces, ik.shoulder, ik.elbow, ik.j1Yaw, 15, 17, 12, 13, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, -1.5);
    pushCylinder(faces, ik.elbow[0], ik.elbow[1], ik.elbow[2], 9.8, 22, sideAxis, 10, sigBase, sigDark, sigLight, strokeInk, pal.isDark, 0.95, -2);
    pushArmBeam(faces, ik.elbow, ik.wrist, ik.j1Yaw, 11, 12, 8.5, 9, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, -2.5);
    pushCylinder(faces, ik.wrist[0], ik.wrist[1], ik.wrist[2], 6.5, 14, sideAxis, 8, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.95, -3);
    pushBox(faces, ik.wrist[0], ik.wrist[1], ik.wrist[2] - 8, 10, 10, 10, ik.j1Yaw, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.95, -3);
    pushBox(faces, ik.wrist[0], ik.wrist[1], ik.wrist[2] - 14.5, 26, 8, 4, ik.j1Yaw, bodyBase, bodyDark, bodyLight, strokeInk, pal.isDark, 0.95, -3);

    const jawSpread = 9.2 + cell.jaw * 4.6;
    const cYaw = Math.cos(ik.j1Yaw);
    const sYaw = Math.sin(ik.j1Yaw);
    for (const dir of [-1, 1]) {
      const jx = ik.wrist[0] + dir * jawSpread * cYaw;
      const jy = ik.wrist[1] + dir * jawSpread * sYaw;
      pushBox(faces, jx, jy, ik.wrist[2] - 23, 3.2, 6, 13, ik.j1Yaw, steelBase, steelDark, steelLight, strokeInk, pal.isDark, 0.95, -3.5);
    }

    // 4. Painter's Depth Sort + Render
    interface SortedFace {
      screenPts: [number, number][];
      depth: number;
      face: Face3D;
    }
    const drawList: SortedFace[] = [];
    for (const face of faces) {
      const p0 = face.pts[0];
      const p1 = face.pts[1];
      const p2 = face.pts[2];
      if (!face.noCull) {
        const n = cross(sub(p1, p0), sub(p2, p0));
        const toCam = sub(cam.eye, p0);
        if (dot(n, toCam) <= 0) continue;
      }
      let depthSum = 0;
      const screenPts: [number, number][] = [];
      for (const p of face.pts) {
        const [sx, sy, d] = project(cam, p);
        screenPts.push([sx, sy]);
        depthSum += d;
      }
      drawList.push({ screenPts, depth: depthSum / face.pts.length + (face.depthBias ?? 0), face });
    }
    drawList.sort((a, b) => b.depth - a.depth);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const item of drawList) {
      const { screenPts, face } = item;
      ctx.beginPath();
      ctx.moveTo(screenPts[0][0], screenPts[0][1]);
      for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i][0], screenPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = face.fill;
      ctx.fill();
      if (face.stroke) {
        ctx.strokeStyle = face.stroke;
        ctx.lineWidth = face.lineWidth ?? 1;
        ctx.stroke();
      }
    }

    // 5. Moving Belt Slats + Pick Target + Fed-Part Drop Ripple
    ctx.save();
    ctx.strokeStyle = pal.isDark ? 'rgba(216,226,236,0.22)' : 'rgba(20,22,26,0.22)';
    ctx.lineWidth = 1;
    const slatStep = 22;
    const slatPhase = ((beltOffset % slatStep) + slatStep) % slatStep;
    for (let sx = BELT_X0 + slatPhase; sx < BELT_X1 - 4; sx += slatStep) {
      const a = project(cam, [sx, BELT_Y - BELT_HALF_W + 2, BELT_Z + 0.2]);
      const b = project(cam, [sx, BELT_Y + BELT_HALF_W - 2, BELT_Z + 0.2]);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    ctx.strokeStyle = pal.signal;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    const pz = [
      project(cam, [PICK_X - 13, BELT_Y - 12, BELT_Z + 0.3]),
      project(cam, [PICK_X + 13, BELT_Y - 12, BELT_Z + 0.3]),
      project(cam, [PICK_X + 13, BELT_Y + 12, BELT_Z + 0.3]),
      project(cam, [PICK_X - 13, BELT_Y + 12, BELT_Z + 0.3]),
    ];
    ctx.beginPath();
    ctx.moveTo(pz[0][0], pz[0][1]);
    ctx.lineTo(pz[1][0], pz[1][1]);
    ctx.lineTo(pz[2][0], pz[2][1]);
    ctx.lineTo(pz[3][0], pz[3][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Drop landing pulse rings for freshly user-fed parts
    for (const fp of fedParts) {
      if (fp.dropAge >= 0.2 && fp.dropAge < 0.72) {
        const rp = (fp.dropAge - 0.2) / 0.52;
        const c2 = project(cam, [fp.x, BELT_Y, BELT_Z + 0.5]);
        ctx.strokeStyle = rgbStr(pal.signalRgb, (1 - rp) * 0.9);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(c2[0], c2[1], 7 + rp * 18, 4 + rp * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 6. Optical Laser Scan Curtain
    if (scanIntensity > 0.04) {
      const scanRgb = scanPartType === 'B' ? pal.signalRgb : pal.fea2Rgb;
      const topL = project(cam, [SCAN_X, BELT_Y - 13, 73]);
      const topR = project(cam, [SCAN_X, BELT_Y + 13, 73]);
      const botR = project(cam, [SCAN_X, BELT_Y + 16, BELT_Z + 1]);
      const botL = project(cam, [SCAN_X, BELT_Y - 16, BELT_Z + 1]);
      ctx.save();
      ctx.fillStyle = rgbStr(scanRgb, 0.22 * scanIntensity);
      ctx.beginPath();
      ctx.moveTo(topL[0], topL[1]);
      ctx.lineTo(topR[0], topR[1]);
      ctx.lineTo(botR[0], botR[1]);
      ctx.lineTo(botL[0], botL[1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgbStr(scanRgb, 0.85 * scanIntensity);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(botL[0], botL[1]);
      ctx.lineTo(botR[0], botR[1]);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Glowing 3D TCP Trail
    if (tcpTrail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < tcpTrail.length; i++) {
        const alpha = (i / tcpTrail.length) * 0.85;
        const a = project(cam, tcpTrail[i - 1]);
        const b = project(cam, tcpTrail[i]);
        ctx.strokeStyle = rgbStr(pal.signalRgb, alpha);
        ctx.lineWidth = 1.2 + (i / tcpTrail.length) * 1.3;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. 3D CAD Labels + On-Canvas Sorted Counter HUD (0px DOM reflow!)
    ctx.save();
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const labelAt = (p: Vec3, txt: string, col: string) => {
      const s = project(cam, p);
      ctx.fillStyle = col;
      ctx.fillText(txt, s[0], s[1]);
    };
    labelAt([SCAN_X, BELT_Y, 97], 'SCAN', scanIntensity > 0.1 ? pal.signalText : pal.ink2);
    labelAt([BIN_A[0] - 4, BIN_A[1] + 28, 28], 'BIN-A', cell.binAFlash > 0.15 ? pal.signalText : pal.ink2);
    labelAt([BIN_B[0] + 4, BIN_B[1] + 28, 28], 'BIN-B', cell.binBFlash > 0.15 ? pal.signalText : pal.ink2);
    labelAt([PICK_X, BELT_Y - 34, 8], 'PICK', cell.stateLabel === 'PICK' ? pal.signalText : pal.ink2);

    // Top-left on-canvas HUD pill: live sorted counter (A:00 B:00)
    const hudTxt = `A:${String(sortedA).padStart(2, '0')}  B:${String(sortedB).padStart(2, '0')}`;
    ctx.textAlign = 'left';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = pal.ink2;
    ctx.fillText(hudTxt, 4, 12);
    ctx.restore();

    // 9. Update Bottom Telemetry Strip
    const d1 = Math.round((ik.j1Yaw * 180) / Math.PI);
    const d2 = Math.round((ik.j2Pitch * 180) / Math.PI);
    const d3 = Math.round((ik.j3Elbow * 180) / Math.PI);
    const fmtAng = (n: number) => `${n >= 0 ? '+' : '-'}${String(Math.abs(n)).padStart(3, '0')}°`;
    const fmtCoord = (n: number) => `${n >= 0 ? '+' : '-'}${String(Math.abs(Math.round(n))).padStart(3, '0')}`;

    j1El.textContent = fmtAng(d1);
    j2El.textContent = fmtAng(d2);
    j3El.textContent = fmtAng(d3);
    tcpEl.textContent = `(${fmtCoord(ik.tcp[0])},${fmtCoord(ik.tcp[1])},${fmtCoord(ik.tcp[2])})`;
    stEl.textContent = cell.stateLabel;
    stEl.classList.toggle('is-hot', cell.stateLabel !== 'CONVEY');
  };

  syncSize();

  for (let i = 16; i >= 0; i--) {
    const sample = evaluateCell(simTime - i * 0.055);
    if (sample.recordTrail) {
      const ik = solveArmIK3D(sample.tcp);
      tcpTrail.push([...ik.tcp]);
    }
  }
  renderFrame(simTime, false);

  const resizeObserver = new ResizeObserver(() => {
    syncSize();
    renderFrame(simTime, false);
  });
  resizeObserver.observe(canvasWrap);

  const themeObserver = new MutationObserver(() => {
    palette = readPalette(el);
    renderFrame(simTime, false);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'style'],
  });
  const onThemeEvent = () => {
    palette = readPalette(el);
    renderFrame(simTime, false);
  };
  window.addEventListener('tmc:themechange', onThemeEvent);

  if (reduceMotion) {
    return {
      setScrollPhase() {},
      destroy() {
        resizeObserver.disconnect();
        themeObserver.disconnect();
        window.removeEventListener('tmc:themechange', onThemeEvent);
        el.innerHTML = '';
      },
    };
  }

  const onPointerMove = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch') return;
    const rect = canvasWrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (ev.clientX - rect.left) / rect.width - 0.5;
    const ny = (ev.clientY - rect.top) / rect.height - 0.5;
    orbitAzTarget = Math.max(-0.5, Math.min(0.5, nx)) * ((18 * Math.PI) / 180);
    orbitElTarget = Math.max(-0.5, Math.min(0.5, -ny)) * ((10 * Math.PI) / 180);
  };
  const onPointerLeave = () => {
    orbitAzTarget = 0;
    orbitElTarget = 0;
  };
  el.addEventListener('pointermove', onPointerMove, { passive: true });
  el.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const tick = (now: number) => {
    rafId = 0;
    if (destroyed || !isVisible || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const scaledDt = dt * speedMult;
    simTime += scaledDt;
    beltOffset += scaledDt * 78;

    // Advance user-fed workpieces along conveyor; increment sorted bin counter when cleared
    for (let i = fedParts.length - 1; i >= 0; i--) {
      const fp = fedParts[i];
      fp.dropAge += dt;
      if (fp.dropAge > 0.2) {
        fp.x += scaledDt * 78;
      }
      if (fp.x > BELT_X1 - 6) {
        if (fp.type === 'A') sortedA = (sortedA + 1) % 100;
        else sortedB = (sortedB + 1) % 100;
        fedParts.splice(i, 1);
      }
    }

    const damp = 1 - Math.exp(-7 * dt);
    orbitAzCurrent += (orbitAzTarget - orbitAzCurrent) * damp;
    orbitElCurrent += (orbitElTarget - orbitElCurrent) * damp;
    scrollTiltCurrent += (scrollTiltTarget - scrollTiltCurrent) * damp;

    renderFrame(simTime, true);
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
      scrollTiltTarget = Math.max(-0.12, Math.min(0.14, p * 0.14));
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      visObserver.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('tmc:themechange', onThemeEvent);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.innerHTML = '';
    },
  };
}
