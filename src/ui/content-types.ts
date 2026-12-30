// Mirrors the exact TypeScript interfaces posted by `content` in board #6.
// Once `src/content.ts` lands, `src/main.ts` imports runtime data directly from `../content`.

export type ProjectId = 'rehab' | 'wind' | 'innov' | 'dualarm' | 'spray';
export type ProjectTabId = 'overview' | 'design' | 'sim' | 'video' | 'role';
export type CertKey = 'meicc' | 'wind' | 'energy' | 'neccs' | 'scholarship' | 'cet6' | 'intern';
export type FeaConfigId = 'B0' | 'F19' | 'F20' | 'B1' | 'B2' | 'F01' | 'F02' | 'F03' | 'F12' | 'F13' | 'F14' | 'F21';
export type GearPartKey = 'base' | 'housing' | 'bearing' | 'shaft' | 'gear' | 'pinion' | 'cover' | 'bolts';

export interface MediaImage {
  src: string;
  cap: string;
  alt: string;
  width: number;
  height: number;
}
export interface SpecItem {
  value: string;
  label: string;
}
export interface FactItem {
  label: string;
  value: string;
}
export interface VideoItem {
  title: string;
  cap: string;
  src: string;
  poster: string;
  posterWidth: number;
  posterHeight: number;
}
export interface ComparePair {
  label: string;
  beforeSrc: string;
  afterSrc: string;
  aspectRatio: number;
  legendBeforeSrc?: string;
  legendAfterSrc?: string;
  legendRow?: boolean;
  cap: string;
  width: number;
  height: number;
}
export interface CompareBlock {
  beforeLabel: string;
  afterLabel: string;
  legendNote: string;
  pairs: readonly ComparePair[];
}
export interface DesignChapter {
  title: string;
  text: string;
  images: readonly MediaImage[];
  subBlocks?: readonly { heading: string; images: readonly MediaImage[] }[];
}
export interface FeaStage {
  index: 0 | 1 | 2;
  label: string;
}
export interface FeaSwitcher {
  configs: readonly FeaConfigId[];
  highlightCount: number;
  configHint: string;
  stages: readonly FeaStage[];
  fieldsSuffix: string;
  note: string;
  images: Record<FeaConfigId, readonly [MediaImage, MediaImage, MediaImage]>;
}
export interface SimChapter {
  title: string;
  text: string;
  images?: readonly MediaImage[];
  compare?: CompareBlock;
  specs?: readonly SpecItem[];
}
export interface Project {
  id: ProjectId;
  no: string;
  name: string;
  sub: string;
  meta?: string;
  badge: string;
  hero: MediaImage | null;
  heroWide?: boolean;
  heroMore?: readonly MediaImage[];
  overviewImages?: readonly MediaImage[];
  role: string;
  roleLine: string;
  tabs: readonly ProjectTabId[];
  lead: string;
  status?: string;
  bullets?: readonly string[];
  specs?: readonly SpecItem[];
  tools: readonly string[];
  videos?: readonly VideoItem[];
  duties: readonly string[];
  facts: readonly FactItem[];
  certKey?: CertKey;
  designChapters?: readonly DesignChapter[];
  simChapters?: readonly SimChapter[];
  simFea?: { intro: string; switcher: FeaSwitcher };
}
export interface CertItem {
  key: CertKey;
  title: string;
  desc?: string;
  img: string;
  thumb: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
}
export interface AwardItem {
  id: string;
  level: string;
  short: string;
  name: string;
  result: string;
  date?: string;
  organizer?: string;
  sub?: string;
  facts?: readonly FactItem[];
  certKey?: CertKey;
  projectId?: ProjectId;
}
export interface CourseScore {
  name: string;
  score: number;
}
export interface GradesData {
  rank: { value: string; detail: string };
  coreCourses: readonly CourseScore[];
  otherCoursesNote: string;
  scholarship: { title: string; kicker: string; detail: string; date: string; certKey: CertKey };
  cet6: {
    score: number;
    kicker: string;
    title: string;
    breakdown: readonly SpecItem[];
    privacyNote: string;
    certKey: CertKey;
  };
}
export interface InternshipMetric {
  value: string;
  numericTarget: number;
  prefix?: string;
  suffix: string;
  label: string;
}
export interface InternshipData {
  company: string;
  short: string;
  period: string;
  role: string;
  bullets: readonly string[];
  metrics: readonly InternshipMetric[];
  certKey: CertKey;
}
export interface SkillGroup {
  category: string;
  items: readonly string[];
}
export interface EducationData {
  school: string;
  meta: string;
  period: string;
  courses: readonly string[];
}
export interface GearPartItem {
  key: GearPartKey;
  name: string;
  index: number;
}
export interface Viewer3DData {
  eyebrow: string;
  title: string;
  note: string;
  disclaimer: string;
  modelPath: string;
  parts: readonly GearPartItem[];
  actions: { explode: string; assemble: string; hideCover: string; showCover: string };
}
export interface HeroMetric {
  value: string;
  label: string;
  detail: string;
}
export interface SiteMeta {
  title: string;
  description: string;
  nameZh: string;
  nameEn: string;
  identity: string;
  subtitle: string;
  archiveYear: string;
  email: string;
  phone: string;
  contactSubtitle: string;
  heroMetrics: readonly HeroMetric[];
}

export interface ContentBundle {
  SITE: SiteMeta;
  TAB_LABELS: Record<ProjectTabId, string>;
  CERTS: readonly CertItem[];
  CERTS_BY_KEY: Record<CertKey, CertItem>;
  PROJECTS: readonly Project[];
  PROJECTS_BY_ID: Record<ProjectId, Project>;
  AWARDS: readonly AwardItem[];
  GRADES: GradesData;
  INTERNSHIP: InternshipData;
  SKILLS: readonly SkillGroup[];
  EDUCATION: EducationData;
  VIEWER_3D: Viewer3DData;
}
