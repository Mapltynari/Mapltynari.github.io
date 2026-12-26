# `src/fx` — Signature Kinetic Mechanical Pieces

Self-contained, lazily importable TypeScript modules styled exclusively via CSS custom properties so they work seamlessly in both light (**制图纸**) and dark (**蓝图 / 夜班**) themes.

---

## Required CSS Variables

All modules read these tokens (with safe light-theme fallbacks):

| Token | Light default | Blueprint-dark | Role |
|---|---|---|---|
| `--paper` | `#EEEBE4` | `#0E1620` | Drawing background / matte 3D surface base |
| `--ink` | `#14161A` | `#D8E2EC` | Primary contours, 3D technical edges, BOM rules |
| `--ink-2` | `#5B5F66` | `#7F93A8` | Secondary labels, centerlines, dimension extensions |
| `--rule` | `#14161A1F` | `#D8E2EC1F` | Drafting grid, table dividers |
| `--signal` | `#FF4F00` | `#FF6A1F` | Pitch circles, line of action, graphic borders/bars, active fill |
| `--signal-text` | `#A83200` | `#FF8747` | WCAG AA accessible accent text labels on `--paper` |
| `--signal-ink` | `#14161A` | `#0E1620` | High-contrast ink on `--signal` solid pills/buttons |
| `--fea-1`..`--fea-5` | `#2B59C3`..`#E5432A` | Same | FEA contact-stress arc & explode progress spectrum |

Theme reactivity is automatic: `model-exploder.ts` watches `document.documentElement` mutations (`data-theme`, `class`, `style`) and `prefers-color-scheme: dark` and live-recolors Three.js fills, edges, and axial guide lines.

---

## 1. `src/fx/hero-mechanism.ts` — Live Interactive 3-DOF Articulated Robotic Arm (IK Loop)

Planar 3-DOF articulated robotic arm (`BASE // J0` bolted flanged pedestal on 45° hatched ground datum, `J1` shoulder harmonic drive, tapered machined upper arm `L₁ = 98` with lightening holes, `J2` elbow, slender forearm `L₂ = 90`, `J3` vertical wrist + animated 2-finger parallel gripper) solved via exact analytical 2-link elbow-up Inverse Kinematics:

- **Autonomous Pick-and-Place Loop**: Smooth quintic S-curve cycle picking a `--signal`-accented workpiece between `STA-A` and `STA-B` with fading TCP locus trail, `v_TCP` velocity vector, `J1`/`J2` angle arcs, dashed `Rmax` workspace arc, and live `θ₁ / θ₂ / TCP (X,Y) / CLAMP|OPEN` telemetry.
- **Interactive**: Hovering directly over `el` smoothly tracks a clamped target reticle `⌖` inside the reachable workspace and blends back into the autonomous loop on pointer leave; `setScrollPhase(p)` gently modulates cycle phase on scroll.
- **Performance & A11y**: Zero external deps; pauses `rAF` when offscreen or hidden; renders a crisp static mid-transfer CAD drawing (0 `rAF`) under `prefers-reduced-motion: reduce`.

### API

```ts
import { mountHeroMechanism } from './fx/hero-mechanism';

const mech = mountHeroMechanism(bayEl, { interactionRoot: heroSectionEl });
// Inside scroll handler / ScrollTrigger onUpdate:
mech.setScrollPhase(progress);
// On teardown:
mech.destroy();
```

---

## 2. `src/fx/gear-intro.ts` — 3-Phase Cinematic Involute Gear Intro

- **Phase 1 (0–0.45 s)**: Plotter-pen `stroke-dashoffset` draw-in of centerlines, pitch circles, true GB/T 1357 involute spur gears (`m = 4`, `z₁ = 18`, `z₂ = 27`, `α = 20°`, `a = 90.00 mm`, `i = 1.500`), and spec tick-in.
- **Phase 2 (0.45–1.55 s)**: Full pinion revolution (`θ₁ = 360°`, `θ₂ = -240°`) with animated FEA Hertzian contact-stress arc along the `20°` line of action and live `RPM` telemetry.
- **Phase 3 (1.55–2.22 s)**: Mechanical radial split disassembly + left/right drafting-sheet shutters parting along a `--signal` cutting seam into the hero.
- **Skip / Replay / Reduced Motion**: Skippable via button or `ESC`; plays once via `localStorage['tmc-v7-gear-intro-seen']`; pass `{ force: true }` to replay on demand; bypassed under `prefers-reduced-motion: reduce`.

### API

```ts
import { runGearIntro, resetGearIntro, hasSeenGearIntro } from './fx/gear-intro';

// Initial boot (plays once per visitor):
await runGearIntro(document.body);

// On-demand "重播开场" button:
await runGearIntro(document.body, { force: true });
```

---

## 3. `src/fx/model-exploder.ts` — Three.js Scroll-Driven Exploded Assembly

- **Staggered mechanical disassembly order**: bolts (`08`) → transparent cover (`07`) → pinion (`06`) & gear (`05`) → bearing (`03`) & housing (`02`) → output shaft (`04`).
- **Scroll-choreographed 3/4 camera arc**: sweeps smoothly with scroll progress and yields immediately when the user drags `OrbitControls` (`重置视角` restores the arc).
- **3D axial assembly guide lines**: dashed vertical main shaft axis, pinion axis + radial bridge, and 6 exact `r = 44 mm` bolt drop guide lines.
- **BOM hover X-ray spotlight**: hovering/focusing a BOM row or callout highlights that part in `--signal` and ghosts the rest so internal gears/bearings are cleanly inspectable.
- **Auto-orbit toggle**: `自动巡航` / `暂停巡航` control in the bottom toolbar.
- **Bundle Splitting**: `three`, `GLTFLoader`, and `OrbitControls` are strictly dynamically imported near viewport (`IntersectionObserver`, `rootMargin: 400px`); pauses `rAF` when offscreen/hidden/settled.

### API

```ts
import { mountModelExploder } from './fx/model-exploder';

const exploder = mountModelExploder(sectionEl, {
  modelUrl: './models/gear-module.glb',
  // title, eyebrow, parts, eager, initialExplode, compact
  // disclaimer?: string is retained as an optional no-op for compatibility
});

exploder.setExplode(0.8);
exploder.refreshTheme();
exploder.destroy();
```
