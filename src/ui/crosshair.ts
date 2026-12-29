import { prefersReducedMotion } from './dom';

const SNAP_SELECTOR =
  'a, button, [role="slider"], [role="tab"], [data-snap], .bom-table tbody tr[data-cert-thumb]';

function getVerbTag(el: HTMLElement): string {
  if (el.dataset.verb) return el.dataset.verb;
  if (el.hasAttribute('data-open-project')) return 'OPEN DWG';
  if (el.hasAttribute('data-open-cert') || el.hasAttribute('data-cert-thumb')) return 'ZOOM CERT';
  if (el.hasAttribute('data-open-palette')) return 'SEARCH';
  if (el.hasAttribute('data-sound-toggle')) return 'AUDIO';
  if (el.hasAttribute('data-jump-tpms-lab')) return 'RUN LAB';
  if (el.hasAttribute('data-theme-toggle')) return 'EXPOSURE';
  if (el.hasAttribute('data-replay-intro') || el.id === 'replay-intro-btn') return 'REPLAY';
  if (el.hasAttribute('data-copy-email') || el.hasAttribute('data-copy-phone')) return 'COPY';
  if (el.hasAttribute('data-viewer-zoom') || el.hasAttribute('data-fea-zoom')) return 'INSPECT';
  if (el.getAttribute('role') === 'slider') return 'DRAG CMP';
  if (el.getAttribute('role') === 'tab') return 'SWITCH';
  if (el.hasAttribute('data-sheet-jump') || el.classList.contains('dwg-topbar__link')) return 'JUMP';
  if (el.tagName === 'A') return 'NAV';
  return 'ACTION';
}

function spawnClickPulse(x: number, y: number): void {
  const pulse = document.createElement('div');
  pulse.className = 'xhair-pulse';
  pulse.setAttribute('aria-hidden', 'true');
  pulse.style.left = `${x}px`;
  pulse.style.top = `${y}px`;
  pulse.innerHTML = '<i></i><b></b>';
  document.body.appendChild(pulse);
  window.setTimeout(() => pulse.remove(), 460);
}

export function initCrosshair(): () => void {
  if (prefersReducedMotion()) return () => {};
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isFinePointer) return () => {};

  const root = document.getElementById('crosshair');
  const lineH = root?.querySelector<HTMLElement>('.xhair__h');
  const lineV = root?.querySelector<HTMLElement>('.xhair__v');
  const box = root?.querySelector<HTMLElement>('.xhair__box');
  const readout = document.getElementById('xhair-readout');

  if (!root || !lineH || !lineV || !box || !readout) return () => {};

  // Ensure 4-corner bracket nodes exist inside .xhair__box
  if (!box.querySelector('.xhair__c')) {
    box.innerHTML = `
      <span class="xhair__c xhair__c--tl"></span>
      <span class="xhair__c xhair__c--tr"></span>
      <span class="xhair__c xhair__c--bl"></span>
      <span class="xhair__c xhair__c--br"></span>
      <span class="xhair__tag mono" id="xhair-tag"></span>
    `;
  }
  const tagEl = box.querySelector<HTMLElement>('#xhair-tag');

  let visible = false;
  let mouseX = -200;
  let mouseY = -200;
  let snappedRect: DOMRect | null = null;
  let snappedTag = '';
  let rafId = 0;
  let dirty = false;

  const padCoord = (n: number) => {
    const clamped = Math.max(0, Math.min(99999.9, n));
    return clamped.toFixed(1).padStart(6, '0');
  };

  const render = () => {
    rafId = 0;
    if (!dirty) return;
    dirty = false;

    lineH.style.transform = `translate3d(0, ${mouseY}px, 0)`;
    lineV.style.transform = `translate3d(${mouseX}px, 0, 0)`;

    const docY = mouseY + window.scrollY;
    readout.textContent = `X ${padCoord(mouseX)} / Y ${padCoord(docY)}`;

    const flipX = mouseX > window.innerWidth - 200;
    const flipY = mouseY > window.innerHeight - 46;
    const rx = flipX ? mouseX - 178 : mouseX + 14;
    const ry = flipY ? mouseY - 26 : mouseY + 12;
    readout.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;

    if (snappedRect) {
      const pad = 4;
      root.classList.add('is-snapped');
      box.style.width = `${Math.round(snappedRect.width + pad * 2)}px`;
      box.style.height = `${Math.round(snappedRect.height + pad * 2)}px`;
      box.style.transform = `translate3d(${Math.round(snappedRect.left - pad)}px, ${Math.round(snappedRect.top - pad)}px, 0)`;
      if (tagEl) {
        tagEl.textContent = snappedTag;
        tagEl.classList.toggle('xhair__tag--below', snappedRect.top < 36);
      }
    } else {
      root.classList.remove('is-snapped');
      box.style.width = '22px';
      box.style.height = '22px';
      box.style.transform = `translate3d(${mouseX - 11}px, ${mouseY - 11}px, 0)`;
      if (tagEl) tagEl.textContent = '';
    }
  };

  const schedule = () => {
    dirty = true;
    if (!rafId) rafId = requestAnimationFrame(render);
  };

  const onMove = (e: MouseEvent) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!visible) {
      visible = true;
      root.classList.add('is-active');
    }
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(SNAP_SELECTOR);
    const explicitSnap = Boolean(target?.hasAttribute('data-snap'));
    if (
      target &&
      target.offsetWidth > 0 &&
      target.offsetHeight > 0 &&
      (explicitSnap || (target.offsetWidth < 560 && target.offsetHeight < 210))
    ) {
      const rect = target.getBoundingClientRect();
      snappedRect = rect;
      snappedTag = `${Math.round(rect.width)}×${Math.round(rect.height)} · [${getVerbTag(target)}]`;
    } else {
      snappedRect = null;
      snappedTag = '';
    }
    schedule();
  };

  const onDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    spawnClickPulse(e.clientX, e.clientY);
    root.classList.add('is-locked');
    window.setTimeout(() => root.classList.remove('is-locked'), 220);
  };

  const onLeave = () => {
    visible = false;
    snappedRect = null;
    snappedTag = '';
    root.classList.remove('is-active', 'is-snapped');
  };

  const onScroll = () => {
    if (!visible) return;
    snappedRect = null;
    snappedTag = '';
    schedule();
  };

  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('mousedown', onDown, { passive: true });
  document.addEventListener('mouseleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mousedown', onDown);
    document.removeEventListener('mouseleave', onLeave);
    window.removeEventListener('scroll', onScroll);
  };
}
