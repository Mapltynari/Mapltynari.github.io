import type { CertItem, CertKey, InternshipData } from '../ui/content-types';
import { esc } from '../ui/dom';

export function renderInternshipSection(
  intern: InternshipData,
  certsByKey: Record<CertKey, CertItem>,
): string {
  const cert = certsByKey[intern.certKey];

  return `
    <section class="sheet" id="sheet-internship" data-zone="ZONE A6–F6" data-dwg="DWG NO. TMC-2026-006">
      <header class="sheet-head">
        <span class="sheet-head__num">06</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">PROCESS ROUTING SHEET // INDUSTRIAL INTERNSHIP</span>
          <h2 class="sheet-head__h2">实习工艺卡</h2>
        </div>
        <div class="sheet-head__meta">
          <div>${esc(intern.short)}</div>
          <div>${esc(intern.period)}</div>
        </div>
      </header>

      <article class="process-card">
        <div class="process-card__head">
          <div class="process-card__cell">
            <span>单位 / ENTERPRISE</span>
            <strong>${esc(intern.company)}</strong>
          </div>
          <div class="process-card__cell">
            <span>岗位 / ROLE</span>
            <strong>${esc(intern.role)}</strong>
          </div>
          <div class="process-card__cell">
            <span>实习周期 / PERIOD</span>
            <strong class="mono">${esc(intern.period)}</strong>
          </div>
          <div class="process-card__cell">
            <span>工艺卡编号 / CARD NO.</span>
            <strong class="mono">PRC-WLR-2026-01</strong>
          </div>
        </div>

        <div class="process-card__body">
          <div>
            <span class="en-label" style="font-size:0.74rem;color:var(--ink-2);display:block;margin-bottom:12px;">
              OPERATIONS // 实习职责与执行记录
            </span>
            <ol class="process-steps">
              ${intern.bullets
                .map(
                  (bullet, i) => `
                <li>
                  <span class="process-steps__op">OP-${(i + 1) * 10}</span>
                  <span style="line-height:1.68;">${esc(bullet)}</span>
                </li>
              `,
                )
                .join('')}
            </ol>
          </div>

          <div class="dwg-panel" style="background:var(--paper);">
            <div class="dwg-panel__head">
              <h3 class="dwg-panel__title" style="font-size:1.25rem;">实习证明文件</h3>
              <span class="dwg-panel__tag">CERT // VERIFIED</span>
            </div>
            ${
              cert
                ? `
              <button
                type="button"
                class="viewer__main"
                style="border:1.5px solid var(--ink);margin-bottom:12px;padding:12px;"
                data-open-cert="${esc(cert.key)}"
                aria-label="放大查看：${esc(cert.title)}"
              >
                <img src="${esc(cert.thumb)}" alt="${esc(cert.title)}" width="${cert.thumbWidth}" height="${cert.thumbHeight}" loading="lazy" style="max-height:176px;" />
              </button>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <span style="font-size:0.82rem;color:var(--ink-2);">${esc(cert.title)}</span>
                <button type="button" class="dwg-btn" data-open-cert="${esc(cert.key)}">放大查看 ↗</button>
              </div>
            `
                : ''
            }
          </div>
        </div>

        <div class="process-metrics" aria-label="实习关键量化数据">
          ${intern.metrics
            .map(
              (m) => `
            <div class="process-metric">
              <div
                class="process-metric__val"
                data-count-target="${m.numericTarget}"
                data-count-prefix="${esc(m.prefix ?? '')}"
                data-count-suffix="${esc(m.suffix)}"
                data-count-final="${esc(m.value)}"
              >${esc(m.value)}</div>
              <div class="process-metric__lbl">${esc(m.label)}</div>
            </div>
          `,
            )
            .join('')}
        </div>
      </article>
    </section>
  `;
}
