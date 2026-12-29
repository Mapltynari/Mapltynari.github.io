import { prefersReducedMotion } from './dom';
import { sfxShutter } from './sound-bus';

const STORAGE_KEY = 'tmc-theme';

export type ThemeMode = 'light' | 'dark';

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

export function getTheme(): ThemeMode {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: ThemeMode, persist = true): void {
  document.documentElement.setAttribute('data-theme', theme);
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }
  updateThemeButtons(theme);
  window.dispatchEvent(new CustomEvent('tmc:themechange', { detail: { theme } }));
}

function updateThemeButtons(theme: ThemeMode): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  const nextTitle = theme === 'light' ? '切换暗色蓝图主题' : '切换亮色制图纸主题';
  const text = theme === 'light' ? '制图纸 · 亮色' : '蓝图 · 夜班';
  buttons.forEach((btn) => {
    btn.removeAttribute('aria-label');
    btn.setAttribute('title', nextTitle);
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    const span = btn.querySelector('[data-theme-label]');
    if (span) span.textContent = text;
  });
}

function spawnExposureRing(x: number, y: number, radius: number): void {
  const ring = document.createElement('div');
  ring.className = 'vt-exposure-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.style.setProperty('--vt-r', `${Math.ceil(radius)}px`);
  document.body.appendChild(ring);
  window.setTimeout(() => ring.remove(), 620);
}

function toggleWithExposureWipe(trigger: HTMLElement): void {
  const next: ThemeMode = getTheme() === 'light' ? 'dark' : 'light';
  const doc = document as ViewTransitionDoc;
  sfxShutter();

  if (prefersReducedMotion() || typeof doc.startViewTransition !== 'function') {
    applyTheme(next, true);
    return;
  }

  const rect = trigger.getBoundingClientRect();
  const x = Math.round(rect.left + rect.width / 2);
  const y = Math.round(rect.top + rect.height / 2);
  const maxR = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const root = document.documentElement;
  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.style.setProperty('--vt-r', `${Math.ceil(maxR)}px`);
  root.classList.add('is-theme-wiping');

  spawnExposureRing(x, y, maxR);

  let vt: ReturnType<NonNullable<ViewTransitionDoc['startViewTransition']>> | undefined;
  try {
    vt = doc.startViewTransition(() => {
      applyTheme(next, true);
    });
  } catch {
    root.classList.remove('is-theme-wiping');
    applyTheme(next, true);
    return;
  }

  vt.finished
    .catch(() => {
      // ignore aborted transitions
    })
    .finally(() => {
      root.classList.remove('is-theme-wiping');
    });
}

export function initTheme(): void {
  updateThemeButtons(getTheme());

  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-theme-toggle]');
    if (!target) return;
    toggleWithExposureWipe(target);
  });

  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', (e) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return;
    } catch {
      // ignore
    }
    applyTheme(e.matches ? 'dark' : 'light', false);
  });
}
