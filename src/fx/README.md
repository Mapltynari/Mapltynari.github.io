# `src/fx` — DWG v8 Kinetic Mechanical Workbench

Self-contained, lazily importable TypeScript modules styled exclusively via CSS custom properties so they work seamlessly in both light (**制图纸**) and dark (**蓝图 / 夜班**) themes.

---

## Required CSS Variables

All modules read these tokens (with safe light-theme fallbacks):

| Token | Light default | Blueprint-dark | Role |
|---|---|---|---|
| `--paper` / `--paper-2` | `#EEEBE4` / `#E4E0D6` | `#0B1522` / `#101E30` | Drawing background / matte 3D surface base |
| `--ink` | `#14161A` | `#E2EEF8` | Primary contours, 3D technical edges, BOM rules |
| `--ink-2` | `#5B5F66` | `#7F93A8` | Secondary labels, centerlines, dimension extensions |
| `--rule` | `#14161A1F` | `#D8E2EC1F` | Drafting grid, table dividers |
| `--signal` | `#FF4F00` | `#FF6A1F` | Pitch circles, active switches, Diamond regions, accents |
| `--signal-text` | `#A83200` | `#FF8747` | WCAG AA accessible accent text labels on `--paper` |
| `--signal-ink` | `#14161A` | `#0E1620` | High-contrast ink on `--signal` solid pills/buttons |
| `--fea-1`..`--fea-5` | `#2B59C3`..`#E5432A` | Same | Gyroid-to-Diamond ramp, FEA shading & progress bar |

---

## 1. `src/fx/tpms-lab.ts` — LIVE Gyroid–Diamond Hybrid TPMS Implicit-Surface Lab

Implements the exact analytical equations from Eq. (1)–(2) & Appendix Table A.1 (`[-2.5, 2.5]³`, 5×5×5 periods) on a HiDPI Canvas 2D + 3D isometric wireframe cube:
- 5 tactile feature switches (`V/H/C/R/X`), 8 verbatim paper presets (`B0`, `B1`, `B2`, `F09`, `F21`, `F20`, `F29`, `F31`), `X–Y` / `X–Z` plane toggle, slice slider + `▶ 自动扫层` CT-scan sweep, and interactive `C × R` Non-Additive Sign-Reversal Proof Card (`+8.9% → −5.3%`, `I_W = −128.54`, `η_I = −13.0%`, `85.7% > 20%`).
- Zero external deps; strictly lazy-importable; pauses when offscreen/hidden; reduced-motion safe.

```ts
const { mountTpmsLab } = await import('./fx/tpms-lab');
const lab = mountTpmsLab(containerEl, { data: TPMS_LAB_DATA });
// lab.setPreset('F29'); lab.destroy();
```

---

## 2. `src/fx/persona-transitions.ts` — P3R / P5R-Inspired Kinetic Transitions

Zero-dependency (~3.5 KB), CSS-variable-only kinetic transition primitives using razor-sharp diagonal `-14°` / `-16°` parallelogram slashes, whip-and-arrest easing (`cubic-bezier(0.16, 1, 0.3, 1)`), 100% rapid-click interruptibility, and instant bypass under `prefers-reduced-motion: reduce`:

- `playDrawerSlash({ code, title, direction?, onMidpoint }): Promise<void>` — 3 staggered `-14deg` parallelogram blades (`--ink`, `--paper`, `--signal`) + slanted `${code} // ${title}` ribbon (`~360 ms` total). Calls `onMidpoint()` at exact full coverage (`~158 ms`) and switches to `pointer-events: none` during exit.
- `playChapterCutIn({ sheetNo, title, en? }): void` — Non-blocking (`pointer-events: none`) upper-right slanted banner (`SHEET 04 // 获奖明细表`, `~680 ms`), cleanly removed on completion or replaced on rapid clicks.
- `playViewportScanSlash(container): void` — Brisk `~280 ms` `-16deg` optical razor scanline clipped inside `container` (auto-wired into `model-exploder.ts` render-mode switches and `tpms-lab.ts` preset switches).

---

## 3. `src/fx/mech-audio.ts` — Procedural Web Audio Tactile Mechanical Soundscape

Zero-asset Web Audio synthesizer (~2.5 KB) producing dry precision-instrument clicks:
- `isSoundEnabled()`, `setSoundEnabled(on)`, `toggleSound()` — **OFF by default**, persisted only when enabled.
- `playTick()`, `playDetent()`, `playShutter()`, `playClack()`, `playFeed()`, `playSlash()` (~170 ms pressurized air-blade whoosh + machined steel detent snap).

---

## 4. `src/fx/hero-mechanism.ts` — Playable 3D 4-DOF Robotic Arm Conveyor Sorting Cell

Zero-dependency 3D weak-perspective Canvas 2D CAD cell with moving conveyor slats, `SCAN` optical laser arch, `BIN-A` / `BIN-B`, exact 3D 4-DOF IK arm, and strict `0.000 px` layout-locked containment:
- **Playable**: Click the 3D canvas or `[+ 投料]` micro-button to drop new workpieces onto the belt (with landing ripple + on-canvas `A:00 B:00` counter + `playFeed()`), and `[1×/2×]` speed toggle.
- Pointer hover orbits camera (`±9°` az, `±5°` el); `setScrollPhase(p)` tilts gently on scroll.

---

## 5. `src/fx/model-exploder.ts` — 3-Mode 3D CAD Inspection Workbench + Meshed Gear Drive

Dynamically imports `three`, `GLTFLoader`, and `OrbitControls` near viewport (0 bytes in initial bundle):
- **3 Render Modes**: `CAD 线稿` | `X光透视` | `FEA 着色` (with explicit `FEA 视觉着色（示意着色，非实测仿真）` legend).
- **Synchronized 2:1 Gear Drive (`联动运转`)**: Rotates pinion around its true `(44, y, 0)` axis at `-2×` while driving large gear & output shaft at `+1×`.
- **BOM Click Focus**: Clicking a BOM row smoothly focuses the 3D camera onto that part (yielding to drag); right-hand `显示/隐藏` pill toggles visibility.

---

## 6. `src/fx/gear-intro.ts` — Rack-Coupled Key-Drop Mechanical Activation Intro

3-phase exact zero-slip rack-and-pinion + involute gear train intro (`~2.58 s`, `s: 0 → 63.0 mm`, `θ₁(t) = -s(t)/r₁`, `θ₂(t) = -(z₁/z₂)·θ₁(t)`), playing on every visit, skippable via button/`ESC`, firing `onRevealStart?.()` once at shutter split (`exitRaw >= 0.18`), and 0 ms post-wait on natural completion.
