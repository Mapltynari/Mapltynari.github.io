import type { EducationData, SiteMeta } from '../ui/content-types';
import { esc } from '../ui/dom';

export function renderContactSection(edu: EducationData, site: SiteMeta): string {
  const telHref = `tel:${site.phone.replace(/\s+/g, '')}`;

  return `
    <section class="sheet contact-sheet" id="sheet-contact" data-zone="ZONE A7–F7" data-dwg="DWG NO. TMC-2026-007">
      <header class="sheet-head">
        <span class="sheet-head__num">07</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">EDUCATION &amp; MASTER TITLE BLOCK // CONTACT</span>
          <h2 class="sheet-head__h2">教育与联系</h2>
        </div>
        <div class="sheet-head__meta">
          <div>${esc(edu.school)} · ${esc(edu.period)}</div>
          <div>FINAL SHEET 07 / 07</div>
        </div>
      </header>

      <div class="edu-contact-grid">
        <!-- Education Panel -->
        <div class="dwg-panel">
          <div class="dwg-panel__head">
            <h3 class="dwg-panel__title">${esc(edu.school)}</h3>
            <span class="dwg-panel__tag mono">${esc(edu.period)}</span>
          </div>
          <p style="font-weight:700;font-size:1rem;color:var(--signal-text);">${esc(edu.meta)}</p>

          <div style="margin-top:18px;">
            <span class="en-label" style="font-size:0.74rem;color:var(--ink-2);">// CORE CURRICULUM</span>
            <ul class="course-chips">
              ${edu.courses.map((c) => `<li class="course-chip">${esc(c)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Master GB/T Title Block with Email, Phone & Copy -->
        <div class="master-tb" aria-label="最终图纸标题栏与联系方式">
          <div class="master-tb__main">
            <span class="en-label" style="font-size:0.74rem;color:var(--ink-2);">// CONTACT // EMAIL &amp; TEL</span>
            <p style="font-size:0.96rem;">${esc(site.contactSubtitle)}</p>

            <div class="master-tb__channels">
              <div class="master-tb__channel">
                <span class="master-tb__ch-lbl mono">EMAIL // 邮箱</span>
                <a class="master-tb__email" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
              </div>
              <div class="master-tb__channel">
                <span class="master-tb__ch-lbl mono">TEL // 电话</span>
                <a class="master-tb__phone" href="${esc(telHref)}">${esc(site.phone)}</a>
              </div>
            </div>

            <div class="master-tb__actions">
              <button type="button" class="dwg-btn dwg-btn--signal" id="copy-email-btn" data-copy-email="${esc(site.email)}">
                复制邮箱
              </button>
              <button type="button" class="dwg-btn dwg-btn--signal" id="copy-phone-btn" data-copy-phone="${esc(site.phone)}">
                复制电话
              </button>
              <a class="dwg-btn" href="mailto:${esc(site.email)}">发送邮件 ↗</a>
              <a class="dwg-btn" href="${esc(telHref)}">拨打电话 ↗</a>
              <button type="button" class="dwg-btn dwg-btn--ghost" id="replay-intro-btn">
                重播激活开场 ↻
              </button>
            </div>
            <div class="copy-toast" id="copy-toast" role="status" aria-live="polite"></div>
          </div>

          <div class="master-tb__meta">
            <div class="master-tb__cell">
              <span>设计 / DESIGNER</span>
              <strong>${esc(site.nameZh)}</strong>
            </div>
            <div class="master-tb__cell">
              <span>比例 / SCALE</span>
              <strong>1 : 1</strong>
            </div>
            <div class="master-tb__cell">
              <span>图号 / DWG NO.</span>
              <strong>TMC-2026-007</strong>
            </div>
            <div class="master-tb__cell">
              <span>标准 / STD</span>
              <strong>GB/T 14689</strong>
            </div>
            <div class="master-tb__cell">
              <span>版次 / REV</span>
              <strong>V8.0 (2026)</strong>
            </div>
            <div class="master-tb__cell">
              <span>共 N 张 / SHEETS</span>
              <strong>第 7 张 / 共 7 张</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Live CAD Engineering Status Bar (cleared above fixed bottom-right titleblock) -->
      <footer class="cad-status-bar mono" aria-label="工程图纸运行状态栏">
        <div class="cad-status-bar__left">
          <span class="cad-status-bar__pill">DWG REV 8.0</span>
          <span id="cad-viewport-readout">VIEWPORT 1440×900 · DPR 1.0</span>
          <span>GB/T 14689 · FIRST ANGLE</span>
        </div>
        <div class="cad-status-bar__right">
          <button type="button" class="cad-status-bar__cmd" data-open-palette>
            ⌘K / 工程终端检索 ↗
          </button>
        </div>
      </footer>
    </section>
  `;
}
