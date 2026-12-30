import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';
import './styles/components.css';
import './styles/kinetic.css';
import './styles/v8.css';
import './styles/persona-motion.css';

import * as CONTENT from './content';
import type { CertKey, ProjectId, ProjectTabId } from './content';
import { renderDimDivider } from './ui/dom';
import { initTheme } from './ui/theme';
import { initCrosshair } from './ui/crosshair';
import { playHeroDrumRoll, waitForDisplayFonts } from './ui/hero-drum';
import { initTitleBlockNav, renderTitleBlockNav } from './ui/titleblock';
import { lightbox } from './ui/lightbox';
import { ProjectDrawer } from './ui/project-drawer';
import { CommandPalette } from './ui/command-palette';
import { scrollToTarget } from './ui/scroll-bus';
import { sfxClack, sfxDetent, sfxTick, registerMechAudio, syncSoundButtons, toggleMechanicalSound } from './ui/sound-bus';
import * as mechAudio from './fx/mech-audio';

import { renderHeroSection, renderTopBar } from './sections/hero';
import { renderProjectsSection } from './sections/projects';
import { renderModel3DSection } from './sections/model3d';
import { renderAwardsSection } from './sections/awards';
import { renderGradesSection } from './sections/grades';
import { renderInternshipSection } from './sections/internship';
import { renderContactSection } from './sections/contact';

import { resetGearIntro, runGearIntro } from './fx/gear-intro';
import type { HeroMechanismHandle } from './fx/hero-mechanism';
import { mountModelExploder } from './fx/model-exploder';

type HeroMechModule = typeof import('./fx/hero-mechanism');
type KineticScrollModule = typeof import('./ui/kinetic-scroll');
type ChoreographyModule = typeof import('./ui/choreography');

let fontsSettled = false;
let fontsReady: Promise<void> = Promise.resolve();
let mechModP: Promise<HeroMechModule> | null = null;
let scrollModP: Promise<KineticScrollModule> | null = null;
let choreoModP: Promise<ChoreographyModule> | null = null;
let choreoMod: ChoreographyModule | null = null;
let heroMech: HeroMechanismHandle | null = null;
let heroMechMounted = false;
let warmTimer = 0;
let introRunning = false;

function scheduleIdle(fn: () => void, timeout = 350): void {
  const ric = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (typeof ric === 'function') {
    ric(fn, { timeout });
  } else {
    window.setTimeout(fn, 32);
  }
}

function ensureWarmModules(): void {
  if (warmTimer) {
    window.clearTimeout(warmTimer);
    warmTimer = 0;
  }

  if (!mechModP) {
    mechModP = import('./fx/hero-mechanism');
    void mechModP.then(({ mountHeroMechanism }) => {
      if (heroMechMounted) return;
      requestAnimationFrame(() => {
        if (heroMechMounted) return;
        const heroEl = document.getElementById('sheet-hero') ?? undefined;
        const heroMechRoot = document.getElementById('hero-mechanism-root');
        if (!heroMechRoot) return;
        heroMechMounted = true;
        heroMech = mountHeroMechanism(heroMechRoot, { interactionRoot: heroEl });
      });
    });
  }

  if (!scrollModP) {
    scrollModP = import('./ui/kinetic-scroll');
  }

  if (!choreoModP) {
    choreoModP = import('./ui/choreography');
    void choreoModP.then((m) => {
      choreoMod = m;
    });
  }
}

function triggerHeroReveal(opts?: { ignoreReducedMotion?: boolean }): void {
  ensureWarmModules();

  if (fontsSettled) {
    playHeroDrumRoll(opts);
  } else {
    void fontsReady.then(() => {
      playHeroDrumRoll(opts);
    });
  }

  if (choreoMod) {
    choreoMod.playHeroEntrance();
  } else if (choreoModP) {
    void choreoModP.then((m) => {
      m.playHeroEntrance();
    });
  }
}

function renderA0ZoneStrip(): string {
  const zones = ['A', 'B', 'C', 'D', 'E', 'F'];
  return `
    <div class="a0-zones" aria-hidden="true">
      ${zones.map((z) => `<span class="a0-zones__cell">${z}</span>`).join('')}
    </div>
  `;
}

function renderApp(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    ${renderTopBar(CONTENT.SITE)}
    <main id="main-content" class="dwg-frame">
      ${renderA0ZoneStrip()}
      ${renderHeroSection(CONTENT.SITE)}
      ${renderDimDivider('SEC 01 → 02', 'L = 420.00 mm', '项目图册 PROJECTS')}
      ${renderProjectsSection(CONTENT.PROJECTS, CONTENT.TAB_LABELS)}
      ${renderDimDivider('SEC 02 → 03', 'L = 594.00 mm', '3D 拆解示意 EXPLODED ASM')}
      ${renderModel3DSection(CONTENT.VIEWER_3D)}
      ${renderDimDivider('SEC 03 → 04', 'L = 841.00 mm', '获奖明细表 BOM')}
      ${renderAwardsSection(CONTENT.AWARDS, CONTENT.CERTS_BY_KEY)}
      ${renderDimDivider('SEC 04 → 05', 'L = 297.00 mm', '成绩与能力 GD&T')}
      ${renderGradesSection(CONTENT.GRADES, CONTENT.SKILLS, CONTENT.CERTS_BY_KEY)}
      ${renderDimDivider('SEC 05 → 06', 'L = 210.00 mm', '实习工艺卡 PROCESS')}
      ${renderInternshipSection(CONTENT.INTERNSHIP, CONTENT.CERTS_BY_KEY)}
      ${renderDimDivider('SEC 06 → 07', 'L = 148.00 mm', '教育与联系 TITLE BLOCK')}
      ${renderContactSection(CONTENT.EDUCATION, CONTENT.SITE)}
    </main>
    ${renderTitleBlockNav()}
  `;
}

function copyContactValue(value: string, label: string): void {
  const toast = document.getElementById('copy-toast');
  const notify = (msg: string) => {
    if (toast) toast.textContent = msg;
  };
  sfxDetent();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(value)
      .then(() => notify(`✓ 已复制${label}：${value}`))
      .catch(() => fallbackCopy(value, label, notify));
  } else {
    fallbackCopy(value, label, notify);
  }
}

function replayActivationIntro(): void {
  if (introRunning) return;
  introRunning = true;
  resetGearIntro();
  const introRoot = document.getElementById('gear-intro-root') || document.body;
  let revealed = false;
  void runGearIntro(introRoot, {
    force: true,
    ignoreReducedMotion: true,
    onRevealStart: () => {
      if (revealed) return;
      revealed = true;
      triggerHeroReveal({ ignoreReducedMotion: true });
    },
  }).finally(() => {
    introRunning = false;
  });
}

function initCadStatusBar(): void {
  const el = document.getElementById('cad-viewport-readout');
  if (!el) return;
  const update = () => {
    const dpr = (window.devicePixelRatio || 1).toFixed(1);
    el.textContent = `VIEWPORT ${window.innerWidth}×${window.innerHeight} · DPR ${dpr}`;
  };
  update();
  window.addEventListener('resize', update, { passive: true });
}

function bindGdtSkillHover(): void {
  document.querySelectorAll<HTMLElement>('.gdt-frame').forEach((frame) => {
    const refEl = frame.querySelector<HTMLElement>('[data-gdt-ref]');
    if (!refEl) return;
    const defaultText = refEl.textContent || '';
    const chips = frame.querySelectorAll<HTMLElement>('[data-skill-ref]');
    if (chips.length === 0) {
      refEl.textContent = '工程基础能力项 · ISO 1101';
      return;
    }
    chips.forEach((chip) => {
      const show = () => {
        refEl.textContent = `→ ${chip.dataset.skillRef || ''}`;
        refEl.classList.add('is-lit');
      };
      const reset = () => {
        refEl.textContent = defaultText;
        refEl.classList.remove('is-lit');
      };
      chip.addEventListener('mouseenter', show);
      chip.addEventListener('focus', show);
      chip.addEventListener('mouseleave', reset);
      chip.addEventListener('blur', reset);
    });
  });
}

function bindGlobalActions(drawer: ProjectDrawer, onJumpTpmsLab: () => void): void {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Sound Toggle Button
    const soundBtn = target.closest<HTMLButtonElement>('[data-sound-toggle]');
    if (soundBtn) {
      toggleMechanicalSound();
      return;
    }

    // Jump to TPMS Live Lab
    const labBtn = target.closest<HTMLElement>('[data-jump-tpms-lab]');
    if (labBtn) {
      sfxDetent();
      onJumpTpmsLab();
      return;
    }

    // Jump to Sheet (from GD&T skill cross-links)
    const sheetBtn = target.closest<HTMLElement>('[data-jump-sheet]');
    if (sheetBtn) {
      const sid = sheetBtn.dataset.jumpSheet;
      const el = sid ? document.getElementById(sid) : null;
      if (el) {
        sfxTick();
        scrollToTarget(el);
      }
      return;
    }

    // Open Project Detail Sheet
    const projBtn = target.closest<HTMLElement>('[data-open-project]');
    if (projBtn) {
      const id = projBtn.dataset.openProject as ProjectId | undefined;
      const tab = (projBtn.dataset.openTab as ProjectTabId | undefined) || 'overview';
      if (id && CONTENT.PROJECTS_BY_ID[id]) {
        drawer.open(id, tab);
      }
      return;
    }

    // Open Certificate Lightbox (with all 7 certs browsable in gallery!)
    const certBtn = target.closest<HTMLElement>('[data-open-cert]');
    if (certBtn) {
      const key = certBtn.dataset.openCert as CertKey | undefined;
      if (key && CONTENT.CERTS_BY_KEY[key]) {
        sfxDetent();
        const startIdx = CONTENT.CERTS.findIndex((c) => c.key === key);
        lightbox.open(
          CONTENT.CERTS.map((c) => ({
            src: c.img,
            cap: c.desc ? `${c.title} — ${c.desc}` : c.title,
            alt: c.title,
            code: `CERT // ${c.key.toUpperCase()}`,
          })),
          Math.max(0, startIdx),
        );
      }
      return;
    }

    // Copy Email Button
    const copyBtn = target.closest<HTMLButtonElement>('[data-copy-email]');
    if (copyBtn) {
      copyContactValue(copyBtn.dataset.copyEmail || CONTENT.SITE.email, '邮箱');
      return;
    }

    // Copy Phone Button
    const copyPhoneBtn = target.closest<HTMLButtonElement>('[data-copy-phone]');
    if (copyPhoneBtn) {
      copyContactValue(copyPhoneBtn.dataset.copyPhone || CONTENT.SITE.phone, '电话');
      return;
    }

    // Click on Hero Name Block -> Replay vertical mechanical drum roll on demand
    const drumTrigger = target.closest<HTMLElement>('[data-drum-replay]');
    if (drumTrigger) {
      sfxClack();
      playHeroDrumRoll({ ignoreReducedMotion: true });
      return;
    }

    // Replay Gear Intro Button (topbar [data-replay-intro] or footer #replay-intro-btn)
    const replayBtn = target.closest<HTMLButtonElement>('[data-replay-intro], #replay-intro-btn');
    if (replayBtn) {
      sfxDetent();
      replayActivationIntro();
    }
  });
}

function fallbackCopy(text: string, label: string, notify: (msg: string) => void): void {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    notify(`✓ 已复制${label}：${text}`);
  } catch {
    notify(`请手动复制${label}：${text}`);
  } finally {
    document.body.removeChild(ta);
  }
}

function initLazyTpmsLab(): () => void {
  const host = document.getElementById('tpms-lab-root');
  if (!host) return () => {};

  let loading = false;
  let observer: IntersectionObserver | null = null;

  const mountNow = () => {
    if (loading) return;
    loading = true;
    observer?.disconnect();
    observer = null;
    void import('./fx/tpms-lab')
      .then(({ mountTpmsLab }) => {
        host.innerHTML = '';
        mountTpmsLab(host, {
          data: CONTENT.TPMS_LAB_DATA,
          initialPresetId: 'F21',
          initialSlice: 0.75,
        });
      })
      .catch(() => {
        loading = false;
      });
  };

  if (typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          mountNow();
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(host);
  } else {
    mountNow();
  }

  return mountNow;
}

function bootstrap(): void {
  registerMechAudio(mechAudio);
  renderApp();
  initTheme();
  lightbox.init();

  const drawer = new ProjectDrawer(CONTENT);
  const ensureTpmsLabMounted = initLazyTpmsLab();

  const jumpToTpmsLab = () => {
    ensureTpmsLabMounted();
    const bay = document.getElementById('tpms-lab-bay');
    if (bay) scrollToTarget(bay);
  };

  new CommandPalette(CONTENT, {
    openProject: (id, tab) => drawer.open(id, tab ?? 'overview'),
    replayIntro: replayActivationIntro,
    copyEmail: () => copyContactValue(CONTENT.SITE.email, '邮箱'),
    copyPhone: () => copyContactValue(CONTENT.SITE.phone, '电话'),
    jumpToTpmsLab,
  });

  bindGlobalActions(drawer, jumpToTpmsLab);
  bindGdtSkillHover();
  initCadStatusBar();
  syncSoundButtons();
  drawer.syncFromHash();

  initCrosshair();
  initTitleBlockNav();

  // Mount lazy 3D exploded gear module (Three.js dynamically imported only near viewport)
  const exploderRoot = document.getElementById('model-exploder-root');
  if (exploderRoot) {
    mountModelExploder(exploderRoot, {
      modelUrl: CONTENT.VIEWER_3D.modelPath,
      title: CONTENT.VIEWER_3D.title,
      eyebrow: `${CONTENT.VIEWER_3D.eyebrow} · 3D EXPLODED VIEW`,
      parts: CONTENT.VIEWER_3D.parts,
    });
  }

  // Pre-warm display fonts immediately (preloaded in index.html) so font metrics are
  // settled long before the shutters open (0px horizontal shift, 0ms post-intro wait).
  fontsSettled = false;
  fontsReady = waitForDisplayFonts().finally(() => {
    fontsSettled = true;
  });

  // Pipeline lazy hero/kinetic chunks during the 2.2s gear intro (scheduled after FCP)
  // so the 3D robotic arm is ALREADY mounted & painted behind the opaque shutters and
  // drum roll + KPIs fire synchronously the exact frame shutters start parting.
  warmTimer = window.setTimeout(() => {
    ensureWarmModules();
  }, 260);

  const introRoot = document.getElementById('gear-intro-root') || document.body;
  introRunning = true;
  let initialRevealed = false;
  void runGearIntro(introRoot, {
    onRevealStart: () => {
      if (initialRevealed) return;
      initialRevealed = true;
      triggerHeroReveal();
    },
  }).then(() => {
    introRunning = false;
    // Defer below-the-fold Lenis + ScrollTrigger setup to staggered idle frames
    // so ScrollTrigger.refresh() never stalls shutter-split or drum-roll frames.
    scheduleIdle(() => {
      ensureWarmModules();
      void scrollModP?.then(({ initKineticScroll }) => {
        initKineticScroll();
        requestAnimationFrame(() => {
          scheduleIdle(() => {
            void choreoModP?.then(({ initKineticChoreography }) => {
              initKineticChoreography({
                onHeroScroll: (progress) => heroMech?.setScrollPhase(progress),
              });
            });
          }, 350);
        });
      });
    }, 220);
  });
}

bootstrap();
