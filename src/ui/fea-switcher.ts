import type { FeaConfigId, FeaSwitcher } from './content-types';
import { esc } from './dom';
import { lightbox } from './lightbox';

export function renderFeaSwitcher(switcher: FeaSwitcher): string {
  const firstCfg = switcher.configs[0];
  const firstStage = switcher.stages[0];
  const firstImg = switcher.images[firstCfg][firstStage.index];
  const payload = encodeURIComponent(JSON.stringify(switcher));

  return `
    <div class="fv" data-fea-switcher data-switcher="${payload}" data-cfg="${esc(firstCfg)}" data-stage="0">
      <div>
        <p class="fv__label">构型 <small>${esc(switcher.configHint)}</small></p>
        <div class="fv__row" role="group" aria-label="点阵构型选择" style="margin-top:8px;">
          ${switcher.configs
            .map(
              (cfg, idx) => `
            <button
              type="button"
              class="fv__btn${idx < switcher.highlightCount ? ' fv__btn--key' : ''}${idx === 0 ? ' is-active' : ''}"
              data-fea-cfg="${esc(cfg)}"
              aria-pressed="${idx === 0}"
            >${esc(cfg)}</button>
          `,
            )
            .join('')}
        </div>
      </div>

      <div>
        <p class="fv__label">压缩阶段</p>
        <div class="fv__row" role="group" aria-label="压缩阶段选择" style="margin-top:8px;">
          ${switcher.stages
            .map(
              (stage, idx) => `
            <button
              type="button"
              class="fv__btn${idx === 0 ? ' is-active' : ''}"
              data-fea-stage="${stage.index}"
              aria-pressed="${idx === 0}"
            >${esc(stage.label)}</button>
          `,
            )
            .join('')}
        </div>
      </div>

      <button type="button" class="fv__img-btn" data-fea-zoom aria-label="放大查看云图：${esc(firstImg.alt)}">
        <img
          data-fea-img
          src="${esc(firstImg.src)}"
          alt="${esc(firstImg.alt)}"
          width="${firstImg.width}"
          height="${firstImg.height}"
          loading="lazy"
        />
      </button>

      <div class="viewer__bar" style="border:1px solid var(--rule-strong);">
        <span class="mono" style="font-size:0.82rem;font-weight:700;" data-fea-cap>
          ${esc(`${firstCfg} · ${firstStage.label}：${switcher.fieldsSuffix}`)}
        </span>
        <span class="mono" style="font-size:0.74rem;color:var(--ink-2);">点击云图放大</span>
      </div>

      <p class="fv__note">${esc(switcher.note)}</p>
    </div>
  `;
}

export function bindFeaSwitchers(container: HTMLElement): void {
  const roots = container.querySelectorAll<HTMLElement>('[data-fea-switcher]');
  roots.forEach((root) => {
    const raw = root.dataset.switcher;
    if (!raw) return;
    let switcher: FeaSwitcher;
    try {
      switcher = JSON.parse(decodeURIComponent(raw)) as FeaSwitcher;
    } catch {
      return;
    }

    const imgEl = root.querySelector<HTMLImageElement>('[data-fea-img]');
    const zoomBtn = root.querySelector<HTMLButtonElement>('[data-fea-zoom]');
    const capEl = root.querySelector<HTMLElement>('[data-fea-cap]');
    const cfgBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-fea-cfg]'));
    const stageBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-fea-stage]'));

    let activeCfg: FeaConfigId = switcher.configs[0];
    let activeStage: 0 | 1 | 2 = 0;

    const update = () => {
      const stageObj = switcher.stages.find((s) => s.index === activeStage) ?? switcher.stages[0];
      const media = switcher.images[activeCfg][activeStage];
      const capText = `${activeCfg} · ${stageObj.label}：${switcher.fieldsSuffix}`;

      if (imgEl && media) {
        imgEl.src = media.src;
        imgEl.alt = media.alt || capText;
        imgEl.width = media.width;
        imgEl.height = media.height;
      }
      if (zoomBtn) {
        zoomBtn.setAttribute('aria-label', `放大查看云图：${capText}`);
      }
      if (capEl) capEl.textContent = capText;

      cfgBtns.forEach((b) => {
        const on = b.dataset.feaCfg === activeCfg;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      stageBtns.forEach((b) => {
        const on = Number(b.dataset.feaStage) === activeStage;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };

    cfgBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const next = b.dataset.feaCfg as FeaConfigId | undefined;
        if (next) {
          activeCfg = next;
          update();
        }
      });
    });

    stageBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const next = Number(b.dataset.feaStage) as 0 | 1 | 2;
        if (next === 0 || next === 1 || next === 2) {
          activeStage = next;
          update();
        }
      });
    });

    zoomBtn?.addEventListener('click', () => {
      const stageObj = switcher.stages.find((s) => s.index === activeStage) ?? switcher.stages[0];
      const media = switcher.images[activeCfg][activeStage];
      const capText = `${activeCfg} · ${stageObj.label}：${switcher.fieldsSuffix}`;
      if (!media) return;
      lightbox.open([
        {
          src: media.src,
          cap: capText,
          alt: media.alt || capText,
          code: `FEA // ${activeCfg}`,
        },
      ]);
    });
  });
}
