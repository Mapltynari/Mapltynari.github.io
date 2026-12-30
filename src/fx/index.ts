export {
  runGearIntro,
  resetGearIntro,
  hasSeenGearIntro,
  GEAR_INTRO_STORAGE_KEY,
  type GearIntroOptions,
} from './gear-intro';

export {
  mountHeroMechanism,
  type HeroMechanismOptions,
  type HeroMechanismHandle,
} from './hero-mechanism';

export {
  mountModelExploder,
  DEFAULT_PARTS,
  DEFAULT_DISCLAIMER,
  type GearPartKey,
  type GearPartMeta,
  type RenderMode,
  type ModelExploderOptions,
  type ModelExploderHandle,
} from './model-exploder';

export {
  mountTpmsLab,
  type TpmsLabOptions,
  type TpmsLabHandle,
} from './tpms-lab';

export {
  playDrawerSlash,
  playChapterCutIn,
  playViewportScanSlash,
  type DrawerSlashDirection,
  type DrawerSlashOptions,
  type ChapterCutInOptions,
} from './persona-transitions';

export {
  isSoundEnabled,
  setSoundEnabled,
  toggleSound,
  playTick,
  playDetent,
  playShutter,
  playClack,
  playFeed,
  playSlash,
} from './mech-audio';

export {
  buildSpurGear,
  buildKeyedBorePath,
  involute,
  meshingPhaseDeg,
  servoEase,
  type SpurGearSpec,
  type SpurGearGeometry,
} from './involute';
