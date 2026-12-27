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

## 1. `src/fx/hero-mechanism.ts` — Live 3D 4-DOF Robotic Arm Conveyor Sorting Cell

Zero-dependency 3D weak-perspective CAD engine rendered on a HiDPI `<canvas>` (no Three.js) depicting an automated 4-DOF robotic arm sorting workpieces off a moving 3D conveyor belt into two 3D bins:

- **3D CAD Renderer**: Right-handed Z-up 3D polyhedra with 3-face directional CAD shading, backface culling, painter's depth sorting, floor grid + `X/Y/Z` datum triad, projected drop shadows, and crisp ink edge outlines derived strictly from CSS vars (`--paper`, `--ink`, `--ink-2`, `--rule`, `--signal`, `--signal-text`, `--fea-*`).
- **Automated 3D Sorting Loop**: Motorized 3D conveyor with moving slats, end rollers, guide rails, pick stopper, and overhead `SCAN` optical laser arch; alternating Type-A machined steel prisms (`BIN-A`) and Type-B signal-orange cylinders (`BIN-B`) are scanned, clamped by the 3D 2-finger gripper, lifted & swept in 3D via exact analytical 4-DOF IK (`J1` waist yaw + `J2` shoulder + `J3` elbow + `J4` vertical wrist) with a glowing 3D TCP trail, and sorted into matching flashing bins.
- **Interactive & Guardrails**: Cursor hover over `el` orbits the 3D camera (`±9°` azimuth, `±5°` elevation) for true 3D depth parallax; `setScrollPhase(p)` gently tilts the 3D camera on scroll; live `J1 / J2 / J3 / TCP (X,Y,Z) / CONVEY|PICK|SORT-A|SORT-B` telemetry; auto-recolors on theme switch (`MutationObserver` + `tmc:themechange`); pauses `rAF` when offscreen/hidden; renders a crisp static 3D showcase frame under `prefers-reduced-motion: reduce`.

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

## 2. `src/fx/gear-intro.ts` — Rack-Coupled Key-Drop Mechanical Activation Intro

- **Phase 1 (0.00–0.38 s)**: Signal-orange chamfered Activation Block (`ACT·01`) drops under gravity (`t²`) down a vertical machined guide chute onto a spring-supported rack plunger head, emitting concentric CAD impact rings (`⊕ ENGAGED`) and flipping status `STANDBY → ACTIVATED`.
- **Phase 2 (0.38–2.02 s, 1.64 s continuous stroke)**: Vertical 20° toothed rack plunges continuously (`s: 0 → 63.0 mm`), compressing a 6-coil helical spring while driving parametric involute pinion `z₁ = 12` and flywheel gear `z₂ = 20` in strict zero-slip kinematic lockstep (`θ₁(t) = -s(t) / r₁`, `θ₂(t) = -(z₁ / z₂) · θ₁(t)`, `σH MESH` contact stress glow proportional to `|ds/dt|`). At bottom dead center (`s = 63.0 mm`, `RPM = 0`), the side detent snaps `LOCKED` and the flywheel cam striker arrives at `0°` to kick open the right-hand `RELEASE PAWL` (`RELEASE`).
- **Phase 3 (1.98–2.58 s)**: Mechanical axial split + left/right drafting-sheet shutters parting along a `--signal` cutting seam; fires `onRevealStart?.()` once right as shutters open (`exitRaw >= 0.18`, ~2.09 s), removes overlay with 0 ms post-wait on natural completion (120 ms fade only on manual early `Skip`/`ESC`), and bypasses immediately under `prefers-reduced-motion: reduce`.

### API

```ts
import { runGearIntro, resetGearIntro, hasSeenGearIntro } from './fx/gear-intro';

// Initial boot with zero-gap hero handoff:
await runGearIntro(document.body, {
  onRevealStart: () => { /* trigger hero drum roll & entrance */ },
});

// On-demand "激活开场" replay button:
await runGearIntro(document.body, { force: true, onRevealStart });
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
