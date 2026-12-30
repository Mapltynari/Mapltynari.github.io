/**
 * Atlus P3R / P5R-Inspired Kinetic Transitions (~4 KB, ZERO external deps)
 *
 * Pure geometric kinetic motion language tailored for mechanical engineering
 * drafting sheets — razor-sharp diagonal -14°/-16° parallelogram slashes,
 * three-stage "whip-in → clear readable micro-drift hold → crisp shear-out"
 * cadence, and slanted typographic cut-in ribbons.
 *
 * STRICT PALETTE RULE:
 * Styled exclusively via existing CSS custom properties (`--paper`, `--paper-2`,
 * `--ink`, `--ink-2`, `--rule`, `--signal`, `--signal-text`, `--signal-ink`).
 * Zero color drift, zero Persona IP/logos, WCAG AA contrast in both light and
 * dark cyanotype themes, 100% interruptible, instant bypass under
 * `prefers-reduced-motion: reduce`.
 */

export type DrawerSlashDirection = 'open' | 'close' | 'next' | 'prev';

export interface DrawerSlashOptions {
  /** Project drawing code, e.g. 'DWG-P01' */
  code: string;
  /** Project or sheet title, e.g. '移动双臂机器人' */
  title: string;
  /** Sweep direction: 'open' | 'next' whips L→R; 'close' | 'prev' whips R→L */
  direction?: DrawerSlashDirection;
  /** Invoked synchronously once full-viewport coverage is locked (~270 ms) */
  onMidpoint: () => void;
}

export interface ChapterCutInOptions {
  /** Two-digit sheet index, e.g. '04' */
  sheetNo: string;
  /** Chinese sheet title, e.g. '获奖明细表' */
  title: string;
  /** Optional concise English technical label */
  en?: string;
}

const STYLE_ID = 'fx-persona-transitions-styles';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function injectStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
/* ==========================================================================
   1. playDrawerSlash — 3-Blade -14deg Diagonal Slash (~1100ms, 3-Stage Cadence)
      0%–22% (~242ms) whip-in | 22%–76% (~594ms) readable hold | 76%–100% (~264ms) slice-out
   ========================================================================== */
.fx-ps-slash {
  position: fixed;
  inset: 0;
  z-index: 9800;
  overflow: hidden;
  pointer-events: auto;
  user-select: none;
  contain: layout style paint;
}

.fx-ps-slash.is-exiting {
  pointer-events: none;
}

.fx-ps-blade {
  position: absolute;
  top: -14vh;
  height: 128vh;
  will-change: transform;
  transform: translate3d(-130vw, 0, 0) skewX(-14deg);
}

/* Blade 1: Full-viewport drafting ink shield (guarantees zero-flicker swap) */
.fx-ps-blade--ink {
  left: -30vw;
  width: 160vw;
  background: var(--ink, #14161A);
  animation: fx-ps-ink-fwd 1100ms linear forwards;
}

/* Blade 2: Staggered drafting paper parallelogram wedge with fine grid ticks */
.fx-ps-blade--paper {
  left: 0;
  width: 34vw;
  background:
    repeating-linear-gradient(
      90deg,
      transparent 0 22px,
      var(--rule, rgba(20, 22, 26, 0.12)) 22px 23px
    ),
    var(--paper, #EEEBE4);
  border-left: 2px solid var(--signal, #FF4F00);
  border-right: 3px solid var(--signal, #FF4F00);
  animation: fx-ps-paper-fwd 1110ms linear forwards;
}

/* Blade 3: High-velocity safety-orange razor accent blade */
.fx-ps-blade--signal {
  left: 0;
  width: 14vw;
  min-width: 84px;
  background: var(--signal, #FF4F00);
  box-shadow: -8px 0 0 0 var(--paper, #EEEBE4);
  animation: fx-ps-signal-fwd 1105ms linear forwards;
}

/* Reverse direction ('close' | 'prev') */
.fx-ps-slash.is-rev .fx-ps-blade {
  transform: translate3d(130vw, 0, 0) skewX(-14deg);
}
.fx-ps-slash.is-rev .fx-ps-blade--ink {
  animation-name: fx-ps-ink-rev;
}
.fx-ps-slash.is-rev .fx-ps-blade--paper {
  animation-name: fx-ps-paper-rev;
}
.fx-ps-slash.is-rev .fx-ps-blade--signal {
  box-shadow: 8px 0 0 0 var(--paper, #EEEBE4);
  animation-name: fx-ps-signal-rev;
}

/* Bold slanted typographic cut-in ribbon whipping into clear center hold */
.fx-ps-ribbon-wrap {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.fx-ps-ribbon {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: clamp(10px, 1.4vw, 18px);
  max-width: min(92vw, 960px);
  padding: clamp(13px, 1.9vh, 22px) clamp(24px, 3.6vw, 48px) clamp(16px, 2.2vh, 25px);
  background: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
  border-top: 2px solid var(--paper, #EEEBE4);
  border-bottom: 2px solid var(--paper, #EEEBE4);
  box-shadow: 10px 10px 0 0 var(--paper, #EEEBE4);
  overflow: hidden;
  transform: translate3d(-110vw, 0, 0) skewX(-12deg);
  will-change: transform, opacity;
  animation: fx-ps-ribbon-fwd 1100ms linear forwards;
}

.fx-ps-slash.is-rev .fx-ps-ribbon {
  box-shadow: -10px 10px 0 0 var(--paper, #EEEBE4);
  transform: translate3d(110vw, 0, 0) skewX(-12deg);
  animation-name: fx-ps-ribbon-rev;
}

.fx-ps-code {
  flex: 0 0 auto;
  padding: 4px 10px;
  background: var(--ink, #14161A);
  color: var(--paper, #EEEBE4);
  font-family: 'Archivo', 'JetBrains Mono', ui-monospace, monospace;
  font-size: clamp(12px, 1.25vw, 16px);
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1.1;
}

.fx-ps-sep {
  flex: 0 0 auto;
  font-family: 'Archivo', 'JetBrains Mono', monospace;
  font-size: clamp(16px, 1.8vw, 24px);
  font-weight: 900;
  letter-spacing: -0.04em;
  color: var(--signal-ink, #14161A);
  opacity: 0.78;
  line-height: 1;
}

.fx-ps-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: 'Archivo', 'Smiley Sans', "PingFang SC", "Noto Sans SC", sans-serif;
  font-size: clamp(20px, 2.8vw, 38px);
  font-weight: 800;
  letter-spacing: 0.03em;
  color: var(--signal-ink, #14161A);
  line-height: 1.08;
}

/* Precision mechanical progress hairline sweeping along ribbon bottom during reading hold */
.fx-ps-ribbon-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: var(--paper, #EEEBE4);
  opacity: 0.5;
  pointer-events: none;
}

.fx-ps-ribbon-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: var(--ink, #14161A);
  transform-origin: left center;
  transform: scaleX(0);
  will-change: transform;
  animation: fx-ps-ribbon-progress 1100ms linear forwards;
}

.fx-ps-slash.is-rev .fx-ps-ribbon-bar {
  transform-origin: right center;
}

/* Forward (L → R) 3-stage keyframes: 0-22% whip-in, 22-76% readable hold, 76-100% slice-out */
@keyframes fx-ps-ink-fwd {
  0% {
    transform: translate3d(-128vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  20% {
    transform: translate3d(0vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  78% {
    transform: translate3d(0vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(130vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-paper-fwd {
  0% {
    transform: translate3d(-60vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  22% {
    transform: translate3d(11vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(15vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(134vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-signal-fwd {
  0% {
    transform: translate3d(-35vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  22% {
    transform: translate3d(52vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(56vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(136vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-ribbon-fwd {
  0% {
    transform: translate3d(-98vw, 0, 0) skewX(-12deg);
    opacity: 0;
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  10% {
    opacity: 1;
  }
  22% {
    transform: translate3d(-1.5vw, 0, 0) skewX(-12deg);
    opacity: 1;
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(1.5vw, 0, 0) skewX(-12deg);
    opacity: 1;
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  92% {
    opacity: 1;
  }
  100% {
    transform: translate3d(108vw, 0, 0) skewX(-12deg);
    opacity: 0;
  }
}

/* Reverse (R → L) 3-stage keyframes */
@keyframes fx-ps-ink-rev {
  0% {
    transform: translate3d(128vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  20% {
    transform: translate3d(0vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  78% {
    transform: translate3d(0vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(-130vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-paper-rev {
  0% {
    transform: translate3d(126vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  22% {
    transform: translate3d(55vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(51vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(-66vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-signal-rev {
  0% {
    transform: translate3d(128vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  22% {
    transform: translate3d(34vw, 0, 0) skewX(-14deg);
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(30vw, 0, 0) skewX(-14deg);
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(-44vw, 0, 0) skewX(-14deg);
  }
}

@keyframes fx-ps-ribbon-rev {
  0% {
    transform: translate3d(98vw, 0, 0) skewX(-12deg);
    opacity: 0;
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  10% {
    opacity: 1;
  }
  22% {
    transform: translate3d(1.5vw, 0, 0) skewX(-12deg);
    opacity: 1;
    animation-timing-function: linear;
  }
  76% {
    transform: translate3d(-1.5vw, 0, 0) skewX(-12deg);
    opacity: 1;
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  92% {
    opacity: 1;
  }
  100% {
    transform: translate3d(-108vw, 0, 0) skewX(-12deg);
    opacity: 0;
  }
}

@keyframes fx-ps-ribbon-progress {
  0%, 20% {
    transform: scaleX(0);
    animation-timing-function: linear;
  }
  76%, 100% {
    transform: scaleX(1);
  }
}

/* ==========================================================================
   2. playChapterCutIn — Non-Blocking Upper-Right P3R Kinetic Sheet Cut-In (~1550ms)
      0%–14% (~217ms) whip-in | 14%–82% (~1054ms) readable hold | 82%–100% (~279ms) shear-out
   ========================================================================== */
.fx-ps-cutin {
  position: fixed;
  top: clamp(58px, 8vh, 84px);
  right: clamp(14px, 2.4vw, 32px);
  z-index: 9500;
  pointer-events: none;
  user-select: none;
  max-width: calc(100vw - 28px);
  contain: layout style;
  will-change: transform, opacity;
  animation: fx-ps-cutin-run 1550ms linear forwards;
}

.fx-ps-cutin-body {
  position: relative;
  display: flex;
  align-items: stretch;
  background: var(--ink, #14161A);
  color: var(--paper, #EEEBE4);
  transform: skewX(-14deg);
  border: 1px solid var(--paper, #EEEBE4);
  box-shadow: 6px 6px 0 0 var(--signal, #FF4F00);
  overflow: hidden;
}

.fx-ps-cutin-slash {
  width: 10px;
  flex: 0 0 auto;
  background: var(--signal, #FF4F00);
}

.fx-ps-cutin-inner {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 18px 9px 14px;
  transform: skewX(6deg);
}

.fx-ps-cutin-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'Archivo', 'JetBrains Mono', ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1.1;
}

.fx-ps-cutin-badge {
  padding: 2px 6px;
  background: var(--signal, #FF4F00);
  color: var(--signal-ink, #14161A);
}

.fx-ps-cutin-en {
  color: var(--paper, #EEEBE4);
  opacity: 0.72;
}

.fx-ps-cutin-title {
  font-family: 'Smiley Sans', 'Archivo', "PingFang SC", "Noto Sans SC", sans-serif;
  font-size: clamp(16px, 1.8vw, 22px);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--paper, #EEEBE4);
  line-height: 1.15;
  white-space: nowrap;
}

.fx-ps-cutin-rule {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--signal, #FF4F00);
  transform-origin: left center;
  animation: fx-ps-cutin-rule 1550ms linear forwards;
}

@keyframes fx-ps-cutin-run {
  0% {
    transform: translate3d(118%, 0, 0);
    opacity: 0;
    animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  }
  14% {
    transform: translate3d(0, 0, 0);
    opacity: 1;
    animation-timing-function: linear;
  }
  82% {
    transform: translate3d(-6px, 0, 0);
    opacity: 1;
    animation-timing-function: cubic-bezier(0.7, 0, 0.84, 0);
  }
  100% {
    transform: translate3d(124%, -4px, 0);
    opacity: 0;
  }
}

@keyframes fx-ps-cutin-rule {
  0%, 12% {
    transform: scaleX(0);
    animation-timing-function: linear;
  }
  82%, 100% {
    transform: scaleX(1);
  }
}

/* ==========================================================================
   3. playViewportScanSlash — Brisk -16deg Optical Razor Scanline (~340ms)
   ========================================================================== */
.fx-ps-scan-host {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  z-index: 30;
  contain: layout style;
}

.fx-ps-scan-beam {
  position: absolute;
  top: -30%;
  left: -25%;
  width: 68px;
  height: 160%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--signal, #FF4F00) 28%, transparent) 62%,
    var(--signal, #FF4F00) 86%,
    var(--paper, #EEEBE4) 94%,
    transparent 100%
  );
  transform: skewX(-16deg);
  will-change: left, opacity;
  animation: fx-ps-scan-sweep 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.fx-ps-scan-beam::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 5px;
  width: 3px;
  background: var(--signal, #FF4F00);
}

@keyframes fx-ps-scan-sweep {
  0%   { left: -24%; opacity: 0.3; }
  16%  { opacity: 1; }
  84%  { opacity: 0.96; }
  100% { left: 118%; opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .fx-ps-slash,
  .fx-ps-cutin,
  .fx-ps-scan-host {
    display: none !important;
  }
}
`;
  document.head.appendChild(style);
}

/* --------------------------------------------------------------------------
 * 1. playDrawerSlash
 * -------------------------------------------------------------------------- */

interface ActiveSlashState {
  root: HTMLDivElement;
  midTimer: number;
  exitTimer: number;
  endTimer: number;
  midpointCalled: boolean;
  onMidpoint: () => void;
  resolve: () => void;
}

let activeSlash: ActiveSlashState | null = null;

function cancelActiveSlash(): void {
  if (!activeSlash) return;
  const prev = activeSlash;
  activeSlash = null;
  window.clearTimeout(prev.midTimer);
  window.clearTimeout(prev.exitTimer);
  window.clearTimeout(prev.endTimer);
  if (!prev.midpointCalled) {
    prev.midpointCalled = true;
    try {
      prev.onMidpoint();
    } catch (err) {
      console.error('[fx/persona-transitions] interrupted onMidpoint error:', err);
    }
  }
  prev.root.remove();
  prev.resolve();
}

/**
 * Fires 3 staggered razor-sharp `-14deg` parallelogram blades (`--ink`, `--paper`,
 * `--signal`) plus a slanted `${code} // ${title}` typographic ribbon with a
 * three-stage P3R/P5R cadence (~1100 ms total: ~242 ms whip-in, ~594 ms clear
 * readable hold with bottom hairline progress bar, ~264 ms crisp slice-out).
 * Invokes `opts.onMidpoint()` at full coverage (~270 ms), sets
 * `pointer-events: none` right before exit (~820 ms), and stays 100%
 * interruptible under rapid clicks; synchronous bypass under reduced motion.
 */
export function playDrawerSlash(opts: DrawerSlashOptions): Promise<void> {
  cancelActiveSlash();

  if (typeof document === 'undefined' || prefersReducedMotion()) {
    opts.onMidpoint();
    return Promise.resolve();
  }

  injectStyles();

  // Defensive sweep: guarantee zero orphaned slash overlays in DOM
  document.querySelectorAll('[data-fx-drawer-slash]').forEach((node) => node.remove());

  const isRev = opts.direction === 'close' || opts.direction === 'prev';

  const root = document.createElement('div');
  root.className = isRev ? 'fx-ps-slash is-rev' : 'fx-ps-slash';
  root.setAttribute('data-fx-drawer-slash', '1');
  root.setAttribute('aria-hidden', 'true');

  const bladeInk = document.createElement('div');
  bladeInk.className = 'fx-ps-blade fx-ps-blade--ink';

  const bladePaper = document.createElement('div');
  bladePaper.className = 'fx-ps-blade fx-ps-blade--paper';

  const bladeSignal = document.createElement('div');
  bladeSignal.className = 'fx-ps-blade fx-ps-blade--signal';

  const ribbonWrap = document.createElement('div');
  ribbonWrap.className = 'fx-ps-ribbon-wrap';

  const ribbon = document.createElement('div');
  ribbon.className = 'fx-ps-ribbon';

  const codeEl = document.createElement('span');
  codeEl.className = 'fx-ps-code';
  codeEl.textContent = opts.code;

  const sepEl = document.createElement('span');
  sepEl.className = 'fx-ps-sep';
  sepEl.textContent = '//';

  const titleEl = document.createElement('span');
  titleEl.className = 'fx-ps-title';
  titleEl.textContent = opts.title;

  const ribbonTrack = document.createElement('div');
  ribbonTrack.className = 'fx-ps-ribbon-track';

  const ribbonBar = document.createElement('div');
  ribbonBar.className = 'fx-ps-ribbon-bar';

  ribbon.append(codeEl, sepEl, titleEl, ribbonTrack, ribbonBar);
  ribbonWrap.appendChild(ribbon);
  root.append(bladeInk, bladePaper, bladeSignal, ribbonWrap);
  document.body.appendChild(root);

  return new Promise<void>((resolve) => {
    const state: ActiveSlashState = {
      root,
      midTimer: 0,
      exitTimer: 0,
      endTimer: 0,
      midpointCalled: false,
      onMidpoint: opts.onMidpoint,
      resolve,
    };
    activeSlash = state;

    // Trigger underlying drawer swap once full coverage is locked (~270 ms)
    state.midTimer = window.setTimeout(() => {
      if (activeSlash !== state) return;
      state.midpointCalled = true;
      try {
        state.onMidpoint();
      } catch (err) {
        console.error('[fx/persona-transitions] onMidpoint error:', err);
      }
    }, 270);

    // Release pointer interception right as exit slice begins (~820 ms)
    state.exitTimer = window.setTimeout(() => {
      if (activeSlash !== state) return;
      root.classList.add('is-exiting');
    }, 820);

    // Cleanly remove overlay DOM after exit slice completes (~1130 ms)
    state.endTimer = window.setTimeout(() => {
      if (activeSlash !== state) return;
      activeSlash = null;
      root.remove();
      resolve();
    }, 1130);
  });
}

/* --------------------------------------------------------------------------
 * 2. playChapterCutIn
 * -------------------------------------------------------------------------- */

interface ActiveCutInState {
  root: HTMLDivElement;
  timer: number;
}

let activeCutIn: ActiveCutInState | null = null;

/**
 * Fires a non-blocking (`pointer-events: none`) P3R-style slanted kinetic banner
 * (`SHEET 04 // 获奖明细表`) at upper-right for ~1550 ms (~1054 ms clear reading
 * window), then shears cleanly out. Interruptible on rapid clicks; no-op under
 * `prefers-reduced-motion: reduce`.
 */
export function playChapterCutIn(opts: ChapterCutInOptions): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;

  if (activeCutIn) {
    window.clearTimeout(activeCutIn.timer);
    activeCutIn.root.remove();
    activeCutIn = null;
  }
  document.querySelectorAll('[data-fx-chapter-cutin]').forEach((node) => node.remove());

  injectStyles();

  const root = document.createElement('div');
  root.className = 'fx-ps-cutin';
  root.setAttribute('data-fx-chapter-cutin', '1');
  root.setAttribute('aria-hidden', 'true');

  const body = document.createElement('div');
  body.className = 'fx-ps-cutin-body';

  const slash = document.createElement('div');
  slash.className = 'fx-ps-cutin-slash';

  const inner = document.createElement('div');
  inner.className = 'fx-ps-cutin-inner';

  const top = document.createElement('div');
  top.className = 'fx-ps-cutin-top';

  const badge = document.createElement('span');
  badge.className = 'fx-ps-cutin-badge';
  badge.textContent = `SHEET ${opts.sheetNo}`;
  top.appendChild(badge);

  if (opts.en) {
    const enEl = document.createElement('span');
    enEl.className = 'fx-ps-cutin-en';
    enEl.textContent = opts.en;
    top.appendChild(enEl);
  }

  const titleEl = document.createElement('div');
  titleEl.className = 'fx-ps-cutin-title';
  titleEl.textContent = opts.title;

  const rule = document.createElement('div');
  rule.className = 'fx-ps-cutin-rule';

  inner.append(top, titleEl);
  body.append(slash, inner, rule);
  root.appendChild(body);
  document.body.appendChild(root);

  const state: ActiveCutInState = {
    root,
    timer: 0,
  };
  activeCutIn = state;

  state.timer = window.setTimeout(() => {
    if (activeCutIn === state) activeCutIn = null;
    root.remove();
  }, 1580);
}

/* --------------------------------------------------------------------------
 * 3. playViewportScanSlash
 * -------------------------------------------------------------------------- */

const activeScans = new WeakMap<HTMLElement, { host: HTMLDivElement; timer: number }>();

/**
 * Fires a brisk ~340 ms diagonal `-16deg` optical razor scanline (`--signal` core
 * + sheen) clipped cleanly inside `container`. Interruptible; no-op under
 * `prefers-reduced-motion: reduce`.
 */
export function playViewportScanSlash(container: HTMLElement): void {
  if (typeof document === 'undefined' || !container || !container.isConnected) return;
  if (prefersReducedMotion()) return;

  injectStyles();

  const prev = activeScans.get(container);
  if (prev) {
    window.clearTimeout(prev.timer);
    prev.host.remove();
    activeScans.delete(container);
  }

  // Ensure the host establishes a positioning context without shifting layout
  const cs = window.getComputedStyle(container);
  if (cs.position === 'static') {
    container.style.position = 'relative';
  }

  const host = document.createElement('div');
  host.className = 'fx-ps-scan-host';
  host.setAttribute('data-fx-scan-slash', '1');
  host.setAttribute('aria-hidden', 'true');

  const beam = document.createElement('div');
  beam.className = 'fx-ps-scan-beam';
  host.appendChild(beam);
  container.appendChild(host);

  const timer = window.setTimeout(() => {
    const cur = activeScans.get(container);
    if (cur && cur.host === host) activeScans.delete(container);
    host.remove();
  }, 365);

  activeScans.set(container, { host, timer });
}
