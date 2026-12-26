# `src/fx` — Signature Mechanical Motion Pieces

Self-contained, lazily importable TypeScript modules styled exclusively via CSS custom properties so they work seamlessly in both light (**制图纸**) and dark (**蓝图 / 夜班**) themes.

---

## Required CSS Variables

Both modules read these tokens (with safe light-theme fallbacks matching `design_brief.md §2`):

| Token | Light default | Blueprint-dark | Role |
|---|---|---|---|
| `--paper` | `#EEEBE4` | `#0E1620` | Drawing background / matte 3D surface base |
| `--ink` | `#14161A` | `#D8E2EC` | Primary contours, 3D technical edges, BOM rules |
| `--ink-2` | `#5B5F66` | `#7F93A8` | Secondary labels, centerlines, dimension extensions |
| `--rule` | `#14161A1F` | `#D8E2EC1F` | Drafting grid, table dividers |
| `--signal` | `#FF4F00` | `#FF6A1F` | Pitch circles, line of action, graphic borders/bars, active fill |
| `--signal-text` | `#A83200` | `#FF8747` | WCAG AA accessible accent text labels on `--paper` |
| `--signal-ink` | `#14161A` | `#0E1620` | High-contrast ink on `--signal` solid pills/buttons |
| `--fea-1`..`--fea-5` | `#2B59C3`..`#E5432A` | Same | Explode progress bar spectrum |

Theme reactivity is automatic: `model-exploder.ts` watches `document.documentElement` mutations (`data-theme`, `class`, `style`) and `prefers-color-scheme: dark` and live-recolors Three.js fills, edges, and datum axes. You can also call `handle.refreshTheme()` manually.

---

## 1. `src/fx/gear-intro.ts` — Parametric Involute Meshing Spur Gears Intro

Draws two true GB/T 1357 involute spur gears (`m = 4 mm`, `z₁ = 18`, `z₂ = 27`, `α = 20°`, `a = 90.00 mm`, `i = 1.500`), rotates them in exact conjugate mesh for one full pinion revolution (`θ₁ = 360°`, `θ₂ = -240°`), and disassembles / un-draws into the hero section.

- **Duration**: `2.05 s` (`≤ 2.2 s`) using `cubic-bezier(0.2, 0.7, 0, 1)` servo easing.
- **Dependencies**: Zero runtime dependencies (pure parametric SVG + `requestAnimationFrame`).
- **Skip & Persistence**: Top-right `跳过 SKIP ↗` button + `Escape` key; sets `localStorage['tmc-v7-gear-intro-seen'] = '1'` so repeat visits skip immediately.
- **Reduced Motion**: Resolves immediately under `prefers-reduced-motion: reduce`.

### API

```ts
import { runGearIntro, resetGearIntro, hasSeenGearIntro } from './fx/gear-intro';

// On page boot (mount overlay inside document.body or a dedicated root):
await runGearIntro(document.body);

// Optional "重播开场" button:
resetGearIntro();
await runGearIntro(document.body, { force: true, ignoreReducedMotion: true });
```

`GearIntroOptions`:
- `force?: boolean` — Play even if already recorded in `localStorage`.
- `storageKey?: string` — Override `localStorage` key (default `'tmc-v7-gear-intro-seen'`).
- `ignoreReducedMotion?: boolean` — Only for explicit user-triggered replay.
- `freezeAt?: number` — Debug/preview hook (`[0..1]`).

---

## 2. `src/fx/model-exploder.ts` — Three.js Scroll-Driven Exploded Assembly

Renders `public/models/gear-module.glb` with matte drafting fills + crisp `EdgesGeometry` outlines, dashed vertical assembly centerlines, live 3D→2D projected numbered BOM leader-line callouts (`01`–`08`) with collision avoidance, drag-rotate (`OrbitControls`), and a linked GB **明细表**.

- **Bundle Splitting**: `three`, `GLTFLoader`, and `OrbitControls` are **only** dynamically imported when the container comes within `400px` of the viewport (`IntersectionObserver`). Zero Three.js code enters the initial bundle.
- **Offscreen Pause**: Pauses `requestAnimationFrame` whenever the section leaves the viewport or the tab is hidden, and sleeps automatically once camera damping and explosion interpolation settle.
- **Reduced Motion**: Automatically switches to compact static layout at 72% exploded state (all 8 parts & BOM callouts clearly visible, zero scroll-hijacking or damping motion).
- **Disclaimer**: Always displays `示意模型：自制的参数化机械装配，仅用于演示交互，不是项目实物`.

### API

```ts
import { mountModelExploder } from './fx/model-exploder';
// Or lazily: const { mountModelExploder } = await import('./fx/model-exploder');

const sectionEl = document.getElementById('model-3d-root')!;
const exploder = mountModelExploder(sectionEl, {
  modelUrl: './models/gear-module.glb', // default
  // Optional overrides matching src/content.ts VIEWER_3D:
  // title: VIEWER_3D.title,
  // disclaimer: VIEWER_3D.disclaimer,
  // parts: VIEWER_3D.parts,
});

// Cleanup when unmounting:
exploder.destroy();
```

`ModelExploderOptions`:
- `modelUrl?: string` — Defaults to `'./models/gear-module.glb'`.
- `title?: string` — Defaults to `'齿轮传动关节模块'`.
- `eyebrow?: string` — Defaults to `'DWG // ASM-DEMO-01 · 3D EXPLODED VIEW'`.
- `disclaimer?: string` — Defaults to `'示意模型：自制的参数化机械装配，仅用于演示交互，不是项目实物'`.
- `parts?: readonly { key: GearPartKey; name: string; index?: number }[]` — Compatible directly with `VIEWER_3D.parts` from `src/content.ts`.
- `eager?: boolean` — Immediately load Three.js instead of waiting for near-viewport.
- `initialExplode?: number` — Initial explode factor `[0..1]`.
- `compact?: boolean` — Single-viewport height (no `210vh` sticky scroll runway).

### DOM / CSS Notes for Integrator (`builder`)

- Mount `mountModelExploder(el)` into a **non-`overflow: hidden` ancestor** so `position: sticky` works smoothly during desktop scroll! (`overflow-x: clip` on `body` is fine; avoid `overflow: hidden` on ancestors of the 3D section.)
- No external CSS import is required; both modules inject a single scoped `<style>` tag (`#fx-gear-intro-styles` / `#fx-model-exploder-styles`) on first use.
