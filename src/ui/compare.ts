import type { CompareBlock } from './content-types';
import { esc, prefersReducedMotion } from './dom';

export function renderCompareBlock(block: CompareBlock): string {
  const first = block.pairs[0];
  if (!first) return '';
  const payload = encodeURIComponent(JSON.stringify(block));

  return `
    <div class="cmpwrap" data-cmp-wrap data-block="${payload}">
      ${
        block.pairs.length > 1
          ? `
        <div class="cmp-tabs" role="tablist" aria-label="云图切换">
          ${block.pairs
            .map(
              (pair, idx) => `
            <button type="button" role="tab" aria-selected="${idx === 0}" class="cmp-tab${idx === 0 ? ' is-active' : ''}" data-cmp-pair="${idx}">
              ${esc(pair.label)}
            </button>
          `,
            )
            .join('')}
        </div>
      `
          : ''
      }
      <div class="cmp-row">
        <div
          class="cmp"
          data-cmp-slider
          tabindex="0"
          role="slider"
          aria-label="左右拖动对比：${esc(block.beforeLabel)}与${esc(block.afterLabel)}"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="50"
          style="--p:50%;--ar:${first.aspectRatio || 1.4}"
        >
          <img class="cmp__img cmp__after" data-cmp-after src="${esc(first.afterSrc)}" alt="${esc(block.afterLabel)}" width="${first.width}" height="${first.height}" loading="lazy" draggable="false" />
          <img class="cmp__img cmp__before" data-cmp-before src="${esc(first.beforeSrc)}" alt="${esc(block.beforeLabel)}" width="${first.width}" height="${first.height}" loading="lazy" draggable="false" />
          <span class="cmp__label cmp__label--l">${esc(block.beforeLabel)}</span>
          <span class="cmp__label cmp__label--r">${esc(block.afterLabel)}</span>
          <div class="cmp__handle" aria-hidden="true">
            <span class="cmp__knob">‹ 50% ›</span>
          </div>
        </div>
        ${renderLegends(first, block)}
      </div>
      <div class="viewer__bar" style="border:1.5px solid var(--ink);">
        <span class="viewer__cap" data-cmp-cap>${esc(first.cap)}</span>
        <span class="mono" style="font-size:0.74rem;color:var(--ink-2);">左右拖动或方向键对比</span>
      </div>
    </div>
  `;
}

function renderLegends(
  pair: CompareBlock['pairs'][number],
  block: CompareBlock,
): string {
  if (!pair.legendBeforeSrc || !pair.legendAfterSrc) return '';
  return `
    <div class="cmp-leg${pair.legendRow ? ' cmp-leg--row' : ''}" data-cmp-legends>
      <div class="cmp-leg__imgs">
        <figure>
          <img data-cmp-leg-a src="${esc(pair.legendBeforeSrc)}" alt="${esc(block.beforeLabel)}图例" loading="lazy" />
          <figcaption>${esc(block.beforeLabel)}图例</figcaption>
        </figure>
        <figure>
          <img data-cmp-leg-b src="${esc(pair.legendAfterSrc)}" alt="${esc(block.afterLabel)}图例" loading="lazy" />
          <figcaption>${esc(block.afterLabel)}图例</figcaption>
        </figure>
      </div>
      <p class="cmp-leg__note">${esc(block.legendNote)}</p>
    </div>
  `;
}

export function bindCompareBlocks(container: HTMLElement): void {
  const wraps = container.querySelectorAll<HTMLElement>('[data-cmp-wrap]');
  wraps.forEach((wrap) => {
    const raw = wrap.dataset.block;
    if (!raw) return;
    let block: CompareBlock;
    try {
      block = JSON.parse(decodeURIComponent(raw)) as CompareBlock;
    } catch {
      return;
    }

    const slider = wrap.querySelector<HTMLElement>('[data-cmp-slider]');
    const beforeImg = wrap.querySelector<HTMLImageElement>('[data-cmp-before]');
    const afterImg = wrap.querySelector<HTMLImageElement>('[data-cmp-after]');
    const legA = wrap.querySelector<HTMLImageElement>('[data-cmp-leg-a]');
    const legB = wrap.querySelector<HTMLImageElement>('[data-cmp-leg-b]');
    const capEl = wrap.querySelector<HTMLElement>('[data-cmp-cap]');
    const knob = wrap.querySelector<HTMLElement>('.cmp__knob');
    const tabs = Array.from(wrap.querySelectorAll<HTMLButtonElement>('[data-cmp-pair]'));

    if (!slider) return;

    let pct = 50;
    let sweepRaf = 0;
    let userInteracted = false;

    const cancelSweep = () => {
      userInteracted = true;
      if (sweepRaf) {
        cancelAnimationFrame(sweepRaf);
        sweepRaf = 0;
      }
    };

    const setPct = (next: number) => {
      pct = Math.max(2, Math.min(98, next));
      slider.style.setProperty('--p', `${pct.toFixed(1)}%`);
      slider.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (knob) knob.textContent = `‹ ${Math.round(pct)}% ›`;
    };

    // One-shot inviting calibration sweep (22% -> 72% -> 50%) when first visible
    const runCalibrationSweep = () => {
      if (prefersReducedMotion() || userInteracted) return;
      const start = performance.now();
      const dur = 980;
      const ease = (t: number) => 1 - Math.pow(1 - t, 3);

      const tick = (now: number) => {
        if (userInteracted) return;
        const p = Math.min(1, (now - start) / dur);
        let val = 50;
        if (p < 0.24) {
          val = 50 - 28 * ease(p / 0.24); // 50 -> 22
        } else if (p < 0.68) {
          val = 22 + 50 * ease((p - 0.24) / 0.44); // 22 -> 72
        } else {
          val = 72 - 22 * ease((p - 0.68) / 0.32); // 72 -> 50
        }
        setPct(val);
        if (p < 1) {
          sweepRaf = requestAnimationFrame(tick);
        } else {
          sweepRaf = 0;
          setPct(50);
        }
      };
      sweepRaf = requestAnimationFrame(tick);
    };

    if (!prefersReducedMotion() && typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            window.setTimeout(runCalibrationSweep, 220);
          }
        },
        { threshold: 0.35 },
      );
      io.observe(slider);
    }

    const updateFromClientX = (clientX: number) => {
      const rect = slider.getBoundingClientRect();
      if (rect.width <= 0) return;
      setPct(((clientX - rect.left) / rect.width) * 100);
    };

    let dragging = false;
    slider.addEventListener('pointerdown', (e) => {
      cancelSweep();
      dragging = true;
      slider.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });
    slider.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    slider.addEventListener('pointerup', (e) => {
      dragging = false;
      if (slider.hasPointerCapture(e.pointerId)) {
        slider.releasePointerCapture(e.pointerId);
      }
    });
    slider.addEventListener('pointercancel', () => {
      dragging = false;
    });

    slider.addEventListener('keydown', (e) => {
      cancelSweep();
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPct(pct - 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPct(pct + 5);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPct(5);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPct(95);
      }
    });

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const idx = Number(tab.dataset.cmpPair || '0');
        const pair = block.pairs[idx];
        if (!pair) return;

        tabs.forEach((t, i) => {
          const active = i === idx;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });

        slider.style.setProperty('--ar', String(pair.aspectRatio || 1.4));
        if (beforeImg) beforeImg.src = pair.beforeSrc;
        if (afterImg) afterImg.src = pair.afterSrc;
        if (legA && pair.legendBeforeSrc) legA.src = pair.legendBeforeSrc;
        if (legB && pair.legendAfterSrc) legB.src = pair.legendAfterSrc;
        if (capEl) capEl.textContent = pair.cap;
      });
    });
  });
}
