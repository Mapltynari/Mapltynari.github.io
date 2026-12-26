import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './dom';

gsap.registerPlugin(ScrollTrigger);

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#-';

function runEncoderScramble(el: HTMLElement, durationMs = 560): void {
  const finalText = el.dataset.scrambleText || el.textContent || '';
  if (!finalText) return;
  el.dataset.scrambleText = finalText;

  const start = performance.now();
  const len = finalText.length;

  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / durationMs);
    const locked = Math.floor(p * len);
    let out = '';
    for (let i = 0; i < len; i++) {
      const ch = finalText[i];
      if (ch === ' ' || i < locked) {
        out += ch;
      } else {
        out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
    }
    el.textContent = p >= 1 ? finalText : out;
    if (p < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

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

export function playHeroEntrance(): void {
  if (prefersReducedMotion()) return;

  const hero = document.getElementById('sheet-hero');
  if (!hero) return;

  const chars = hero.querySelectorAll<HTMLElement>('.glyph-char');
  const enName = hero.querySelector<HTMLElement>('.hero__name-en');
  const vdimLbl = hero.querySelector<HTMLElement>('.hero__vdim-lbl');
  const vdimLines = hero.querySelectorAll<HTMLElement>('.hero__vdim-line');
  const datumBox = hero.querySelector<HTMLElement>('.hero__datum-box');
  const kpiBars = hero.querySelectorAll<HTMLElement>('.hero-kpi__bar i');
  const heroCounters = hero.querySelectorAll<HTMLElement>('.hero-kpi [data-count-target]');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  if (chars.length > 0) {
    tl.fromTo(
      chars,
      { yPercent: 28 },
      { yPercent: 0, duration: 0.42, stagger: 0.055, ease: 'power4.out', clearProps: 'transform' },
      0,
    );
  }

  if (vdimLines.length > 0) {
    tl.fromTo(
      vdimLines,
      { scaleY: 0, transformOrigin: 'center center' },
      { scaleY: 1, duration: 0.36, stagger: 0.06, clearProps: 'transform' },
      0.06,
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
      0.08,
    );
  }

  if (enName) {
    tl.call(() => runEncoderScramble(enName, 480), [], 0.1);
  }

  if (datumBox) {
    tl.fromTo(
      datumBox,
      { x: 14 },
      { x: 0, duration: 0.38, clearProps: 'transform' },
      0.1,
    );
  }

  tl.call(
    () => {
      heroCounters.forEach((el) => animateNumericText(el, 620));
    },
    [],
    0.16,
  );

  if (kpiBars.length > 0) {
    tl.fromTo(
      kpiBars,
      { scaleX: 0, transformOrigin: 'left center' },
      { scaleX: 1, duration: 0.62, stagger: 0.07, ease: 'power3.out', clearProps: 'transform' },
      0.22,
    );
  }
}

export function initKineticChoreography(opts?: {
  onHeroScroll?: (progress: number) => void;
}): () => void {
  const reduced = prefersReducedMotion();
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Always show dividers & cuts immediately under reduced motion
  if (reduced) {
    document.querySelectorAll<HTMLElement>('[data-dim-divider]').forEach((el) => el.classList.add('is-drawn'));
    document.querySelectorAll<HTMLElement>('[data-sec-cut]').forEach((el) => el.classList.add('is-revealed'));
    return () => {};
  }

  const cleanups: Array<() => void> = [];
  const ctx = gsap.context(() => {
    // 1) Hero scroll-coupled variable Archivo wdth + mechanism scroll phase
    const heroEl = document.getElementById('sheet-hero');
    const heroEn = heroEl?.querySelector<HTMLElement>('.hero__name-en');
    if (heroEl) {
      ScrollTrigger.create({
        trigger: heroEl,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          opts?.onHeroScroll?.(self.progress);
          if (heroEn) {
            const wdth = 124 - self.progress * 44; // 124 -> 80
            heroEn.style.setProperty('--en-wdth', wdth.toFixed(1));
          }
        },
      });
    }

    // 2) Giant sheet numbers (02–07): dynamic Archivo variable wdth + subtle parallax
    document.querySelectorAll<HTMLElement>('.sheet-head__num').forEach((numEl) => {
      const sheet = numEl.closest<HTMLElement>('.sheet');
      if (!sheet) return;
      ScrollTrigger.create({
        trigger: sheet,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.4,
        onUpdate: (self) => {
          // Peak width right as sheet header enters reading zone (~0.25)
          const curve = 1 - Math.min(1, Math.abs(self.progress - 0.28) * 1.9);
          const wdth = 74 + curve * 50; // 74 -> 124
          numEl.style.fontVariationSettings = `"wdth" ${wdth.toFixed(1)}, "wght" 900`;
        },
      });
      gsap.fromTo(
        numEl,
        { y: 16 },
        {
          y: -10,
          ease: 'none',
          scrollTrigger: {
            trigger: sheet,
            start: 'top bottom',
            end: 'top 15%',
            scrub: 0.5,
          },
        },
      );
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

    // 5) Awards BOM rows staggered lock-in
    const awardRows = document.querySelectorAll<HTMLElement>('#sheet-awards .bom-table tbody tr');
    if (awardRows.length > 0) {
      gsap.from(awardRows, {
        opacity: 0,
        x: -18,
        duration: 0.44,
        stagger: 0.065,
        ease: 'power3.out',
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

    // 7) GD&T Skill frames staggered entrance
    const gdtFrames = document.querySelectorAll<HTMLElement>('.gdt-frame');
    if (gdtFrames.length > 0) {
      gsap.from(gdtFrames, {
        opacity: 0,
        y: 16,
        duration: 0.42,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.gdt-grid',
          start: 'top 86%',
          once: true,
        },
      });
    }

    // 8) Internship: sequential OP-10 -> OP-20 -> OP-30 connector draw + odometer metrics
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
        x: -16,
        duration: 0.45,
        stagger: 0.14,
        ease: 'power3.out',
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
    const hidePreview = () => {
      activeRow = null;
      preview.classList.remove('is-visible');
    };

    const rows = document.querySelectorAll<HTMLElement>('#sheet-awards .bom-table tbody tr[data-cert-thumb]');
    rows.forEach((row) => {
      const onEnter = (e: MouseEvent) => {
        activeRow = row;
        const src = row.dataset.certThumb || '';
        const title = row.dataset.certLabel || 'CERT PREVIEW';
        if (previewImg && src) previewImg.src = src;
        if (previewTag) previewTag.textContent = title;
        positionPreview(e.clientX, e.clientY);
        preview.classList.add('is-visible');
      };
      const onMove = (e: MouseEvent) => {
        if (activeRow !== row) return;
        positionPreview(e.clientX, e.clientY);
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

    const positionPreview = (cx: number, cy: number) => {
      const w = 230;
      const h = 175;
      const x = cx + 22 + w > window.innerWidth ? cx - w - 18 : cx + 22;
      const y = Math.max(84, Math.min(window.innerHeight - h - 20, cy - h / 2));
      preview.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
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
