// Thin bridge to src/fx/mech-audio.ts — strictly OFF by default, zero errors if audio unavailable.

export interface MechAudioBackend {
  isSoundEnabled(): boolean;
  setSoundEnabled(on: boolean): void;
  toggleSound(): boolean;
  playTick(): void;
  playDetent(): void;
  playShutter(): void;
  playClack(): void;
  playFeed(): void;
  playSlash?(): void;
}

let backend: MechAudioBackend | null = null;

export function registerMechAudio(mod: MechAudioBackend): void {
  backend = mod;
  syncSoundButtons();
}

export function isSoundOn(): boolean {
  return backend ? backend.isSoundEnabled() : false;
}

export function toggleMechanicalSound(): boolean {
  if (!backend) return false;
  const next = backend.toggleSound();
  syncSoundButtons();
  return next;
}

export function syncSoundButtons(): void {
  const on = isSoundOn();
  document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('title', on ? '关闭机械交互声效' : '开启机械交互声效（默认关闭）');
    btn.classList.toggle('is-on', on);
    const label = btn.querySelector<HTMLElement>('[data-sound-label]');
    if (label) label.textContent = on ? '声效 开' : '声效';
  });
}

export function sfxTick(): void {
  backend?.playTick();
}

export function sfxDetent(): void {
  backend?.playDetent();
}

export function sfxShutter(): void {
  backend?.playShutter();
}

export function sfxClack(): void {
  backend?.playClack();
}

export function sfxSlash(): void {
  if (backend?.playSlash) {
    backend.playSlash();
  } else {
    backend?.playShutter();
  }
}
