import type { MediaImage } from './content-types';
import { esc } from './dom';
import { lightbox } from './lightbox';

export function renderImageViewer(
  images: readonly MediaImage[],
  opts: { cover?: boolean; code?: string } = {},
): string {
  if (images.length === 0) return '';
  const first = images[0];
  const isFirstPortrait = first.height > first.width;
  const multi = images.length > 1;
  const payload = encodeURIComponent(JSON.stringify(images));
  const code = opts.code || 'DWG // FIG';
  const viewTag = opts.cover ? 'VIEW A · PROTOTYPE' : 'VIEW A · RENDER';

  return `
    <div class="viewer" data-viewer data-items="${payload}" data-code="${esc(code)}" data-index="0">
      <button type="button" class="viewer__main" data-viewer-zoom aria-label="放大查看：${esc(first.alt || first.cap)}">
        <span class="viewer__hud viewer__hud--tl mono" aria-hidden="true">${esc(viewTag)}</span>
        <span class="viewer__hud viewer__hud--tr mono" data-viewer-dim aria-hidden="true">${first.width} × ${first.height} PX</span>
        <i class="viewer__crop viewer__crop--tl" aria-hidden="true"></i>
        <i class="viewer__crop viewer__crop--tr" aria-hidden="true"></i>
        <i class="viewer__crop viewer__crop--bl" aria-hidden="true"></i>
        <i class="viewer__crop viewer__crop--br" aria-hidden="true"></i>
        <img class="${isFirstPortrait ? 'viewer__img--portrait' : ''}" src="${esc(first.src)}" alt="${esc(first.alt || first.cap)}" width="${first.width}" height="${first.height}" loading="lazy" />
      </button>
      <div class="viewer__bar">
        <span class="viewer__cap" data-viewer-cap>${esc(first.cap)}</span>
        <div class="viewer__controls">
          ${
            multi
              ? `
            <button type="button" class="viewer__step" data-viewer-step="-1" aria-label="上一张">‹</button>
            <span data-viewer-count>1 / ${images.length}</span>
            <button type="button" class="viewer__step" data-viewer-step="1" aria-label="下一张">›</button>
          `
              : `<span>点击图片放大</span>`
          }
        </div>
      </div>
      ${
        multi
          ? `
        <div class="viewer__thumbs" role="list">
          ${images
            .map(
              (img, idx) => `
            <button type="button" class="viewer__thumb${idx === 0 ? ' is-active' : ''}" data-viewer-thumb="${idx}" aria-label="${esc(img.cap)}">
              <img src="${esc(img.src)}" alt="" width="${img.width}" height="${img.height}" loading="lazy" />
            </button>
          `,
            )
            .join('')}
        </div>
      `
          : ''
      }
    </div>
  `;
}

export function bindImageViewers(container: HTMLElement): void {
  const viewers = container.querySelectorAll<HTMLElement>('[data-viewer]');
  viewers.forEach((viewer) => {
    const raw = viewer.dataset.items;
    if (!raw) return;
    let items: MediaImage[];
    try {
      items = JSON.parse(decodeURIComponent(raw)) as MediaImage[];
    } catch {
      return;
    }
    const code = viewer.dataset.code || 'DWG // FIG';
    const mainBtn = viewer.querySelector<HTMLButtonElement>('[data-viewer-zoom]');
    const mainImg = mainBtn?.querySelector<HTMLImageElement>('img');
    const dimEl = viewer.querySelector<HTMLElement>('[data-viewer-dim]');
    const capEl = viewer.querySelector<HTMLElement>('[data-viewer-cap]');
    const countEl = viewer.querySelector<HTMLElement>('[data-viewer-count]');
    const thumbs = Array.from(viewer.querySelectorAll<HTMLButtonElement>('[data-viewer-thumb]'));

    const show = (idx: number) => {
      const next = (idx + items.length) % items.length;
      viewer.dataset.index = String(next);
      const item = items[next];
      if (mainImg && item) {
        mainImg.src = item.src;
        mainImg.alt = item.alt || item.cap;
        mainImg.width = item.width;
        mainImg.height = item.height;
        mainImg.classList.toggle('viewer__img--portrait', item.height > item.width);
      }
      if (dimEl && item) {
        dimEl.textContent = `${item.width} × ${item.height} PX`;
      }
      if (mainBtn && item) {
        mainBtn.setAttribute('aria-label', `放大查看：${item.alt || item.cap}`);
      }
      if (capEl && item) capEl.textContent = item.cap;
      if (countEl) countEl.textContent = `${next + 1} / ${items.length}`;
      thumbs.forEach((t, i) => t.classList.toggle('is-active', i === next));
    };

    mainBtn?.addEventListener('click', () => {
      const idx = Number(viewer.dataset.index || '0');
      lightbox.open(
        items.map((it) => ({ src: it.src, cap: it.cap, alt: it.alt, code })),
        idx,
      );
    });

    viewer.querySelectorAll<HTMLButtonElement>('[data-viewer-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = Number(viewer.dataset.index || '0');
        const delta = Number(btn.dataset.viewerStep || '0');
        show(cur + delta);
      });
    });

    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        show(Number(btn.dataset.viewerThumb || '0'));
      });
    });
  });
}
