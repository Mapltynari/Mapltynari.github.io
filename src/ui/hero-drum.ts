import { esc, prefersReducedMotion } from './dom';

// 100% pure Hanzi decoys (exclusively from the 27 Hanzi verified in smiley-sans-subset.woff2)
const ZH_DECOY_POOLS: readonly (readonly string[])[] = [
  ['机', '构', '轴', '齿', '控', '仿', '设', '精', '动', '力', '研', '图'],
  ['械', '图', '制', '密', '装', '传', '力', '研', '钢', '轴', '构', '模'],
  ['配', '导', '矩', '造', '模', '测', '试', '轨', '态', '齿', '控', '精'],
];

// 100% pure uppercase A-Z decoys (width-matched so narrow 'I' slots never bulge horizontally)
const EN_DECOY_WIDE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'M', 'N', 'P', 'R', 'S', 'T', 'V', 'X', 'Z'];
const EN_DECOY_NARROW = ['J', 'L', 'T', 'F', 'I', 'J', 'L', 'T', 'F', 'J', 'L', 'T'];

const CELL_H_ZH = 1.14; // em
const CELL_H_EN = 1.16; // em

function buildEnDecoys(target: string, slotIndex: number): string[] {
  if (target === 'I') {
    const out: string[] = [];
    const base = ['J', 'L', 'T', 'F'];
    for (let i = 0; i < 12; i++) {
      out.push(base[(slotIndex + i) % base.length]);
    }
    return out;
  }
  const filtered = EN_DECOY_WIDE.filter((c) => c !== target);
  const out: string[] = [];
  const count = 12;
  const stride = 3 + (slotIndex % 4);
  for (let i = 0; i < count; i++) {
    out.push(filtered[(slotIndex * 5 + i * stride) % filtered.length]);
  }
  return out;
}

function renderSlot(
  targetChar: string,
  decoys: readonly string[],
  slotIndex: number,
  cellH: number,
): string {
  const dir: 'up' | 'down' = slotIndex % 2 === 0 ? 'up' : 'down';
  // 'up': target at bottom (index N-1), travels 0 -> -(N-1)*cellH (upward).
  // 'down': target at top (index 0), travels -(N-1)*cellH -> 0 (downward).
  const items = dir === 'up' ? [...decoys, targetChar] : [targetChar, ...decoys];
  const steps = items.length - 1;
  const lockedY = dir === 'up' ? -(steps * cellH) : 0;
  const startY = dir === 'up' ? 0 : -(steps * cellH);

  return `
    <span
      class="drum-slot"
      aria-hidden="true"
      data-drum-slot
      data-drum-dir="${dir}"
      data-drum-idx="${slotIndex}"
      data-drum-start="${startY.toFixed(3)}em"
      data-drum-end="${lockedY.toFixed(3)}em"
      style="--drum-h:${cellH}em;"
    >
      <span class="drum-sizer">${esc(targetChar)}</span>
      <span class="drum-reel" style="transform:translate3d(0, ${lockedY.toFixed(3)}em, 0);">
        ${items
          .map(
            (ch, idx) =>
              `<span class="drum-cell${(dir === 'up' && idx === steps) || (dir === 'down' && idx === 0) ? ' drum-cell--target' : ''}">${esc(ch)}</span>`,
          )
          .join('')}
      </span>
    </span>
  `;
}

export function renderZhDrumName(nameZh: string): string {
  const chars = Array.from(nameZh);
  const slots = chars
    .map((ch, i) => {
      const pool = ZH_DECOY_POOLS[i % ZH_DECOY_POOLS.length].filter((d) => d !== ch);
      return renderSlot(ch, pool, i, CELL_H_ZH);
    })
    .join('');

  return `<span class="sr-only">${esc(nameZh)}</span>${slots}`;
}

export function renderEnDrumName(nameEn: string): string {
  let slotIdx = 0;
  const parts = Array.from(nameEn)
    .map((ch) => {
      if (ch === ' ') {
        return `<span class="drum-space" aria-hidden="true">&nbsp;</span>`;
      }
      const html = renderSlot(ch, buildEnDecoys(ch, slotIdx), slotIdx, CELL_H_EN);
      slotIdx++;
      return html;
    })
    .join('');

  return `<span class="sr-only">${esc(nameEn)}</span>${parts}`;
}

export async function waitForDisplayFonts(timeoutMs = 1500): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const loadFonts = Promise.allSettled([
    document.fonts.load('400 1em "Smiley Sans"'),
    document.fonts.load('900 1em "Archivo"'),
    document.fonts.ready,
  ]);
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs));
  await Promise.race([loadFonts, timeout]);
}

let activeAnimations: Animation[] = [];

export function playHeroDrumRoll(opts?: { ignoreReducedMotion?: boolean }): void {
  if (!opts?.ignoreReducedMotion && prefersReducedMotion()) return;

  const hero = document.getElementById('sheet-hero');
  if (!hero) return;

  activeAnimations.forEach((a) => a.cancel());
  activeAnimations = [];

  const zhSlots = Array.from(hero.querySelectorAll<HTMLElement>('[data-drum-group="zh"] [data-drum-slot]'));
  const enSlots = Array.from(hero.querySelectorAll<HTMLElement>('[data-drum-group="en"] [data-drum-slot]'));

  const launchSlot = (slot: HTMLElement, delayMs: number, durationMs: number) => {
    const reel = slot.querySelector<HTMLElement>('.drum-reel');
    if (!reel) return;
    const startY = slot.dataset.drumStart || '0em';
    const endY = slot.dataset.drumEnd || '0em';

    slot.classList.remove('is-locked');
    slot.classList.add('is-spinning');

    // PURE vertical Y-only transform (0 X translation -> 0px horizontal shift possible)
    if (typeof reel.animate !== 'function') {
      reel.style.transform = `translate3d(0, ${endY}, 0)`;
      slot.classList.remove('is-spinning');
      slot.classList.add('is-locked');
      return;
    }

    // Steady, readable mechanical spin-down curve (cubic-bezier(0.18, 0.72, 0.24, 1))
    const anim = reel.animate(
      [
        { transform: `translate3d(0, ${startY}, 0)` },
        { transform: `translate3d(0, ${endY}, 0)` },
      ],
      {
        duration: durationMs,
        delay: delayMs,
        easing: 'cubic-bezier(0.18, 0.72, 0.24, 1)',
        fill: 'both',
      },
    );

    activeAnimations.push(anim);

    anim.onfinish = () => {
      reel.style.transform = `translate3d(0, ${endY}, 0)`;
      anim.cancel();
      slot.classList.remove('is-spinning');
      slot.classList.add('is-locked');
    };
    anim.oncancel = () => {
      slot.classList.remove('is-spinning');
    };
  };

  // Chinese 3-char opposing drum cascade: 唐 ~1.85s, 铭 ~2.46s, 池 ~3.12s
  const zhTimings: readonly [number, number][] = [
    [0, 1850],
    [260, 2200],
    [520, 2600],
  ];
  zhSlots.forEach((slot, i) => {
    const [delay, dur] = zhTimings[i] ?? [i * 260, 1850 + i * 375];
    launchSlot(slot, delay, dur);
  });

  // English 11-letter opposing drum cascade: T ~1.65s -> I ~3.18s
  enSlots.forEach((slot, i) => {
    const delay = 100 + i * 95;
    const dur = 1550 + (i % 3) * 140 + Math.round(i * 35);
    launchSlot(slot, delay, dur);
  });
}

// Keep EN_DECOY_NARROW exported/used cleanly without unused local warning
export const _DECOY_NARROW_COUNT = EN_DECOY_NARROW.length;
