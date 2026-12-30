import { prefersReducedMotion, trapFocus } from './dom';
import { pauseScroll, resumeScroll } from './scroll-bus';
import { sfxDetent, sfxTick } from './sound-bus';

export interface LightboxItem {
  src: string;
  cap: string;
  alt?: string;
  code?: string;
}

class LightboxController {
  private root: HTMLElement | null = null;
  private imgEl: HTMLImageElement | null = null;
  private capEl: HTMLElement | null = null;
  private codeEl: HTMLElement | null = null;
  private counterEl: HTMLElement | null = null;
  private prevBtn: HTMLButtonElement | null = null;
  private nextBtn: HTMLButtonElement | null = null;
  private closeBtn: HTMLButtonElement | null = null;

  private items: LightboxItem[] = [];
  private index = 0;
  private releaseTrap: (() => void) | null = null;
  private previousFocus: HTMLElement | null = null;
  private bound = false;

  init(): void {
    if (this.bound) return;
    this.bound = true;
    this.root = document.getElementById('lightbox');
    this.imgEl = document.getElementById('lb-img') as HTMLImageElement | null;
    this.capEl = document.getElementById('lb-cap');
    this.codeEl = document.getElementById('lb-code');
    this.counterEl = document.getElementById('lb-counter');
    this.prevBtn = document.getElementById('lb-prev') as HTMLButtonElement | null;
    this.nextBtn = document.getElementById('lb-next') as HTMLButtonElement | null;
    this.closeBtn = document.getElementById('lb-close') as HTMLButtonElement | null;

    this.prevBtn?.addEventListener('click', () => this.step(-1));
    this.nextBtn?.addEventListener('click', () => this.step(1));
    this.closeBtn?.addEventListener('click', () => this.close());
    this.root?.querySelector('[data-lb-close]')?.addEventListener('click', () => this.close());

    document.addEventListener('keydown', (e) => {
      if (!this.isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      }
    });
  }

  isOpen(): boolean {
    return Boolean(this.root && !this.root.hidden);
  }

  open(items: LightboxItem[], startIndex = 0): void {
    this.init();
    if (!this.root || items.length === 0) return;

    this.previousFocus = document.activeElement as HTMLElement | null;
    this.items = items;
    this.index = Math.max(0, Math.min(items.length - 1, startIndex));
    this.render();

    this.root.hidden = false;
    this.root.classList.remove('is-snapped');
    if (!prefersReducedMotion()) {
      void this.root.offsetWidth;
      this.root.classList.add('is-snapped');
    }
    document.body.classList.add('modal-open');
    pauseScroll();
    sfxDetent();
    this.releaseTrap?.();
    this.releaseTrap = trapFocus(this.root);
    this.closeBtn?.focus();
  }

  step(delta: number): void {
    if (this.items.length <= 1) return;
    this.index = (this.index + delta + this.items.length) % this.items.length;
    sfxTick();
    this.render(delta >= 0 ? 'next' : 'prev');
  }

  close(): void {
    if (!this.root || this.root.hidden) return;
    this.root.hidden = true;
    this.root.classList.remove('is-snapped');
    this.releaseTrap?.();
    this.releaseTrap = null;
    resumeScroll();

    const drawer = document.getElementById('project-drawer');
    if (!drawer || drawer.hidden) {
      document.body.classList.remove('modal-open');
    }
    this.previousFocus?.focus();
    this.previousFocus = null;
  }

  private render(stepDir?: 'next' | 'prev'): void {
    const item = this.items[this.index];
    if (!item || !this.imgEl || !this.capEl) return;

    const stage = this.imgEl.closest<HTMLElement>('.lb__stage');
    if (stage && stepDir && !prefersReducedMotion()) {
      stage.classList.remove('is-step-next', 'is-step-prev');
      void stage.offsetWidth;
      stage.classList.add(stepDir === 'next' ? 'is-step-next' : 'is-step-prev');
    }

    this.imgEl.src = item.src;
    this.imgEl.alt = item.alt || item.cap;
    this.capEl.textContent = item.cap;

    if (this.codeEl) {
      this.codeEl.textContent = item.code || 'DWG // VIEW';
    }
    if (this.counterEl) {
      const cur = String(this.index + 1).padStart(2, '0');
      const tot = String(this.items.length).padStart(2, '0');
      this.counterEl.textContent = `${cur} / ${tot}`;
    }
    const multi = this.items.length > 1;
    if (this.prevBtn) this.prevBtn.hidden = !multi;
    if (this.nextBtn) this.nextBtn.hidden = !multi;
  }
}

export const lightbox = new LightboxController();
