import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReducedMotion } from './dom';
import { registerScrollController, scrollToTarget } from './scroll-bus';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance: Lenis | null = null;
let tickerFn: ((time: number) => void) | null = null;

export function initKineticScroll(): () => void {
  const reduced = prefersReducedMotion();
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!reduced && isFinePointer) {
    lenisInstance = new Lenis({
      lerp: 0.11,
      wheelMultiplier: 1.05,
      smoothWheel: true,
      autoRaf: false,
      prevent: (node) => Boolean(node.closest('#project-drawer, #drawer-body, #lightbox, #cmd-palette, #cmdp-list')),
      virtualScroll: ({ event }) => {
        const target = event.target;
        if (target instanceof Element && target.closest('#project-drawer, #drawer-body, #lightbox, #cmd-palette, #cmdp-list')) {
          return false;
        }
        return true;
      },
    });

    lenisInstance.on('scroll', () => {
      ScrollTrigger.update();
    });

    tickerFn = (time: number) => {
      lenisInstance?.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    registerScrollController({
      pause: () => lenisInstance?.stop(),
      resume: () => lenisInstance?.start(),
      scrollTo: (el) => lenisInstance?.scrollTo(el, { offset: -76, duration: 0.9 }),
    });
  }

  // Smooth anchor clicks through Lenis when active
  const onAnchorClick = (e: MouseEvent) => {
    const link = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#sheet-"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.length < 2) return;
    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
  };
  document.addEventListener('click', onAnchorClick);

  // Live Vernier Caliper Ruler Telemetry
  const ticksEl = document.getElementById('vernier-ticks');
  const cursorEl = document.getElementById('vernier-cursor');
  const yEl = document.getElementById('vernier-y');
  const velEl = document.getElementById('vernier-vel');
  const notches = Array.from(document.querySelectorAll<HTMLElement>('[data-vernier-notch]'));

  let lastY = window.scrollY;
  let lastT = performance.now();
  let decayTimer = 0;
  let rafId = 0;

  const updateNotchPositions = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    notches.forEach((n) => {
      const id = n.dataset.vernierNotch;
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      const pct = Math.min(100, Math.max(0, (el.offsetTop / maxScroll) * 100));
      n.style.left = `${pct.toFixed(1)}%`;
    });
  };

  const renderVernier = (forceZeroVel = false) => {
    rafId = 0;
    const now = performance.now();
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (y / maxScroll) * 100));

    const dt = Math.max(16, now - lastT);
    const velPxPerSec = forceZeroVel ? 0 : Math.min(999, Math.round((Math.abs(y - lastY) / dt) * 1000 * 0.264));
    lastY = y;
    lastT = now;

    if (cursorEl) {
      cursorEl.style.left = `${pct.toFixed(2)}%`;
    }
    if (ticksEl && !reduced) {
      ticksEl.style.backgroundPositionX = `${(-y * 0.25).toFixed(1)}px`;
    }
    if (yEl) {
      // Convert px to engineering mm scale (96dpi ~ 0.2646 mm/px)
      const mm = (y * 0.2646).toFixed(1).padStart(6, '0');
      yEl.textContent = `Y ${mm} mm`;
    }
    if (velEl) {
      velEl.textContent = `VEL ${String(velPxPerSec).padStart(3, '0')} mm/s`;
    }
  };

  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(() => renderVernier(false));
    if (decayTimer) window.clearTimeout(decayTimer);
    decayTimer = window.setTimeout(() => renderVernier(true), 140);
  };

  const onResize = () => {
    updateNotchPositions();
    renderVernier(true);
    ScrollTrigger.refresh();
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  updateNotchPositions();
  renderVernier(true);

  return () => {
    document.removeEventListener('click', onAnchorClick);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    if (rafId) cancelAnimationFrame(rafId);
    if (decayTimer) window.clearTimeout(decayTimer);
    if (tickerFn) gsap.ticker.remove(tickerFn);
    lenisInstance?.destroy();
    lenisInstance = null;
    tickerFn = null;
    registerScrollController(null);
  };
}
