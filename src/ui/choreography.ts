import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './dom';

gsap.registerPlugin(ScrollTrigger);

function animateNumericText(el: HTMLElement, durationMs = 780): void {
  const target = Number(el.dataset.countTarget);
  const prefix = el.dataset.countPrefix ?? '';
  const suffix = el.dataset.countSuffix ?? '';
  const finalStr = el.dataset.countFinal ?? el.textContent ?? '';
  if (!Number.isFinite(target) || target <= 0) return;

  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.max(0, Math.round(eased * target));
    el.textContent = p >= 1 ? finalStr : `${prefix}${val}${suffix}`;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

let heroEntranceTl: gsap.core.Timeline | null = null;

export function playHeroEntrance(): void {
  if (prefersReducedMotion()) return;

  const hero = document.getElementById('sheet-hero');
  if (!hero) return;

  heroEntranceTl?.kill();
  heroEntranceTl = null;

  const vdimLbl = hero.querySelector<HTMLElement>('.hero__vdim-lbl');
  const vdimLines = hero.querySelectorAll<HTMLElement>('.hero__vdim-line');
  const datumBox = hero.querySelector<HTMLElement>('.hero__datum-box');
  const kpiBars = hero.querySelectorAll<HTMLElement>('.hero-kpi__bar i');
  const heroCounters = hero.querySelectorAll<HTMLElement>('.hero-kpi [data-count-target]');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  heroEntranceTl = tl;

  if (vdimLines.length > 0) {
    tl.fromTo(
      vdimLines,
      { scaleY: 0, transformOrigin: 'center center' },
      { scaleY: 1, duration: 0.36, stagger: 0.06, clearProps: 'transform' },
      0.04,
    );
  }

  if (vdimLbl) {
    const obj = { v: 0 };
    tl.to(
      obj,
      {
        v: 13.4,
        duration: 0.45,
        onUpdate: () => {
          vdimLbl.textContent = `${obj.v.toFixed(1).padStart(4, '0')}VW`;
        },
        onComplete: () => {
          vdimLbl.textContent = '13.4VW';
        },
      },
      0.06,
    );
  }

  if (datumBox) {
    tl.fromTo(
      datumBox,
      { x: 14 },
      { x: 0, duration: 0.38, clearProps: 'transform' },
      0.08,
    );
  }

  tl.call(
    () => {
      heroCounters.forEach((el) => animateNumericText(el, 620));
    },
    [],
    0.14,
  );

  if (kpiBars.length > 0) {
    tl.fromTo(
      kpiBars,
      { scaleX: 0, transformOrigin: 'left center' },
      { scaleX: 1, duration: 0.62, stagger: 0.07, ease: 'power3.out', clearProps: 'transform' },
      0.2,
    );
  }
}

export function initKineticChoreography(opts?: {
  onHeroScroll?: (progress: number) => void;
}): () => void {
  const reduced = prefersReducedMotion();
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Always show dividers, headers & cuts immediately under reduced motion
  if (reduced) {
    document.querySelectorAll<HTMLElement>('[data-dim-divider]').forEach((el) => el.classList.add('is-drawn'));
    document.querySelectorAll<HTMLElement>('[data-sec-cut]').forEach((el) => el.classList.add('is-revealed'));
    document.querySelectorAll<HTMLElement>('.sheet-head').forEach((el) => el.classList.add('is-slashed'));
    return () => {};
  }

  const cleanups: Array<() => void> = [];
  const ctx = gsap.context(() => {
    // 1) Hero scroll-coupled mechanism phase (TANG MINGCHI stays locked at wdth 120 -> 0px horizontal drift)
    const heroEl = document.getElementById('sheet-hero');
    if (heroEl) {
      ScrollTrigger.create({
        trigger: heroEl,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          opts?.onHeroScroll?.(self.progress);
        },
      });
    }

    // 2) Giant sheet numbers & headers (02–07): P3R kinetic skew-arrest collision + angled clip unveil
    document.querySelectorAll<HTMLElement>('.sheet-head').forEach((head) => {
      const sheet = head.closest<HTMLElement>('.sheet');
      if (!sheet) return;
      const numEl = head.querySelector<HTMLElement>('.sheet-head__num');
      const h2El = head.querySelector<HTMLElement>('.sheet-head__h2');

      ScrollTrigger.create({
        trigger: head,
        start: 'top 86%',
        once: true,
        onEnter: () => {
          head.classList.add('is-slashed');
          if (numEl) {
            gsap.fromTo(
              numEl,
              { x: -24, skewX: -14, opacity: 0 },
              { x: 0, skewX: 0, opacity: 1, duration: 0.38, ease: 'power4.out', clearProps: 'transform,opacity' },
            );
          }
          if (h2El) {
            gsap.fromTo(
              h2El,
              { x: 18, skewX: -8, clipPath: 'polygon(0 0, 0 0, -16% 100%, -16% 100%)' },
              {
                x: 0,
                skewX: 0,
                clipPath: 'polygon(0 0, 116% 0, 100% 100%, -16% 100%)',
                duration: 0.42,
                delay: 0.04,
                ease: 'power4.out',
                clearProps: 'transform,clipPath',
              },
            );
          }
        },
      });

      if (numEl) {
        ScrollTrigger.create({
          trigger: sheet,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.4,
          onUpdate: (self) => {
            const curve = 1 - Math.min(1, Math.abs(self.progress - 0.28) * 1.9);
            const wdth = 74 + curve * 50; // 74 -> 124
            numEl.style.fontVariationSettings = `"wdth" ${wdth.toFixed(1)}, "wght" 900`;
          },
        });
      }
    });

    // 3) Dimension-line dividers draw-in
    document.querySelectorAll<HTMLElement>('[data-dim-divider]').forEach((div) => {
      ScrollTrigger.create({
        trigger: div,
        start: 'top 90%',
        once: true,
        onEnter: () => div.classList.add('is-drawn'),
      });
    });

    // 4) Projects: 45° laser section-cut reveal + continuous image depth parallax
    document.querySelectorAll<HTMLElement>('[data-sec-cut]').forEach((cut) => {
      ScrollTrigger.create({
        trigger: cut,
        start: 'top 84%',
        once: true,
        onEnter: () => cut.classList.add('is-revealed'),
      });

      const img = cut.querySelector<HTMLElement>('img');
      if (img && !cut.classList.contains('proj-sheet__img-btn--chart')) {
        gsap.fromTo(
          img,
          { yPercent: -5, scale: 1.09 },
          {
            yPercent: 5,
            scale: 1.09,
            ease: 'none',
            scrollTrigger: {
              trigger: cut,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          },
        );
      }
    });

    // 5) Awards BOM rows: snappy P3R directional shear-lock entrance
    const awardRows = document.querySelectorAll<HTMLElement>('#sheet-awards .bom-table tbody tr');
    if (awardRows.length > 0) {
      gsap.from(awardRows, {
        opacity: 0,
        x: -24,
        skewX: -6,
        duration: 0.36,
        stagger: 0.055,
        ease: 'power4.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#sheet-awards .bom-table',
          start: 'top 84%',
          once: true,
        },
      });
    }

    // 6) Grades: synchronized FEA tolerance-bar sweep + numerical count-up
    const gradesPanel = document.querySelector<HTMLElement>('.grades-panel--courses');
    if (gradesPanel) {
      const bars = gradesPanel.querySelectorAll<HTMLElement>('.tol-bar');
      const scoreNums = gradesPanel.querySelectorAll<HTMLElement>('[data-score-target]');

      gsap.from(bars, {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: gradesPanel,
          start: 'top 80%',
          once: true,
          onEnter: () => {
            scoreNums.forEach((el, idx) => {
              window.setTimeout(() => {
                const target = Number(el.dataset.scoreTarget);
                if (!Number.isFinite(target)) return;
                const obj = { v: 0 };
                gsap.to(obj, {
                  v: target,
                  duration: 0.82,
                  ease: 'power3.out',
                  onUpdate: () => {
                    el.textContent = String(Math.round(obj.v));
                  },
                  onComplete: () => {
                    el.textContent = String(target);
                  },
                });
              }, idx * 80);
            });
          },
        },
      });
    }

    // 7) GD&T Skill frames: crisp P3R directional shear-lock entrance
    const gdtFrames = document.querySelectorAll<HTMLElement>('.gdt-frame');
    if (gdtFrames.length > 0) {
      gsap.from(gdtFrames, {
        opacity: 0,
        x: -22,
        skewX: -6,
        duration: 0.36,
        stagger: 0.055,
        ease: 'power4.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.gdt-grid',
          start: 'top 86%',
          once: true,
        },
      });
    }

    // 8) Internship: sequential OP-10 -> OP-20 -> OP-30 connector draw + shear-lock steps
    const internSteps = document.querySelector<HTMLElement>('.process-steps');
    if (internSteps) {
      const items = internSteps.querySelectorAll<HTMLElement>('li');
      ScrollTrigger.create({
        trigger: internSteps,
        start: 'top 82%',
        once: true,
        onEnter: () => internSteps.classList.add('is-traced'),
      });
      gsap.from(items, {
        opacity: 0,
        x: -24,
        skewX: -6,
        duration: 0.36,
        stagger: 0.11,
        ease: 'power4.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: internSteps,
          start: 'top 82%',
          once: true,
        },
      });
    }

    const internMetrics = document.querySelector<HTMLElement>('.process-metrics');
    if (internMetrics) {
      const counters = internMetrics.querySelectorAll<HTMLElement>('[data-count-target]');
      ScrollTrigger.create({
        trigger: internMetrics,
        start: 'top 86%',
        once: true,
        onEnter: () => {
          counters.forEach((el, idx) => {
            window.setTimeout(() => animateNumericText(el, 780), idx * 75);
          });
        },
      });
    }
  });

  // 9) Interactive hover caliper needle on Grades tolerance bars (fine pointer)
  if (isFinePointer) {
    document.querySelectorAll<HTMLElement>('.tol-track').forEach((track) => {
      const needle = document.createElement('span');
      needle.className = 'tol-needle mono';
      needle.setAttribute('aria-hidden', 'true');
      track.appendChild(needle);

      const onMove = (e: MouseEvent) => {
        const rect = track.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        needle.style.left = `${pct.toFixed(1)}%`;
        needle.dataset.val = String(Math.round(pct));
        needle.classList.add('is-on');
      };
      const onLeave = () => needle.classList.remove('is-on');

      track.addEventListener('mousemove', onMove);
      track.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        track.removeEventListener('mousemove', onMove);
        track.removeEventListener('mouseleave', onLeave);
      });
    });

    // 10) Magnetic servo pull on primary CTA buttons (desktop only)
    document
      .querySelectorAll<HTMLElement>('.dwg-btn--signal, .proj-sheet__tabs-cta .dwg-btn')
      .forEach((btn) => {
        btn.classList.add('dwg-btn--magnetic');
        const onMove = (e: MouseEvent) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          btn.style.transform = `translate3d(${(dx * 5).toFixed(1)}px, ${(dy * 3.5).toFixed(1)}px, 0)`;
        };
        const onLeave = () => {
          btn.style.transform = '';
        };
        btn.addEventListener('mousemove', onMove);
        btn.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          btn.removeEventListener('mousemove', onMove);
          btn.removeEventListener('mouseleave', onLeave);
        });
      });

    // 11) Awards BOM cursor-tracked floating certificate preview stamp (desktop only)
    const preview = document.createElement('div');
    preview.id = 'cert-hover-preview';
    preview.className = 'cert-float';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = `
      <span class="cert-float__tag mono">CERT PREVIEW</span>
      <img alt="" />
    `;
    document.body.appendChild(preview);
    const previewImg = preview.querySelector<HTMLImageElement>('img');
    const previewTag = preview.querySelector<HTMLElement>('.cert-float__tag');

    let activeRow: HTMLElement | null = null;
    let lastPreviewX = 0;
    let tiltResetTimer = 0;
    let lastPreviewPos: { x: number; y: number } = { x: 0, y: 0 };

    const hidePreview = () => {
      activeRow = null;
      preview.classList.remove('is-visible');
      if (tiltResetTimer) window.clearTimeout(tiltResetTimer);
    };

    const rows = document.querySelectorAll<HTMLElement>('#sheet-awards .bom-table tbody tr[data-cert-thumb]');
    rows.forEach((row) => {
      const onEnter = (e: MouseEvent) => {
        activeRow = row;
        lastPreviewX = e.clientX;
        const src = row.dataset.certThumb || '';
        const title = row.dataset.certLabel || 'CERT PREVIEW';
        if (previewImg && src) previewImg.src = src;
        if (previewTag) previewTag.textContent = title;
        positionPreview(e.clientX, e.clientY, 0);
        preview.classList.add('is-visible');
      };
      const onMove = (e: MouseEvent) => {
        if (activeRow !== row) return;
        const vx = e.clientX - lastPreviewX;
        lastPreviewX = e.clientX;
        const tilt = Math.max(-7, Math.min(7, vx * 0.45));
        positionPreview(e.clientX, e.clientY, tilt);
        if (tiltResetTimer) window.clearTimeout(tiltResetTimer);
        tiltResetTimer = window.setTimeout(() => {
          preview.style.transform = `translate3d(${lastPreviewPos.x}px, ${lastPreviewPos.y}px, 0) rotateZ(0deg)`;
        }, 90);
      };
      row.addEventListener('mouseenter', onEnter);
      row.addEventListener('mousemove', onMove);
      row.addEventListener('mouseleave', hidePreview);
      cleanups.push(() => {
        row.removeEventListener('mouseenter', onEnter);
        row.removeEventListener('mousemove', onMove);
        row.removeEventListener('mouseleave', hidePreview);
      });
    });

    const positionPreview = (cx: number, cy: number, tiltDeg = 0) => {
      const w = 230;
      const h = 175;
      const x = Math.round(cx + 22 + w > window.innerWidth ? cx - w - 18 : cx + 22);
      const y = Math.round(Math.max(84, Math.min(window.innerHeight - h - 20, cy - h / 2)));
      lastPreviewPos = { x, y };
      preview.style.transform = `translate3d(${x}px, ${y}px, 0) rotateZ(${tiltDeg.toFixed(1)}deg)`;
    };

    window.addEventListener('scroll', hidePreview, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('scroll', hidePreview);
      preview.remove();
    });
  }

  return () => {
    ctx.revert();
    cleanups.forEach((fn) => fn());
  };
}
