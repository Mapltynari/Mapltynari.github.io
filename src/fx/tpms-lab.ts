/**
 * Signature Motion Piece #3: LIVE Interactive Gyroid–Diamond Hybrid TPMS Implicit-Surface Lab
 *
 * Implements the EXACT analytical implicit equations from 唐铭池's paper Eq. (1)–(2) &
 * Appendix Table A.1 inside design cube [-2.5, 2.5]^3 (5×5×5 periodic unit cells):
 *   φ_G = sin(2πx)cos(2πy) + sin(2πy)cos(2πz) + sin(2πz)cos(2πx)
 *   φ_D = sin(2πx)sin(2πy)sin(2πz) + sin(2πx)cos(2πy)cos(2πz)
 *       + cos(2πx)sin(2πy)cos(2πz) + cos(2πx)cos(2πy)sin(2πz)
 *   g(q_ij) = [1 + exp(-10 q_ij)]^-1,  w_i = 1 - ∏_j g(q_ij),  w = 1 - ∏_{i∈S}(1 - w_i)
 *   Φ = (1 - w) φ_G + w φ_D,  solid: |Φ| <= t0 (50% target relative density)
 *
 * - Dual live viewports: HiDPI 2D Cross-Section Slice (X–Y or X–Z) + 3D Isometric Cube
 *   showing active feature zones and moving slice plane.
 * - 5 tactile feature toggles (V/H/C/R/X), 8 verbatim paper presets (B0..F31), slice
 *   slider + `▶ 自动扫层` CT-scan sweep, and live interactive `C × R` Non-Additive Sign-Reversal
 *   Proof Card (+8.9% -> -5.3%, I_W = -128.54, η_I = -13.0%, 85.7% > 20% strain).
 * - Zero external deps, strictly lazy-importable, pauses when offscreen/hidden, respects
 *   `prefers-reduced-motion`, theme-reactive via CSS vars (--paper, --ink, --ink-2, --rule,
 *   --signal, --signal-text, --signal-ink, --fea-*).
 */

import type {
  TpmsFeatureId,
  TpmsLabData,
  TpmsPreset,
  TpmsPresetMode,
} from '../content';
import { playDetent, playSlash, playTick } from './mech-audio';
import { playViewportScanSlash } from './persona-transitions';

export interface TpmsLabOptions {
  /** Verbatim TPMS_LAB_DATA from src/content.ts */
  data: TpmsLabData;
  /** Optional initial preset ID (defaults to 'F21' to immediately showcase V+X+R hybrid) */
  initialPresetId?: TpmsPreset['id'];
  /** Optional initial slice coordinate in [-2.5, +2.5] (defaults to 0.75 to slice right through R & V & X) */
  initialSlice?: number;
}

export interface TpmsLabHandle {
  destroy(): void;
  setPreset(id: TpmsPreset['id']): void;
  refreshTheme(): void;
}

type SlicePlane = 'xy' | 'xz';
type RGB = [number, number, number];
type Vec3 = [number, number, number];

const STYLE_ID = 'fx-tpms-lab-styles';
const DOMAIN_HALF = 2.5;
const TWO_PI = Math.PI * 2;
const SLICE_RES = 240; // Fast (~1.8 ms/frame) pixel-exact offscreen buffer

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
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

interface LabPalette {
  paperRgb: RGB;
  inkRgb: RGB;
  ink2Rgb: RGB;
  signalRgb: RGB;
  gyroidRgb: RGB;
  fea2Rgb: RGB;
  isDark: boolean;
}

function readPalette(el: HTMLElement): LabPalette {
  const cs = getComputedStyle(el);
  const rcs = getComputedStyle(document.documentElement);
  const get = (k: string, fb: string) => cs.getPropertyValue(k).trim() || rcs.getPropertyValue(k).trim() || fb;

  const paperRgb = parseColorToRgb(get('--paper', '#EEEBE4'), [238, 235, 228]);
  const inkRgb = parseColorToRgb(get('--ink', '#14161A'), [20, 22, 26]);
  const ink2Rgb = parseColorToRgb(get('--ink-2', '#5B5F66'), [91, 95, 102]);
  const signalRgb = parseColorToRgb(get('--signal', '#FF4F00'), [255, 79, 0]);
  const gyroidRgb = parseColorToRgb(get('--fea-1', '#2B59C3'), [43, 89, 195]);
  const fea2Rgb = parseColorToRgb(get('--fea-2', '#22B5BF'), [34, 181, 191]);
  const luma = (0.2126 * paperRgb[0] + 0.7152 * paperRgb[1] + 0.0722 * paperRgb[2]) / 255;

  return { paperRgb, inkRgb, ink2Rgb, signalRgb, gyroidRgb, fea2Rgb, isDark: luma < 0.35 };
}

/** Fast clamped smooth gate g(q) = 1 / (1 + exp(-10 * q)) from Paper Eq. (2). */
function gate(q: number): number {
  const x = -10 * q;
  if (x > 25) return 0;
  if (x < -25) return 1;
  return 1 / (1 + Math.exp(x));
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.fx-tpms {
  width: 100%;
  border: 1.5px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
  overflow: hidden;
}

.fx-tpms-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 18px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--ink, #14161A);
}

.fx-tpms-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.fx-tpms-eyebrow {
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--signal-text, #A83200);
  font-weight: 700;
  text-transform: uppercase;
}

.fx-tpms-title {
  margin: 0;
  font-family: 'Smiley Sans', 'Archivo', "PingFang SC", "Noto Sans SC", sans-serif;
  font-size: clamp(19px, 2.2vw, 27px);
  line-height: 1.15;
  color: var(--ink, #14161A);
}

.fx-tpms-eq {
  font-size: 10.5px;
  color: var(--ink-2, #5B5F66);
  max-width: 460px;
}

.fx-tpms-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border-bottom: 1px solid var(--rule, rgba(20,22,26,0.14));
  background: var(--paper-2, transparent);
}

.fx-tpms-presets-lbl {
  font-size: 10px;
  color: var(--ink-2, #5B5F66);
  letter-spacing: 0.06em;
  margin-right: 4px;
}

.fx-tpms-chip {
  appearance: none;
  padding: 4px 9px;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
  transition: background-color 110ms, color 110ms, border-color 110ms;
}

.fx-tpms-chip:hover,
.fx-tpms-chip:focus-visible {
  background: var(--ink, #14161A);
  color: var(--paper, #EEEBE4);
  outline: none;
}

.fx-tpms-chip.is-on {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  font-weight: 700;
}

.fx-tpms-main {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.95fr);
  align-items: stretch;
}

.fx-tpms-vis {
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--ink, #14161A);
  min-width: 0;
}

.fx-tpms-viewports {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(170px, 0.85fr);
  gap: 0;
  border-bottom: 1px solid var(--rule, rgba(20,22,26,0.14));
  flex: 1 1 auto;
}

.fx-tpms-slice-pane {
  position: relative;
  padding: 14px;
  border-right: 1px solid var(--rule, rgba(20,22,26,0.14));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.fx-tpms-pane-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 10px;
  color: var(--ink-2, #5B5F66);
}

.fx-tpms-pane-head strong {
  color: var(--ink, #14161A);
}

.fx-tpms-slice-host {
  position: relative;
  overflow: hidden;
  width: min(100%, 340px);
  aspect-ratio: 1 / 1;
}

.fx-tpms-slice-canvas {
  width: 100%;
  height: 100%;
  display: block;
  box-sizing: border-box;
  border: 1px solid var(--ink, #14161A);
  background: var(--paper, #EEEBE4);
}

.fx-tpms-legend {
  width: min(100%, 340px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 9.5px;
  color: var(--ink-2, #5B5F66);
}

.fx-tpms-grad {
  flex: 1 1 auto;
  height: 5px;
  background: linear-gradient(90deg, var(--fea-1, #2B59C3), var(--fea-2, #22B5BF), var(--signal, #FF4F00));
}

.fx-tpms-cube-pane {
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fx-tpms-cube-canvas {
  width: 100%;
  max-width: 240px;
  aspect-ratio: 1 / 1;
  display: block;
}

.fx-tpms-cube-note {
  width: 100%;
  font-size: 9.5px;
  color: var(--ink-2, #5B5F66);
  line-height: 1.45;
  text-align: center;
}

.fx-tpms-slice-ctrl {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 10px 14px;
  font-size: 10.5px;
}

.fx-tpms-seg {
  display: inline-flex;
  border: 1px solid var(--ink, #14161A);
}

.fx-tpms-seg-btn {
  appearance: none;
  padding: 4px 8px;
  border: 0;
  border-right: 1px solid var(--rule, rgba(20,22,26,0.2));
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.fx-tpms-seg-btn:last-child {
  border-right: 0;
}

.fx-tpms-seg-btn.is-on {
  background: var(--ink, #14161A);
  color: var(--paper, #EEEBE4);
  font-weight: 700;
}

.fx-tpms-slider-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 160px;
  color: var(--ink-2, #5B5F66);
}

.fx-tpms-slider {
  flex: 1 1 auto;
  min-width: 90px;
  accent-color: var(--signal, #FF4F00);
  cursor: pointer;
}

.fx-tpms-sweep-btn {
  appearance: none;
  padding: 4px 10px;
  border: 1px solid var(--ink, #14161A);
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
}

.fx-tpms-sweep-btn.is-on {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  font-weight: 700;
}

.fx-tpms-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px 16px;
  gap: 12px;
  min-width: 0;
}

.fx-tpms-sec-lbl {
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--ink-2, #5B5F66);
  text-transform: uppercase;
  margin-bottom: 6px;
  display: flex;
  justify-content: space-between;
}

.fx-tpms-switches {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.fx-tpms-sw {
  appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 7px 4px;
  border: 1px solid var(--ink, #14161A);
  background: transparent;
  color: var(--ink, #14161A);
  font: inherit;
  cursor: pointer;
  transition: background-color 110ms, color 110ms, border-color 110ms;
}

.fx-tpms-sw:hover,
.fx-tpms-sw:focus-visible {
  background: var(--rule, rgba(20,22,26,0.12));
  outline: none;
}

.fx-tpms-sw.is-on {
  background: var(--signal, #FF4F00);
  border-color: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

.fx-tpms-sw strong {
  font-size: 14px;
  line-height: 1;
}

.fx-tpms-sw span {
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", sans-serif;
  font-size: 10.5px;
  white-space: nowrap;
}

.fx-tpms-kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.fx-tpms-kpi {
  padding: 8px 10px;
  border: 1px solid var(--rule, rgba(20,22,26,0.18));
  background: var(--paper-2, transparent);
}

.fx-tpms-kpi-l {
  font-size: 9.5px;
  color: var(--ink-2, #5B5F66);
  display: block;
  margin-bottom: 3px;
}

.fx-tpms-kpi-v {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink, #14161A);
}

.fx-tpms-kpi-v.is-sig {
  color: var(--signal-text, #A83200);
}

.fx-tpms-note {
  margin: 0;
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", sans-serif;
  font-size: 12px;
  line-height: 1.55;
  color: var(--ink-2, #5B5F66);
}

.fx-tpms-formula-box {
  padding: 7px 10px;
  border-left: 2.5px solid var(--ink, #14161A);
  background: var(--paper-2, transparent);
  font-size: 10px;
  line-height: 1.45;
  color: var(--ink, #14161A);
  word-break: break-word;
}

.fx-tpms-reversal {
  padding: 10px 12px;
  border: 1px solid var(--ink, #14161A);
  border-left: 3.5px solid var(--signal, #FF4F00);
  background: var(--paper-2, transparent);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.fx-tpms-reversal.is-hot {
  border-color: var(--signal, #FF4F00);
}

.fx-tpms-reversal.is-pulse {
  animation: fx-tpms-rev-pulse 420ms cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes fx-tpms-rev-pulse {
  0%   {
    box-shadow: 0 0 0 0 var(--signal, #FF4F00), inset 4px 0 0 0 var(--signal, #FF4F00);
    transform: translateX(-4px) skewX(-2deg);
  }
  42%  {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--signal, #FF4F00) 42%, transparent), inset 8px 0 0 0 var(--signal, #FF4F00);
    transform: translateX(0) skewX(0deg);
  }
  100% {
    box-shadow: 0 0 0 0 transparent, inset 0 0 0 0 transparent;
    transform: translateX(0) skewX(0deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fx-tpms-reversal.is-pulse {
    animation: none;
  }
}

.fx-tpms-rev-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--signal-text, #A83200);
}

.fx-tpms-rev-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.fx-tpms-rev-cell {
  appearance: none;
  text-align: left;
  padding: 6px 8px;
  border: 1px solid var(--rule, rgba(20,22,26,0.22));
  background: var(--paper, #EEEBE4);
  color: var(--ink, #14161A);
  font: inherit;
  font-size: 10px;
  line-height: 1.35;
  cursor: pointer;
}

.fx-tpms-rev-cell.is-on {
  border-color: var(--signal, #FF4F00);
  box-shadow: inset 0 0 0 1px var(--signal, #FF4F00);
}

.fx-tpms-rev-cell strong {
  display: block;
  font-size: 11px;
}

.fx-tpms-rev-stats {
  font-size: 10px;
  color: var(--ink, #14161A);
  line-height: 1.45;
}

@media (max-width: 980px) {
  .fx-tpms-main {
    grid-template-columns: 1fr;
  }
  .fx-tpms-vis {
    border-right: 0;
    border-bottom: 1px solid var(--ink, #14161A);
  }
}

@media (max-width: 620px) {
  .fx-tpms-viewports {
    grid-template-columns: 1fr;
  }
  .fx-tpms-slice-pane {
    border-right: 0;
    border-bottom: 1px solid var(--rule, rgba(20,22,26,0.14));
  }
  .fx-tpms-switches {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .fx-tpms-head,
  .fx-tpms-presets {
    padding: 10px 12px;
  }
}
`;
  document.head.appendChild(style);
}

/**
 * Mounts the live Gyroid–Diamond Hybrid TPMS Implicit-Surface Sandbox inside `el`.
 */
export function mountTpmsLab(el: HTMLElement, opts: TpmsLabOptions): TpmsLabHandle {
  injectStyles();

  const { data } = opts;
  const reduceMotion = prefersReducedMotion();

  let mode: TpmsPresetMode = 'factorial';
  const activeFeatures = new Set<TpmsFeatureId>();
  let slicePlane: SlicePlane = 'xy';
  let sliceCoord = typeof opts.initialSlice === 'number' ? Math.max(-DOMAIN_HALF, Math.min(DOMAIN_HALF, opts.initialSlice)) : 0.75;
  let sweeping = false;
  let sweepDir = 1;

  // Apply initial preset (defaults to F21: V+X+R, +8.9% — vivid multi-feature hybrid!)
  const initPresetId = opts.initialPresetId ?? 'F21';
  const initPreset = data.presets.find((p) => p.id === initPresetId) ?? data.presets[0];
  mode = initPreset.mode;
  initPreset.features.forEach((f) => activeFeatures.add(f));

  // Build DOM
  el.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'fx-tpms';
  root.setAttribute('aria-label', data.title);

  const head = document.createElement('header');
  head.className = 'fx-tpms-head';
  head.innerHTML = `
    <div class="fx-tpms-title-wrap">
      <span class="fx-tpms-eyebrow">LIVE LAB // PAPER EQ. (1)–(2) &amp; TABLE A.1 IMPLICIT FIELD</span>
      <h3 class="fx-tpms-title"></h3>
    </div>
    <div class="fx-tpms-eq"></div>
  `;
  (head.querySelector('.fx-tpms-title') as HTMLElement).textContent = data.title;
  (head.querySelector('.fx-tpms-eq') as HTMLElement).textContent = data.blendFormulaText;

  // Preset Chips Bar
  const presetsBar = document.createElement('div');
  presetsBar.className = 'fx-tpms-presets';
  presetsBar.setAttribute('role', 'group');
  presetsBar.setAttribute('aria-label', '论文构型预设');
  const presetsLbl = document.createElement('span');
  presetsLbl.className = 'fx-tpms-presets-lbl';
  presetsLbl.textContent = '论文预设 PRESETS:';
  presetsBar.appendChild(presetsLbl);

  const presetBtns = new Map<TpmsPreset['id'], HTMLButtonElement>();
  for (const p of data.presets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-tpms-chip';
    btn.dataset.preset = p.id;
    btn.textContent = p.label;
    presetsBar.appendChild(btn);
    presetBtns.set(p.id, btn);
  }

  // Main 2-column body
  const main = document.createElement('div');
  main.className = 'fx-tpms-main';

  // Left: Dual visual viewports + slice controls
  const visCol = document.createElement('div');
  visCol.className = 'fx-tpms-vis';

  const viewports = document.createElement('div');
  viewports.className = 'fx-tpms-viewports';

  const slicePane = document.createElement('div');
  slicePane.className = 'fx-tpms-slice-pane';
  slicePane.innerHTML = `
    <div class="fx-tpms-pane-head">
      <strong data-tpms-plane-lbl>截面 X–Y · z = +0.75</strong>
      <span data-tpms-slice-w>切片 w̄ = 00.0%</span>
    </div>
  `;
  const planeLblEl = slicePane.querySelector('[data-tpms-plane-lbl]') as HTMLElement;
  const sliceWEl = slicePane.querySelector('[data-tpms-slice-w]') as HTMLElement;

  const sliceHost = document.createElement('div');
  sliceHost.className = 'fx-tpms-slice-host';

  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.className = 'fx-tpms-slice-canvas';
  sliceCanvas.width = SLICE_RES;
  sliceCanvas.height = SLICE_RES;
  sliceCanvas.setAttribute('aria-label', 'Gyroid 与 Diamond 混合 TPMS 实时隐式切片图');
  sliceHost.appendChild(sliceCanvas);

  const legend = document.createElement('div');
  legend.className = 'fx-tpms-legend';
  legend.innerHTML = `<span>Gyroid (w=0)</span><span class="fx-tpms-grad" aria-hidden="true"></span><span>Diamond (w=1)</span>`;
  slicePane.append(sliceHost, legend);

  const cubePane = document.createElement('div');
  cubePane.className = 'fx-tpms-cube-pane';
  cubePane.innerHTML = `
    <div class="fx-tpms-pane-head">
      <strong>3D 设计域 [−2.5, 2.5]³</strong>
      <span>5×5×5</span>
    </div>
  `;
  const cubeCanvas = document.createElement('canvas');
  cubeCanvas.className = 'fx-tpms-cube-canvas';
  cubeCanvas.setAttribute('aria-label', '3D 特征区域与切片位置示意立方体');
  const cubeNote = document.createElement('div');
  cubeNote.className = 'fx-tpms-cube-note';
  cubeNote.textContent = '橙色平面指示当前截面位置；高亮体素为激活的 Diamond 特征区';
  cubePane.append(cubeCanvas, cubeNote);

  viewports.append(slicePane, cubePane);

  // Slice controls bar
  const sliceCtrl = document.createElement('div');
  sliceCtrl.className = 'fx-tpms-slice-ctrl';
  sliceCtrl.innerHTML = `
    <div class="fx-tpms-seg" role="group" aria-label="切片方向">
      <button type="button" class="fx-tpms-seg-btn is-on" data-plane="xy" aria-pressed="true">X–Y 水平</button>
      <button type="button" class="fx-tpms-seg-btn" data-plane="xz" aria-pressed="false">X–Z 纵剖</button>
    </div>
    <label class="fx-tpms-slider-wrap">
      <span data-tpms-axis>z</span>
      <input type="range" class="fx-tpms-slider" min="-2.5" max="2.5" step="0.05" value="${sliceCoord.toFixed(2)}" aria-label="切片坐标">
      <span data-tpms-coord>${sliceCoord >= 0 ? '+' : ''}${sliceCoord.toFixed(2)}</span>
    </label>
    <button type="button" class="fx-tpms-sweep-btn" data-tpms-sweep aria-pressed="false">▶ 自动扫层</button>
  `;
  const planeBtns = Array.from(sliceCtrl.querySelectorAll<HTMLButtonElement>('[data-plane]'));
  const axisSpan = sliceCtrl.querySelector('[data-tpms-axis]') as HTMLElement;
  const sliceSlider = sliceCtrl.querySelector('.fx-tpms-slider') as HTMLInputElement;
  const coordSpan = sliceCtrl.querySelector('[data-tpms-coord]') as HTMLElement;
  const sweepBtn = sliceCtrl.querySelector('[data-tpms-sweep]') as HTMLButtonElement;

  visCol.append(viewports, sliceCtrl);

  // Right: Feature Switches + Verbatim Metrics + Non-Additive Sign-Reversal Proof Card
  const panel = document.createElement('div');
  panel.className = 'fx-tpms-panel';

  // 5 Feature Toggle Switches
  const swSection = document.createElement('div');
  swSection.innerHTML = `<div class="fx-tpms-sec-lbl"><span>特征开关 FEATURE SWITCHES (TABLE A.1)</span><span data-tpms-cfg-id>F21</span></div>`;
  const cfgIdEl = swSection.querySelector('[data-tpms-cfg-id]') as HTMLElement;

  const swGrid = document.createElement('div');
  swGrid.className = 'fx-tpms-switches';
  const swBtns = new Map<TpmsFeatureId, HTMLButtonElement>();
  for (const f of data.features) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fx-tpms-sw';
    b.dataset.feat = f.id;
    b.setAttribute('aria-pressed', String(activeFeatures.has(f.id)));
    b.title = `${f.id} · ${f.nameZh}（${f.locationZh}）`;
    b.innerHTML = `<strong>${f.id}</strong><span>${f.nameZh}</span>`;
    swGrid.appendChild(b);
    swBtns.set(f.id, b);
  }
  swSection.appendChild(swGrid);

  // Live Paper Metrics Grid (strictly verbatim — never invents null fields!)
  const kpiWrap = document.createElement('div');
  const kpisGrid = document.createElement('div');
  kpisGrid.className = 'fx-tpms-kpis';
  kpiWrap.appendChild(kpisGrid);

  const noteEl = document.createElement('p');
  noteEl.className = 'fx-tpms-note';

  const formulaBox = document.createElement('div');
  formulaBox.className = 'fx-tpms-formula-box';

  // Non-Additive C × R Sign-Reversal Interactive Proof Card (verbatim paper values)
  const rev = data.reversalSummary;
  const revCard = document.createElement('div');
  revCard.className = 'fx-tpms-reversal';
  revCard.innerHTML = `
    <div class="fx-tpms-rev-head">
      <span>核心发现 // ${rev.background} 背景下 C × R 非加性反转</span>
      <span>η_I = ${rev.departureEtaIPct.toFixed(1)}%</span>
    </div>
    <div class="fx-tpms-rev-grid">
      <button type="button" class="fx-tpms-rev-cell" data-rev-preset="F09">
        <strong>F09 (V+X) → F21 (+R)</strong>
        <span>W = ${rev.withoutC.wFrom.toFixed(2)} → ${rev.withoutC.wTo.toFixed(2)} (${rev.withoutC.deltaPct})</span>
      </button>
      <button type="button" class="fx-tpms-rev-cell" data-rev-preset="F21">
        <strong>F21 · 无 C 加 R 增功</strong>
        <span>+${rev.withoutC.deltaW.toFixed(2)}（${rev.withoutC.deltaPct}，最高功）</span>
      </button>
      <button type="button" class="fx-tpms-rev-cell" data-rev-preset="F20">
        <strong>F20 (V+X+C) → F29 (+R)</strong>
        <span>W = ${rev.withC.wFrom.toFixed(2)} → ${rev.withC.wTo.toFixed(2)} (${rev.withC.deltaPct})</span>
      </button>
      <button type="button" class="fx-tpms-rev-cell" data-rev-preset="F29">
        <strong>F29 · 含 C 加 R 反转</strong>
        <span>${rev.withC.deltaW.toFixed(2)}（${rev.withC.deltaPct} 符号反转）</span>
      </button>
    </div>
    <div class="fx-tpms-rev-stats">
      交互项 <b>I_W = ${rev.interactionIW.toFixed(2)}</b>（叠加预测 ${rev.additiveRefF29.toFixed(2)}）· <b>${rev.post20StrainSharePct.toFixed(1)}%</b> 交互负效应发生于 20% 应变之后（${rev.negativeBackgroundsCount}/${rev.primaryBackgroundsCount} 主背景呈负交互）。
    </div>
  `;
  const revBtns = Array.from(revCard.querySelectorAll<HTMLButtonElement>('[data-rev-preset]'));

  panel.append(swSection, kpiWrap, noteEl, formulaBox, revCard);
  main.append(visCol, panel);
  root.append(head, presetsBar, main);
  el.appendChild(root);

  // Offscreen buffers for slice rendering
  const sliceCtx = sliceCanvas.getContext('2d');
  const cubeCtx = cubeCanvas.getContext('2d');
  const imgData = sliceCtx ? sliceCtx.createImageData(SLICE_RES, SLICE_RES) : null;
  const phiBuf = new Float32Array(SLICE_RES * SLICE_RES);
  const wBuf = new Float32Array(SLICE_RES * SLICE_RES);
  const hist = new Uint32Array(256);

  // Precomputed 1D coordinate LUTs along [-2.5, +2.5]
  const uCoord = new Float32Array(SLICE_RES);
  const uSin = new Float32Array(SLICE_RES);
  const uCos = new Float32Array(SLICE_RES);
  const uSq = new Float32Array(SLICE_RES);
  const uPerimSq = new Float32Array(SLICE_RES); // (|u| - 1.7)^2
  for (let i = 0; i < SLICE_RES; i++) {
    const u = -DOMAIN_HALF + (i / (SLICE_RES - 1)) * (DOMAIN_HALF * 2);
    uCoord[i] = u;
    uSin[i] = Math.sin(TWO_PI * u);
    uCos[i] = Math.cos(TWO_PI * u);
    uSq[i] = u * u;
    const d17 = Math.abs(u) - 1.7;
    uPerimSq[i] = d17 * d17;
  }

  let palette = readPalette(el);
  let destroyed = false;
  let isVisible = true;
  let rafId = 0;
  let lastNow = performance.now();

  const findMatchingPreset = (): TpmsPreset | null => {
    for (const p of data.presets) {
      if (p.mode !== mode) continue;
      if (p.mode !== 'factorial') return p;
      if (p.features.length !== activeFeatures.size) continue;
      if (p.features.every((f) => activeFeatures.has(f))) return p;
    }
    return null;
  };

  const renderSlice = () => {
    if (!sliceCtx || !imgData) return;
    const pal = palette;

    const hasV = mode === 'factorial' && activeFeatures.has('V');
    const hasH = mode === 'factorial' && activeFeatures.has('H');
    const hasC = mode === 'factorial' && activeFeatures.has('C');
    const hasR = mode === 'factorial' && activeFeatures.has('R');
    const hasX = mode === 'factorial' && activeFeatures.has('X');

    const cVal = sliceCoord;
    const sC = Math.sin(TWO_PI * cVal);
    const cC = Math.cos(TWO_PI * cVal);
    const cSq = cVal * cVal;
    const cPerim17Sq = (Math.abs(cVal) - 1.7) * (Math.abs(cVal) - 1.7);
    const cRing75Sq = (Math.abs(cVal) - 0.75) * (Math.abs(cVal) - 0.75);
    const planarW = mode === 'planar-hybrid' ? 1 / (1 + Math.exp(Math.max(-25, Math.min(25, 10 * cVal)))) : 0;

    hist.fill(0);
    let wSum = 0;
    const maxAbsPhi = 1.6;

    // 1. Evaluate exact Eq. (1)–(2) & Table A.1 across SLICE_RES × SLICE_RES
    let idx = 0;
    for (let row = 0; row < SLICE_RES; row++) {
      // Top row corresponds to +2.5 (y or z)
      const vi = SLICE_RES - 1 - row;
      const v = uCoord[vi];
      const sV = uSin[vi];
      const cV = uCos[vi];
      const vSq = uSq[vi];
      const vPerim17Sq = uPerimSq[vi];
      const vRing75Sq = (Math.abs(v) - 0.75) * (Math.abs(v) - 0.75);
      const planarWRow = mode === 'planar-hybrid' ? 1 / (1 + Math.exp(Math.max(-25, Math.min(25, 10 * v)))) : 0;

      for (let col = 0; col < SLICE_RES; col++) {
        const u = uCoord[col];
        const sU = uSin[col];
        const cU = uCos[col];
        const u2 = uSq[col];
        const uPerim17Sq = uPerimSq[col];

        // Map (u, v, cVal) -> (x, y, z)
        let sx: number, cx: number, sy: number, cy: number, sz: number, cz: number;
        let x: number, y: number, z: number, x2: number, y2: number, z2: number;
        let x17: number, y17: number, z75: number;

        if (slicePlane === 'xy') {
          x = u; y = v; z = cVal;
          sx = sU; cx = cU; sy = sV; cy = cV; sz = sC; cz = cC;
          x2 = u2; y2 = vSq; z2 = cSq;
          x17 = uPerim17Sq; y17 = vPerim17Sq; z75 = cRing75Sq;
        } else {
          // X-Z vertical section at y = sliceCoord
          x = u; y = cVal; z = v;
          sx = sU; cx = cU; sy = sC; cy = cC; sz = sV; cz = cV;
          x2 = u2; y2 = cSq; z2 = vSq;
          x17 = uPerim17Sq; y17 = cPerim17Sq; z75 = vRing75Sq;
        }

        // Paper Eq. (1): φ_G and φ_D
        const phiG = sx * cy + sy * cz + sz * cx;
        const phiD = sx * sy * sz + sx * cy * cz + cx * sy * cz + cx * cy * sz;

        // Paper Eq. (2) & Table A.1 exact union weight w(x, y, z)
        let w = 0;
        if (mode === 'pure-diamond') {
          w = 1;
        } else if (mode === 'planar-hybrid') {
          w = slicePlane === 'xy' ? planarW : planarWRow;
        } else if (hasV || hasH || hasC || hasR || hasX) {
          let oneMinusW = 1;
          if (hasV) {
            oneMinusW *= gate(x2 + y2 - 0.2025);
          }
          if (hasH) {
            oneMinusW *= gate(y2 + z2 - 0.1225) * gate(x2 + z2 - 0.1225);
          }
          if (hasC) {
            oneMinusW *= gate(x17 + y17 - 0.1444);
          }
          if (hasR) {
            oneMinusW *= gate(y17 + z75 - 0.09) * gate(x17 + z75 - 0.09);
          }
          if (hasX) {
            const xpz = x + z;
            const xmz = x - z;
            const ypz = y + z;
            const ymz = y - z;
            oneMinusW *=
              gate(y2 + 0.5 * xpz * xpz - 0.09) *
              gate(y2 + 0.5 * xmz * xmz - 0.09) *
              gate(x2 + 0.5 * ypz * ypz - 0.09) *
              gate(x2 + 0.5 * ymz * ymz - 0.09);
          }
          w = 1 - oneMinusW;
        }

        const phi = (1 - w) * phiG + w * phiD;
        const absPhi = Math.abs(phi);
        phiBuf[idx] = absPhi;
        wBuf[idx] = w;
        wSum += w;

        const bin = Math.min(255, Math.floor((absPhi / maxAbsPhi) * 255));
        hist[bin]++;
        idx++;
      }
    }

    // Exact 50% solid fraction threshold t0 via 256-bin histogram
    const halfPixels = (SLICE_RES * SLICE_RES) >> 1;
    let accum = 0;
    let t0Bin = 96;
    for (let b = 0; b < 256; b++) {
      accum += hist[b];
      if (accum >= halfPixels) {
        t0Bin = b;
        break;
      }
    }
    const t0 = ((t0Bin + 0.5) / 255) * maxAbsPhi;

    // 2. Shade pixels: cool Gyroid blue -> warm Diamond orange + crisp ink iso-contour
    const px = imgData.data;
    const bgRgb = pal.paperRgb;
    const inkRgb = pal.inkRgb;
    const gyrBase = pal.isDark ? mixRgb(pal.gyroidRgb, [70, 150, 225], 0.35) : mixRgb(pal.gyroidRgb, [220, 232, 248], 0.25);
    const diaBase = pal.signalRgb;
    const contourBand = 0.055;

    for (let i = 0; i < SLICE_RES * SLICE_RES; i++) {
      const aPhi = phiBuf[i];
      const w = wBuf[i];
      const off = i * 4;

      if (aPhi <= t0) {
        // Solid sheet: color smoothly by Diamond weight w(x,y,z)
        const base = mixRgb(gyrBase, diaBase, w);
        // Subtle depth shading from wall core (aPhi=0) to boundary (aPhi=t0)
        const depth = aPhi / Math.max(0.01, t0);
        const shaded = pal.isDark
          ? mixRgb(base, [235, 245, 255], (1 - depth) * 0.16)
          : mixRgb(base, [255, 252, 246], (1 - depth) * 0.22);

        // Crisp dark ink outline right near |Φ| = t0
        const edgeDist = t0 - aPhi;
        const col = edgeDist < contourBand ? mixRgb(inkRgb, shaded, edgeDist / contourBand) : shaded;
        px[off] = col[0];
        px[off + 1] = col[1];
        px[off + 2] = col[2];
        px[off + 3] = 255;
      } else {
        // Void pore space (clean drafting paper with gentle feature-zone tint hint)
        const col = w > 0.35 ? mixRgb(bgRgb, diaBase, (w - 0.35) * (pal.isDark ? 0.14 : 0.09)) : bgRgb;
        px[off] = col[0];
        px[off + 1] = col[1];
        px[off + 2] = col[2];
        px[off + 3] = 255;
      }
    }

    sliceCtx.putImageData(imgData, 0, 0);

    // Subtle unit-cell coordinate grid overlay (-2, -1, 0, +1, +2)
    sliceCtx.save();
    sliceCtx.strokeStyle = rgbStr(pal.inkRgb, pal.isDark ? 0.18 : 0.16);
    sliceCtx.lineWidth = 1;
    for (let u = -2; u <= 2; u++) {
      const p = ((u + DOMAIN_HALF) / (DOMAIN_HALF * 2)) * SLICE_RES;
      sliceCtx.setLineDash(u === 0 ? [5, 3] : [2, 3]);
      sliceCtx.beginPath();
      sliceCtx.moveTo(p, 0);
      sliceCtx.lineTo(p, SLICE_RES);
      sliceCtx.moveTo(0, p);
      sliceCtx.lineTo(SLICE_RES, p);
      sliceCtx.stroke();
    }
    sliceCtx.restore();

    // Update live slice telemetry
    const meanWPct = (wSum / (SLICE_RES * SLICE_RES)) * 100;
    const axisName = slicePlane === 'xy' ? 'z' : 'y';
    const sign = sliceCoord >= 0 ? '+' : '';
    planeLblEl.textContent =
      slicePlane === 'xy'
        ? `截面 X–Y · z = ${sign}${sliceCoord.toFixed(2)}`
        : `截面 X–Z · y = ${sign}${sliceCoord.toFixed(2)}`;
    sliceWEl.textContent = `切片 w̄ = ${meanWPct.toFixed(1)}%`;
    axisSpan.textContent = axisName;
    coordSpan.textContent = `${sign}${sliceCoord.toFixed(2)}`;
  };

  const renderCube = () => {
    if (!cubeCtx) return;
    const rect = cubeCanvas.getBoundingClientRect();
    const size = Math.max(150, Math.round(rect.width || 200));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cubeCanvas.width !== Math.round(size * dpr) || cubeCanvas.height !== Math.round(size * dpr)) {
      cubeCanvas.width = Math.round(size * dpr);
      cubeCanvas.height = Math.round(size * dpr);
    }
    cubeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cubeCtx.clearRect(0, 0, size, size);

    const pal = palette;
    // Isometric projection for [-2.5, 2.5]^3
    const az = -0.62;
    const elAng = 0.48;
    const scale = size * 0.114;
    const cx = size * 0.5;
    const cy = size * 0.52;

    const proj = (p: Vec3): [number, number] => {
      const rx = p[0] * Math.cos(az) - p[1] * Math.sin(az);
      const ry = p[0] * Math.sin(az) + p[1] * Math.cos(az);
      const sx = cx + rx * scale;
      const sy = cy - (p[2] * Math.cos(elAng) - ry * Math.sin(elAng)) * scale;
      return [sx, sy];
    };

    const drawLine = (a: Vec3, b: Vec3, col: string, lw = 1, dash: number[] = []) => {
      const pa = proj(a);
      const pb = proj(b);
      cubeCtx.save();
      cubeCtx.strokeStyle = col;
      cubeCtx.lineWidth = lw;
      cubeCtx.setLineDash(dash);
      cubeCtx.beginPath();
      cubeCtx.moveTo(pa[0], pa[1]);
      cubeCtx.lineTo(pb[0], pb[1]);
      cubeCtx.stroke();
      cubeCtx.restore();
    };

    const drawPoly = (pts: Vec3[], fill: string, stroke?: string, lw = 1) => {
      cubeCtx.save();
      cubeCtx.beginPath();
      pts.forEach((p, idx) => {
        const [sx, sy] = proj(p);
        if (idx === 0) cubeCtx.moveTo(sx, sy);
        else cubeCtx.lineTo(sx, sy);
      });
      cubeCtx.closePath();
      cubeCtx.fillStyle = fill;
      cubeCtx.fill();
      if (stroke) {
        cubeCtx.strokeStyle = stroke;
        cubeCtx.lineWidth = lw;
        cubeCtx.stroke();
      }
      cubeCtx.restore();
    };

    const H = DOMAIN_HALF;
    const edgeCol = rgbStr(pal.inkRgb, 0.55);
    const faintCol = rgbStr(pal.ink2Rgb, 0.35);

    // 1. Back wireframe edges of design cube
    const backEdges: [Vec3, Vec3][] = [
      [[-H, H, -H], [H, H, -H]],
      [[-H, H, -H], [-H, -H, -H]],
      [[-H, H, -H], [-H, H, H]],
    ];
    for (const [a, b] of backEdges) drawLine(a, b, faintCol, 0.9, [3, 3]);

    // 2. Highlighted 3D Feature Zones inside the cube
    const zoneFill = rgbStr(pal.signalRgb, pal.isDark ? 0.2 : 0.16);
    const zoneLine = rgbStr(pal.signalRgb, 0.72);

    if (mode === 'pure-diamond') {
      drawPoly([[-H, -H, H], [H, -H, H], [H, H, H], [-H, H, H]], zoneFill);
      drawPoly([[H, -H, -H], [H, H, -H], [H, H, H], [H, -H, H]], zoneFill);
    } else if (mode === 'planar-hybrid') {
      drawPoly([[-H, -H, 0], [H, -H, 0], [H, H, 0], [-H, H, 0]], zoneFill, zoneLine, 1.1);
    } else {
      if (activeFeatures.has('V')) {
        drawLine([0, 0, -H], [0, 0, H], zoneLine, 4.5);
      }
      if (activeFeatures.has('H')) {
        drawLine([-H, 0, 0], [H, 0, 0], zoneLine, 3.2);
        drawLine([0, -H, 0], [0, H, 0], zoneLine, 3.2);
      }
      if (activeFeatures.has('C')) {
        for (const sx of [-1.7, 1.7]) {
          for (const sy of [-1.7, 1.7]) {
            drawLine([sx, sy, -H], [sx, sy, H], zoneLine, 2.8);
          }
        }
      }
      if (activeFeatures.has('R')) {
        for (const zr of [-0.75, 0.75]) {
          drawPoly([[-1.7, -1.7, zr], [1.7, -1.7, zr], [1.7, 1.7, zr], [-1.7, 1.7, zr]], 'transparent', zoneLine, 1.8);
        }
      }
      if (activeFeatures.has('X')) {
        drawLine([-H, 0, -H], [H, 0, H], zoneLine, 2.0);
        drawLine([-H, 0, H], [H, 0, -H], zoneLine, 2.0);
        drawLine([0, -H, -H], [0, H, H], zoneLine, 2.0);
        drawLine([0, -H, H], [0, H, -H], zoneLine, 2.0);
      }
    }

    // 3. Live Moving Orange Slice Plane
    const c = sliceCoord;
    const slicePts: Vec3[] =
      slicePlane === 'xy'
        ? [[-H, -H, c], [H, -H, c], [H, H, c], [-H, H, c]]
        : [[-H, c, -H], [H, c, -H], [H, c, H], [-H, c, H]];
    drawPoly(slicePts, rgbStr(pal.signalRgb, pal.isDark ? 0.24 : 0.18), rgbStr(pal.signalRgb, 0.95), 1.6);

    // 4. Front wireframe edges of design cube
    const frontEdges: [Vec3, Vec3][] = [
      [[-H, -H, -H], [H, -H, -H]],
      [[H, -H, -H], [H, H, -H]],
      [[-H, -H, H], [H, -H, H]],
      [[H, -H, H], [H, H, H]],
      [[H, H, H], [-H, H, H]],
      [[-H, H, H], [-H, -H, H]],
      [[-H, -H, -H], [-H, -H, H]],
      [[H, -H, -H], [H, -H, H]],
      [[H, H, -H], [H, H, H]],
    ];
    for (const [a, b] of frontEdges) drawLine(a, b, edgeCol, 1.05);

    // 5. Axis labels
    cubeCtx.font = '700 9px "JetBrains Mono", monospace';
    cubeCtx.fillStyle = rgbStr(pal.ink2Rgb);
    const lx = proj([H + 0.55, -H, -H]);
    const ly = proj([H, H + 0.55, -H]);
    const lz = proj([-H, -H, H + 0.55]);
    cubeCtx.fillText('X', lx[0], lx[1]);
    cubeCtx.fillText('Y', ly[0], ly[1]);
    cubeCtx.fillText('Z', lz[0], lz[1]);
  };

  const syncPanelUi = () => {
    const matched = findMatchingPreset();

    // Update feature switch states
    for (const [id, btn] of swBtns) {
      const on = mode === 'factorial' && activeFeatures.has(id);
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }

    // Update preset chips
    for (const [id, btn] of presetBtns) {
      btn.classList.toggle('is-on', matched?.id === id);
    }

    // Update reversal proof card highlight
    const isReversalFamily = matched && (matched.id === 'F09' || matched.id === 'F21' || matched.id === 'F20' || matched.id === 'F29');
    revCard.classList.toggle('is-hot', Boolean(isReversalFamily));
    for (const rb of revBtns) {
      rb.classList.toggle('is-on', matched?.id === rb.dataset.revPreset);
    }

    // Config header badge
    if (matched) {
      cfgIdEl.textContent = `${matched.id} · 论文实测构型`;
    } else {
      const activeList = Array.from(activeFeatures).join('+') || 'Gyroid';
      cfgIdEl.textContent = `CUSTOM (${activeList})`;
    }

    // Verbatim KPI cards (NEVER fabricate missing metrics!)
    const cards: Array<{ label: string; value: string; hot?: boolean }> = [];
    if (matched) {
      if (matched.W50 !== null) {
        cards.push({ label: '压缩功 W₅₀ (模型能量单位)', value: matched.W50.toFixed(matched.id.startsWith('F') ? 2 : 1), hot: true });
      }
      if (matched.k0 !== null) {
        cards.push({ label: '初始刚度 k₀ (0–2%)', value: matched.k0.toFixed(1) });
      }
      if (matched.meanForce !== null) {
        cards.push({ label: '10%–40% 窗口均载', value: matched.meanForce.toFixed(1) });
      }
      if (matched.meanDiamondWeight !== null) {
        cards.push({ label: '3D 体积均权 w̄', value: `${matched.meanDiamondWeight.toFixed(2)}%` });
      }
      if (matched.elements !== null) {
        cards.push({ label: 'C3D4 有限元网格', value: matched.elements.toLocaleString('en-US') });
      }
      cards.push({ label: '对照结论', value: matched.deltaVsBase, hot: matched.id === 'F21' || matched.id === 'F29' });
      noteEl.textContent = matched.note;
    } else {
      cards.push({
        label: '当前激活特征',
        value: activeFeatures.size ? Array.from(activeFeatures).join(' + ') : '无（纯 Gyroid）',
        hot: true,
      });
      cards.push({
        label: '仿真指标状态',
        value: '自由探索组合（点上方论文预设查看实测值）',
      });
      noteEl.textContent = '实时按论文 Eq. (1)–(2) 与 Table A.1 计算解析混合场；33 构型全因子实测相对密度均控制在 50.27%–52.06%。';
    }

    kpisGrid.innerHTML = '';
    for (const c of cards.slice(0, 4)) {
      const box = document.createElement('div');
      box.className = 'fx-tpms-kpi';
      const l = document.createElement('span');
      l.className = 'fx-tpms-kpi-l';
      l.textContent = c.label;
      const v = document.createElement('span');
      v.className = c.hot ? 'fx-tpms-kpi-v is-sig' : 'fx-tpms-kpi-v';
      v.textContent = c.value;
      box.append(l, v);
      kpisGrid.appendChild(box);
    }

    // Active Table A.1 region equations display
    if (mode === 'pure-diamond') {
      formulaBox.textContent = 'w(x,y,z) ≡ 1  （纯 Diamond 基准 B1）';
    } else if (mode === 'planar-hybrid') {
      formulaBox.textContent = `${data.planarHybridFormulaText}  （z 轴平面过渡 B2）`;
    } else if (activeFeatures.size === 0) {
      formulaBox.textContent = 'w(x,y,z) ≡ 0  （纯 Gyroid 基准 B0）';
    } else {
      const eqLines: string[] = [];
      for (const id of activeFeatures) {
        eqLines.push(`${id}: ${data.regionFormulas[id][0]}${data.regionFormulas[id].length > 1 ? ` (×${data.regionFormulas[id].length})` : ''}`);
      }
      formulaBox.textContent = `Table A.1 q_ij: ${eqLines.join('  |  ')}`;
    }
  };

  const renderAll = () => {
    renderSlice();
    renderCube();
    syncPanelUi();
  };

  const applyPreset = (id: TpmsPreset['id'], sound = false) => {
    const p = data.presets.find((x) => x.id === id);
    if (!p) return;
    mode = p.mode;
    activeFeatures.clear();
    p.features.forEach((f) => activeFeatures.add(f));
    renderAll();
    if (sound) {
      playViewportScanSlash(sliceHost);
      playSlash();
      if ((id === 'F21' || id === 'F29') && !reduceMotion) {
        revCard.classList.remove('is-pulse');
        void revCard.offsetWidth;
        revCard.classList.add('is-pulse');
      }
    }
  };

  // Wire preset chips & reversal proof card buttons
  for (const [id, btn] of presetBtns) {
    btn.addEventListener('click', () => applyPreset(id, true));
  }
  for (const rb of revBtns) {
    rb.addEventListener('click', () => applyPreset(rb.dataset.revPreset as TpmsPreset['id'], true));
  }

  // Wire 5 feature toggle switches
  for (const [id, btn] of swBtns) {
    btn.addEventListener('click', () => {
      if (mode !== 'factorial') {
        mode = 'factorial';
        activeFeatures.clear();
      }
      if (activeFeatures.has(id)) activeFeatures.delete(id);
      else activeFeatures.add(id);
      playDetent();
      renderAll();
    });
  }

  // Wire slice plane toggle
  for (const btn of planeBtns) {
    btn.addEventListener('click', () => {
      const nextPlane = btn.dataset.plane as SlicePlane;
      if (nextPlane === slicePlane) return;
      slicePlane = nextPlane;
      for (const b of planeBtns) {
        const on = b.dataset.plane === slicePlane;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      }
      playDetent();
      renderSlice();
      renderCube();
    });
  }

  // Wire slice coordinate slider
  sliceSlider.addEventListener('input', () => {
    sweeping = false;
    syncSweepBtn();
    sliceCoord = Number(sliceSlider.value);
    renderSlice();
    renderCube();
  });

  const syncSweepBtn = () => {
    sweepBtn.textContent = sweeping ? '⏸ 暂停扫层' : '▶ 自动扫层';
    sweepBtn.classList.toggle('is-on', sweeping);
    sweepBtn.setAttribute('aria-pressed', String(sweeping));
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    if (destroyed || !sweeping || !isVisible || document.hidden || reduceMotion) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    sliceCoord += sweepDir * dt * 1.15;
    if (sliceCoord >= DOMAIN_HALF) {
      sliceCoord = DOMAIN_HALF;
      sweepDir = -1;
    } else if (sliceCoord <= -DOMAIN_HALF) {
      sliceCoord = -DOMAIN_HALF;
      sweepDir = 1;
    }
    sliceSlider.value = sliceCoord.toFixed(2);
    renderSlice();
    renderCube();
    rafId = requestAnimationFrame(tick);
  };

  const startSweepLoop = () => {
    if (!destroyed && sweeping && isVisible && !document.hidden && !reduceMotion && !rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  sweepBtn.addEventListener('click', () => {
    if (reduceMotion) return;
    sweeping = !sweeping;
    syncSweepBtn();
    playTick();
    if (sweeping) startSweepLoop();
    else stopLoop();
  });

  // Initial render
  renderAll();

  // Pause offscreen / tab hidden / reactive theme & resize
  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible && sweeping) startSweepLoop();
      else if (!isVisible) stopLoop();
    },
    { threshold: 0.01 }
  );
  visObserver.observe(root);

  const resizeObserver = new ResizeObserver(() => renderCube());
  resizeObserver.observe(cubeCanvas);

  const onThemeRefresh = () => {
    palette = readPalette(el);
    renderSlice();
    renderCube();
  };
  const themeObserver = new MutationObserver(onThemeRefresh);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'style'],
  });
  window.addEventListener('tmc:themechange', onThemeRefresh);

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else if (isVisible && sweeping) startSweepLoop();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return {
    setPreset(id: TpmsPreset['id']) {
      applyPreset(id, false);
    },
    refreshTheme() {
      onThemeRefresh();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      visObserver.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('tmc:themechange', onThemeRefresh);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      el.innerHTML = '';
    },
  };
}
