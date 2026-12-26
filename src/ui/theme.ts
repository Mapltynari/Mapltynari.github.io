const STORAGE_KEY = 'tmc-theme';

export type ThemeMode = 'light' | 'dark';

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

export function initTheme(): void {
  updateThemeButtons(getTheme());

  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-theme-toggle]');
    if (!target) return;
    applyTheme(getTheme() === 'light' ? 'dark' : 'light', true);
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
