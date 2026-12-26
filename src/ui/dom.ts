export function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hidden && el.offsetParent !== null,
  );
}

/**
 * Traps Tab focus inside a dialog container. Returns cleanup function.
 */
export function trapFocus(container: HTMLElement): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const focusables = getFocusable(container);
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (e.shiftKey) {
      if (!active || active === first || !container.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (!active || active === last || !container.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  };
  document.addEventListener('keydown', onKeyDown);
  return () => document.removeEventListener('keydown', onKeyDown);
}

export function renderDimDivider(code: string, dimensionLabel: string, nextTitle: string): string {
  return `
    <div class="dim-divider" data-dim-divider aria-hidden="true">
      <svg class="dim-divider__svg" viewBox="0 0 1200 36" preserveAspectRatio="none">
        <line class="dim-divider__ext" x1="2" y1="2" x2="2" y2="34" />
        <line class="dim-divider__ext" x1="1198" y1="2" x2="1198" y2="34" />
        <line class="dim-divider__line" x1="12" y1="18" x2="1188" y2="18" pathLength="100" />
        <polygon class="dim-divider__arrow" points="2,18 16,13 16,23" />
        <polygon class="dim-divider__arrow" points="1198,18 1184,13 1184,23" />
      </svg>
      <div class="dim-divider__badge mono" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;">
        <span style="background:var(--paper-2);padding:2px 14px;font-size:0.74rem;font-weight:700;letter-spacing:0.08em;border:1px solid var(--rule-strong);">
          <span style="color:var(--signal-text);">${esc(code)}</span>
          <span style="margin:0 8px;opacity:0.45;">//</span>
          <span>${esc(dimensionLabel)}</span>
          <span style="margin:0 8px;opacity:0.45;">·</span>
          <span style="color:var(--ink-2);">${esc(nextTitle)}</span>
        </span>
      </div>
    </div>
  `;
}
