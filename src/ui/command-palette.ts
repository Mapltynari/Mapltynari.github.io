import type { CertKey, ContentBundle, ProjectId, ProjectTabId } from './content-types';
import { esc, trapFocus } from './dom';
import { lightbox } from './lightbox';
import { pauseScroll, resumeScroll, scrollToTarget } from './scroll-bus';
import { sfxDetent, sfxTick, toggleMechanicalSound } from './sound-bus';
import { applyTheme, getTheme } from './theme';

export interface CommandPaletteCallbacks {
  openProject: (id: ProjectId, tab?: ProjectTabId) => void;
  replayIntro: () => void;
  copyEmail: () => void;
  copyPhone: () => void;
  jumpToTpmsLab: () => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  code: string;
  title: string;
  subtitle: string;
  keywords: string;
  run: () => void;
}

export class CommandPalette {
  private root: HTMLElement | null = null;
  private input: HTMLInputElement | null = null;
  private listEl: HTMLElement | null = null;
  private countEl: HTMLElement | null = null;

  private entries: PaletteEntry[] = [];
  private filtered: PaletteEntry[] = [];
  private activeIdx = 0;
  private releaseTrap: (() => void) | null = null;
  private previousFocus: HTMLElement | null = null;

  constructor(
    private data: ContentBundle,
    private callbacks: CommandPaletteCallbacks,
  ) {
    this.root = document.getElementById('cmd-palette');
    this.input = document.getElementById('cmdp-input') as HTMLInputElement | null;
    this.listEl = document.getElementById('cmdp-list');
    this.countEl = document.getElementById('cmdp-count');

    this.entries = this.buildEntries();
    this.bindEvents();
  }

  isOpen(): boolean {
    return Boolean(this.root && !this.root.hidden);
  }

  open(): void {
    if (!this.root || !this.input || this.isOpen()) return;
    this.previousFocus = document.activeElement as HTMLElement | null;
    this.root.hidden = false;
    document.body.classList.add('modal-open');
    pauseScroll();
    sfxTick();

    this.input.value = '';
    this.applyFilter('');

    this.releaseTrap?.();
    this.releaseTrap = trapFocus(this.root);
    requestAnimationFrame(() => this.input?.focus());
  }

  close(restoreFocus = true): void {
    if (!this.root || this.root.hidden) return;
    this.root.hidden = true;
    // Keep modal-open if drawer or lightbox is currently open behind us
    const drawerOpen = Boolean(document.getElementById('project-drawer') && !document.getElementById('project-drawer')!.hidden);
    if (!drawerOpen && !lightbox.isOpen()) {
      document.body.classList.remove('modal-open');
      resumeScroll();
    }
    this.releaseTrap?.();
    this.releaseTrap = null;
    if (restoreFocus) {
      this.previousFocus?.focus();
    }
    this.previousFocus = null;
  }

  private openCert(key: CertKey): void {
    const startIdx = this.data.CERTS.findIndex((c) => c.key === key);
    lightbox.open(
      this.data.CERTS.map((c) => ({
        src: c.img,
        cap: c.desc ? `${c.title} — ${c.desc}` : c.title,
        alt: c.title,
        code: `CERT // ${c.key.toUpperCase()}`,
      })),
      Math.max(0, startIdx),
    );
  }

  private jumpSheet(id: string): void {
    const el = document.getElementById(id);
    if (el) scrollToTarget(el);
  }

  private buildEntries(): PaletteEntry[] {
    const out: PaletteEntry[] = [];

    // 1) Interactive Instruments (Top discovery items)
    out.push({
      id: 'inst-tpms',
      group: 'LAB // 实时交互实验室',
      code: 'LAB-01',
      title: 'TPMS 隐式场实时实验室（Gyroid–Diamond Eq.1–2）',
      subtitle: '实时切换 V/H/C/R/X 特征、扫层切片与 C×R 非加性反转验证',
      keywords: 'tpms gyroid diamond 隐式场 实验室 论文 f21 f29 切片 交互 lab',
      run: () => this.callbacks.jumpToTpmsLab(),
    });
    out.push({
      id: 'inst-3d',
      group: 'LAB // 实时交互实验室',
      code: 'DWG-03',
      title: '3D 齿轮箱拆解工作台（CAD 线稿 / X光透视 / FEA 着色）',
      subtitle: '滚轮驱动装配体拆解、联动运转与 8 项 BOM 零部件检视',
      keywords: '3d 齿轮 拆解 x光 fea 联动 爆炸 模型 workbench gear',
      run: () => this.jumpSheet('sheet-3d'),
    });

    // 2) Projects + Quick Tabs
    for (const p of this.data.PROJECTS) {
      const factsKw = p.facts.map((f) => `${f.label} ${f.value}`).join(' ');
      const extraKw =
        p.id === 'dualarm'
          ? '移动双臂 双臂 躯干 EtherCAT SOEM STM32H743 代鹤 已立项 保底省级 大创 2027'
          : p.id === 'spray'
            ? '喷涂 高层建筑 吊装 双绳 力学 运动学 仿真 王玉琳 已立项 保底省级 大创 2027'
            : p.id === 'innov'
              ? '大创 省级大创 TPMS Gyroid Diamond'
              : '';
      out.push({
        id: `proj-${p.id}`,
        group: 'PROJECTS // 核心工程项目',
        code: `DWG-P${p.no}`,
        title: `${p.name} — ${p.sub}`,
        subtitle: `${p.badge} · 担任：${p.role} · ${p.tools.join(' / ')}`,
        keywords: `${p.name} ${p.sub} ${p.badge} ${p.role} ${p.roleLine} ${p.tools.join(' ')} ${p.meta ?? ''} ${p.status ?? ''} ${factsKw} ${extraKw} 项目 图纸`,
        run: () => this.callbacks.openProject(p.id, 'overview'),
      });
      if (p.videos && p.videos.length > 0) {
        out.push({
          id: `proj-${p.id}-video`,
          group: 'PROJECTS // 核心工程项目',
          code: `VID-P${p.no}`,
          title: `${p.name} · 演示视频（${p.videos.length} 段）`,
          subtitle: p.videos[0].title,
          keywords: `${p.name} 视频 video 演示 样机 运动`,
          run: () => this.callbacks.openProject(p.id, 'video'),
        });
      }
      if (p.tabs.includes('sim')) {
        out.push({
          id: `proj-${p.id}-sim`,
          group: 'PROJECTS // 核心工程项目',
          code: `SIM-P${p.no}`,
          title: `${p.name} · 仿真分析与验证`,
          subtitle: p.id === 'innov' ? '论文仿真结果章节 + 12×3 交互式 FEA 云图切换器' : '运动学 / 拓扑优化 / 仿真云图对比',
          keywords: `${p.name} 仿真 fea abaqus 拓扑优化 云图 论文 sim`,
          run: () => this.callbacks.openProject(p.id, 'sim'),
        });
      }
    }

    // 3) Awards
    for (const a of this.data.AWARDS) {
      out.push({
        id: `award-${a.id}`,
        group: 'AWARDS // 获奖明细表',
        code: a.level,
        title: `${a.name} · ${a.result}`,
        subtitle: a.date ? `${a.date}${a.organizer ? ` · ${a.organizer}` : ''}` : a.short,
        keywords: `${a.name} ${a.result} ${a.level} ${a.short} ${a.sub ?? ''} 获奖 奖项`,
        run: () => {
          if (a.certKey) this.openCert(a.certKey);
          else this.jumpSheet('sheet-awards');
        },
      });
    }

    // 4) Certificates (direct Lightbox open!)
    const certSynonyms: Record<CertKey, string> = {
      meicc: '智态步导 康复机器人 数字化设计 国家一等奖 一等奖',
      wind: '御风护翼 风电 过程装备 国家一等奖 一等奖',
      energy: '节能减排 珠联璧合 二等奖 省级',
      neccs: 'neccs 英语竞赛 三等奖 国家级',
      scholarship: '奖学金 三等奖学金 校级',
      cet6: '六级 cet6 英语 583 成绩单 成绩报告单',
      intern: '实习 威拉里 装备 测试 调试',
    };
    for (const c of this.data.CERTS) {
      out.push({
        id: `cert-${c.key}`,
        group: 'CERTS // 证书与证明原件',
        code: `CERT`,
        title: c.title,
        subtitle: c.desc ?? '点击直接放大查看原件',
        keywords: `${c.title} ${c.desc ?? ''} ${c.key} ${certSynonyms[c.key] ?? ''} 证书 证明 原件`,
        run: () => this.openCert(c.key),
      });
    }

    // 5) Grades, Skills, Internship
    out.push({
      id: 'sec-grades',
      group: 'ACADEMICS // 成绩与实习',
      code: 'DWG-05',
      title: `成绩与能力 · 综合排名 ${this.data.GRADES.rank.value} · CET-6 ${this.data.GRADES.cet6.score}`,
      subtitle: this.data.GRADES.coreCourses.map((c) => `${c.name} ${c.score}`).join(' · '),
      keywords: `成绩 综合成绩 排名 9/360 前2.5% 2023级 六级 cet6 583 高等数学 97 理论力学 93 电工 92 线性代数 91 工程图学 88 技能 solidworks abaqus ansys catia inventor`,
      run: () => this.jumpSheet('sheet-grades'),
    });
    out.push({
      id: 'sec-intern',
      group: 'ACADEMICS // 成绩与实习',
      code: 'DWG-06',
      title: `${this.data.INTERNSHIP.company} · ${this.data.INTERNSHIP.role}`,
      subtitle: `${this.data.INTERNSHIP.period} · 2 台设备 · 10 轮调试 · ~70 组参数 · 周期缩短 ≈5%`,
      keywords: `实习 威拉里 装备 测试 调试 参数 工艺 异常 intern`,
      run: () => this.jumpSheet('sheet-internship'),
    });

    // 6) Quick Engineering Commands
    out.push({
      id: 'cmd-theme',
      group: 'COMMANDS // 工程终端命令',
      code: 'CMD',
      title: '切换亮色制图纸 / 普鲁士蓝图暗色主题',
      subtitle: 'Light Drafting Paper ↔ Dark Cyanotype Blueprint',
      keywords: '主题 蓝图 暗色 亮色 theme dark light blueprint',
      run: () => applyTheme(getTheme() === 'dark' ? 'light' : 'dark', true),
    });
    out.push({
      id: 'cmd-sound',
      group: 'COMMANDS // 工程终端命令',
      code: 'CMD',
      title: '开启 / 关闭机械交互声效（Web Audio）',
      subtitle: '千分尺刻度声 / 精密钢珠定位声 / 蓝图快门声',
      keywords: '声效 声音 音效 静音 sound audio mute',
      run: () => {
        toggleMechanicalSound();
      },
    });
    out.push({
      id: 'cmd-replay',
      group: 'COMMANDS // 工程终端命令',
      code: 'CMD',
      title: '重播机械激活机构开场动画',
      subtitle: 'Key-Drop 激活块落位 → 齿条齿轮零滑移啮合 → 图纸开合',
      keywords: '开场 动画 重播 齿轮 齿条 激活 replay intro',
      run: () => this.callbacks.replayIntro(),
    });
    out.push({
      id: 'cmd-email',
      group: 'COMMANDS // 工程终端命令',
      code: 'COPY',
      title: `复制联系邮箱：${this.data.SITE.email}`,
      subtitle: '同时跳转至教育与联系（Sheet 07）',
      keywords: '邮箱 email 联系 复制 contact hfut',
      run: () => {
        this.callbacks.copyEmail();
        this.jumpSheet('sheet-contact');
      },
    });
    out.push({
      id: 'cmd-phone',
      group: 'COMMANDS // 工程终端命令',
      code: 'COPY',
      title: `复制联系电话：${this.data.SITE.phone}`,
      subtitle: '同时跳转至教育与联系（Sheet 07）',
      keywords: '电话 手机 phone tel 联系 复制 18273935688',
      run: () => {
        this.callbacks.copyPhone();
        this.jumpSheet('sheet-contact');
      },
    });

    return out;
  }

  private applyFilter(rawQuery: string): void {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      this.filtered = this.entries;
    } else {
      const tokens = q.split(/\s+/).filter(Boolean);
      this.filtered = this.entries.filter((item) => {
        const hay = `${item.title} ${item.subtitle} ${item.keywords} ${item.code} ${item.group}`.toLowerCase();
        return tokens.every((tok) => hay.includes(tok));
      });
    }
    this.activeIdx = 0;
    this.renderList();
  }

  private renderList(): void {
    if (!this.listEl) return;
    if (this.countEl) {
      this.countEl.textContent = `${this.filtered.length} ITEMS`;
    }

    if (this.filtered.length === 0) {
      this.listEl.innerHTML = `<div class="cmdp__empty mono">NO MATCHING DWG RECORDS // 未找到匹配项</div>`;
      return;
    }

    let lastGroup = '';
    const html: string[] = [];
    this.filtered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        html.push(`<div class="cmdp__group mono">${esc(item.group)}</div>`);
      }
      const isAct = idx === this.activeIdx;
      html.push(`
        <button
          type="button"
          role="option"
          aria-selected="${isAct}"
          class="cmdp__item${isAct ? ' is-active' : ''}"
          data-cmdp-idx="${idx}"
        >
          <span class="cmdp__code mono">${esc(item.code)}</span>
          <span class="cmdp__meta">
            <strong class="cmdp__item-title">${esc(item.title)}</strong>
            <span class="cmdp__item-sub">${esc(item.subtitle)}</span>
          </span>
          <span class="cmdp__enter mono" aria-hidden="true">↵</span>
        </button>
      `);
    });

    this.listEl.innerHTML = html.join('');
  }

  private setActive(nextIdx: number): void {
    if (this.filtered.length === 0) return;
    const clamped = (nextIdx + this.filtered.length) % this.filtered.length;
    this.activeIdx = clamped;
    this.listEl?.querySelectorAll<HTMLElement>('[data-cmdp-idx]').forEach((el) => {
      const active = Number(el.dataset.cmdpIdx) === clamped;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
    sfxTick();
  }

  private runActive(): void {
    const item = this.filtered[this.activeIdx];
    if (!item) return;
    sfxDetent();
    this.close(false);
    item.run();
  }

  private bindEvents(): void {
    this.root?.querySelectorAll('[data-cmdp-close]').forEach((el) => {
      el.addEventListener('click', () => this.close());
    });

    this.input?.addEventListener('input', () => {
      this.applyFilter(this.input?.value || '');
    });

    this.listEl?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cmdp-idx]');
      if (!btn) return;
      this.activeIdx = Number(btn.dataset.cmdpIdx || '0');
      this.runActive();
    });

    this.listEl?.addEventListener('mousemove', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cmdp-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.cmdpIdx || '0');
      if (idx !== this.activeIdx) {
        this.activeIdx = idx;
        this.listEl?.querySelectorAll<HTMLElement>('[data-cmdp-idx]').forEach((el) => {
          const active = Number(el.dataset.cmdpIdx) === idx;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-selected', String(active));
        });
      }
    });

    document.addEventListener('keydown', (e) => {
      // ⌘K / Ctrl+K toggles palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.isOpen()) this.close();
        else this.open();
        return;
      }

      // '/' opens palette when not typing in input & no blocking overlay open
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !this.isOpen() &&
        !lightbox.isOpen() &&
        !document.querySelector('.fx-intro')
      ) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          (document.activeElement as HTMLElement | null)?.isContentEditable;
        if (!isEditable) {
          e.preventDefault();
          this.open();
          return;
        }
      }

      if (!this.isOpen()) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.setActive(this.activeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.setActive(this.activeIdx - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.runActive();
      }
    });

    document.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-open-palette]');
      if (btn) {
        e.preventDefault();
        this.open();
      }
    });
  }
}
