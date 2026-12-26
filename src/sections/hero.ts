import type { SiteMeta } from '../ui/content-types';
import { esc } from '../ui/dom';
import { SHEETS } from '../ui/titleblock';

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
          <span style="color:var(--ink-2);">DWG-${esc(site.archiveYear)}</span>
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
          <button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" title="切换亮色制图纸 / 暗色蓝图主题">
            <span class="theme-toggle__swatch" aria-hidden="true"></span>
            <span data-theme-label>制图纸 · 亮色</span>
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderHeroSchematicSvg(): string {
  // Low-contrast pure-SVG orthographic/section technical drawing (gear-shaft coupling assembly)
  return `
    <div class="hero__schematic" aria-hidden="true">
      <svg viewBox="0 0 420 230" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Centerlines (long-dash dot) -->
        <line x1="16" y1="115" x2="224" y2="115" stroke="currentColor" stroke-width="0.9" stroke-dasharray="14 4 2 4" opacity="0.65" />
        <line x1="120" y1="14" x2="120" y2="216" stroke="currentColor" stroke-width="0.9" stroke-dasharray="14 4 2 4" opacity="0.65" />
        <line x1="256" y1="115" x2="404" y2="115" stroke="currentColor" stroke-width="0.9" stroke-dasharray="14 4 2 4" opacity="0.65" />

        <!-- Front View: Outer Flange & Pitch Circle -->
        <circle cx="120" cy="115" r="78" stroke="currentColor" stroke-width="1.35" />
        <circle cx="120" cy="115" r="66" stroke="var(--signal)" stroke-width="1" stroke-dasharray="9 4 2 4" opacity="0.85" />
        <circle cx="120" cy="115" r="52" stroke="currentColor" stroke-width="1" />
        <circle cx="120" cy="115" r="26" stroke="currentColor" stroke-width="1.35" />
        <!-- Keyway slot -->
        <path d="M114 89 V81 H126 V89" stroke="currentColor" stroke-width="1.2" />

        <!-- 6x Bolt Holes on Pitch Circle -->
        <circle cx="186" cy="115" r="5.5" stroke="currentColor" stroke-width="1.1" />
        <circle cx="54" cy="115" r="5.5" stroke="currentColor" stroke-width="1.1" />
        <circle cx="153" cy="57.8" r="5.5" stroke="currentColor" stroke-width="1.1" />
        <circle cx="87" cy="57.8" r="5.5" stroke="currentColor" stroke-width="1.1" />
        <circle cx="153" cy="172.2" r="5.5" stroke="currentColor" stroke-width="1.1" />
        <circle cx="87" cy="172.2" r="5.5" stroke="currentColor" stroke-width="1.1" />

        <!-- Section Cutting Plane Arrows A-A -->
        <line x1="120" y1="22" x2="138" y2="22" stroke="currentColor" stroke-width="1.4" />
        <polygon points="142,22 134,19 134,25" fill="currentColor" />
        <text x="147" y="25" fill="currentColor" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">A</text>
        <line x1="120" y1="208" x2="138" y2="208" stroke="currentColor" stroke-width="1.4" />
        <polygon points="142,208 134,205 134,211" fill="currentColor" />
        <text x="147" y="211" fill="currentColor" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">A</text>

        <!-- Radial Diameter Callout -->
        <line x1="175" y1="60" x2="212" y2="30" stroke="currentColor" stroke-width="0.9" />
        <line x1="212" y1="30" x2="258" y2="30" stroke="currentColor" stroke-width="0.9" />
        <text x="215" y="25" fill="currentColor" font-family="JetBrains Mono, monospace" font-size="9">Ø156 H7</text>

        <!-- Right View: Half-Section Elevation A-A -->
        <rect x="274" y="37" width="28" height="156" stroke="currentColor" stroke-width="1.35" />
        <rect x="302" y="64" width="66" height="102" stroke="currentColor" stroke-width="1.35" />
        <rect x="368" y="88" width="24" height="54" stroke="currentColor" stroke-width="1.2" />
        <!-- Bore dashed hidden lines -->
        <line x1="274" y1="89" x2="392" y2="89" stroke="currentColor" stroke-width="1" stroke-dasharray="5 3" />
        <line x1="274" y1="141" x2="392" y2="141" stroke="currentColor" stroke-width="1" stroke-dasharray="5 3" />
        <!-- 45deg Section Hatching in Upper Flange -->
        <path d="M274 52 L289 37 M274 66 L302 38 M274 80 L302 52 M280 88 L302 66 M294 88 L302 80" stroke="currentColor" stroke-width="0.75" opacity="0.7" />
        <path d="M302 74 L312 64 M302 88 L326 64 M316 88 L340 64 M330 88 L354 64 M344 88 L368 64 M358 88 L368 78" stroke="currentColor" stroke-width="0.75" opacity="0.7" />

        <!-- Bottom Overall Dimension Line -->
        <line x1="274" y1="196" x2="274" y2="215" stroke="currentColor" stroke-width="0.85" />
        <line x1="392" y1="145" x2="392" y2="215" stroke="currentColor" stroke-width="0.85" />
        <line x1="278" y1="210" x2="388" y2="210" stroke="currentColor" stroke-width="0.95" />
        <polygon points="274,210 282,207.5 282,212.5" fill="currentColor" />
        <polygon points="392,210 384,207.5 384,212.5" fill="currentColor" />
        <text x="315" y="205" fill="currentColor" font-family="JetBrains Mono, monospace" font-size="9">118.00</text>
        <text x="304" y="54" fill="currentColor" font-family="JetBrains Mono, monospace" font-size="8.5" opacity="0.85">SEC A–A · Ra 1.6</text>
      </svg>
    </div>
  `;
}

export function renderHeroSection(site: SiteMeta): string {
  const barWidths = ['92%', '92%', '86%'];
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
          <div class="hero__name-col">
            <h1 class="hero__name-zh">${esc(site.nameZh)}</h1>
            <div class="hero__en-row">
              <span class="hero__name-en">${esc(site.nameEn)}</span>
              <span class="hero__en-callout mono" aria-hidden="true">
                <i class="hero__en-leader"></i>
                <span>⌖ DATUM A · MECH ENG</span>
              </span>
            </div>
          </div>
        </div>

        ${renderHeroSchematicSvg()}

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
          <a href="#sheet-contact" class="dwg-btn dwg-btn--ghost">联系邮箱</a>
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
              <div class="hero-kpi__val">${esc(m.value)}</div>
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
