import type { Viewer3DData } from '../ui/content-types';
import { esc } from '../ui/dom';

export function renderModel3DSection(viewer: Viewer3DData): string {
  return `
    <section class="sheet sheet--3d" id="sheet-3d" data-zone="ZONE A3–F3" data-dwg="DWG NO. TMC-2026-003">
      <header class="sheet-head">
        <span class="sheet-head__num">03</span>
        <div class="sheet-head__titles">
          <span class="sheet-head__kicker">${esc(viewer.eyebrow)} // SCROLL-DRIVEN EXPLODED VIEW</span>
          <h2 class="sheet-head__h2">${esc(viewer.title)}</h2>
        </div>
        <div class="sheet-head__meta">
          <div>随页面滚动驱动三维爆炸拆解 · 支持拖拽旋转</div>
          <div>LAZY THREE.JS · MODEL: gear-module.glb</div>
        </div>
      </header>

      <!-- Non-overflow-hidden host so fx/model-exploder sticky runway works smoothly -->
      <div class="model3d-host" id="model-exploder-root"></div>
    </section>
  `;
}
