import { prefersReducedMotion } from './dom';

/**
 * Coordinates:
 * 1) Anchor #2: Dimension-line SVG stroke draw-in
 * 2) Anchor #3: Section-cut image reveals
 * 3) Scroll-triggered internship metric counters
 * 4) Subtle Archivo variable font width modulation on scroll
 */
export function initScrollReveals(): () => void {
  const reduced = prefersReducedMotion();
  const dividers = Array.from(document.querySelectorAll<HTMLElement>('[data-dim-divider]'));
  const cuts = Array.from(document.querySelectorAll<HTMLElement>('[data-sec-cut]'));
  const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count-target]'));

  if (reduced) {
    dividers.forEach((el) => el.classList.add('is-drawn'));
    cuts.forEach((el) => el.classList.add('is-revealed'));
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;

        if (el.hasAttribute('data-dim-divider')) {
          el.classList.add('is-drawn');
          io.unobserve(el);
        } else if (el.hasAttribute('data-sec-cut')) {
          el.classList.add('is-revealed');
          io.unobserve(el);
        } else if (el.hasAttribute('data-count-target')) {
          animateCounter(el);
          io.unobserve(el);
        }
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
  );

  dividers.forEach((el) => io.observe(el));
  cuts.forEach((el) => io.observe(el));
  counters.forEach((el) => io.observe(el));

  // Subtle Archivo variable font width shift on hero EN display text
  const heroEn = document.querySelector<HTMLElement>('.hero__name-en');
  let rafId = 0;
  const onScroll = () => {
    if (!heroEn || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const t = Math.min(1, Math.max(0, window.scrollY / 600));
      const wdth = 122 - t * 24; // 122 -> 98 smoothly
      heroEn.style.setProperty('--en-wdth', wdth.toFixed(1));
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    io.disconnect();
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
  };
}

function animateCounter(el: HTMLElement): void {
  const target = Number(el.dataset.countTarget);
  const prefix = el.dataset.countPrefix ?? '';
  const suffix = el.dataset.countSuffix ?? '';
  const finalStr = el.dataset.countFinal ?? el.textContent ?? '';
  if (!Number.isFinite(target) || target <= 0) return;

  const duration = 760;
  const start = performance.now();

  const step = (now: number) => {
    const p = Math.min(1, (now - start) / duration);
    // Servo ease-out
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.max(1, Math.round(eased * target));
    el.textContent = p >= 1 ? finalStr : `${prefix}${val}${suffix}`;
    if (p < 1) {
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
}
