import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';
import './styles/components.css';
import './styles/kinetic.css';

import * as CONTENT from './content';
import type { CertKey, ProjectId, ProjectTabId } from './content';
import { renderDimDivider } from './ui/dom';
import { initTheme } from './ui/theme';
import { initCrosshair } from './ui/crosshair';
import { playHeroDrumRoll, waitForDisplayFonts } from './ui/hero-drum';
import { initTitleBlockNav, renderTitleBlockNav } from './ui/titleblock';
import { lightbox } from './ui/lightbox';
import { ProjectDrawer } from './ui/project-drawer';

import { renderHeroSection, renderTopBar } from './sections/hero';
import { renderProjectsSection } from './sections/projects';
import { renderModel3DSection } from './sections/model3d';
import { renderAwardsSection } from './sections/awards';
import { renderGradesSection } from './sections/grades';
import { renderInternshipSection } from './sections/internship';
import { renderContactSection } from './sections/contact';

import { resetGearIntro, runGearIntro } from './fx/gear-intro';
import { mountModelExploder } from './fx/model-exploder';

let replayHeroEntrance: (() => void) | null = null;

function renderApp(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    ${renderTopBar(CONTENT.SITE)}
    <main id="main-content" class="dwg-frame">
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

function bindGlobalActions(drawer: ProjectDrawer): void {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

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
      const email = copyBtn.dataset.copyEmail || CONTENT.SITE.email;
      const toast = document.getElementById('copy-toast');
      const notify = (msg: string) => {
        if (toast) toast.textContent = msg;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(email)
          .then(() => notify(`✓ 已复制邮箱：${email}`))
          .catch(() => fallbackCopy(email, '邮箱', notify));
      } else {
        fallbackCopy(email, '邮箱', notify);
      }
      return;
    }

    // Copy Phone Button
    const copyPhoneBtn = target.closest<HTMLButtonElement>('[data-copy-phone]');
    if (copyPhoneBtn) {
      const phone = copyPhoneBtn.dataset.copyPhone || CONTENT.SITE.phone;
      const toast = document.getElementById('copy-toast');
      const notify = (msg: string) => {
        if (toast) toast.textContent = msg;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(phone)
          .then(() => notify(`✓ 已复制电话：${phone}`))
          .catch(() => fallbackCopy(phone, '电话', notify));
      } else {
        fallbackCopy(phone, '电话', notify);
      }
      return;
    }

    // Click on Hero Name Block -> Replay vertical mechanical drum roll on demand
    const drumTrigger = target.closest<HTMLElement>('[data-drum-replay]');
    if (drumTrigger) {
      playHeroDrumRoll({ ignoreReducedMotion: true });
      return;
    }

    // Replay Gear Intro Button (topbar [data-replay-intro] or footer #replay-intro-btn)
    const replayBtn = target.closest<HTMLButtonElement>('[data-replay-intro], #replay-intro-btn');
    if (replayBtn) {
      resetGearIntro();
      const introRoot = document.getElementById('gear-intro-root') || document.body;
      void runGearIntro(introRoot, { force: true, ignoreReducedMotion: true }).then(() => {
        playHeroDrumRoll({ ignoreReducedMotion: true });
        replayHeroEntrance?.();
      });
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

function bootstrap(): void {
  renderApp();
  initTheme();
  lightbox.init();

  const drawer = new ProjectDrawer(CONTENT);
  bindGlobalActions(drawer);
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

  // Run cinematic parametric involute gear intro first; wait for preloaded display fonts so
  // the mechanical drum roll runs with final metrics (0px horizontal font-swap jump), then defer GSAP/Lenis.
  const introRoot = document.getElementById('gear-intro-root') || document.body;
  void runGearIntro(introRoot).then(async () => {
    await waitForDisplayFonts();
    playHeroDrumRoll();

    const [{ mountHeroMechanism }, { initKineticScroll }, { initKineticChoreography, playHeroEntrance }] =
      await Promise.all([
        import('./fx/hero-mechanism'),
        import('./ui/kinetic-scroll'),
        import('./ui/choreography'),
      ]);

    replayHeroEntrance = playHeroEntrance;
    playHeroEntrance();

    requestAnimationFrame(() => {
      const heroEl = document.getElementById('sheet-hero') ?? undefined;
      const heroMechRoot = document.getElementById('hero-mechanism-root');
      const heroMech = heroMechRoot
        ? mountHeroMechanism(heroMechRoot, { interactionRoot: heroEl })
        : null;

      window.setTimeout(() => {
        initKineticScroll();
        window.setTimeout(() => {
          initKineticChoreography({
            onHeroScroll: (progress) => heroMech?.setScrollPhase(progress),
          });
        }, 60);
      }, 60);
    });
  });
}

bootstrap();
