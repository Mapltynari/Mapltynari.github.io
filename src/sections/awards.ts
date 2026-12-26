import type { AwardItem, CertItem, CertKey } from '../ui/content-types';
import { esc } from '../ui/dom';

export function renderAwardsSection(
  awards: readonly AwardItem[],
  certsByKey: Record<CertKey, CertItem>,
): string {
  return `
    <section class="sheet" id="sheet-awards" data-zone="ZONE A4–F4" data-dwg="DWG NO. TMC-2026-004">
      <header class="sheet-head">
        <span class="sheet-head__num">04</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">GB/T BILL OF MATERIALS // HONORS &amp; CERTIFICATES</span>
          <h2 class="sheet-head__h2">获奖明细表</h2>
        </div>
        <div class="sheet-head__meta">
          <div>共 ${awards.length} 项学科与英语竞赛获奖</div>
          <div>点击证书缩略图在灯箱中放大检视</div>
        </div>
      </header>

      <div class="bom-table-wrap">
        <table class="bom-table">
          <thead>
            <tr>
              <th scope="col">序号</th>
              <th scope="col">竞赛名称与作品说明</th>
              <th scope="col">级别 / 奖项</th>
              <th scope="col">时间 / 主办</th>
              <th scope="col">证书 / 关联图纸</th>
            </tr>
          </thead>
          <tbody>
            ${awards
              .map((a, idx) => {
                const isNat = a.level.includes('国家');
                const cert = a.certKey ? certsByKey[a.certKey] : null;
                return `
                  <tr${cert ? ` data-cert-thumb="${esc(cert.thumb)}" data-cert-label="${esc(a.short)}"` : ''}>
                    <td class="bom-table__seq">${String(idx + 1).padStart(2, '0')}</td>
                    <td class="bom-table__name">
                      <strong>${esc(a.name)}</strong>
                      ${a.sub && a.sub !== a.name ? `<span class="bom-table__sub">${esc(a.sub)}</span>` : ''}
                      ${
                        a.facts && a.facts.length > 0
                          ? `
                        <div class="bom-table__facts">
                          ${a.facts.map((f) => `<span><b>${esc(f.label)}：</b>${esc(f.value)}</span>`).join('')}
                        </div>
                      `
                          : ''
                      }
                    </td>
                    <td class="bom-table__level-col">
                      <div class="bom-table__level-wrap">
                        <span class="level-pill${isNat ? ' level-pill--nat' : ' level-pill--prov'}">${esc(a.level)}</span>
                        <strong style="font-size:0.94rem;white-space:nowrap;">${esc(a.result)}</strong>
                      </div>
                    </td>
                    <td class="mono bom-table__date-col" style="font-size:0.8rem;color:var(--ink-2);">
                      <div>${esc(a.date || '—')}</div>
                      ${a.organizer ? `<div style="margin-top:4px;font-family:var(--font-body);">${esc(a.organizer)}</div>` : ''}
                    </td>
                    <td class="bom-table__actions-col">
                      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                        ${
                          cert
                            ? `
                          <button
                            type="button"
                            class="cert-thumb-btn"
                            data-open-cert="${esc(cert.key)}"
                          >
                            <img src="${esc(cert.thumb)}" alt="${esc(cert.title)}" width="${cert.thumbWidth}" height="${cert.thumbHeight}" loading="lazy" />
                            <span>查看证书</span>
                          </button>
                        `
                            : `<span class="mono" style="font-size:0.74rem;color:var(--ink-2);">校级记录</span>`
                        }
                        ${
                          a.projectId
                            ? `
                          <button
                            type="button"
                            class="dwg-btn dwg-btn--ghost"
                            style="min-height:34px;padding:4px 10px;font-size:0.74rem;"
                            data-open-project="${esc(a.projectId)}"
                            data-open-tab="overview"
                          >
                            项目详图 ↗
                          </button>
                        `
                            : ''
                        }
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}
