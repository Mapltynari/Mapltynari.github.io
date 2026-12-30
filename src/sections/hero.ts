import type { SiteMeta } from '../ui/content-types';
import { esc } from '../ui/dom';
import { renderEnDrumName, renderZhDrumName } from '../ui/hero-drum';
import { SHEETS } from '../ui/titleblock';

function renderVernierRuler(): string {
  return `
    <div class="vernier" id="vernier-ruler" aria-hidden="true">
      <div class="vernier__in">
        <span class="vernier__badge mono">VERNIER // SCALE</span>
        <div class="vernier__track" id="vernier-track">
          <div class="vernier__ticks" id="vernier-ticks"></div>
          <div class="vernier__notches" id="vernier-notches">
            ${SHEETS.map(
              (s, idx) =>
                `<span class="vernier__notch mono" data-vernier-notch="${s.id}" style="left:${((idx / (SHEETS.length - 1)) * 100).toFixed(1)}%">0${s.sheetNo}</span>`,
            ).join('')}
          </div>
          <div class="vernier__cursor" id="vernier-cursor"></div>
        </div>
        <div class="vernier__readout mono">
          <span id="vernier-y">Y 0000.0 mm</span>
          <span class="vernier__sep">|</span>
          <span id="vernier-vel">VEL 000 mm/s</span>
        </div>
      </div>
    </div>
  `;
}

export function renderTopBar(site: SiteMeta): string {
  return `
    <header class="dwg-topbar">
      <div class="dwg-topbar__in">
        <a href="#sheet-hero" class="dwg-topbar__brand" title="返回首屏图框总览">
          <svg class="dwg-topbar__mark" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="3" y="3" width="58" height="58" fill="none" stroke="currentColor" stroke-width="3" />
            <path d="M32 10 L51 21 V43 L32 54 L13 43 V21 Z" fill="none" stroke="currentColor" stroke-width="3" />
            <circle cx="32" cy="32" r="8" fill="none" stroke="currentColor" stroke-width="3" />
            <circle cx="32" cy="32" r="3.5" fill="var(--signal)" />
          </svg>
          <span>${esc(site.nameEn)}</span>
          <span class="dwg-topbar__dot" aria-hidden="true"></span>
          <span class="dwg-topbar__code" style="color:var(--ink-2);">DWG-${esc(site.archiveYear)}</span>
          <span class="sr-only">（返回首屏图框总览）</span>
        </a>

        <nav class="dwg-topbar__nav" aria-label="图纸快速导航">
          ${SHEETS.map(
            (s, idx) => `
            <a href="#${esc(s.id)}" class="dwg-topbar__link${idx === 0 ? ' is-active' : ''}">
              0${s.sheetNo} ${esc(s.title)}
            </a>
          `,
          ).join('')}
        </nav>

        <div class="dwg-topbar__tools">
          <button type="button" class="topbar-tool topbar-search" data-open-palette title="打开工程检索终端（快捷键 ⌘K 或 /）">
            <span class="topbar-tool__icon" aria-hidden="true">⌕</span>
            <span class="topbar-tool__txt">检索</span>
            <kbd class="topbar-tool__kbd" aria-hidden="true">/</kbd>
          </button>
          <button type="button" class="topbar-tool topbar-sound" data-sound-toggle aria-pressed="false" title="开启机械交互声效（默认关闭）">
            <span class="topbar-tool__icon" aria-hidden="true">♪</span>
            <span class="topbar-tool__txt" data-sound-label>声效</span>
          </button>
          <button type="button" class="topbar-replay" data-replay-intro title="重新播放机械激活机构开场动画">
            <span class="topbar-replay__icon" aria-hidden="true">▶</span>
            <span class="topbar-replay__txt">激活开场</span>
          </button>
          <button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" title="切换亮色制图纸 / 暗色蓝图主题">
            <span class="theme-toggle__swatch" aria-hidden="true"></span>
            <span data-theme-label>制图纸 · 亮色</span>
          </button>
        </div>
      </div>
      ${renderVernierRuler()}
    </header>
  `;
}

function parseKpiCounter(value: string): string {
  const m = value.match(/^([^\d]*)(\d+)(.*)$/);
  if (!m) return '';
  return ` data-count-target="${esc(m[2])}" data-count-prefix="${esc(m[1])}" data-count-suffix="${esc(m[3])}" data-count-final="${esc(value)}"`;
}

export function renderHeroSection(site: SiteMeta): string {
  const barWidths = ['92%', '97.5%', '86%'];
  const kpiCodes = ['IND-01 // AWARDS', 'IND-02 // RANKING', 'IND-03 // ENGLISH'];

  return `
    <section class="sheet hero" id="sheet-hero" data-zone="ZONE A1–F1" data-dwg="DWG NO. TMC-2026-001">
      <div class="hero__ruler-top">
        <span class="hero__stamp">GB/T 14689-2008 // A0 工程图框</span>
        <span>PROJECTION: FIRST ANGLE ⟐ // UNITS: MM // SCALE 1:1</span>
        <span>ARCHIVE: ${esc(site.archiveYear)}</span>
      </div>

      <div class="hero__title-wrap">
        <div class="hero__name-block">
          <!-- Vertical GB/T Cap-Height Dimension Callout -->
          <div class="hero__vdim" aria-hidden="true">
            <span class="hero__vdim-tick"></span>
            <span class="hero__vdim-line"></span>
            <span class="hero__vdim-lbl mono">13.4VW</span>
            <span class="hero__vdim-line"></span>
            <span class="hero__vdim-tick"></span>
          </div>
          <div class="hero__name-col" data-drum-replay data-snap data-verb="RE-ROLL" title="点击重播机械滚筒滚字动画">
            <h1 class="hero__name-zh" data-drum-group="zh">${renderZhDrumName(site.nameZh)}</h1>
            <div class="hero__en-row">
              <div class="hero__name-en" data-drum-group="en">${renderEnDrumName(site.nameEn)}</div>
              <span class="hero__en-callout mono" aria-hidden="true">
                <i class="hero__en-leader"></i>
                <span>⌖ DATUM A · MECH ENG</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Live interactive parametric CAD mechanism mount (src/fx/hero-mechanism.ts) -->
        <div class="hero__schematic hero__mech-bay" id="hero-mechanism-root" aria-hidden="true"></div>

        <aside class="hero__datum-box" aria-label="图纸基础参数">
          <div class="hero__datum-row"><span>图号 DWG</span><strong>TMC-2026-001</strong></div>
          <div class="hero__datum-row"><span>院校 INST</span><strong>合肥工业大学</strong></div>
          <div class="hero__datum-row"><span>专业 SPEC</span><strong>机械工程 / 本科</strong></div>
          <div class="hero__datum-row"><span>届别 CLASS</span><strong>${esc(site.archiveYear)} 届</strong></div>
          <div class="hero__datum-row"><span>图幅 SHEETS</span><strong>07 张装配总图</strong></div>
        </aside>
      </div>

      <div class="hero__identity-strip">
        <p class="hero__identity">${esc(site.identity)}</p>
        <div class="hero__actions">
          <a href="#sheet-projects" class="dwg-btn dwg-btn--signal">展开项目图册 ↓</a>
          <a href="#sheet-awards" class="dwg-btn">获奖明细表</a>
          <a href="#sheet-contact" class="dwg-btn dwg-btn--ghost">联系方式</a>
        </div>
      </div>

      <div class="hero__kpis" aria-label="核心工程指标">
        ${site.heroMetrics
          .map(
            (m, i) => `
          <div class="hero-kpi">
            <div class="hero-kpi__code">
              <span>${kpiCodes[i] ?? `IND-0${i + 1}`}</span>
              <span>TOL ±0.00</span>
            </div>
            <div>
              <div class="hero-kpi__val"${parseKpiCounter(m.value)}>${esc(m.value)}</div>
              <div class="hero-kpi__label">${esc(m.label)}</div>
              <p class="hero-kpi__detail">${esc(m.detail)}</p>
            </div>
            <div class="hero-kpi__bar" aria-hidden="true">
              <i style="width:${barWidths[i] ?? '88%'}"></i>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>

      <div class="hero__corners">
        <span>⌖ DATUM A · ORIGIN (0000.0, 0000.0)</span>
        <span>SCROLL ↓ 逐张检视图纸 · 点击任意项目展开详图</span>
        <span>REV 07 // VERIFIED FACTS ONLY</span>
      </div>
    </section>
  `;
}
