import { prefersReducedMotion } from './dom';

export interface ScrollController {
  pause(): void;
  resume(): void;
  scrollTo(el: HTMLElement): void;
}

let controller: ScrollController | null = null;
let pauseDepth = 0;

export function registerScrollController(ctrl: ScrollController | null): void {
  controller = ctrl;
  if (controller && pauseDepth > 0) {
    controller.pause();
  }
}

export function pauseScroll(): void {
  pauseDepth++;
  controller?.pause();
}

export function resumeScroll(): void {
  pauseDepth = Math.max(0, pauseDepth - 1);
  if (pauseDepth === 0) {
    controller?.resume();
  }
}

export function scrollToTarget(target: string | HTMLElement): void {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  if (controller && !prefersReducedMotion()) {
    controller.scrollTo(el);
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }
}
