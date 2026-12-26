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
  type ModelExploderOptions,
  type ModelExploderHandle,
} from './model-exploder';

export {
  buildSpurGear,
  buildKeyedBorePath,
  involute,
  meshingPhaseDeg,
  servoEase,
  type SpurGearSpec,
  type SpurGearGeometry,
} from './involute';
