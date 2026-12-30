import { esc } from './dom';
import { scrollToTarget } from './scroll-bus';
import { sfxTick } from './sound-bus';
import { playChapterCutIn } from '../fx/persona-transitions';

export interface SheetMeta {
  id: string;
  code: string;
  sheetNo: number;
  title: string;
  en: string;
}

export const SHEETS: readonly SheetMeta[] = [
  { id: 'sheet-hero', code: 'TMC-2026-001', sheetNo: 1, title: '图框总览', en: 'OVERVIEW' },
  { id: 'sheet-projects', code: 'TMC-2026-002', sheetNo: 2, title: '项目图册', en: 'PROJECTS' },
  { id: 'sheet-3d', code: 'TMC-2026-003', sheetNo: 3, title: '3D 拆解示意', en: 'EXPLODED 3D' },
  { id: 'sheet-awards', code: 'TMC-2026-004', sheetNo: 4, title: '获奖明细表', en: 'AWARDS BOM' },
  { id: 'sheet-grades', code: 'TMC-2026-005', sheetNo: 5, title: '成绩与能力', en: 'RECORDS & GD&T' },
  { id: 'sheet-internship', code: 'TMC-2026-006', sheetNo: 6, title: '实习工艺卡', en: 'INTERNSHIP' },
  { id: 'sheet-contact', code: 'TMC-2026-007', sheetNo: 7, title: '教育与联系', en: 'CONTACT' },
];

export function renderTitleBlockNav(): string {
  const total = SHEETS.length;
  const first = SHEETS[0];
  return `
    <aside class="titleblock" id="titleblock" aria-label="图纸标题栏导航">
      <nav class="titleblock__menu" id="tb-menu" hidden aria-label="图纸目录">
        ${SHEETS.map(
          (s, i) => `
          <button type="button" class="titleblock__item${i === 0 ? ' is-active' : ''}" data-sheet-jump="${esc(s.id)}">
            <span class="titleblock__item-code">0${s.sheetNo}</span>
            <span>${esc(s.title)}</span>
            <span class="titleblock__item-code">${esc(s.en)}</span>
          </button>
        `,
        ).join('')}
        <div class="titleblock__menu-meta">
          <div>设计：唐铭池 · 比例 1:1</div>
          <div>版次：REV.07 · GB/T</div>
        </div>
      </nav>
      <div class="titleblock__bar" aria-hidden="true">
        <div class="titleblock__bar-fill" id="tb-progress"></div>
      </div>
      <div class="titleblock__strip">
        <div class="titleblock__seg">
          <span class="titleblock__val titleblock__val--sig" id="tb-code">${esc(first.code)}</span>
        </div>
        <div class="titleblock__seg">
          <span class="titleblock__val" id="tb-sheet">第 1 张 / 共 ${total} 张</span>
        </div>
        <div class="titleblock__seg titleblock__seg--desktop-only">
          <span class="titleblock__val titleblock__val--muted" id="tb-title">${esc(first.title)}</span>
        </div>
        <div class="titleblock__seg">
          <button type="button" class="titleblock__toggle" id="tb-toggle" aria-expanded="false" aria-controls="tb-menu">
            目录 <span id="tb-caret" aria-hidden="true">▲</span>
          </button>
        </div>
      </div>
    </aside>
  `;
}

export function initTitleBlockNav(): () => void {
  const menu = document.getElementById('tb-menu');
  const toggleBtn = document.getElementById('tb-toggle');
  const caret = document.getElementById('tb-caret');
  const codeEl = document.getElementById('tb-code');
  const sheetEl = document.getElementById('tb-sheet');
  const titleEl = document.getElementById('tb-title');
  const progressEl = document.getElementById('tb-progress');

  const setOpen = (open: boolean) => {
    if (!menu || !toggleBtn || !caret) return;
    menu.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    caret.textContent = open ? '▼' : '▲';
  };

  toggleBtn?.addEventListener('click', () => {
    setOpen(menu?.hidden ?? false);
  });

  const fireSheetCutIn = (id: string) => {
    const meta = SHEETS.find((s) => s.id === id);
    if (!meta) return;
    sfxTick();
    playChapterCutIn({
      sheetNo: String(meta.sheetNo).padStart(2, '0'),
      title: meta.title,
      en: meta.en,
    });
  };

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const jumpBtn = target?.closest<HTMLElement>('[data-sheet-jump]');
    if (jumpBtn) {
      const id = jumpBtn.dataset.sheetJump;
      if (id) {
        fireSheetCutIn(id);
        scrollToTarget(`#${id}`);
        setOpen(false);
      }
      return;
    }
    const navLink = target?.closest<HTMLAnchorElement>('.dwg-topbar__link[href^="#sheet-"]');
    if (navLink) {
      const id = (navLink.getAttribute('href') || '').slice(1);
      if (id) fireSheetCutIn(id);
      return;
    }
    if (menu && !menu.hidden && !target?.closest('#titleblock')) {
      setOpen(false);
    }
  });

  const setActive = (id: string) => {
    const meta = SHEETS.find((s) => s.id === id);
    if (!meta) return;
    if (codeEl) codeEl.textContent = meta.code;
    if (sheetEl) sheetEl.textContent = `第 ${meta.sheetNo} 张 / 共 ${SHEETS.length} 张`;
    if (titleEl) titleEl.textContent = meta.title;

    document.querySelectorAll<HTMLElement>('[data-sheet-jump]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.sheetJump === id);
    });
    document.querySelectorAll<HTMLElement>('.dwg-topbar__link').forEach((a) => {
      a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
    });
  };

  const sectionEls = SHEETS.map((s) => ({
    meta: s,
    el: document.getElementById(s.id),
  })).filter((x): x is { meta: SheetMeta; el: HTMLElement } => Boolean(x.el));

  let activeId = '';
  const updateScrollSpy = () => {
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight;
    let current = sectionEls[0]?.meta.id ?? SHEETS[0].id;

    if (scrollY <= 24) {
      current = SHEETS[0].id;
    } else if (window.innerHeight + scrollY >= docHeight - 16) {
      current = SHEETS[SHEETS.length - 1].id;
    } else {
      const triggerY = Math.min(200, Math.round(window.innerHeight * 0.24));
      for (const item of sectionEls) {
        if (item.el.getBoundingClientRect().top <= triggerY) {
          current = item.meta.id;
        }
      }
    }

    if (current !== activeId) {
      activeId = current;
      setActive(current);
    }

    if (progressEl) {
      const max = Math.max(1, docHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollY / max) * 100));
      progressEl.style.width = `${pct.toFixed(1)}%`;
    }
  };

  let rafId = 0;
  const onScroll = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      updateScrollSpy();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener('hashchange', onScroll);
  window.addEventListener('tmc:themechange', updateScrollSpy);
  updateScrollSpy();

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    window.removeEventListener('hashchange', onScroll);
    window.removeEventListener('tmc:themechange', updateScrollSpy);
  };
}
