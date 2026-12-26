/**
 * Signature Motion Piece #2: Three.js Scroll-Driven Exploded Assembly Viewer (Kinetic Edition)
 *
 * Renders `gear-module.glb` with matte technical-drawing fills + crisp EdgesGeometry
 * outlines, driven by scroll progress through the section:
 * - Staggered mechanical disassembly order (bolts → cover → pinion/gear → bearing/housing → shaft)
 * - Scroll-choreographed 3/4 inspection camera arc (respecting user drag-orbit override)
 * - 3D axial assembly guide lines (main shaft axis, pinion axis + radial bridge, 6 bolt trails)
 * - BOM hover X-ray spotlight (highlights selected part in --signal, ghosts others cleanly)
 * - Auto-orbit toggle (`自动巡航` / `暂停巡航`) alongside 拆解/隐藏盖板/重置视角
 * - Strictly dynamic import of Three.js / GLTFLoader / OrbitControls (0 bytes in initial bundle)
 * - Pauses rendering when offscreen/hidden/settled; respects `prefers-reduced-motion`
 */

import type * as THREE from 'three';
import { servoEase } from './involute';

export type GearPartKey =
  | 'base'
  | 'housing'
  | 'bearing'
  | 'shaft'
  | 'gear'
  | 'pinion'
  | 'cover'
  | 'bolts';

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
  /** Eyebrow label (default: 'DWG // ASM-DEMO-01 · 3D EXPLODED VIEW') */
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
}

export interface ModelExploderHandle {
  destroy(): void;
  setExplode(value: number): void;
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
  /** Staggered disassembly window [start, end] in [0..1] */
  window: [number, number];
  /** Anchor offset in mesh local coordinates (mm) for BOM leader line */
  anchor: [number, number, number];
  /** Preferred side for BOM callout ('left' | 'right') */
  side: 'left' | 'right';
  /** Subtle tonal step (0..3) so adjacent parts read clearly in matte shading */
  shade: number;
}

// Realistic mechanical disassembly sequence:
// bolts -> cover -> pinion & gear -> bearing & housing -> shaft
const EXPLODE_SPECS: Record<GearPartKey, ExplodeSpec> = {
  base: { offset: [0, 0, 0], window: [0.0, 1.0], anchor: [-58, 4, 22], side: 'left', shade: 0 },
  housing: { offset: [0, 18, 0], window: [0.46, 0.86], anchor: [-46, 17, 16], side: 'left', shade: 1 },
  bearing: { offset: [0, 36, 0], window: [0.38, 0.8], anchor: [-35, 16, -10], side: 'left', shade: 2 },
  shaft: { offset: [0, -34, 0], window: [0.54, 0.96], anchor: [-10, -10, 6], side: 'left', shade: 3 },
  gear: { offset: [0, 58, 0], window: [0.28, 0.7], anchor: [-30, 35, -8], side: 'left', shade: 2 },
  pinion: { offset: [24, 58, 0], window: [0.24, 0.66], anchor: [60, 36, 0], side: 'right', shade: 3 },
  cover: { offset: [0, 94, 0], window: [0.12, 0.48], anchor: [54, 50, -8], side: 'right', shade: 1 },
  bolts: { offset: [0, 118, 0], window: [0.0, 0.34], anchor: [48, 52, 16], side: 'right', shade: 0 },
};

// Exact 6 bolt circle centers extracted from gear-module.glb (r = 44 mm, 60° pitch)
const BOLT_CENTERS: ReadonlyArray<[number, number]> = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3;
  return [44 * Math.cos(a), 44 * Math.sin(a)];
});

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

interface ThemePalette {
  paper: string;
  ink: string;
  ink2: string;
  rule: string;
  signal: string;
  isDark: boolean;
}

function parseColorToRgb(raw: string, fallback: [number, number, number]): [number, number, number] {
  const s = raw.trim();
  if (!s) return fallback;
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length === 6 || hex.length === 8) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return fallback;
}

function rgbToHex(rgb: [number, number, number]): string {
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
  const luma = (0.2126 * paperRgb[0] + 0.7152 * paperRgb[1] + 0.0722 * paperRgb[2]) / 255;

  return {
    paper: rgbToHex(paperRgb),
    ink: rgbToHex(inkRgb),
    ink2: rgbToHex(ink2Rgb),
    rule: rgbToHex(ruleRgb),
    signal: rgbToHex(signalRgb),
    isDark: luma < 0.35,
  };
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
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
  gap: 8px 12px;
  padding: 8px 12px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  font-size: 11px;
}

.fx-exp-btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.fx-exp-btn {
  appearance: none;
  padding: 5px 9px;
  border: 1px solid var(--ink, #14161A);
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 11px;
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
  gap: 8px;
  color: var(--ink-2, #5B5F66);
}

.fx-exp-slider {
  width: clamp(84px, 12vw, 138px);
  accent-color: var(--signal, #FF4F00);
  cursor: pointer;
}

.fx-exp-hint {
  color: var(--ink-2, #5B5F66);
  font-size: 10.5px;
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
}

.fx-exp-bom-btn {
  width: 100%;
  display: grid;
  grid-template-columns: 42px 1fr 56px;
  align-items: center;
  text-align: left;
  padding: 9px 14px;
  border: 0;
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 120ms cubic-bezier(.2,.7,0,1), color 120ms;
}

.fx-exp-bom-btn:hover,
.fx-exp-bom-btn:focus-visible,
.fx-exp-bom-btn.is-active {
  background: var(--rule, rgba(20,22,26,0.12));
  outline: none;
}

.fx-exp-bom-btn.is-active .fx-exp-bom-idx {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

.fx-exp-bom-btn.is-off {
  opacity: 0.42;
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
  text-align: right;
  font-size: 10.5px;
  color: var(--ink-2, #5B5F66);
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
    min-height: 380px;
    height: 54svh;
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
    grid-template-columns: 32px 1fr;
    padding: 8px 10px;
  }
  .fx-exp-bom-vis {
    display: none;
  }
  .fx-exp-hint {
    display: none;
  }
}

@media (max-width: 520px) {
  .fx-exp-stage {
    min-height: 320px;
    height: 48svh;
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
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  fillMaterials: THREE.MeshLambertMaterial[];
  edgeMaterials: THREE.LineBasicMaterial[];
  visible: boolean;
  bomBtn: HTMLButtonElement;
  bomVisEl: HTMLElement;
  calloutGroup: SVGGElement;
  calloutLine: SVGPolylineElement;
  calloutDot: SVGCircleElement;
  calloutBadge: SVGCircleElement;
  calloutNum: SVGTextElement;
  calloutBg: SVGRectElement;
  calloutName: SVGTextElement;
}

/**
 * Mounts the Three.js scroll-driven exploded view inside `el`.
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
  const eyebrowText = opts.eyebrow ?? 'DWG // ASM-DEMO-01 · 3D EXPLODED VIEW';
  const isCompact = Boolean(opts.compact) || reduceMotion;

  // Build structural DOM immediately (zero Three.js needed)
  el.innerHTML = '';
  const root = document.createElement('div');
  root.className = isCompact ? 'fx-exp fx-exp--compact' : 'fx-exp';
  root.setAttribute('aria-label', `${titleText} 3D 爆炸视图`);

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

  const statusEl = document.createElement('div');
  statusEl.className = 'fx-exp-status';
  statusEl.textContent = '3D 示意装配加载中……';

  // Controls toolbar (with Auto-Orbit toggle)
  const controlsBar = document.createElement('div');
  controlsBar.className = 'fx-exp-controls';
  controlsBar.innerHTML = `
    <div class="fx-exp-btn-group">
      <button type="button" class="fx-exp-btn" data-fx-toggle>拆解 ↗</button>
      <button type="button" class="fx-exp-btn" data-fx-cover>隐藏盖板</button>
      <button type="button" class="fx-exp-btn" data-fx-orbit aria-pressed="false">自动巡航</button>
      <button type="button" class="fx-exp-btn" data-fx-reset>重置视角</button>
    </div>
    <label class="fx-exp-slider-wrap">
      <span>展开度</span>
      <input type="range" class="fx-exp-slider" min="0" max="100" step="1" value="0" aria-label="装配爆炸视图展开度">
    </label>
    <span class="fx-exp-hint">拖动旋转 · 悬停透视零件</span>
  `;

  const toggleBtn = controlsBar.querySelector('[data-fx-toggle]') as HTMLButtonElement;
  const coverBtn = controlsBar.querySelector('[data-fx-cover]') as HTMLButtonElement;
  const orbitBtn = controlsBar.querySelector('[data-fx-orbit]') as HTMLButtonElement;
  const resetBtn = controlsBar.querySelector('[data-fx-reset]') as HTMLButtonElement;
  const sliderEl = controlsBar.querySelector('.fx-exp-slider') as HTMLInputElement;

  stage.append(canvas, overlaySvg, statusEl, controlsBar);

  // Right BOM rail (明细表 — clean flow directly from header into columns & 8 parts)
  const rail = document.createElement('aside');
  rail.className = 'fx-exp-rail';
  rail.setAttribute('aria-label', '零件明细表');

  const bomHead = document.createElement('div');
  bomHead.className = 'fx-exp-bom-head';
  bomHead.innerHTML = `<strong>明细表 // BOM</strong><span>${partsMeta.length} PARTS</span>`;

  const bomCols = document.createElement('div');
  bomCols.className = 'fx-exp-bom-cols';
  bomCols.innerHTML = `<span>序号</span><span>零件名称</span><span style="text-align:right">状态</span>`;

  const bomList = document.createElement('ol');
  bomList.className = 'fx-exp-bom-list';

  const bomRefs = new Map<GearPartKey, { btn: HTMLButtonElement; vis: HTMLElement }>();
  for (const part of partsMeta) {
    const li = document.createElement('li');
    li.className = 'fx-exp-bom-item';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-exp-bom-btn';
    btn.dataset.part = part.key;
    btn.setAttribute('aria-pressed', 'true');

    const idxSpan = document.createElement('span');
    idxSpan.className = 'fx-exp-bom-idx';
    idxSpan.textContent = String(part.index).padStart(2, '0');

    const nameSpan = document.createElement('span');
    nameSpan.className = 'fx-exp-bom-name';
    nameSpan.textContent = part.name;

    const visSpan = document.createElement('span');
    visSpan.className = 'fx-exp-bom-vis';
    visSpan.textContent = '显示';

    btn.append(idxSpan, nameSpan, visSpan);
    li.appendChild(btn);
    bomList.appendChild(li);
    bomRefs.set(part.key, { btn, vis: visSpan });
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
  let activePart: GearPartKey | null = null;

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

  const updateReadout = (val: number) => {
    const pct = Math.round(val * 100);
    pctEl.textContent = `EXPLODE ${String(pct).padStart(3, '0')}%`;
    feaEl.style.width = `${pct}%`;
    sliderEl.value = String(pct);
    toggleBtn.textContent = val > 0.5 ? '重组 ↙' : '拆解 ↗';
    toggleBtn.classList.toggle('is-on', val > 0.5);
  };
  updateReadout(currentExplode);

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
    if (!camera || !controls || userOrbited || autoOrbit) return;
    // Dramatic 3/4 inspection arc synchronized to explode progress
    const az = 0.62 + 0.36 * k; // ~35.5° -> ~56°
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

  toggleBtn.addEventListener('click', () => {
    setExplodeManual(targetExplode > 0.5 ? 0 : 1);
  });

  sliderEl.addEventListener('input', () => {
    setExplodeManual(Number(sliderEl.value) / 100);
  });

  orbitBtn.addEventListener('click', () => {
    autoOrbit = !autoOrbit;
    if (autoOrbit) userOrbited = true;
    syncOrbitButton();
    wake();
  });

  const syncPartVisibility = (part: PartRuntime) => {
    part.object.visible = part.visible;
    part.bomBtn.classList.toggle('is-off', !part.visible);
    part.bomBtn.setAttribute('aria-pressed', String(part.visible));
    part.bomVisEl.textContent = part.visible ? '显示' : '隐藏';
    part.calloutGroup.classList.toggle('is-hidden', !part.visible);

    if (part.key === 'cover') {
      coverBtn.textContent = part.visible ? '隐藏盖板' : '显示盖板';
      coverBtn.classList.toggle('is-on', !part.visible);
    }
    wake();
  };

  const setActivePart = (key: GearPartKey | null) => {
    if (activePart === key) return;
    activePart = key;
    applyThemeColors();
    for (const p of partsRuntime) {
      const isAct = p.key === activePart;
      const isDim = activePart !== null && !isAct;
      p.bomBtn.classList.toggle('is-active', isAct);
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
  });

  resetBtn.addEventListener('click', () => {
    if (!camera || !controls) return;
    userOrbited = false;
    autoOrbit = false;
    syncOrbitButton();
    applyCameraChoreography(currentExplode);
    controls.update();
    wake();
  });

  const applyThemeColors = () => {
    if (!threeMod || !scene || !renderer) return;
    const T = threeMod;
    palette = readThemePalette(el);

    const paperRgb = parseColorToRgb(palette.paper, [238, 235, 228]);
    const inkRgb = parseColorToRgb(palette.ink, [20, 22, 26]);
    const signalRgb = parseColorToRgb(palette.signal, [255, 79, 0]);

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

    for (const part of partsRuntime) {
      const isCover = part.key === 'cover';
      const isSelected = activePart === part.key;
      const isXrayGhost = activePart !== null && !isSelected;

      const baseHex = fillShades[part.spec.shade % fillShades.length];
      const baseRgb = parseColorToRgb(baseHex, paperRgb);
      const finalFillHex = isSelected
        ? rgbToHex(mixRgb(baseRgb, signalRgb, palette.isDark ? 0.34 : 0.2))
        : baseHex;

      for (const fm of part.fillMaterials) {
        fm.color.set(finalFillHex);
        if (isXrayGhost) {
          // X-ray spotlight ghosting: lets engineers see internal gears & bearings clearly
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
        fm.needsUpdate = true;
      }

      for (const em of part.edgeMaterials) {
        if (isSelected) {
          em.color.copy(signalColor);
          em.opacity = 1;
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
        part.basePos.x + part.spec.anchor[0] + part.spec.offset[0] * pk,
        part.basePos.y + part.spec.anchor[1] + part.spec.offset[1] * pk,
        part.basePos.z + part.spec.anchor[2] + part.spec.offset[2] * pk
      );
      proj.project(camera);

      const ax = (proj.x * 0.5 + 0.5) * width;
      const ay = (-proj.y * 0.5 + 0.5) * height;
      const side: 'left' | 'right' = ax < width * 0.52 ? 'left' : 'right';
      const item: ProjectedItem = { part, ax, ay, side, labelY: ay };
      if (side === 'left') leftItems.push(item);
      else rightItems.push(item);
    }

    const padTop = 26;
    const padBot = 76;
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

    // Main shaft vertical axial guide line
    if (mainAxisLine) {
      const attr = mainAxisLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, 0, -18 - 38 * kShaft, 0);
      attr.setXYZ(1, 0, 74 + 118 * kBolts, 0);
      attr.needsUpdate = true;
      mainAxisLine.computeLineDistances();
    }

    // Pinion vertical axis + horizontal radial separation bridge
    if (pinionAxisLines) {
      const px = 44 + 24 * kPinion;
      const py = 36 + 58 * kPinion;
      const attr = pinionAxisLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      // Segment 0: pinion vertical axis down to housing mating plane
      attr.setXYZ(0, px, 10, 0);
      attr.setXYZ(1, px, py + 24, 0);
      // Segment 1: radial separation bridge from mesh pitch axis x=44 to exploded x=px
      attr.setXYZ(2, 44, py, 0);
      attr.setXYZ(3, px, py, 0);
      attr.needsUpdate = true;
      pinionAxisLines.computeLineDistances();
      pinionAxisLines.visible = kPinion > 0.02;
    }

    // 6 bolt vertical axial trail lines connecting exploded hex bolts down to cover/housing holes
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

    // Smooth mechanical servo damping toward targetExplode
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

    const controlsUpdated = controls.update();
    if (controlsUpdated || needsRender || (autoOrbit && !reduceMotion)) {
      renderer.render(scene, camera);
      updateCallouts();
      needsRender = false;
    }

    if (movingExplode || controlsUpdated || (autoOrbit && !reduceMotion)) {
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

      // Matte architectural CAD drafting lighting
      scene.add(new THREE.AmbientLight(0xffffff, 0.78));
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
        if (autoOrbit) {
          autoOrbit = false;
          syncOrbitButton();
        }
      });

      // Drafting ground datum circle + crosshair ticks at Y = 0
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

      // 3D Axial Guide #1: Main shaft vertical centerline
      const mainAxisGeo = new THREE.BufferGeometry();
      mainAxisGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -20, 0, 0, 80, 0], 3));
      mainAxisLine = new THREE.Line(
        mainAxisGeo,
        new THREE.LineDashedMaterial({
          color: 0xff4f00,
          dashSize: 6,
          gapSize: 4,
          transparent: true,
          opacity: 0.65,
        })
      );
      mainAxisLine.computeLineDistances();
      scene.add(mainAxisLine);

      // 3D Axial Guide #2: Pinion axis + radial separation bridge
      const pinionAxisGeo = new THREE.BufferGeometry();
      pinionAxisGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([44, 10, 0, 44, 60, 0, 44, 36, 0, 44, 36, 0], 3)
      );
      pinionAxisLines = new THREE.LineSegments(
        pinionAxisGeo,
        new THREE.LineDashedMaterial({
          color: 0xff4f00,
          dashSize: 4.5,
          gapSize: 3.5,
          transparent: true,
          opacity: 0.65,
        })
      );
      pinionAxisLines.computeLineDistances();
      pinionAxisLines.visible = false;
      scene.add(pinionAxisLines);

      // 3D Axial Guide #3: 6 vertical bolt drop guide lines (exact r = 44 mm bolt circle)
      const boltPts = new Float32Array(BOLT_CENTERS.length * 6);
      const boltGeo = new THREE.BufferGeometry();
      boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPts, 3));
      boltGuideLines = new THREE.LineSegments(
        boltGeo,
        new THREE.LineDashedMaterial({
          color: 0x5b5f66,
          dashSize: 4,
          gapSize: 3.5,
          transparent: true,
          opacity: 0.52,
        })
      );
      boltGuideLines.visible = false;
      scene.add(boltGuideLines);

      // Load GLB
      const winWithGlb = window as unknown as { __GLB_DATA?: string };
      const loadSrc = modelUrl || winWithGlb.__GLB_DATA || './models/gear-module.glb';
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(loadSrc);
      if (destroyed) return;

      const modelRoot = gltf.scene;
      scene.add(modelRoot);

      // Build matte technical-drawing fills + crisp EdgesGeometry outlines
      for (const meta of partsMeta) {
        let targetObj: THREE.Object3D | undefined;
        modelRoot.traverse((child) => {
          if (!targetObj && child.name === meta.key) targetObj = child;
        });
        if (!targetObj) continue;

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
          object: targetObj,
          basePos: targetObj.position.clone(),
          fillMaterials,
          edgeMaterials,
          visible: true,
          bomBtn: bomRef.btn,
          bomVisEl: bomRef.vis,
          calloutGroup: g,
          calloutLine: line,
          calloutDot: dot,
          calloutBadge: badge,
          calloutNum: num,
          calloutBg: bg,
          calloutName: nameTxt,
        };

        const onEnter = () => setActivePart(meta.key);
        const onLeave = () => {
          if (activePart === meta.key) setActivePart(null);
        };
        const onToggleVis = () => {
          runtime.visible = !runtime.visible;
          syncPartVisibility(runtime);
        };

        bomRef.btn.addEventListener('mouseenter', onEnter);
        bomRef.btn.addEventListener('mouseleave', onLeave);
        bomRef.btn.addEventListener('focus', onEnter);
        bomRef.btn.addEventListener('blur', onLeave);
        bomRef.btn.addEventListener('click', onToggleVis);

        g.addEventListener('mouseenter', onEnter);
        g.addEventListener('mouseleave', onLeave);
        g.addEventListener('click', onToggleVis);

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

  // Lazy-boot observer: start loading Three.js + GLB when within 400px of viewport
  const bootObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        bootObserver.disconnect();
        void bootThree();
      }
    },
    { rootMargin: '400px 0px' }
  );

  // Visibility observer: pause rAF strictly whenever offscreen
  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible) {
        wake();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { threshold: 0.01 }
  );

  visObserver.observe(root);
  if (opts.eager) {
    void bootThree();
  } else {
    bootObserver.observe(root);
  }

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

  const colorSchemeMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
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
