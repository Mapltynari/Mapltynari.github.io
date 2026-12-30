import type { CertItem, CertKey, GradesData, ProjectId, ProjectTabId, SkillGroup } from '../ui/content-types';
import { esc } from '../ui/dom';

const GDT_SYMBOLS = [
  { sym: '⌖', datum: 'A', tol: '∅0.02' },
  { sym: '⟂', datum: 'B', tol: '0.05' },
  { sym: '∥', datum: 'C', tol: '0.02' },
  { sym: '◯', datum: 'D', tol: '0.01' },
  { sym: '⌭', datum: 'E', tol: '0.03' },
];

type SkillLink =
  | { kind: 'project'; projectId: ProjectId; tab: ProjectTabId; ref: string }
  | { kind: 'sheet'; sheetId: string; ref: string }
  | { kind: 'cert'; certKey: CertKey; ref: string };

const SKILL_LINKS: Record<string, SkillLink> = {
  SolidWorks: { kind: 'project', projectId: 'rehab', tab: 'design', ref: 'P01 智态步导 · P02 御风护翼 · P04 双臂躯干' },
  Abaqus: { kind: 'project', projectId: 'innov', tab: 'sim', ref: 'P03 TPMS 大创 · P01 拓扑优化' },
  Ansys: { kind: 'project', projectId: 'spray', tab: 'design', ref: 'P05 喷涂机器人力学/运动学仿真' },
  机械结构设计: { kind: 'project', projectId: 'dualarm', tab: 'design', ref: 'P04 移动双臂躯干 · P01 康复 · P02 风电' },
  装配分析: { kind: 'project', projectId: 'wind', tab: 'design', ref: 'P02 御风护翼 · P01 整机 · P04 双臂工作区' },
  运行检查: { kind: 'sheet', sheetId: 'sheet-internship', ref: '06 威拉里装备调试实习' },
  参数校准: { kind: 'sheet', sheetId: 'sheet-internship', ref: '06 威拉里 ~70 组参数校准' },
  数据记录: { kind: 'sheet', sheetId: 'sheet-internship', ref: '06 威拉里 10 轮工艺调试' },
  'CET-6 583': { kind: 'cert', certKey: 'cet6', ref: '查看六级成绩单原件' },
};

function renderSkillTag(item: string): string {
  const link = SKILL_LINKS[item];
  if (!link) {
    return `<span class="tool-tag">${esc(item)}</span>`;
  }
  if (link.kind === 'project') {
    return `<button type="button" class="tool-tag tool-tag--link" data-open-project="${link.projectId}" data-open-tab="${link.tab}" data-skill-ref="${esc(link.ref)}" title="直达关联工程：${esc(link.ref)}">${esc(item)} <i aria-hidden="true">↗</i></button>`;
  }
  if (link.kind === 'cert') {
    return `<button type="button" class="tool-tag tool-tag--link" data-open-cert="${link.certKey}" data-skill-ref="${esc(link.ref)}" title="${esc(link.ref)}">${esc(item)} <i aria-hidden="true">↗</i></button>`;
  }
  return `<button type="button" class="tool-tag tool-tag--link" data-jump-sheet="${link.sheetId}" data-skill-ref="${esc(link.ref)}" title="直达关联经历：${esc(link.ref)}">${esc(item)} <i aria-hidden="true">↗</i></button>`;
}

export function renderGradesSection(
  grades: GradesData,
  skills: readonly SkillGroup[],
  certsByKey: Record<CertKey, CertItem>,
): string {
  const schCert = certsByKey[grades.scholarship.certKey];
  const cetCert = certsByKey[grades.cet6.certKey];
  const scores = grades.coreCourses.map((c) => c.score);
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);

  return `
    <section class="sheet" id="sheet-grades" data-zone="ZONE A5–F5" data-dwg="DWG NO. TMC-2026-005">
      <header class="sheet-head">
        <span class="sheet-head__num">05</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">TOLERANCE BANDS &amp; GD&amp;T FEATURE FRAMES</span>
          <h2 class="sheet-head__h2">成绩与能力</h2>
        </div>
        <div class="sheet-head__meta">
          <div>综合排名 ${esc(grades.rank.value)} · CET-6 ${grades.cet6.score}</div>
          <div>核心课程公差带 &amp; 形位公差技能框</div>
        </div>
      </header>

      <div class="grades-grid">
        <!-- Left: Core Courses Tolerance-Band Bar Chart (balanced vertically) -->
        <div class="dwg-panel grades-panel--courses">
          <div>
            <div class="dwg-panel__head">
              <h3 class="dwg-panel__title">核心课程成绩公差带</h3>
              <span class="dwg-panel__tag">SCALE 0–100 // CORE COURSES</span>
            </div>

            <div class="tol-list">
              ${grades.coreCourses
                .map(
                  (c) => `
                    <div class="tol-row">
                      <div class="tol-row__top">
                        <span class="tol-row__name">${esc(c.name)}</span>
                        <span class="tol-row__score">
                          <span data-score-target="${c.score}">${c.score}</span>
                          <small>/ 100</small>
                        </span>
                      </div>
                      <div class="tol-track" role="img" aria-label="${esc(c.name)} ${c.score} 分（满分 100）">
                        <div class="tol-bar" style="width:${c.score}%;"></div>
                      </div>
                    </div>
                  `,
                )
                .join('')}
            </div>

            <div class="tol-ruler mono" aria-hidden="true">
              <span style="left:0%">0</span>
              <span style="left:25%">25</span>
              <span style="left:50%">50</span>
              <span style="left:75%">75</span>
              <span class="tol-ruler__end">100</span>
            </div>
          </div>

          <!-- Structured GB/T BOM summary row so left & right columns align with zero empty slab -->
          <div class="grades-bom-foot">
            <div class="grades-bom-stats mono">
              <div>
                <span>CORE RANGE // 分数区间</span>
                <strong>${minScore} – ${maxScore} / 100</strong>
              </div>
              <div>
                <span>CORE COURSES // 核心课程</span>
                <strong>${grades.coreCourses.length} 门</strong>
              </div>
            </div>
            <div class="grades-bom-note">
              <span class="mono grades-bom-note__tag">OTHER COURSES // 其他已修读专业与基础课程</span>
              <p class="grades-note">${esc(grades.otherCoursesNote)}</p>
            </div>
          </div>
        </div>

        <!-- Right: Rank, Scholarship, CET-6 -->
        <div class="grades-stack">
          <div class="dwg-panel">
            <div class="dwg-panel__head">
              <h3 class="dwg-panel__title">综合排名与奖学金</h3>
              <span class="dwg-panel__tag">RANK // SCHOLARSHIP</span>
            </div>
            <div class="rank-hero">
              <span class="rank-hero__big">${esc(grades.rank.value)}</span>
              <p style="font-size:0.9rem;color:var(--ink-2);">${esc(grades.rank.detail)}</p>
            </div>
            <div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--rule-strong);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div>
                <div class="mono" style="font-size:0.72rem;color:var(--ink-2);">${esc(grades.scholarship.kicker)}</div>
                <strong style="font-size:0.98rem;">${esc(grades.scholarship.title)}</strong>
                <div style="font-size:0.82rem;color:var(--ink-2);margin-top:2px;">${esc(grades.scholarship.detail)}</div>
              </div>
              ${
                schCert
                  ? `
                <button type="button" class="cert-thumb-btn" data-open-cert="${esc(schCert.key)}">
                  <img src="${esc(schCert.thumb)}" alt="${esc(schCert.title)}" width="${schCert.thumbWidth}" height="${schCert.thumbHeight}" loading="lazy" />
                  <span>奖学金证书</span>
                </button>
              `
                  : ''
              }
            </div>
          </div>

          <div class="dwg-panel">
            <div class="dwg-panel__head">
              <h3 class="dwg-panel__title">${esc(grades.cet6.title)}</h3>
              <span class="dwg-panel__tag">${esc(grades.cet6.kicker)}</span>
            </div>

            <div class="rank-hero">
              <span class="rank-hero__big mono">${grades.cet6.score}</span>
              ${
                cetCert
                  ? `
                <button type="button" class="cert-thumb-btn" data-open-cert="${esc(cetCert.key)}">
                  <img src="${esc(cetCert.thumb)}" alt="${esc(cetCert.title)}" width="${cetCert.thumbWidth}" height="${cetCert.thumbHeight}" loading="lazy" />
                  <span>查看成绩报告单</span>
                </button>
              `
                  : ''
              }
            </div>

            <div class="cet-breakdown">
              ${grades.cet6.breakdown
                .map(
                  (item) => `
                <div class="cet-cell">
                  <span>${esc(item.label)}</span>
                  <strong>${esc(item.value)}</strong>
                </div>
              `,
                )
                .join('')}
            </div>
            <p style="font-size:0.78rem;color:var(--ink-2);">${esc(grades.cet6.privacyNote)}</p>
          </div>
        </div>
      </div>

      <!-- GD&T Feature Control Frames for Technical Skills -->
      <div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
          <h3 class="zh-display" style="font-size:1.55rem;">专业技能 · 形位公差框</h3>
          <span class="mono" style="font-size:0.74rem;color:var(--ink-2);">ISO 1101 // GEOMETRIC DIMENSIONING &amp; TOLERANCING</span>
        </div>

        <div class="gdt-grid">
          ${skills
            .map((group, idx) => {
              const g = GDT_SYMBOLS[idx % GDT_SYMBOLS.length];
              return `
                <div class="gdt-frame" data-gdt-idx="${idx}">
                  <div class="gdt-frame__sym" aria-hidden="true">
                    <span class="gdt-sym-glyph">${g.sym}</span>
                    <span class="gdt-frame__datum">${g.datum}</span>
                  </div>
                  <div class="gdt-frame__body">
                    <div class="gdt-frame__cat">
                      <span>${esc(group.category)}</span>
                      <span style="float:right;color:var(--ink-2);font-weight:400;">${g.tol}</span>
                    </div>
                    <div class="gdt-frame__items">
                      ${group.items.map((item) => renderSkillTag(item)).join('')}
                    </div>
                    <div class="gdt-frame__ref mono" data-gdt-ref aria-live="polite">点击带 ↗ 技能直达关联工程图纸</div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>
  `;
}
