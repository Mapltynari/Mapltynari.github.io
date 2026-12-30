import type { ContentBundle, Project, ProjectId, ProjectTabId } from './content-types';
import { esc, trapFocus } from './dom';
import { pauseScroll, resumeScroll } from './scroll-bus';
import { sfxDetent, sfxSlash } from './sound-bus';
import { playDrawerSlash, type DrawerSlashDirection } from '../fx/persona-transitions';
import { lightbox } from './lightbox';
import { bindImageViewers, renderImageViewer } from './viewer';
import { bindCompareBlocks, renderCompareBlock } from './compare';
import { bindFeaSwitchers, renderFeaSwitcher } from './fea-switcher';

export class ProjectDrawer {
  private root: HTMLElement | null = null;
  private bodyEl: HTMLElement | null = null;
  private codeEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private prevBtn: HTMLButtonElement | null = null;
  private nextBtn: HTMLButtonElement | null = null;
  private closeBtn: HTMLButtonElement | null = null;

  private data: ContentBundle;
  private currentProjectId: ProjectId | null = null;
  private currentTab: ProjectTabId = 'overview';
  private releaseTrap: (() => void) | null = null;
  private unbindResize: (() => void) | null = null;
  private previousFocus: HTMLElement | null = null;

  constructor(data: ContentBundle) {
    this.data = data;
    this.root = document.getElementById('project-drawer');
    this.bodyEl = document.getElementById('drawer-body');
    this.codeEl = document.getElementById('drawer-code');
    this.badgeEl = document.getElementById('drawer-badge');
    this.prevBtn = document.getElementById('drawer-prev') as HTMLButtonElement | null;
    this.nextBtn = document.getElementById('drawer-next') as HTMLButtonElement | null;
    this.closeBtn = document.getElementById('drawer-close') as HTMLButtonElement | null;

    this.closeBtn?.addEventListener('click', () => this.close());
    this.root?.querySelector('[data-drawer-close]')?.addEventListener('click', () => this.close());

    this.prevBtn?.addEventListener('click', () => this.stepProject(-1));
    this.nextBtn?.addEventListener('click', () => this.stepProject(1));

    document.addEventListener('keydown', (e) => {
      if (!this.isOpen() || lightbox.isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });

    window.addEventListener('hashchange', () => this.syncFromHash());
  }

  isOpen(): boolean {
    return Boolean(this.root && !this.root.hidden);
  }

  syncFromHash(): void {
    const match = window.location.hash.match(/^#project\/([a-z0-9_-]+)(?:\/(overview|design|sim|video|role))?$/);
    if (match) {
      const id = match[1] as ProjectId;
      if (!(id in this.data.PROJECTS_BY_ID)) return;
      const tab = (match[2] as ProjectTabId | undefined) || 'overview';
      this.open(id, tab, false);
    }
  }

  open(
    id: ProjectId,
    tab: ProjectTabId = 'overview',
    updateHash = true,
    direction?: DrawerSlashDirection,
  ): void {
    const project = this.data.PROJECTS_BY_ID[id];
    if (!project || !this.root || !this.bodyEl) return;

    const validTab = project.tabs.includes(tab) ? tab : project.tabs[0];
    const apply = () => this.applyOpen(project, validTab, updateHash);

    if (!updateHash) {
      apply();
      return;
    }

    const dir: DrawerSlashDirection = direction ?? (this.isOpen() ? 'next' : 'open');
    sfxSlash();
    void playDrawerSlash({
      code: `DWG-P${project.no}`,
      title: project.name,
      direction: dir,
      onMidpoint: apply,
    });
  }

  private applyOpen(project: Project, validTab: ProjectTabId, updateHash: boolean): void {
    if (!this.root || !this.bodyEl) return;
    const wasOpen = this.isOpen();
    if (!wasOpen) {
      this.previousFocus = document.activeElement as HTMLElement | null;
    }

    this.currentProjectId = project.id;
    this.currentTab = validTab;

    if (this.codeEl) this.codeEl.textContent = `TMC-2026-P${project.no} // ${project.name}`;
    if (this.badgeEl) this.badgeEl.textContent = `${project.badge} · ${project.role}`;

    this.renderShell(project);

    this.root.hidden = false;
    document.body.classList.add('modal-open');
    if (!wasOpen) {
      pauseScroll();
      sfxDetent();
    }
    this.root.classList.remove('is-entered');
    requestAnimationFrame(() => this.root?.classList.add('is-entered'));
    this.bodyEl.scrollTop = 0;

    this.releaseTrap?.();
    this.releaseTrap = trapFocus(this.root);
    this.closeBtn?.focus();

    if (updateHash) {
      const nextHash = `#project/${project.id}/${validTab}`;
      if (window.location.hash !== nextHash) {
        history.pushState(null, '', nextHash);
      }
    }
  }

  close(): void {
    if (!this.root || this.root.hidden) return;
    // Stop any active video playback immediately
    this.bodyEl?.querySelectorAll('video').forEach((v) => v.pause());
    const proj = this.currentProjectId ? this.data.PROJECTS_BY_ID[this.currentProjectId] : null;
    sfxSlash();
    void playDrawerSlash({
      code: proj ? `DWG-P${proj.no}` : 'DWG',
      title: '返回总图',
      direction: 'close',
      onMidpoint: () => this.applyClose(),
    });
  }

  private applyClose(): void {
    if (!this.root || this.root.hidden) return;
    this.root.hidden = true;
    this.root.classList.remove('is-entered');
    document.body.classList.remove('modal-open');
    resumeScroll();
    this.releaseTrap?.();
    this.releaseTrap = null;
    this.unbindResize?.();
    this.unbindResize = null;
    this.currentProjectId = null;

    if (window.location.hash.startsWith('#project/')) {
      history.pushState(null, '', '#sheet-projects');
    }

    this.previousFocus?.focus();
    this.previousFocus = null;
  }

  private stepProject(delta: number): void {
    if (!this.currentProjectId) return;
    const list = this.data.PROJECTS;
    const idx = list.findIndex((p) => p.id === this.currentProjectId);
    if (idx < 0) return;
    const next = list[(idx + delta + list.length) % list.length];
    this.open(next.id, 'overview', true, delta >= 0 ? 'next' : 'prev');
  }

  private renderShell(project: Project): void {
    if (!this.bodyEl) return;

    const tabsHtml = project.tabs
      .map((tabId, i) => {
        const label = this.data.TAB_LABELS[tabId];
        const active = tabId === this.currentTab;
        return `
          <button
            type="button"
            role="tab"
            class="detail-tab"
            aria-selected="${active}"
            data-detail-tab="${tabId}"
          >
            <span class="detail-tab__idx">0${i + 1}</span>
            <span>${esc(label)}</span>
          </button>
        `;
      })
      .join('');

    this.bodyEl.innerHTML = `
      <div class="proj-detail__header">
        <h2 class="proj-detail__title" id="drawer-title">${esc(project.name)}</h2>
        <p class="proj-detail__sub">${esc(project.sub)}</p>
        ${project.meta ? `<p class="proj-detail__meta">${esc(project.meta)}</p>` : ''}
      </div>

      <div class="detail-tabs" role="tablist" aria-label="项目详情分区">
        <span class="detail-tabs__pill" id="drawer-tab-pill" aria-hidden="true"></span>
        ${tabsHtml}
      </div>

      <div id="drawer-tab-panel" role="tabpanel">
        ${this.renderTabContent(project, this.currentTab)}
      </div>
    `;

    this.bindTabInteractions(project);
  }

  private renderTabContent(project: Project, tab: ProjectTabId): string {
    switch (tab) {
      case 'overview':
        return this.renderOverviewTab(project);
      case 'design':
        return this.renderDesignTab(project);
      case 'sim':
        return this.renderSimTab(project);
      case 'video':
        return this.renderVideoTab(project);
      case 'role':
        return this.renderRoleTab(project);
    }
  }

  private renderOverviewTab(project: Project): string {
    const heroImages = project.hero
      ? [project.hero, ...(project.heroMore ?? [])]
      : project.overviewImages ?? [];

    const viewerHtml =
      heroImages.length > 0
        ? renderImageViewer(heroImages, {
            cover: Boolean(project.heroWide),
            code: `DWG-P${project.no} // OVERVIEW`,
          })
        : '';

    const specsHtml = project.specs
      ? `
      <dl class="proj-sheet__specs" style="align-self:start;">
        ${project.specs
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
      : '';

    const bulletsHtml = project.bullets
      ? `
      <ul class="ov-bullets">
        ${project.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}
      </ul>
    `
      : '';

    const quickJumps = project.tabs
      .filter((t) => t !== 'overview')
      .map(
        (t) =>
          `<button type="button" class="dwg-btn" data-jump-tab="${t}">查看${esc(this.data.TAB_LABELS[t])} →</button>`,
      )
      .join('');

    const certBtnHtml = project.certKey ? this.renderCertButton(project.certKey, '查看获奖证书') : '';

    return `
      ${viewerHtml}
      <div class="ov-grid">
        <div>
          <p class="ov-lead">${esc(project.lead)}</p>
          ${project.status ? `<p class="ov-status">${esc(project.status)}</p>` : ''}
          ${bulletsHtml}
          <div class="proj-sheet__tools" style="margin-top:16px;" aria-label="使用工具">
            ${project.tools.map((t) => `<span class="tool-tag">${esc(t)}</span>`).join('')}
          </div>
          <div class="ov-jumps">${quickJumps}</div>
          ${certBtnHtml ? `<div class="ov-cert-row">${certBtnHtml}</div>` : ''}
        </div>
        ${specsHtml}
      </div>
    `;
  }

  private renderDesignTab(project: Project): string {
    const chapters = project.designChapters ?? [];
    if (chapters.length === 0) return '';

    return `
      <div class="chap" data-chap-group>
        <div class="chap-nav" role="tablist" aria-label="设计章节">
          ${chapters
            .map(
              (c, idx) => `
            <button type="button" role="tab" class="chap-btn${idx === 0 ? ' is-active' : ''}" aria-selected="${idx === 0}" data-chap-btn="${idx}">
              <i>${String(idx + 1).padStart(2, '0')}</i>
              <span>${esc(c.title)}</span>
            </button>
          `,
            )
            .join('')}
        </div>
        <div>
          ${chapters
            .map(
              (c, idx) => `
            <section class="chap-panel" role="tabpanel" data-chap-panel="${idx}"${idx === 0 ? '' : ' hidden'}>
              <h3 class="chap-panel__title">${esc(c.title)}</h3>
              <p class="prose">${esc(c.text)}</p>
              ${renderImageViewer(c.images, { code: `DWG-P${project.no} // DESIGN 0${idx + 1}` })}
              ${(c.subBlocks ?? [])
                .map(
                  (sb) => `
                <h4 class="chap-subhead">${esc(sb.heading)}</h4>
                ${renderImageViewer(sb.images, { code: `DWG-P${project.no} // ${sb.heading}` })}
              `,
                )
                .join('')}
            </section>
          `,
            )
            .join('')}
        </div>
      </div>
    `;
  }

  private renderSimTab(project: Project): string {
    const chapters = project.simChapters ?? [];
    const hasChapters = chapters.length > 0;
    const hasFea = Boolean(project.simFea);
    if (!hasChapters && !hasFea) return '';

    const chaptersHtml = hasChapters
      ? `
      <div class="chap" data-chap-group>
        <div class="chap-nav" role="tablist" aria-label="仿真章节">
          ${chapters
            .map(
              (c, idx) => `
            <button type="button" role="tab" class="chap-btn${idx === 0 ? ' is-active' : ''}" aria-selected="${idx === 0}" data-chap-btn="${idx}">
              <i>${String(idx + 1).padStart(2, '0')}</i>
              <span>${esc(c.title)}</span>
            </button>
          `,
            )
            .join('')}
        </div>
        <div>
          ${chapters
            .map(
              (c, idx) => `
            <section class="chap-panel" role="tabpanel" data-chap-panel="${idx}"${idx === 0 ? '' : ' hidden'}>
              <h3 class="chap-panel__title">${esc(c.title)}</h3>
              <p class="prose">${esc(c.text)}</p>
              ${c.images && c.images.length > 0 ? renderImageViewer(c.images, { code: `DWG-P${project.no} // SIM 0${idx + 1}` }) : ''}
              ${c.compare ? renderCompareBlock(c.compare) : ''}
              ${
                c.specs && c.specs.length > 0
                  ? `
                <dl class="proj-sheet__specs">
                  ${c.specs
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
                  : ''
              }
            </section>
          `,
            )
            .join('')}
        </div>
      </div>
    `
      : '';

    const feaHtml = project.simFea
      ? `
      <div style="display:flex;flex-direction:column;gap:16px;${hasChapters ? 'margin-top:28px;padding-top:24px;border-top:1px solid var(--ink);' : ''}">
        ${
          hasChapters
            ? `
          <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;">
            <span class="en-label" style="font-size:0.74rem;color:var(--signal-text);letter-spacing:0.08em;">// INTERACTIVE FEA CLOUD SWITCHER · 12 CONFIGS × 3 STRAIN STAGES</span>
            <span class="mono" style="font-size:0.74rem;color:var(--ink-2);">Abaqus/Explicit · Mises Cloud</span>
          </div>
        `
            : ''
        }
        <p class="prose">${esc(project.simFea.intro)}</p>
        ${renderFeaSwitcher(project.simFea.switcher)}
      </div>
    `
      : '';

    return `${chaptersHtml}${feaHtml}`;
  }

  private renderVideoTab(project: Project): string {
    const videos = project.videos ?? [];
    if (videos.length === 0) return '';
    const first = videos[0];

    return `
      <div class="vp" data-vp-root>
        <div>
          <div class="vp__stage" data-vp-stage>
            <button type="button" class="vp__poster-btn" data-vp-load="0" aria-label="点击加载并播放：${esc(first.title)}">
              <img src="${esc(first.poster)}" alt="${esc(first.cap)}" width="${first.posterWidth}" height="${first.posterHeight}" loading="lazy" />
              <span class="vp__play-pill">▶ 点击加载并播放</span>
            </button>
          </div>
          <p class="vp__cap" data-vp-cap>${esc(first.cap)}</p>
        </div>

        ${
          videos.length > 1
            ? `
          <ol class="vp__list" aria-label="演示视频列表">
            ${videos
              .map(
                (v, idx) => `
              <li>
                <button type="button" class="vp__item${idx === 0 ? ' is-active' : ''}" data-vp-select="${idx}">
                  <img src="${esc(v.poster)}" alt="" width="${v.posterWidth}" height="${v.posterHeight}" loading="lazy" />
                  <span>0${idx + 1} · ${esc(v.title)}</span>
                </button>
              </li>
            `,
              )
              .join('')}
          </ol>
        `
            : ''
        }
      </div>
    `;
  }

  private renderRoleTab(project: Project): string {
    const certBtnHtml = project.certKey ? this.renderCertButton(project.certKey, '查看获奖证书') : '';
    return `
      <div class="role-grid">
        <div class="dwg-panel">
          <span class="en-label" style="font-size:0.74rem;color:var(--ink-2);">// MY ROLE</span>
          <h3 class="role-big">${esc(project.role)}</h3>
          <p class="prose">${esc(project.roleLine)}</p>
        </div>
        <div class="dwg-panel">
          <span class="en-label" style="font-size:0.74rem;color:var(--ink-2);display:block;margin-bottom:12px;">// DUTIES &amp; FACTS</span>
          <ol class="duties-list">
            ${project.duties.map((d) => `<li>${esc(d)}</li>`).join('')}
          </ol>
          <dl class="facts-dl">
            ${project.facts
              .map(
                (f) => `
              <div>
                <dt>${esc(f.label)}</dt>
                <dd>${esc(f.value)}</dd>
              </div>
            `,
              )
              .join('')}
          </dl>
          ${certBtnHtml ? `<div style="margin-top:18px;">${certBtnHtml}</div>` : ''}
        </div>
      </div>
    `;
  }

  private renderCertButton(key: NonNullable<Project['certKey']>, label: string): string {
    const cert = this.data.CERTS_BY_KEY[key];
    if (!cert) return '';
    return `
      <button type="button" class="cert-thumb-btn" data-open-cert="${esc(key)}">
        <img src="${esc(cert.thumb)}" alt="${esc(cert.title)}" width="${cert.thumbWidth}" height="${cert.thumbHeight}" loading="lazy" />
        <span>${esc(label)} ↗</span>
      </button>
    `;
  }

  private bindTabInteractions(project: Project): void {
    if (!this.bodyEl) return;
    const panel = this.bodyEl.querySelector<HTMLElement>('#drawer-tab-panel');
    if (!panel) return;

    const syncTabPill = () => {
      const tabsWrap = this.bodyEl?.querySelector<HTMLElement>('.detail-tabs');
      const pill = this.bodyEl?.querySelector<HTMLElement>('#drawer-tab-pill');
      const activeBtn = tabsWrap?.querySelector<HTMLElement>('.detail-tab[aria-selected="true"]');
      if (!tabsWrap || !pill || !activeBtn) return;
      pill.style.width = `${activeBtn.offsetWidth}px`;
      pill.style.height = `${activeBtn.offsetHeight}px`;
      pill.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
    };

    this.unbindResize?.();
    window.addEventListener('resize', syncTabPill, { passive: true });
    this.unbindResize = () => window.removeEventListener('resize', syncTabPill);

    const switchTab = (nextTab: ProjectTabId) => {
      if (!project.tabs.includes(nextTab)) return;
      const prevIdx = project.tabs.indexOf(this.currentTab);
      const nextIdx = project.tabs.indexOf(nextTab);
      const dirClass = nextIdx >= prevIdx ? 'is-tab-next' : 'is-tab-prev';

      sfxDetent();
      // Pause any running video before switching
      panel.querySelectorAll('video').forEach((v) => v.pause());
      this.currentTab = nextTab;

      this.bodyEl?.querySelectorAll<HTMLButtonElement>('[data-detail-tab]').forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.detailTab === nextTab));
      });
      syncTabPill();

      panel.classList.remove('is-tab-next', 'is-tab-prev');
      panel.innerHTML = this.renderTabContent(project, nextTab);
      void panel.offsetWidth;
      panel.classList.add(dirClass);
      this.bindPanelWidgets(panel, project, switchTab);

      const nextHash = `#project/${project.id}/${nextTab}`;
      if (window.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    };

    requestAnimationFrame(syncTabPill);

    this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-detail-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.detailTab as ProjectTabId | undefined;
        if (next) switchTab(next);
      });
    });

    this.bindPanelWidgets(panel, project, switchTab);
  }

  private bindPanelWidgets(
    panel: HTMLElement,
    project: Project,
    switchTab: (tab: ProjectTabId) => void,
  ): void {
    bindImageViewers(panel);
    bindCompareBlocks(panel);
    bindFeaSwitchers(panel);

    panel.querySelectorAll<HTMLButtonElement>('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.jumpTab as ProjectTabId | undefined;
        if (next) switchTab(next);
      });
    });

    // Nested chapter tabs (设计 / 仿真)
    const chapGroup = panel.querySelector<HTMLElement>('[data-chap-group]');
    if (chapGroup) {
      const btns = Array.from(chapGroup.querySelectorAll<HTMLButtonElement>('[data-chap-btn]'));
      const panels = Array.from(chapGroup.querySelectorAll<HTMLElement>('[data-chap-panel]'));
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.chapBtn || '0');
          btns.forEach((b, i) => {
            const on = i === idx;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-selected', String(on));
          });
          panels.forEach((p, i) => {
            p.hidden = i !== idx;
          });
        });
      });
    }

    // Lazy click-to-load video player
    const vpRoot = panel.querySelector<HTMLElement>('[data-vp-root]');
    if (vpRoot && project.videos && project.videos.length > 0) {
      const stage = vpRoot.querySelector<HTMLElement>('[data-vp-stage]');
      const capEl = vpRoot.querySelector<HTMLElement>('[data-vp-cap]');
      const items = Array.from(vpRoot.querySelectorAll<HTMLButtonElement>('[data-vp-select]'));
      const videos = project.videos;

      const mountVideo = (idx: number) => {
        const v = videos[idx];
        if (!v || !stage) return;
        stage.innerHTML = `
          <video class="vp__video" controls playsinline autoplay poster="${esc(v.poster)}">
            <source src="${esc(v.src)}" type="video/mp4" />
          </video>
        `;
        if (capEl) capEl.textContent = v.cap;
      };

      const showPoster = (idx: number) => {
        const v = videos[idx];
        if (!v || !stage) return;
        stage.innerHTML = `
          <button type="button" class="vp__poster-btn" data-vp-load="${idx}" aria-label="点击加载并播放：${esc(v.title)}">
            <img src="${esc(v.poster)}" alt="${esc(v.cap)}" width="${v.posterWidth}" height="${v.posterHeight}" loading="lazy" />
            <span class="vp__play-pill">▶ 点击加载并播放</span>
          </button>
        `;
        if (capEl) capEl.textContent = v.cap;
        stage.querySelector<HTMLButtonElement>('[data-vp-load]')?.addEventListener('click', () => {
          mountVideo(idx);
        });
      };

      stage?.querySelector<HTMLButtonElement>('[data-vp-load]')?.addEventListener('click', () => {
        mountVideo(0);
      });

      items.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.vpSelect || '0');
          items.forEach((b, i) => b.classList.toggle('is-active', i === idx));
          showPoster(idx);
        });
      });
    }
  }
}
