import { prefersReducedMotion } from './dom';

const SNAP_SELECTOR = 'a, button, [role="slider"], [role="tab"], [data-snap]';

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

  let visible = false;
  let mouseX = -200;
  let mouseY = -200;
  let snappedRect: DOMRect | null = null;
  let rafId = 0;
  let dirty = false;

  const padCoord = (n: number) => {
    const clamped = Math.max(0, Math.min(9999.9, n));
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

    const flipX = mouseX > window.innerWidth - 190;
    const flipY = mouseY > window.innerHeight - 44;
    const rx = flipX ? mouseX - 168 : mouseX + 14;
    const ry = flipY ? mouseY - 26 : mouseY + 12;
    readout.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;

    if (snappedRect) {
      const pad = 4;
      root.classList.add('is-snapped');
      box.style.width = `${snappedRect.width + pad * 2}px`;
      box.style.height = `${snappedRect.height + pad * 2}px`;
      box.style.transform = `translate3d(${snappedRect.left - pad}px, ${snappedRect.top - pad}px, 0)`;
    } else {
      root.classList.remove('is-snapped');
      box.style.width = '22px';
      box.style.height = '22px';
      box.style.transform = `translate3d(${mouseX - 11}px, ${mouseY - 11}px, 0)`;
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
    if (target && target.offsetWidth < 460 && target.offsetHeight < 180) {
      snappedRect = target.getBoundingClientRect();
    } else {
      snappedRect = null;
    }
    schedule();
  };

  const onLeave = () => {
    visible = false;
    snappedRect = null;
    root.classList.remove('is-active', 'is-snapped');
  };

  const onScroll = () => {
    if (!visible) return;
    snappedRect = null;
    schedule();
  };

  window.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseleave', onLeave);
    window.removeEventListener('scroll', onScroll);
  };
}
