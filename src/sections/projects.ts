import type { Project, ProjectTabId } from '../ui/content-types';
import { esc } from '../ui/dom';

export function renderProjectsSection(
  projects: readonly Project[],
  tabLabels: Record<ProjectTabId, string>,
): string {
  return `
    <section class="sheet" id="sheet-projects" data-zone="ZONE A2–F2" data-dwg="DWG NO. TMC-2026-002">
      <header class="sheet-head">
        <span class="sheet-head__num">02</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">ENGINEERING PORTFOLIO // PROJECT SHEETS</span>
          <h2 class="sheet-head__h2">项目图册</h2>
        </div>
        <div class="sheet-head__meta">
          <div>共 ${projects.length} 项核心工程项目</div>
          <div>点击任意项目展开 概述 / 设计 / 仿真 / 视频 / 我的角色</div>
        </div>
      </header>

      <div class="proj-list">
        ${projects
          .map((p) => {
            const card = renderProjectCard(p, tabLabels);
            if (p.id === 'innov') {
              return `
                ${card}
                <!-- LIVE Interactive Gyroid–Diamond TPMS Implicit-Surface Lab (DWG-P03 companion, lazy mounted via IntersectionObserver) -->
                <div class="tpms-bay" id="tpms-lab-bay" aria-label="DWG-P03 配套 Gyroid–Diamond TPMS 隐式场实时实验室">
                  <div id="tpms-lab-root" class="tpms-bay__host">
                    <div class="tpms-bay__placeholder mono">DWG-P03 // INITIALIZING IMPLICIT TPMS SOLVER · 滚动至此自动加载实时实验室…</div>
                  </div>
                </div>
              `;
            }
            return card;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderProjectCard(
  project: Project,
  tabLabels: Record<ProjectTabId, string>,
): string {
  const cover = project.hero ?? project.overviewImages?.[0] ?? null;
  const isChartCard =
    !project.hero ||
    project.id === 'wind' ||
    project.id === 'innov' ||
    project.id === 'dualarm' ||
    project.id === 'spray';
  const extraCharts = isChartCard
    ? project.hero
      ? (project.heroMore ?? []).slice(0, 3)
      : (project.overviewImages ?? []).slice(1, 4)
    : [];
  const specs = project.specs ?? [];

  const imgFitClass = isChartCard
    ? ' proj-sheet__img-btn--chart'
    : project.id === 'rehab'
      ? ' proj-sheet__img-btn--portrait'
      : ' proj-sheet__img-btn--cover';

  return `
    <article class="proj-sheet" data-project-card="${esc(project.id)}">
      <div class="proj-sheet__bar">
        <div class="proj-sheet__bar-left">
          <span class="proj-sheet__no">DWG-P${esc(project.no)}</span>
          <span class="proj-sheet__badge">${esc(project.badge)}</span>
          <span class="proj-sheet__role">担任：${esc(project.role)}</span>
          ${
            project.videos && project.videos.length > 0
              ? `<button type="button" class="proj-sheet__vid-pill" data-open-project="${esc(project.id)}" data-open-tab="video">▶ ${project.videos.length > 1 ? `含 ${project.videos.length} 段演示视频` : '含样机实测视频'}</button>`
              : project.id === 'innov'
                ? `<button type="button" class="proj-sheet__lab-pill" data-jump-tpms-lab>⚡ 含实时隐式场实验室</button>`
                : ''
          }
        </div>
        <span style="color:var(--ink-2);">TABS: ${project.tabs.map((t) => tabLabels[t]).join(' / ')}</span>
      </div>

      <div class="proj-sheet__grid">
        <div class="proj-sheet__media">
          ${
            cover
              ? `
            <button
              type="button"
              class="proj-sheet__img-btn sec-cut${imgFitClass}"
              data-sec-cut
              data-open-project="${esc(project.id)}"
              data-open-tab="overview"
              aria-label="展开项目详图：${esc(project.name)}"
            >
              <img
                class="sec-cut__media"
                src="${esc(cover.src)}"
                alt="${esc(cover.alt || cover.cap)}"
                width="${cover.width}"
                height="${cover.height}"
                loading="lazy"
              />
              <span class="sec-cut__beam" aria-hidden="true"></span>
              <i class="proj-reg proj-reg--tl" aria-hidden="true"></i>
              <i class="proj-reg proj-reg--tr" aria-hidden="true"></i>
              <i class="proj-reg proj-reg--bl" aria-hidden="true"></i>
              <i class="proj-reg proj-reg--br" aria-hidden="true"></i>
            </button>
            ${
              extraCharts.length > 0
                ? `
              <div class="proj-sheet__substrip">
                ${extraCharts
                  .map(
                    (img, i) => `
                  <button
                    type="button"
                    class="proj-sheet__subthumb"
                    data-open-project="${esc(project.id)}"
                    data-open-tab="overview"
                    aria-label="查看图表 0${i + 2}：${esc(img.alt || img.cap)}"
                  >
                    <img src="${esc(img.src)}" alt="${esc(img.alt || img.cap)}" width="${img.width}" height="${img.height}" loading="lazy" />
                  </button>
                `,
                  )
                  .join('')}
              </div>
            `
                : ''
            }
            <div class="proj-sheet__img-cap">
              <span>${esc(cover.cap)}</span>
              <span style="white-space:nowrap;">点击看详图 ↗</span>
            </div>
          `
              : ''
          }
        </div>

        <div class="proj-sheet__body">
          <div>
            <h3 class="proj-sheet__title">${esc(project.name)}</h3>
            <p class="proj-sheet__sub">${esc(project.sub)}</p>
            ${project.meta ? `<p class="proj-sheet__meta" style="margin-top:6px;">${esc(project.meta)}</p>` : ''}
          </div>

          <p class="proj-sheet__lead">${esc(project.lead)}</p>

          ${
            specs.length > 0
              ? `
            <dl class="proj-sheet__specs">
              ${specs
                .map(
                  (s) => `
                <div class="proj-sheet__spec">
                  <dt>${esc(s.value)}</dt>
                  <dd>${esc(s.label)}</dd>
                </div>
              `,
                )
                .join('')}
            </dl>
          `
              : project.bullets
                ? `
            <ul class="ov-bullets">
              ${project.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}
            </ul>
          `
                : ''
          }

          <div class="proj-sheet__tools" aria-label="使用工具">
            ${project.tools.map((t) => `<span class="tool-tag">${esc(t)}</span>`).join('')}
          </div>

          <div class="proj-sheet__tabs-cta">
            <button
              type="button"
              class="dwg-btn dwg-btn--signal"
              data-open-project="${esc(project.id)}"
              data-open-tab="overview"
            >
              展开完整图纸 ↗
            </button>
            ${project.tabs
              .filter((t) => t !== 'overview')
              .map(
                (t) => `
              <button
                type="button"
                class="dwg-btn dwg-btn--ghost"
                data-open-project="${esc(project.id)}"
                data-open-tab="${esc(t)}"
              >
                ${esc(tabLabels[t])}
              </button>
            `,
              )
              .join('')}
            ${
              project.id === 'innov'
                ? `<button type="button" class="dwg-btn dwg-btn--lab" data-jump-tpms-lab>实时实验室 ⚡</button>`
                : ''
            }
          </div>
        </div>
      </div>
    </article>
  `;
}
