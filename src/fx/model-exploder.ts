/**
 * Signature Motion Piece #2: Three.js 3-Mode CAD Inspection Workbench + Meshed Gear Drive
 *
 * Renders `gear-module.glb` with 3 instant CAD inspection render modes:
 * - `CAD 线稿`: Matte architectural drafting fills + crisp EdgesGeometry outlines
 * - `X光透视`: Translucent blueprint glass + bright cyan/ink edges exposing internal gear teeth & bearings
 * - `FEA 着色`: Procedural Von-Mises-style rainbow vertex coloring (clearly labeled `FEA 视觉着色`)
 *
 * Additional v8 Workbench features:
 * - True synchronized 2:1 meshed gear drive (`联动运转`): rotates pinion around its exact shaft axis
 *   (44, y, 0) at -2× while driving large gear & output shaft at +1×
 * - Staggered mechanical disassembly order (`bolts → cover → pinion/gear → bearing/housing → shaft`)
 * - Scroll-choreographed 3/4 inspection camera arc + smooth BOM-click camera focus (yields cleanly to drag)
 * - 3D axial assembly guide lines (main shaft axis, pinion axis + radial bridge, 6 bolt drop trails)
 * - BOM hover X-ray spotlight + `自动巡航` auto-orbit + optional tactile `playDetent()` sound
 * - Strictly dynamic import of Three.js / GLTFLoader / OrbitControls (0 bytes in initial bundle)
 * - `NOTE` disclaimer remains removed; pauses rendering when offscreen/hidden/settled.
 */

import type * as THREE from 'three';
import { servoEase } from './involute';
import { playDetent, playSlash } from './mech-audio';
import { playViewportScanSlash } from './persona-transitions';

export type GearPartKey =
  | 'base'
  | 'housing'
  | 'bearing'
  | 'shaft'
  | 'gear'
  | 'pinion'
  | 'cover'
  | 'bolts';

export type RenderMode = 'cad' | 'xray' | 'fea';

export interface GearPartMeta {
  key: GearPartKey;
  name: string;
  index?: number;
}

export interface ModelExploderOptions {
  /** URL to gear-module.glb (default: './models/gear-module.glb') */
  modelUrl?: string;
  /** Drawing title (default: '齿轮传动关节模块') */
  title?: string;
  /** Eyebrow label (default: 'DWG // ASM-DEMO-01 · 3D CAD WORKBENCH') */
  eyebrow?: string;
  /** Deprecated / no-op (kept optional for backward-compatible caller typing) */
  disclaimer?: string;
  /** Part list override (defaults to the 8 parts from v6) */
  parts?: readonly GearPartMeta[];
  /** Eagerly load Three.js immediately instead of waiting for near-viewport */
  eager?: boolean;
  /** Initial explode ratio [0..1] (manual override until scrolled) */
  initialExplode?: number;
  /** Single-viewport compact mode (disables tall sticky scroll runway) */
  compact?: boolean;
  /** Optional initial render mode ('cad' | 'xray' | 'fea') */
  initialRenderMode?: RenderMode;
}

export interface ModelExploderHandle {
  destroy(): void;
  setExplode(value: number): void;
  setRenderMode(mode: RenderMode): void;
  refreshTheme(): void;
}

export const DEFAULT_DISCLAIMER =
  '示意模型：自制的参数化机械装配，仅用于演示交互，不是项目实物';

export const DEFAULT_PARTS: readonly GearPartMeta[] = [
  { key: 'base', name: '底板', index: 1 },
  { key: 'housing', name: '壳体', index: 2 },
  { key: 'bearing', name: '轴承', index: 3 },
  { key: 'shaft', name: '输出轴', index: 4 },
  { key: 'gear', name: '大齿轮', index: 5 },
  { key: 'pinion', name: '小齿轮及轴', index: 6 },
  { key: 'cover', name: '透明盖板', index: 7 },
  { key: 'bolts', name: '紧固件', index: 8 },
];

interface ExplodeSpec {
  offset: [number, number, number];
  window: [number, number];
  anchor: [number, number, number];
  side: 'left' | 'right';
  shade: number;
  /** Tailored camera focus angles [azimuthRad, elevRad, dist, targetYOffset] */
  focusCam: [number, number, number, number];
}

const EXPLODE_SPECS: Record<GearPartKey, ExplodeSpec> = {
  base: { offset: [0, 0, 0], window: [0.0, 1.0], anchor: [-58, 4, 22], side: 'left', shade: 0, focusCam: [0.55, 0.34, 340, 6] },
  housing: { offset: [0, 18, 0], window: [0.46, 0.86], anchor: [-46, 17, 16], side: 'left', shade: 1, focusCam: [0.72, 0.4, 320, 20] },
  bearing: { offset: [0, 36, 0], window: [0.38, 0.8], anchor: [-35, 16, -10], side: 'left', shade: 2, focusCam: [0.85, 0.62, 290, 22] },
  shaft: { offset: [0, -34, 0], window: [0.54, 0.96], anchor: [-10, -10, 6], side: 'left', shade: 3, focusCam: [0.48, 0.2, 320, 10] },
  gear: { offset: [0, 58, 0], window: [0.28, 0.7], anchor: [-30, 35, -8], side: 'left', shade: 2, focusCam: [0.68, 0.56, 285, 36] },
  pinion: { offset: [24, 58, 0], window: [0.24, 0.66], anchor: [60, 36, 0], side: 'right', shade: 3, focusCam: [1.08, 0.48, 280, 38] },
  cover: { offset: [0, 94, 0], window: [0.12, 0.48], anchor: [54, 50, -8], side: 'right', shade: 1, focusCam: [0.76, 0.58, 355, 52] },
  bolts: { offset: [0, 118, 0], window: [0.0, 0.34], anchor: [48, 52, 16], side: 'right', shade: 0, focusCam: [0.82, 0.64, 370, 56] },
};

const BOLT_CENTERS: ReadonlyArray<[number, number]> = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3;
  return [44 * Math.cos(a), 44 * Math.sin(a)];
});

// Exact shaft axis of pinion in gear-module.glb (gear is at (0,y,0), pinion at (44,y,0), 2:1 ratio)
const PINION_AXIS_X = 44;

const STYLE_ID = 'fx-model-exploder-styles';
const SVG_NS = 'http://www.w3.org/2000/svg';

function partSubProgress(globalK: number, [start, end]: [number, number]): number {
  if (end <= start) return globalK;
  const raw = Math.max(0, Math.min(1, (globalK - start) / (end - start)));
  return servoEase(raw);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type RGB = [number, number, number];

interface ThemePalette {
  paper: string;
  ink: string;
  ink2: string;
  rule: string;
  signal: string;
  fea2: string;
  isDark: boolean;
}

function parseColorToRgb(raw: string, fallback: RGB): RGB {
  const s = raw.trim();
  if (!s) return fallback;
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
    }
    if (hex.length === 6 || hex.length === 8) {
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return fallback;
}

function rgbToHex(rgb: RGB): string {
  const toH = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toH(rgb[0])}${toH(rgb[1])}${toH(rgb[2])}`;
}

function readThemePalette(el: HTMLElement): ThemePalette {
  const cs = getComputedStyle(el);
  const rootCs = getComputedStyle(document.documentElement);
  const get = (prop: string, fb: string) =>
    cs.getPropertyValue(prop).trim() || rootCs.getPropertyValue(prop).trim() || fb;

  const paperRgb = parseColorToRgb(get('--paper', '#EEEBE4'), [238, 235, 228]);
  const inkRgb = parseColorToRgb(get('--ink', '#14161A'), [20, 22, 26]);
  const ink2Rgb = parseColorToRgb(get('--ink-2', '#5B5F66'), [91, 95, 102]);
  const ruleRgb = parseColorToRgb(get('--rule', '#14161A1F'), inkRgb);
  const signalRgb = parseColorToRgb(get('--signal', '#FF4F00'), [255, 79, 0]);
  const fea2Rgb = parseColorToRgb(get('--fea-2', '#22B5BF'), [34, 181, 191]);
  const luma = (0.2126 * paperRgb[0] + 0.7152 * paperRgb[1] + 0.0722 * paperRgb[2]) / 255;

  return {
    paper: rgbToHex(paperRgb),
    ink: rgbToHex(inkRgb),
    ink2: rgbToHex(ink2Rgb),
    rule: rgbToHex(ruleRgb),
    signal: rgbToHex(signalRgb),
    fea2: rgbToHex(fea2Rgb),
    isDark: luma < 0.35,
  };
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// 5-stop FEA rainbow colormap (blue -> cyan -> green -> yellow -> red)
const FEA_STOPS: ReadonlyArray<RGB> = [
  [43, 89, 195],
  [34, 181, 191],
  [108, 194, 74],
  [242, 194, 48],
  [229, 67, 42],
];

function sampleFeaColor(tRaw: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, tRaw)) * (FEA_STOPS.length - 1);
  const idx = Math.min(FEA_STOPS.length - 2, Math.floor(t));
  const frac = t - idx;
  const rgb = mixRgb(FEA_STOPS[idx], FEA_STOPS[idx + 1], frac);
  return [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255];
}

/**
 * Generates procedural Von-Mises-style visual vertex colors on a mesh's BufferGeometry.
 * Highlights tooth mesh roots, shaft load transfer zones, and bolt clamp heads.
 */
function ensureFeaVertexColors(THREE: typeof import('three'), geo: THREE.BufferGeometry, key: GearPartKey): void {
  if (geo.getAttribute('color')) return;
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let stress = 0.25;

    if (key === 'gear') {
      const r = Math.hypot(x, z);
      // Highest stress near pitch/tooth root & mesh contact zone (+X side)
      const meshFocus = Math.max(0, x / 32) * 0.35;
      stress = 0.22 + Math.min(0.65, Math.max(0, (r - 12) / 22) * 0.58) + meshFocus;
    } else if (key === 'pinion') {
      const r = Math.hypot(x - PINION_AXIS_X, z);
      const meshFocus = Math.max(0, (PINION_AXIS_X - x) / 18) * 0.38;
      stress = 0.34 + Math.min(0.58, (r / 16) * 0.45) + meshFocus;
    } else if (key === 'shaft') {
      // Torque concentration near mid-shaft gear seat & keyway
      const midDist = Math.abs(y - 34) / 48;
      stress = 0.82 - Math.min(0.65, midDist * 0.72);
    } else if (key === 'bearing') {
      const r = Math.hypot(x, z);
      // Contact stress band along rolling elements (r ≈ 24)
      stress = 0.78 - Math.min(0.55, Math.abs(r - 24) / 18);
    } else if (key === 'housing') {
      const r = Math.hypot(x, z);
      stress = 0.58 - Math.min(0.46, Math.max(0, (r - 22) / 28) * 0.5);
    } else if (key === 'bolts') {
      // Clamp preload under bolt heads
      stress = 0.28 + Math.max(0, (y - 28) / 30) * 0.58;
    } else if (key === 'base') {
      const r = Math.hypot(x, z);
      stress = 0.42 - Math.min(0.36, (r / 76) * 0.4);
    } else {
      stress = 0.16;
    }

    const [cr, cg, cb] = sampleFeaColor(stress);
    colors[i * 3] = cr;
    colors[i * 3 + 1] = cg;
    colors[i * 3 + 2] = cb;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.fx-exp {
  position: relative;
  width: 100%;
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}

.fx-exp:not(.fx-exp--compact) {
  min-height: 220vh;
}

.fx-exp-sticky {
  position: sticky;
  top: 0;
  min-height: min(100svh, 860px);
  display: flex;
  flex-direction: column;
  padding: clamp(14px, 2vw, 28px);
  box-sizing: border-box;
}

.fx-exp--compact .fx-exp-sticky {
  position: relative;
  min-height: 0;
}

.fx-exp-sheet {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  border: 1.5px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  min-height: min(82svh, 760px);
  overflow: hidden;
}

.fx-exp-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--ink, #14161A);
}

.fx-exp-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 14px;
}

.fx-exp-eyebrow {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--signal-text, #A83200);
  font-weight: 600;
  text-transform: uppercase;
}

.fx-exp-title {
  margin: 0;
  font-family: 'Smiley Sans', 'Archivo', "PingFang SC", "Noto Sans SC", sans-serif;
  font-size: clamp(20px, 2.4vw, 30px);
  line-height: 1.15;
  letter-spacing: 0.02em;
  color: var(--ink, #14161A);
}

.fx-exp-meter {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11.5px;
  color: var(--ink-2, #5B5F66);
}

.fx-exp-pct {
  color: var(--ink, #14161A);
  font-weight: 600;
  min-width: 96px;
  text-align: right;
}

.fx-exp-fea-bar {
  width: 110px;
  height: 5px;
  background: var(--rule, rgba(20,22,26,0.12));
  position: relative;
  overflow: hidden;
}

.fx-exp-fea-bar > i {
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

.fx-exp-body {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 316px;
  min-height: 460px;
}

.fx-exp-stage {
  position: relative;
  min-height: 440px;
  background-color: var(--paper, #EEEBE4);
  background-image:
    linear-gradient(to right, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--rule, rgba(20,22,26,0.12)) 1px, transparent 1px);
  background-size: 28px 28px;
  overflow: hidden;
  border-right: 1px solid var(--ink, #14161A);
}

.fx-exp-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}

.fx-exp-canvas:active {
  cursor: grabbing;
}

.fx-exp-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}

.fx-exp-fea-legend {
  position: absolute;
  top: 12px;
  left: 14px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 9px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  font-size: 10px;
  color: var(--ink, #14161A);
}

.fx-exp-fea-legend[hidden] {
  display: none;
}

.fx-exp-fea-ramp {
  width: 64px;
  height: 6px;
  background: linear-gradient(
    90deg,
    var(--fea-1, #2B59C3),
    var(--fea-2, #22B5BF),
    var(--fea-3, #6CC24A),
    var(--fea-4, #F2C230),
    var(--fea-5, #E5432A)
  );
}

.fx-exp-callout {
  pointer-events: all;
  cursor: pointer;
}

.fx-exp-callout-line {
  fill: none;
  stroke: var(--ink-2, #5B5F66);
  stroke-width: 1;
  transition: stroke 120ms cubic-bezier(.2,.7,0,1), opacity 120ms;
}

.fx-exp-callout-dot {
  fill: var(--ink, #14161A);
  transition: fill 120ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-callout-badge {
  fill: var(--paper, #EEEBE4);
  stroke: var(--ink, #14161A);
  stroke-width: 1.2;
  transition: fill 120ms cubic-bezier(.2,.7,0,1), stroke 120ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-callout-num {
  fill: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 9.5px;
  font-weight: 600;
  text-anchor: middle;
  dominant-baseline: central;
  transition: fill 120ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-callout-name {
  fill: var(--ink, #14161A);
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", sans-serif;
  font-size: 11px;
  font-weight: 500;
  dominant-baseline: central;
  transition: fill 120ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-callout-bg {
  fill: var(--paper, #EEEBE4);
  opacity: 0.86;
}

.fx-exp-callout.is-active .fx-exp-callout-line {
  stroke: var(--signal, #FF4F00);
  stroke-width: 1.5;
}
.fx-exp-callout.is-active .fx-exp-callout-dot {
  fill: var(--signal, #FF4F00);
}
.fx-exp-callout.is-active .fx-exp-callout-badge {
  fill: var(--signal, #FF4F00);
  stroke: var(--signal, #FF4F00);
}
.fx-exp-callout.is-active .fx-exp-callout-num {
  fill: var(--signal-ink, #14161A);
}
.fx-exp-callout.is-active .fx-exp-callout-name {
  fill: var(--signal-text, #A83200);
  font-weight: 600;
}

.fx-exp-callout.is-dimmed {
  opacity: 0.36;
}

.fx-exp-callout.is-hidden {
  opacity: 0.22;
}

.fx-exp-status {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
  font-size: 12.5px;
  color: var(--ink-2, #5B5F66);
  background: var(--paper, #EEEBE4);
  z-index: 3;
  transition: opacity 240ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-status[hidden] {
  display: none;
}

.fx-exp-controls {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 14px;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  padding: 8px 11px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  font-size: 11px;
}

.fx-exp-btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.fx-exp-modes {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--ink, #14161A);
}

.fx-exp-mode-btn {
  appearance: none;
  padding: 5px 8px;
  border: 0;
  border-right: 1px solid var(--rule, rgba(20,22,26,0.2));
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
  transition: background-color 120ms, color 120ms;
}

.fx-exp-mode-btn:last-child {
  border-right: 0;
}

.fx-exp-mode-btn:hover,
.fx-exp-mode-btn:focus-visible {
  background: var(--rule, rgba(20,22,26,0.12));
  outline: none;
}

.fx-exp-mode-btn.is-on {
  background: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  font-weight: 700;
}

.fx-exp-btn {
  appearance: none;
  padding: 5px 8px;
  border: 1px solid var(--ink, #14161A);
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
  transition: background-color 120ms cubic-bezier(.2,.7,0,1),
              color 120ms cubic-bezier(.2,.7,0,1),
              border-color 120ms cubic-bezier(.2,.7,0,1);
}

.fx-exp-btn:hover,
.fx-exp-btn:focus-visible {
  background: var(--ink, #14161A);
  color: var(--paper, #EEEBE4);
  outline: none;
}

.fx-exp-btn.is-on {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  font-weight: 600;
}

.fx-exp-slider-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--ink-2, #5B5F66);
  font-size: 10.5px;
}

.fx-exp-slider {
  width: clamp(72px, 9vw, 118px);
  accent-color: var(--signal, #FF4F00);
  cursor: pointer;
}

.fx-exp-rail {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  background: var(--paper, #EEEBE4);
  padding-bottom: 52px;
}

.fx-exp-bom-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--ink, #14161A);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--ink-2, #5B5F66);
}

.fx-exp-bom-head strong {
  color: var(--ink, #14161A);
}

.fx-exp-bom-cols {
  display: grid;
  grid-template-columns: 42px 1fr 56px;
  padding: 6px 14px;
  border-bottom: 1px solid var(--rule, rgba(20,22,26,0.12));
  font-size: 10px;
  color: var(--ink-2, #5B5F66);
  letter-spacing: 0.06em;
}

.fx-exp-bom-list {
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1 1 auto;
}

.fx-exp-bom-item {
  border-bottom: 1px solid var(--rule, rgba(20,22,26,0.12));
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
}

.fx-exp-bom-btn {
  width: 100%;
  display: grid;
  grid-template-columns: 42px 1fr;
  align-items: center;
  text-align: left;
  padding: 9px 6px 9px 14px;
  border: 0;
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 120ms cubic-bezier(.2,.7,0,1), color 120ms;
}

.fx-exp-bom-item:hover,
.fx-exp-bom-item.is-active {
  background: var(--rule, rgba(20,22,26,0.12));
}

.fx-exp-bom-btn:focus-visible {
  outline: 2px solid var(--signal, #FF4F00);
  outline-offset: -2px;
}

.fx-exp-bom-item.is-active .fx-exp-bom-idx {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

.fx-exp-bom-item.is-off {
  opacity: 0.44;
}

.fx-exp-bom-idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--ink, #14161A);
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
}

.fx-exp-bom-name {
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", sans-serif;
  font-size: 13px;
}

.fx-exp-bom-vis {
  appearance: none;
  margin-right: 10px;
  padding: 3px 7px;
  border: 1px solid var(--rule, rgba(20,22,26,0.22));
  background: transparent;
  color: var(--ink-2, #5B5F66);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.fx-exp-bom-vis:hover,
.fx-exp-bom-vis:focus-visible {
  border-color: var(--ink, #14161A);
  color: var(--ink, #14161A);
  outline: none;
}

@media (max-width: 900px) {
  .fx-exp:not(.fx-exp--compact) {
    min-height: 0;
  }
  .fx-exp-sticky {
    position: relative;
    min-height: 0;
    padding: 12px;
  }
  .fx-exp-sheet {
    min-height: 0;
  }
  .fx-exp-body {
    grid-template-columns: 1fr;
  }
  .fx-exp-stage {
    min-height: 390px;
    height: 55svh;
    border-right: 0;
    border-bottom: 1px solid var(--ink, #14161A);
  }
  .fx-exp-rail {
    padding-bottom: 0;
  }
  .fx-exp-bom-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .fx-exp-bom-cols {
    display: none;
  }
  .fx-exp-bom-btn {
    grid-template-columns: 30px 1fr;
    padding: 8px 4px 8px 10px;
  }
  .fx-exp-bom-vis {
    margin-right: 6px;
    padding: 2px 5px;
    font-size: 9.5px;
  }
}

@media (max-width: 520px) {
  .fx-exp-stage {
    min-height: 330px;
    height: 50svh;
  }
  .fx-exp-callout-name,
  .fx-exp-callout-bg {
    display: none;
  }
  .fx-exp-fea-bar {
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

interface PartRuntime {
  key: GearPartKey;
  index: number;
  name: string;
  spec: ExplodeSpec;
  /** Transform node moved by explosion (for pinion, this is the pivot at (44, 0, 0)!) */
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  fillMaterials: THREE.MeshLambertMaterial[];
  edgeMaterials: THREE.LineBasicMaterial[];
  visible: boolean;
  bomItemEl: HTMLLIElement;
  bomBtn: HTMLButtonElement;
  bomVisBtn: HTMLButtonElement;
  calloutGroup: SVGGElement;
  calloutLine: SVGPolylineElement;
  calloutDot: SVGCircleElement;
  calloutBadge: SVGCircleElement;
  calloutNum: SVGTextElement;
  calloutBg: SVGRectElement;
  calloutName: SVGTextElement;
}

/**
 * Mounts the Three.js 3-mode CAD inspection workbench inside `el`.
 * Three.js is dynamically imported only when `el` nears the viewport (or `opts.eager`).
 */
export function mountModelExploder(
  el: HTMLElement,
  opts: ModelExploderOptions = {}
): ModelExploderHandle {
  injectStyles();

  const reduceMotion = prefersReducedMotion();
  const partsMeta = (opts.parts && opts.parts.length ? opts.parts : DEFAULT_PARTS).map((p, i) => ({
    key: p.key,
    name: p.name,
    index: p.index ?? i + 1,
  }));
  const modelUrl = opts.modelUrl ?? './models/gear-module.glb';
  const titleText = opts.title ?? '齿轮传动关节模块';
  const eyebrowText = opts.eyebrow ?? 'DWG // ASM-DEMO-01 · 3D CAD WORKBENCH';
  const isCompact = Boolean(opts.compact) || reduceMotion;

  // Build structural DOM immediately (zero Three.js needed)
  el.innerHTML = '';
  const root = document.createElement('div');
  root.className = isCompact ? 'fx-exp fx-exp--compact' : 'fx-exp';
  root.setAttribute('aria-label', `${titleText} 3D 爆炸视图工作台`);

  const sticky = document.createElement('div');
  sticky.className = 'fx-exp-sticky';

  const sheet = document.createElement('div');
  sheet.className = 'fx-exp-sheet';

  // Header
  const head = document.createElement('header');
  head.className = 'fx-exp-head';
  head.innerHTML = `
    <div class="fx-exp-title-group">
      <span class="fx-exp-eyebrow"></span>
      <h2 class="fx-exp-title"></h2>
    </div>
    <div class="fx-exp-meter">
      <span class="fx-exp-pct" data-fx-pct>EXPLODE 000%</span>
      <span class="fx-exp-fea-bar" aria-hidden="true"><i data-fx-fea></i></span>
    </div>
  `;
  (head.querySelector('.fx-exp-eyebrow') as HTMLElement).textContent = eyebrowText;
  (head.querySelector('.fx-exp-title') as HTMLElement).textContent = titleText;
  const pctEl = head.querySelector('[data-fx-pct]') as HTMLElement;
  const feaEl = head.querySelector('[data-fx-fea]') as HTMLElement;

  // Body (viewport + BOM rail)
  const body = document.createElement('div');
  body.className = 'fx-exp-body';

  const stage = document.createElement('div');
  stage.className = 'fx-exp-stage';

  const canvas = document.createElement('canvas');
  canvas.className = 'fx-exp-canvas';
  canvas.setAttribute('aria-label', `${titleText} 交互式 3D 画布，可拖动旋转`);

  const overlaySvg = svgEl('svg', {
    class: 'fx-exp-overlay',
    'aria-hidden': 'true',
  });

  // Honest FEA visual-shading legend (shown only in `fea` render mode)
  const feaLegend = document.createElement('div');
  feaLegend.className = 'fx-exp-fea-legend';
  feaLegend.hidden = true;
  feaLegend.innerHTML = `
    <span>FEA 视觉着色（示意着色，非实测仿真）</span>
    <span class="fx-exp-fea-ramp" aria-hidden="true"></span>
  `;

  const statusEl = document.createElement('div');
  statusEl.className = 'fx-exp-status';
  statusEl.textContent = '3D 示意装配加载中……';

  // Controls toolbar (3 CAD Render Modes + Meshed Gear Drive + Explode + Orbit + Reset)
  const controlsBar = document.createElement('div');
  controlsBar.className = 'fx-exp-controls';
  controlsBar.innerHTML = `
    <div class="fx-exp-btn-group">
      <div class="fx-exp-modes" role="group" aria-label="渲染模式切换">
        <button type="button" class="fx-exp-mode-btn is-on" data-fx-mode="cad" aria-pressed="true">CAD 线稿</button>
        <button type="button" class="fx-exp-mode-btn" data-fx-mode="xray" aria-pressed="false">X光透视</button>
        <button type="button" class="fx-exp-mode-btn" data-fx-mode="fea" aria-pressed="false">FEA 着色</button>
      </div>
      <button type="button" class="fx-exp-btn" data-fx-drive aria-pressed="false">联动运转</button>
      <button type="button" class="fx-exp-btn" data-fx-toggle>拆解 ↗</button>
      <button type="button" class="fx-exp-btn" data-fx-cover>隐藏盖板</button>
      <button type="button" class="fx-exp-btn" data-fx-orbit aria-pressed="false">自动巡航</button>
      <button type="button" class="fx-exp-btn" data-fx-reset>重置视角</button>
    </div>
    <label class="fx-exp-slider-wrap">
      <span>展开度</span>
      <input type="range" class="fx-exp-slider" min="0" max="100" step="1" value="0" aria-label="装配爆炸视图展开度">
    </label>
  `;

  const modeBtns = Array.from(controlsBar.querySelectorAll<HTMLButtonElement>('[data-fx-mode]'));
  const driveBtn = controlsBar.querySelector('[data-fx-drive]') as HTMLButtonElement;
  const toggleBtn = controlsBar.querySelector('[data-fx-toggle]') as HTMLButtonElement;
  const coverBtn = controlsBar.querySelector('[data-fx-cover]') as HTMLButtonElement;
  const orbitBtn = controlsBar.querySelector('[data-fx-orbit]') as HTMLButtonElement;
  const resetBtn = controlsBar.querySelector('[data-fx-reset]') as HTMLButtonElement;
  const sliderEl = controlsBar.querySelector('.fx-exp-slider') as HTMLInputElement;

  stage.append(canvas, overlaySvg, feaLegend, statusEl, controlsBar);

  // Right BOM rail (NOTE disclaimer stays removed per user request)
  const rail = document.createElement('aside');
  rail.className = 'fx-exp-rail';
  rail.setAttribute('aria-label', '零件明细表');

  const bomHead = document.createElement('div');
  bomHead.className = 'fx-exp-bom-head';
  bomHead.innerHTML = `<strong>明细表 // BOM</strong><span>点击聚焦 · ${partsMeta.length} PARTS</span>`;

  const bomCols = document.createElement('div');
  bomCols.className = 'fx-exp-bom-cols';
  bomCols.innerHTML = `<span>序号</span><span>零件名称</span><span style="text-align:right">显隐</span>`;

  const bomList = document.createElement('ol');
  bomList.className = 'fx-exp-bom-list';

  const bomRefs = new Map<
    GearPartKey,
    { li: HTMLLIElement; btn: HTMLButtonElement; visBtn: HTMLButtonElement }
  >();
  for (const part of partsMeta) {
    const li = document.createElement('li');
    li.className = 'fx-exp-bom-item';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-exp-bom-btn';
    btn.dataset.part = part.key;
    btn.title = `聚焦查看 ${part.name}`;

    const idxSpan = document.createElement('span');
    idxSpan.className = 'fx-exp-bom-idx';
    idxSpan.textContent = String(part.index).padStart(2, '0');

    const nameSpan = document.createElement('span');
    nameSpan.className = 'fx-exp-bom-name';
    nameSpan.textContent = part.name;

    btn.append(idxSpan, nameSpan);

    const visBtn = document.createElement('button');
    visBtn.type = 'button';
    visBtn.className = 'fx-exp-bom-vis';
    visBtn.setAttribute('aria-pressed', 'true');
    visBtn.setAttribute('aria-label', `切换 ${part.name} 显示状态`);
    visBtn.textContent = '显示';

    li.append(btn, visBtn);
    bomList.appendChild(li);
    bomRefs.set(part.key, { li, btn, visBtn });
  }

  rail.append(bomHead, bomCols, bomList);
  body.append(stage, rail);
  sheet.append(head, body);
  sticky.appendChild(sheet);
  root.appendChild(sticky);
  el.appendChild(root);

  // Runtime state
  let destroyed = false;
  let booted = false;
  let isVisible = false;
  let rafId = 0;
  let lastTime = 0;
  let needsRender = true;
  let hoverPart: GearPartKey | null = null;
  let pinnedPart: GearPartKey | null = null;
  let renderMode: RenderMode = opts.initialRenderMode ?? 'cad';
  let gearDrive = false;
  let driveAngle = 0;

  // Smooth BOM camera focus target (null when idle / overridden by drag)
  let focusTargetPos: THREE.Vector3 | null = null;
  let focusTargetLook: THREE.Vector3 | null = null;

  const defaultInitExplode =
    typeof opts.initialExplode === 'number'
      ? Math.max(0, Math.min(1, opts.initialExplode))
      : reduceMotion
        ? 0.78
        : 0;

  let currentExplode = defaultInitExplode;
  let targetExplode = defaultInitExplode;
  let manualOverride = typeof opts.initialExplode === 'number' || isCompact;
  let userOrbited = false;
  let autoOrbit = false;
  let lastScrollY = window.scrollY;

  // Three.js objects (allocated lazily inside bootThree)
  let threeMod: typeof import('three') | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let controls: import('three/examples/jsm/controls/OrbitControls.js').OrbitControls | null = null;
  let partsRuntime: PartRuntime[] = [];
  let datumLines: THREE.LineSegments | null = null;
  let mainAxisLine: THREE.Line | null = null;
  let pinionAxisLines: THREE.LineSegments | null = null;
  let boltGuideLines: THREE.LineSegments | null = null;
  let palette: ThemePalette = readThemePalette(el);

  const getActivePart = (): GearPartKey | null => hoverPart ?? pinnedPart;

  const updateReadout = (val: number) => {
    const pct = Math.round(val * 100);
    pctEl.textContent = `EXPLODE ${String(pct).padStart(3, '0')}%`;
    feaEl.style.width = `${pct}%`;
    sliderEl.value = String(pct);
    toggleBtn.textContent = val > 0.5 ? '重组 ↙' : '拆解 ↗';
    toggleBtn.classList.toggle('is-on', val > 0.5);
  };
  updateReadout(currentExplode);

  const syncModeButtons = () => {
    for (const btn of modeBtns) {
      const isOn = btn.dataset.fxMode === renderMode;
      btn.classList.toggle('is-on', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
    }
    feaLegend.hidden = renderMode !== 'fea';
  };
  syncModeButtons();

  const syncDriveButton = () => {
    driveBtn.textContent = gearDrive ? '停止运转' : '联动运转';
    driveBtn.classList.toggle('is-on', gearDrive);
    driveBtn.setAttribute('aria-pressed', String(gearDrive));
  };

  const syncOrbitButton = () => {
    orbitBtn.textContent = autoOrbit ? '暂停巡航' : '自动巡航';
    orbitBtn.classList.toggle('is-on', autoOrbit);
    orbitBtn.setAttribute('aria-pressed', String(autoOrbit));
    if (controls) {
      controls.autoRotate = autoOrbit && !reduceMotion;
      controls.autoRotateSpeed = 1.45;
    }
  };

  const wake = () => {
    needsRender = true;
    if (!destroyed && booted && isVisible && !document.hidden && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const applyCameraChoreography = (k: number) => {
    if (!camera || !controls || userOrbited || autoOrbit || focusTargetPos) return;
    const az = 0.62 + 0.36 * k;
    const elev = 0.42 + 0.08 * Math.sin(k * Math.PI);
    const radius = 392 + 108 * k;
    const targetY = 26 + 38 * k;
    const targetX = 8 + 6 * k;

    controls.target.set(targetX, targetY, 0);
    camera.position.set(
      targetX + radius * Math.cos(elev) * Math.sin(az),
      targetY + radius * Math.sin(elev),
      radius * Math.cos(elev) * Math.cos(az)
    );
  };

  const focusCameraOnPart = (part: PartRuntime) => {
    if (!threeMod || !camera || !controls) return;
    const T = threeMod;
    const [az, elev, dist, baseY] = part.spec.focusCam;
    const pk = partSubProgress(currentExplode, part.spec.window);
    const tx = part.spec.offset[0] * pk + (part.key === 'pinion' ? PINION_AXIS_X * 0.65 : 4);
    const ty = baseY + part.spec.offset[1] * pk;

    userOrbited = true;
    if (autoOrbit) {
      autoOrbit = false;
      syncOrbitButton();
    }
    focusTargetLook = new T.Vector3(tx, ty, 0);
    focusTargetPos = new T.Vector3(
      tx + dist * Math.cos(elev) * Math.sin(az),
      ty + dist * Math.sin(elev),
      dist * Math.cos(elev) * Math.cos(az)
    );
    if (reduceMotion) {
      camera.position.copy(focusTargetPos);
      controls.target.copy(focusTargetLook);
      controls.update();
      focusTargetPos = null;
      focusTargetLook = null;
    }
    wake();
  };

  const computeScrollProgress = (): number => {
    const rect = root.getBoundingClientRect();
    const travel = rect.height - window.innerHeight;
    if (travel <= 40) return targetExplode;
    const scrolled = -rect.top;
    return Math.max(0, Math.min(1, scrolled / travel));
  };

  const onScroll = () => {
    if (destroyed || isCompact) return;
    if (window.matchMedia('(max-width: 900px)').matches) return;
    const dy = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    if (manualOverride && dy < 24) return;
    manualOverride = false;
    const next = computeScrollProgress();
    if (Math.abs(next - targetExplode) > 0.001) {
      targetExplode = next;
      wake();
    }
  };

  const setExplodeManual = (val: number) => {
    manualOverride = true;
    targetExplode = Math.max(0, Math.min(1, val));
    if (reduceMotion) {
      currentExplode = targetExplode;
      applyExplodeTransforms(currentExplode);
      applyCameraChoreography(currentExplode);
      updateReadout(currentExplode);
    }
    wake();
  };

  const setRenderModeInternal = (mode: RenderMode, sound = false) => {
    if (renderMode === mode) return;
    renderMode = mode;
    syncModeButtons();
    applyThemeColors();
    if (sound) {
      playViewportScanSlash(stage);
      playSlash();
    }
    wake();
  };

  for (const btn of modeBtns) {
    btn.addEventListener('click', () => {
      const m = btn.dataset.fxMode as RenderMode;
      setRenderModeInternal(m, true);
    });
  }

  driveBtn.addEventListener('click', () => {
    gearDrive = !gearDrive;
    syncDriveButton();
    playDetent();
    // Smoothly bring gears into mesh if currently widely exploded so user sees true 2:1 meshing!
    if (gearDrive && targetExplode > 0.28) {
      setExplodeManual(0);
    }
    wake();
  });

  toggleBtn.addEventListener('click', () => {
    playDetent();
    setExplodeManual(targetExplode > 0.5 ? 0 : 1);
  });

  sliderEl.addEventListener('input', () => {
    setExplodeManual(Number(sliderEl.value) / 100);
  });

  orbitBtn.addEventListener('click', () => {
    autoOrbit = !autoOrbit;
    if (autoOrbit) {
      userOrbited = true;
      focusTargetPos = null;
      focusTargetLook = null;
    }
    syncOrbitButton();
    playDetent();
    wake();
  });

  const syncPartVisibility = (part: PartRuntime) => {
    part.object.visible = part.visible;
    part.bomItemEl.classList.toggle('is-off', !part.visible);
    part.bomVisBtn.setAttribute('aria-pressed', String(part.visible));
    part.bomVisBtn.textContent = part.visible ? '显示' : '隐藏';
    part.calloutGroup.classList.toggle('is-hidden', !part.visible);

    if (part.key === 'cover') {
      coverBtn.textContent = part.visible ? '隐藏盖板' : '显示盖板';
      coverBtn.classList.toggle('is-on', !part.visible);
    }
    wake();
  };

  const syncActiveVisuals = () => {
    const active = getActivePart();
    applyThemeColors();
    for (const p of partsRuntime) {
      const isAct = p.key === active;
      const isDim = active !== null && !isAct;
      p.bomItemEl.classList.toggle('is-active', isAct);
      p.calloutGroup.classList.toggle('is-active', isAct);
      p.calloutGroup.classList.toggle('is-dimmed', isDim);
    }
    wake();
  };

  coverBtn.addEventListener('click', () => {
    const cover = partsRuntime.find((p) => p.key === 'cover');
    if (!cover) return;
    cover.visible = !cover.visible;
    syncPartVisibility(cover);
    playDetent();
  });

  resetBtn.addEventListener('click', () => {
    if (!camera || !controls) return;
    userOrbited = false;
    autoOrbit = false;
    pinnedPart = null;
    focusTargetPos = null;
    focusTargetLook = null;
    syncOrbitButton();
    syncActiveVisuals();
    applyCameraChoreography(currentExplode);
    controls.update();
    playDetent();
    wake();
  });

  const applyThemeColors = () => {
    if (!threeMod || !scene || !renderer) return;
    const T = threeMod;
    palette = readThemePalette(el);

    const paperRgb = parseColorToRgb(palette.paper, [238, 235, 228]);
    const inkRgb = parseColorToRgb(palette.ink, [20, 22, 26]);
    const signalRgb = parseColorToRgb(palette.signal, [255, 79, 0]);
    const fea2Rgb = parseColorToRgb(palette.fea2, [34, 181, 191]);

    renderer.setClearColor(0x000000, 0);

    const fillShades = palette.isDark
      ? [
          rgbToHex(mixRgb(paperRgb, [42, 74, 108], 0.45)),
          rgbToHex(mixRgb(paperRgb, [52, 90, 128], 0.52)),
          rgbToHex(mixRgb(paperRgb, [66, 108, 150], 0.58)),
          rgbToHex(mixRgb(paperRgb, [82, 126, 170], 0.62)),
        ]
      : [
          rgbToHex(mixRgb(paperRgb, [202, 196, 184], 0.48)),
          rgbToHex(mixRgb(paperRgb, [224, 219, 210], 0.42)),
          rgbToHex(mixRgb(paperRgb, [254, 252, 248], 0.78)),
          rgbToHex(mixRgb(paperRgb, [236, 231, 222], 0.56)),
        ];

    const inkColor = new T.Color(palette.ink);
    const ink2Color = new T.Color(palette.ink2);
    const signalColor = new T.Color(palette.signal);
    const xrayFillHex = palette.isDark
      ? rgbToHex(mixRgb(paperRgb, fea2Rgb, 0.45))
      : rgbToHex(mixRgb(paperRgb, [36, 118, 156], 0.35));
    const xrayEdgeColor = new T.Color(palette.isDark ? '#6AD8F5' : '#185A78');

    const active = getActivePart();

    for (const part of partsRuntime) {
      const isCover = part.key === 'cover';
      const isSelected = active === part.key;
      const isXrayGhost = active !== null && !isSelected;

      const baseHex = fillShades[part.spec.shade % fillShades.length];
      const baseRgb = parseColorToRgb(baseHex, paperRgb);
      const finalFillHex = isSelected
        ? rgbToHex(mixRgb(baseRgb, signalRgb, palette.isDark ? 0.34 : 0.22))
        : baseHex;

      for (const fm of part.fillMaterials) {
        if (renderMode === 'fea') {
          fm.vertexColors = true;
          fm.color.set(isXrayGhost ? '#9aa5b1' : '#ffffff');
          if (isXrayGhost) {
            fm.transparent = true;
            fm.opacity = isCover ? 0.08 : 0.22;
            fm.depthWrite = false;
          } else if (isCover) {
            fm.transparent = true;
            fm.opacity = isSelected ? 0.42 : 0.26;
            fm.depthWrite = false;
          } else {
            fm.transparent = false;
            fm.opacity = 1;
            fm.depthWrite = true;
          }
        } else if (renderMode === 'xray') {
          fm.vertexColors = false;
          fm.color.set(isSelected ? palette.signal : xrayFillHex);
          fm.transparent = true;
          fm.opacity = isSelected ? 0.34 : isCover ? 0.06 : palette.isDark ? 0.14 : 0.13;
          fm.depthWrite = false;
        } else {
          // Standard matte CAD architectural drawing mode
          fm.vertexColors = false;
          fm.color.set(finalFillHex);
          if (isXrayGhost) {
            fm.transparent = true;
            fm.opacity = isCover ? 0.06 : palette.isDark ? 0.14 : 0.16;
            fm.depthWrite = false;
          } else if (isCover) {
            fm.transparent = true;
            fm.opacity = isSelected ? 0.38 : 0.24;
            fm.depthWrite = false;
          } else {
            fm.transparent = false;
            fm.opacity = 1;
            fm.depthWrite = true;
          }
        }
        fm.needsUpdate = true;
      }

      for (const em of part.edgeMaterials) {
        if (isSelected) {
          em.color.copy(signalColor);
          em.opacity = 1;
        } else if (renderMode === 'xray') {
          em.color.copy(xrayEdgeColor);
          em.opacity = isXrayGhost ? 0.28 : isCover ? 0.48 : 0.88;
        } else if (renderMode === 'fea') {
          em.color.copy(inkColor);
          em.opacity = isXrayGhost ? 0.24 : isCover ? 0.55 : 0.72;
        } else if (isXrayGhost) {
          em.color.copy(ink2Color);
          em.opacity = palette.isDark ? 0.28 : 0.24;
        } else {
          em.color.copy(isCover ? ink2Color : inkColor);
          em.opacity = isCover ? 0.76 : 0.94;
        }
      }
    }

    if (datumLines) {
      const mat = datumLines.material as THREE.LineBasicMaterial;
      mat.color.set(rgbToHex(mixRgb(paperRgb, inkRgb, palette.isDark ? 0.36 : 0.26)));
    }
    if (mainAxisLine) {
      const mat = mainAxisLine.material as THREE.LineDashedMaterial;
      mat.color.set(palette.signal);
    }
    if (pinionAxisLines) {
      const mat = pinionAxisLines.material as THREE.LineDashedMaterial;
      mat.color.set(palette.signal);
    }
    if (boltGuideLines) {
      const mat = boltGuideLines.material as THREE.LineDashedMaterial;
      mat.color.set(palette.ink2);
    }
  };

  const updateCallouts = () => {
    if (!camera || !threeMod || partsRuntime.length === 0) return;
    const T = threeMod;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (width < 40 || height < 40) return;

    overlaySvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const proj = new T.Vector3();
    interface ProjectedItem {
      part: PartRuntime;
      ax: number;
      ay: number;
      side: 'left' | 'right';
      labelY: number;
    }

    const leftItems: ProjectedItem[] = [];
    const rightItems: ProjectedItem[] = [];

    for (const part of partsRuntime) {
      if (!part.visible) {
        part.calloutGroup.style.display = 'none';
        continue;
      }
      part.calloutGroup.style.display = '';

      const pk = partSubProgress(currentExplode, part.spec.window);
      proj.set(
        part.spec.anchor[0] + part.spec.offset[0] * pk,
        part.spec.anchor[1] + part.spec.offset[1] * pk,
        part.spec.anchor[2] + part.spec.offset[2] * pk
      );
      proj.project(camera);

      const ax = (proj.x * 0.5 + 0.5) * width;
      const ay = (-proj.y * 0.5 + 0.5) * height;
      const side: 'left' | 'right' = ax < width * 0.52 ? 'left' : 'right';
      const item: ProjectedItem = { part, ax, ay, side, labelY: ay };
      if (side === 'left') leftItems.push(item);
      else rightItems.push(item);
    }

    const padTop = renderMode === 'fea' ? 48 : 26;
    const padBot = 78;
    const minGap = 28;

    const resolveColumn = (items: ProjectedItem[]) => {
      items.sort((a, b) => a.ay - b.ay);
      for (let i = 0; i < items.length; i++) {
        items[i].labelY = Math.max(padTop, Math.min(height - padBot, items[i].ay));
        if (i > 0 && items[i].labelY < items[i - 1].labelY + minGap) {
          items[i].labelY = items[i - 1].labelY + minGap;
        }
      }
      for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].labelY > height - padBot) {
          items[i].labelY = height - padBot;
        }
        if (i < items.length - 1 && items[i].labelY > items[i + 1].labelY - minGap) {
          items[i].labelY = items[i + 1].labelY - minGap;
        }
      }
    };

    resolveColumn(leftItems);
    resolveColumn(rightItems);

    const isNarrow = width < 520;
    const marginX = isNarrow ? 24 : 30;
    const shelfLen = isNarrow ? 14 : 26;

    const place = (items: ProjectedItem[]) => {
      for (const item of items) {
        const { part, ax, ay, side, labelY } = item;
        const badgeX = side === 'left' ? marginX : width - marginX;
        const elbowX =
          side === 'left'
            ? Math.max(badgeX + shelfLen, Math.min(ax - 12, badgeX + 95))
            : Math.min(badgeX - shelfLen, Math.max(ax + 12, badgeX - 95));

        const badgeEdgeX = side === 'left' ? badgeX + 11 : badgeX - 11;

        part.calloutDot.setAttribute('cx', ax.toFixed(1));
        part.calloutDot.setAttribute('cy', ay.toFixed(1));
        part.calloutLine.setAttribute(
          'points',
          `${ax.toFixed(1)},${ay.toFixed(1)} ${elbowX.toFixed(1)},${labelY.toFixed(1)} ${badgeEdgeX.toFixed(1)},${labelY.toFixed(1)}`
        );
        part.calloutBadge.setAttribute('cx', badgeX.toFixed(1));
        part.calloutBadge.setAttribute('cy', labelY.toFixed(1));
        part.calloutNum.setAttribute('x', badgeX.toFixed(1));
        part.calloutNum.setAttribute('y', labelY.toFixed(1));

        const nameX = side === 'left' ? badgeX + 16 : badgeX - 16;
        part.calloutName.setAttribute('x', nameX.toFixed(1));
        part.calloutName.setAttribute('y', labelY.toFixed(1));
        part.calloutName.setAttribute('text-anchor', side === 'left' ? 'start' : 'end');

        const approxW = part.name.length * 11.5 + 8;
        const bgX = side === 'left' ? nameX - 3 : nameX - approxW + 3;
        part.calloutBg.setAttribute('x', bgX.toFixed(1));
        part.calloutBg.setAttribute('y', (labelY - 8.5).toFixed(1));
        part.calloutBg.setAttribute('width', approxW.toFixed(1));
        part.calloutBg.setAttribute('height', '17');
      }
    };

    place(leftItems);
    place(rightItems);
  };

  const applyExplodeTransforms = (k: number) => {
    for (const part of partsRuntime) {
      const pk = partSubProgress(k, part.spec.window);
      part.object.position.set(
        part.basePos.x + part.spec.offset[0] * pk,
        part.basePos.y + part.spec.offset[1] * pk,
        part.basePos.z + part.spec.offset[2] * pk
      );
    }

    const kShaft = partSubProgress(k, EXPLODE_SPECS.shaft.window);
    const kBolts = partSubProgress(k, EXPLODE_SPECS.bolts.window);
    const kPinion = partSubProgress(k, EXPLODE_SPECS.pinion.window);

    if (mainAxisLine) {
      const attr = mainAxisLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, 0, -18 - 38 * kShaft, 0);
      attr.setXYZ(1, 0, 74 + 118 * kBolts, 0);
      attr.needsUpdate = true;
      mainAxisLine.computeLineDistances();
    }

    if (pinionAxisLines) {
      const px = PINION_AXIS_X + 24 * kPinion;
      const py = 36 + 58 * kPinion;
      const attr = pinionAxisLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, px, 10, 0);
      attr.setXYZ(1, px, py + 24, 0);
      attr.setXYZ(2, PINION_AXIS_X, py, 0);
      attr.setXYZ(3, px, py, 0);
      attr.needsUpdate = true;
      pinionAxisLines.computeLineDistances();
      pinionAxisLines.visible = kPinion > 0.02;
    }

    if (boltGuideLines) {
      const attr = boltGuideLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const yTop = 28 + 118 * kBolts;
      for (let i = 0; i < BOLT_CENTERS.length; i++) {
        const [bx, bz] = BOLT_CENTERS[i];
        attr.setXYZ(i * 2, bx, 24, bz);
        attr.setXYZ(i * 2 + 1, bx, yTop, bz);
      }
      attr.needsUpdate = true;
      boltGuideLines.computeLineDistances();
      boltGuideLines.visible = kBolts > 0.02;
    }
  };

  const resizeRenderer = () => {
    if (!renderer || !camera) return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w < 10 || h < 10) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 44 : 32;
    camera.updateProjectionMatrix();
    wake();
  };

  const loop = (now: number) => {
    rafId = 0;
    if (destroyed || !isVisible || document.hidden || !renderer || !scene || !camera || !controls) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // 1. Explode servo damping
    const diff = targetExplode - currentExplode;
    const movingExplode = Math.abs(diff) > 0.0008;
    if (movingExplode) {
      const rate = reduceMotion ? 40 : 8.5;
      currentExplode += diff * (1 - Math.exp(-rate * dt));
      if (Math.abs(targetExplode - currentExplode) <= 0.0008) {
        currentExplode = targetExplode;
      }
      applyExplodeTransforms(currentExplode);
      applyCameraChoreography(currentExplode);
      updateReadout(currentExplode);
      needsRender = true;
    }

    // 2. Smooth BOM camera focus lerp
    let movingFocus = false;
    if (focusTargetPos && focusTargetLook) {
      const alpha = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(focusTargetPos, alpha);
      controls.target.lerp(focusTargetLook, alpha);
      if (
        camera.position.distanceTo(focusTargetPos) < 0.8 &&
        controls.target.distanceTo(focusTargetLook) < 0.5
      ) {
        camera.position.copy(focusTargetPos);
        controls.target.copy(focusTargetLook);
        focusTargetPos = null;
        focusTargetLook = null;
      } else {
        movingFocus = true;
      }
      needsRender = true;
    }

    // 3. Synchronized 2:1 Meshed Gear Drive (`联动运转`)
    const driving = gearDrive && !reduceMotion;
    if (driving) {
      driveAngle += dt * 1.35; // +1.35 rad/s on large gear & output shaft
      for (const p of partsRuntime) {
        if (p.key === 'gear' || p.key === 'shaft') {
          p.object.rotation.y = driveAngle;
        } else if (p.key === 'pinion') {
          // Exact 2:1 opposite rotation around pinion's true shaft axis (44, y, 0)!
          p.object.rotation.y = -driveAngle * 2.0;
        }
      }
      needsRender = true;
    }

    const controlsUpdated = controls.update();
    if (controlsUpdated || needsRender || (autoOrbit && !reduceMotion)) {
      renderer.render(scene, camera);
      updateCallouts();
      needsRender = false;
    }

    if (movingExplode || movingFocus || driving || controlsUpdated || (autoOrbit && !reduceMotion)) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const bootThree = async () => {
    if (booted || destroyed) return;
    booted = true;

    try {
      const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/controls/OrbitControls.js'),
      ]);
      if (destroyed) return;
      threeMod = THREE;

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
      scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c3b8, 0.55));
      const keyLight = new THREE.DirectionalLight(0xffffff, 0.65);
      keyLight.position.set(140, 220, 160);
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0xdce6f2, 0.35);
      rimLight.position.set(-160, 90, -120);
      scene.add(rimLight);

      camera = new THREE.PerspectiveCamera(32, 1, 2, 2400);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !reduceMotion;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.enableZoom = true;
      controls.minDistance = 170;
      controls.maxDistance = 680;
      controls.maxPolarAngle = Math.PI * 0.82;
      controls.addEventListener('change', wake);
      controls.addEventListener('start', () => {
        userOrbited = true;
        focusTargetPos = null;
        focusTargetLook = null;
        if (autoOrbit) {
          autoOrbit = false;
          syncOrbitButton();
        }
      });

      // Floor datum ring + crosshair
      const datumPts: number[] = [];
      const rDatum = 76;
      const segs = 72;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        datumPts.push(
          Math.cos(a0) * rDatum, 0, Math.sin(a0) * rDatum,
          Math.cos(a1) * rDatum, 0, Math.sin(a1) * rDatum
        );
      }
      datumPts.push(-92, 0, 0, 92, 0, 0, 0, 0, -92, 0, 0, 92);
      const datumGeo = new THREE.BufferGeometry();
      datumGeo.setAttribute('position', new THREE.Float32BufferAttribute(datumPts, 3));
      datumLines = new THREE.LineSegments(
        datumGeo,
        new THREE.LineBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.55 })
      );
      scene.add(datumLines);

      const mainAxisGeo = new THREE.BufferGeometry();
      mainAxisGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -20, 0, 0, 80, 0], 3));
      mainAxisLine = new THREE.Line(
        mainAxisGeo,
        new THREE.LineDashedMaterial({ color: 0xff4f00, dashSize: 6, gapSize: 4, transparent: true, opacity: 0.65 })
      );
      mainAxisLine.computeLineDistances();
      scene.add(mainAxisLine);

      const pinionAxisGeo = new THREE.BufferGeometry();
      pinionAxisGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([PINION_AXIS_X, 10, 0, PINION_AXIS_X, 60, 0, PINION_AXIS_X, 36, 0, PINION_AXIS_X, 36, 0], 3)
      );
      pinionAxisLines = new THREE.LineSegments(
        pinionAxisGeo,
        new THREE.LineDashedMaterial({ color: 0xff4f00, dashSize: 4.5, gapSize: 3.5, transparent: true, opacity: 0.65 })
      );
      pinionAxisLines.computeLineDistances();
      pinionAxisLines.visible = false;
      scene.add(pinionAxisLines);

      const boltPts = new Float32Array(BOLT_CENTERS.length * 6);
      const boltGeo = new THREE.BufferGeometry();
      boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPts, 3));
      boltGuideLines = new THREE.LineSegments(
        boltGeo,
        new THREE.LineDashedMaterial({ color: 0x5b5f66, dashSize: 4, gapSize: 3.5, transparent: true, opacity: 0.52 })
      );
      boltGuideLines.visible = false;
      scene.add(boltGuideLines);

      const winWithGlb = window as unknown as { __GLB_DATA?: string };
      const loadSrc = modelUrl || winWithGlb.__GLB_DATA || './models/gear-module.glb';
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(loadSrc);
      if (destroyed) return;

      const modelRoot = gltf.scene;
      scene.add(modelRoot);

      for (const meta of partsMeta) {
        let targetObj: THREE.Object3D | undefined;
        modelRoot.traverse((child) => {
          if (!targetObj && child.name === meta.key) targetObj = child;
        });
        if (!targetObj) continue;

        // Re-pivot pinion around its exact shaft axis (44, 0, 0) so meshed gear drive spins cleanly in place!
        let transformNode: THREE.Object3D = targetObj;
        if (meta.key === 'pinion' && targetObj.parent) {
          const parent = targetObj.parent;
          const pivot = new THREE.Group();
          pivot.name = 'pinion_pivot';
          pivot.position.set(PINION_AXIS_X, 0, 0);
          parent.add(pivot);
          targetObj.position.x -= PINION_AXIS_X;
          pivot.add(targetObj);
          transformNode = pivot;
        }

        const spec = EXPLODE_SPECS[meta.key];
        const fillMaterials: THREE.MeshLambertMaterial[] = [];
        const edgeMaterials: THREE.LineBasicMaterial[] = [];

        const meshes: THREE.Mesh[] = [];
        targetObj.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh);
        });

        for (const mesh of meshes) {
          if (!mesh.geometry.getAttribute('normal')) {
            mesh.geometry.computeVertexNormals();
          }
          // Precompute smooth Von-Mises-style procedural vertex colors for `FEA 着色` mode
          ensureFeaVertexColors(THREE, mesh.geometry, meta.key);

          const isCover = meta.key === 'cover';
          const fillMat = new THREE.MeshLambertMaterial({
            color: 0xeeebe4,
            polygonOffset: true,
            polygonOffsetFactor: 1.5,
            polygonOffsetUnits: 1.5,
            transparent: isCover,
            opacity: isCover ? 0.24 : 1,
            depthWrite: !isCover,
            side: isCover ? THREE.DoubleSide : THREE.FrontSide,
          });
          mesh.material = fillMat;
          fillMaterials.push(fillMat);

          const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 20);
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0x14161a,
            transparent: true,
            opacity: isCover ? 0.76 : 0.94,
          });
          const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
          edgeLines.renderOrder = isCover ? 2 : 1;
          mesh.add(edgeLines);
          edgeMaterials.push(edgeMat);
        }

        // SVG BOM callout
        const g = svgEl('g', { class: 'fx-exp-callout' });
        const line = svgEl('polyline', { class: 'fx-exp-callout-line' });
        const dot = svgEl('circle', { r: 2.8, class: 'fx-exp-callout-dot' });
        const bg = svgEl('rect', { rx: 2, class: 'fx-exp-callout-bg' });
        const badge = svgEl('circle', { r: 10.5, class: 'fx-exp-callout-badge' });
        const num = svgEl('text', { class: 'fx-exp-callout-num' });
        num.textContent = String(meta.index).padStart(2, '0');
        const nameTxt = svgEl('text', { class: 'fx-exp-callout-name' });
        nameTxt.textContent = meta.name;
        g.append(line, dot, bg, badge, num, nameTxt);
        overlaySvg.appendChild(g);

        const bomRef = bomRefs.get(meta.key)!;
        const runtime: PartRuntime = {
          key: meta.key,
          index: meta.index,
          name: meta.name,
          spec,
          object: transformNode,
          basePos: transformNode.position.clone(),
          fillMaterials,
          edgeMaterials,
          visible: true,
          bomItemEl: bomRef.li,
          bomBtn: bomRef.btn,
          bomVisBtn: bomRef.visBtn,
          calloutGroup: g,
          calloutLine: line,
          calloutDot: dot,
          calloutBadge: badge,
          calloutNum: num,
          calloutBg: bg,
          calloutName: nameTxt,
        };

        const onEnter = () => {
          hoverPart = meta.key;
          syncActiveVisuals();
        };
        const onLeave = () => {
          if (hoverPart === meta.key) {
            hoverPart = null;
            syncActiveVisuals();
          }
        };
        const onFocusPart = () => {
          playDetent();
          if (pinnedPart === meta.key) {
            pinnedPart = null;
            focusTargetPos = null;
            focusTargetLook = null;
            syncActiveVisuals();
          } else {
            pinnedPart = meta.key;
            if (!runtime.visible) {
              runtime.visible = true;
              syncPartVisibility(runtime);
            }
            syncActiveVisuals();
            focusCameraOnPart(runtime);
          }
        };
        const onToggleVis = (e: Event) => {
          e.stopPropagation();
          runtime.visible = !runtime.visible;
          syncPartVisibility(runtime);
          playDetent();
        };

        bomRef.btn.addEventListener('mouseenter', onEnter);
        bomRef.btn.addEventListener('mouseleave', onLeave);
        bomRef.btn.addEventListener('focus', onEnter);
        bomRef.btn.addEventListener('blur', onLeave);
        bomRef.btn.addEventListener('click', onFocusPart);
        bomRef.visBtn.addEventListener('click', onToggleVis);

        g.addEventListener('mouseenter', onEnter);
        g.addEventListener('mouseleave', onLeave);
        g.addEventListener('click', onFocusPart);

        partsRuntime.push(runtime);
      }

      if (!manualOverride && !isCompact) {
        targetExplode = computeScrollProgress();
        currentExplode = targetExplode;
      }
      applyExplodeTransforms(currentExplode);
      applyCameraChoreography(currentExplode);
      controls.update();
      updateReadout(currentExplode);
      applyThemeColors();
      resizeRenderer();

      statusEl.hidden = true;
      wake();
    } catch (err) {
      if (destroyed) return;
      console.warn('[fx/model-exploder] 3D viewer fallback:', err);
      statusEl.hidden = false;
      statusEl.textContent = '3D 视图暂不可用（请确认 WebGL 与模型文件 ./models/gear-module.glb 可访问）';
    }
  };

  const bootObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        bootObserver.disconnect();
        void bootThree();
      }
    },
    { rootMargin: '400px 0px' }
  );

  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible) wake();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { threshold: 0.01 }
  );

  visObserver.observe(root);
  if (opts.eager) void bootThree();
  else bootObserver.observe(root);

  const resizeObserver = new ResizeObserver(() => resizeRenderer());
  resizeObserver.observe(stage);

  const themeMutationObserver = new MutationObserver(() => {
    applyThemeColors();
    wake();
  });
  themeMutationObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'style'],
  });
  const onThemeEvt = () => {
    applyThemeColors();
    wake();
  };
  window.addEventListener('tmc:themechange', onThemeEvt);

  const colorSchemeMedia =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const onColorSchemeChange = () => {
    applyThemeColors();
    wake();
  };
  colorSchemeMedia?.addEventListener('change', onColorSchemeChange);

  const onVisibilityChange = () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && isVisible) {
      wake();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('scroll', onScroll, { passive: true });

  return {
    setExplode(value: number) {
      setExplodeManual(value);
    },
    setRenderMode(mode: RenderMode) {
      setRenderModeInternal(mode, false);
    },
    refreshTheme() {
      applyThemeColors();
      wake();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      bootObserver.disconnect();
      visObserver.disconnect();
      resizeObserver.disconnect();
      themeMutationObserver.disconnect();
      window.removeEventListener('tmc:themechange', onThemeEvt);
      colorSchemeMedia?.removeEventListener('change', onColorSchemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('scroll', onScroll);

      controls?.dispose();
      if (scene) {
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else if (mat) mat.dispose();
        });
      }
      renderer?.dispose();
      partsRuntime = [];
      el.innerHTML = '';
    },
  };
}
