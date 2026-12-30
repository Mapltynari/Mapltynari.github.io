/**
 * 唐铭池机械工程作品集 v7 · 权威内容数据
 * 来源：portfolio_rhine_v6/assets/index-DLNGuVuZ.js 与 portfolio_rhine_v6/index.html
 * 事实、数字、参数、团队成员、指导老师与诚实声明均逐字保留，不作改写。
 */

export type ProjectId = 'rehab' | 'wind' | 'innov' | 'dualarm' | 'spray';
export type ProjectTabId = 'overview' | 'design' | 'sim' | 'video' | 'role';
export type CertKey =
  | 'meicc'
  | 'wind'
  | 'energy'
  | 'neccs'
  | 'scholarship'
  | 'cet6'
  | 'intern';
export type FeaConfigId =
  | 'B0'
  | 'F19'
  | 'F20'
  | 'B1'
  | 'B2'
  | 'F01'
  | 'F02'
  | 'F03'
  | 'F12'
  | 'F13'
  | 'F14'
  | 'F21';
export type GearPartKey =
  | 'base'
  | 'housing'
  | 'bearing'
  | 'shaft'
  | 'gear'
  | 'pinion'
  | 'cover'
  | 'bolts';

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
  scholarship: {
    title: string;
    kicker: string;
    detail: string;
    date: string;
    certKey: CertKey;
  };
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
  actions: {
    explode: string;
    assemble: string;
    hideCover: string;
    showCover: string;
  };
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

/* ============================================================================
 * SITE METADATA
 * ========================================================================== */

export const SITE: SiteMeta = {
  title: '唐铭池 · 作品档案',
  description:
    '唐铭池，合肥工业大学机械工程 2028 届。项目、获奖、成绩、实习与联系方式的作品档案。',
  nameZh: '唐铭池',
  nameEn: 'TANG MINGCHI',
  identity: '合肥工业大学 · 机械工程 · 2028 届',
  subtitle: 'MECHANICAL PORTFOLIO',
  archiveYear: '2028',
  email: '2024217975@mail.hfut.edu.cn',
  phone: '+86 18273935688',
  contactSubtitle: '欢迎实习、工作与深造机会的交流。',
  heroMetrics: [
    {
      value: '2 项',
      label: '国家一等奖',
      detail: '2026 年中国大学生机械工程创新创意大赛（数字化设计赛 / 过程装备赛）',
    },
    {
      value: '9/360',
      label: '综合成绩排名',
      detail: '当前综合成绩在 2023 级中排名 9/360（前 2.5%）',
    },
    {
      value: '583',
      label: 'CET-6',
      detail: '全国大学英语六级考试（2025 年 6 月）',
    },
  ],
};

export const TAB_LABELS: Record<ProjectTabId, string> = {
  overview: '概述',
  design: '设计',
  sim: '仿真',
  video: '视频',
  role: '我的角色',
};

/* ============================================================================
 * CERTIFICATES (7)
 * ========================================================================== */

export const CERTS: readonly CertItem[] = [
  {
    key: 'meicc',
    title: '2026 年中国大学生机械工程创新创意大赛 · 一等奖',
    desc: '机械产品数字化设计赛 · 本科组 · 作品《智态步导——面向下肢步态引导的康复机器人》 · 中国机械工程学会 · 2026 年 8 月',
    img: './assets/img/cert/meicc-2026-first.jpg',
    thumb: './assets/img/cert/meicc-2026-first-thumb.jpg',
    width: 1800,
    height: 1273,
    thumbWidth: 600,
    thumbHeight: 424,
  },
  {
    key: 'wind',
    title: '2026 年中国大学生机械工程创新创意大赛 · 一等奖',
    desc: '过程装备实践与创新赛 · 本科生组 · 作品《御风护翼—风电叶片强抗扰运维机器人》 · 中国机械工程学会 · 2026 年 8 月 20 日',
    img: './assets/img/cert/wind-2026-first.webp',
    thumb: './assets/img/cert/wind-2026-first-t.webp',
    width: 2400,
    height: 1698,
    thumbWidth: 640,
    thumbHeight: 453,
  },
  {
    key: 'energy',
    title: '第三届安徽省大学生节能减排社会实践与科技竞赛 · 二等奖',
    img: './assets/img/cert/energy-saving.webp',
    thumb: './assets/img/cert/energy-saving-t.webp',
    width: 1200,
    height: 1796,
    thumbWidth: 420,
    thumbHeight: 628,
  },
  {
    key: 'neccs',
    title: '2025 年全国大学生英语竞赛（NECCS）· C 类三等奖',
    img: './assets/img/cert/neccs.webp',
    thumb: './assets/img/cert/neccs-t.webp',
    width: 1200,
    height: 1683,
    thumbWidth: 420,
    thumbHeight: 589,
  },
  {
    key: 'scholarship',
    title: '合肥工业大学 · 2024–2025 学年三等奖学金',
    img: './assets/img/cert/scholarship.webp',
    thumb: './assets/img/cert/scholarship-t.webp',
    width: 1200,
    height: 1698,
    thumbWidth: 420,
    thumbHeight: 594,
  },
  {
    key: 'cet6',
    title:
      '全国大学英语六级考试成绩报告单（已隐去证件号、编号、校验码与二维码）',
    img: './assets/img/cert/cet6.webp',
    thumb: './assets/img/cert/cet6-t.webp',
    width: 1200,
    height: 1763,
    thumbWidth: 420,
    thumbHeight: 617,
  },
  {
    key: 'intern',
    title: '实习证明 · 江苏威拉里新材料股份有限公司',
    img: './assets/img/cert/intern.webp',
    thumb: './assets/img/cert/intern-t.webp',
    width: 1200,
    height: 1776,
    thumbWidth: 420,
    thumbHeight: 621,
  },
];

export const CERTS_BY_KEY: Record<CertKey, CertItem> = {
  meicc: CERTS[0],
  wind: CERTS[1],
  energy: CERTS[2],
  neccs: CERTS[3],
  scholarship: CERTS[4],
  cet6: CERTS[5],
  intern: CERTS[6],
};

/* ============================================================================
 * FEA SWITCHER (省级大创 12 构型 × 3 压缩阶段)
 * ========================================================================== */

const FEA_CONFIGS: readonly FeaConfigId[] = [
  'B0',
  'F19',
  'F20',
  'B1',
  'B2',
  'F01',
  'F02',
  'F03',
  'F12',
  'F13',
  'F14',
  'F21',
];

const FEA_STAGES: readonly FeaStage[] = [
  { index: 0, label: '2% · 初始加载' },
  { index: 1, label: '21% · 早期塑性累积' },
  { index: 2, label: '50% · 后期压实' },
];

const FEA_STAGE_HEIGHTS: readonly [number, number, number] = [413, 406, 335];
const FEA_FIELDS_SUFFIX = 'S22 / Mises / PEEQ';

function buildFeaImages(): Record<
  FeaConfigId,
  readonly [MediaImage, MediaImage, MediaImage]
> {
  const result = {} as Record<
    FeaConfigId,
    readonly [MediaImage, MediaImage, MediaImage]
  >;
  for (const cfg of FEA_CONFIGS) {
    result[cfg] = [0, 1, 2].map((stageIdx) => {
      const stage = FEA_STAGES[stageIdx];
      return {
        src: `./assets/img/innov/f-${cfg}-${stageIdx}.webp`,
        cap: `${cfg} · ${stage.label}：${FEA_FIELDS_SUFFIX}`,
        alt: `${cfg} ${stage.label} 云图`,
        width: 1500,
        height: FEA_STAGE_HEIGHTS[stageIdx],
      };
    }) as unknown as readonly [MediaImage, MediaImage, MediaImage];
  }
  return result;
}

const INNOV_FEA_SWITCHER: FeaSwitcher = {
  configs: FEA_CONFIGS,
  highlightCount: 3,
  configHint: '（B0 / F19 / F20 与上方对比图相关）',
  stages: FEA_STAGES,
  fieldsSuffix: FEA_FIELDS_SUFFIX,
  note: '色标为自适应范围：每张分图的颜色范围各不相同，不能跨图比较颜色深浅，请以各自色标数值为准。',
  images: buildFeaImages(),
};

/* ============================================================================
 * PROJECTS (3)
 * ========================================================================== */

export const PROJECTS: readonly Project[] = [
  {
    id: 'rehab',
    no: '01',
    name: '智态步导',
    sub: '面向下肢步态引导的康复机器人',
    meta: '2026 年中国大学生机械工程创新创意大赛 · 机械产品数字化设计赛 · 本科组 · 3 人团队',
    badge: '国家一等奖',
    hero: {
      src: './assets/img/rehab/robot.webp',
      cap: '机器人渲染图',
      alt: '智态步导机器人渲染图',
      width: 1086,
      height: 1448,
    },
    role: '队长',
    roleLine: '负责整合创新设计、机器人框架设计、建模、装配与拓扑优化。',
    tabs: ['overview', 'design', 'sim', 'video', 'role'],
    lead: '面向脑卒中、脊髓损伤患者出院后“难持续、怕跌倒、接触不舒适、反馈不足”的康复训练痛点，设计一款用于下肢步态引导、姿态保护和轻载生活服务的康养辅助机器人，形成“姿态适配—柔性牵引—稳定支撑—服务辅助—安全保护”的人机协同闭环。',
    status:
      '项目状态（据参赛报告）：已完成整机三维建模、关键机构设计、核心驱动部件初步选型及部分运动学与结构理论分析。',
    specs: [
      { value: '11.78 mm', label: '微小收线量经 45 mm 等效力臂放大为关节转动' },
      { value: '7.85 mm/s', label: '平均收线速度，避免牵引冲击' },
      { value: '±1 mm', label: 'Z 向（侧向）偏移，运动轨迹稳定' },
      { value: '≈60%', label: '膝关节底板拓扑优化后减重' },
    ],
    tools: ['SolidWorks', 'Abaqus', '拓扑优化', '运动学仿真', '结构设计', '线驱动'],
    videos: [
      {
        title: '项目介绍视频',
        cap: '智态步导 项目介绍视频（约 2 分 43 秒，含背景、结构设计与仿真分析）',
        src: './assets/video/rehab-intro.mp4',
        poster: './assets/video/rehab-intro.jpg',
        posterWidth: 1280,
        posterHeight: 720,
      },
      {
        title: '线驱动网格运动演示',
        cap: '线驱动网格运动演示',
        src: './assets/video/rehab-clip1.mp4',
        poster: './assets/video/rehab-clip1.jpg',
        posterWidth: 1280,
        posterHeight: 720,
      },
      {
        title: '防干涉与支撑功能展示',
        cap: '防干涉与支撑功能展示',
        src: './assets/video/rehab-clip2.mp4',
        poster: './assets/video/rehab-clip2.jpg',
        posterWidth: 1280,
        posterHeight: 720,
      },
      {
        title: '缓冲减震装置工作演示',
        cap: '缓冲减震装置工作演示',
        src: './assets/video/rehab-clip3.mp4',
        poster: './assets/video/rehab-clip3.jpg',
        posterWidth: 1280,
        posterHeight: 720,
      },
      {
        title: '绳索拉力反馈机构运动演示',
        cap: '绳索拉力反馈机构运动演示',
        src: './assets/video/rehab-clip4.mp4',
        poster: './assets/video/rehab-clip4.jpg',
        posterWidth: 1280,
        posterHeight: 1482,
      },
      {
        title: '人机协同重心轨迹仿真',
        cap: '人机协同重心轨迹仿真',
        src: './assets/video/rehab-clip5.mp4',
        poster: './assets/video/rehab-clip5.jpg',
        posterWidth: 1280,
        posterHeight: 728,
      },
    ],
    duties: ['整合创新设计', '机器人框架设计', '建模', '装配', '拓扑优化'],
    facts: [
      {
        label: '竞赛',
        value:
          '2026 年中国大学生机械工程创新创意大赛 · 机械产品数字化设计赛道 · 本科组',
      },
      { label: '主办', value: '中国机械工程学会 · 2026 年 8 月' },
      { label: '团队', value: '3 人团队，担任队长' },
      { label: '成绩', value: '国家一等奖' },
    ],
    certKey: 'meicc',
    designChapters: [
      {
        title: '整机爆炸视图',
        text: '主体结构作为各功能模块的承载与安装基础，爆炸视图清晰展示了整机的功能分区布局。躯干一侧布置前转式支撑臂与 Fin-Ray 柔性界面，用于患者姿态保护；患侧下肢由大腿、小腿前后共四组仿生肌肉网格完成柔性牵引；可调节连接杆用于匹配不同患者的腿长，保证关节活动位置的对齐；各关节附近设置液压节流缓冲减震装置，用于吸收步态换向与足端接触冲击；另一侧机械臂承担轻载取物、递物等康养服务任务。由此，整机形成了“下肢牵引、上肢保护、尺寸适配、冲击缓冲、生活服务”五位一体的完整结构体系。',
        images: [
          {
            src: './assets/img/rehab/exploded.webp',
            cap: '机器人爆炸视图',
            alt: '机器人爆炸视图',
            width: 1400,
            height: 778,
          },
        ],
      },
      {
        title: '线驱动仿生肌肉网格',
        text: '电机、减速器和卷线轮集中布置于躯干内部，经高强纤维绳索驱动网格定向柔性收缩，辅助下肢屈伸与低幅度步态训练；将驱动质量集中于机体，降低下肢末端转动惯量。',
        images: [
          {
            src: './assets/img/rehab/mesh-path.webp',
            cap: '线驱动仿生肌肉网格结构与传动路径示意图',
            alt: '线驱动仿生肌肉网格结构与传动路径示意图',
            width: 1280,
            height: 960,
          },
          {
            src: './assets/img/rehab/mesh.webp',
            cap: '仿生肌肉网格参数提取与修正（与真实肌肉群形态对照）',
            alt: '仿生肌肉网格参数提取与修正（与真实肌肉群形态对照）',
            width: 1280,
            height: 1180,
          },
        ],
      },
      {
        title: '前转式柔性支撑 · Fin-Ray 界面',
        text: '支撑臂在“避让位置—保护位置”间切换，减少患者进出与护理干涉；仿生鱼鳍（Fin-Ray）结构受力后逐步贴合人体，将集中载荷分散为面状载荷。',
        images: [
          {
            src: './assets/img/rehab/support-arm.webp',
            cap: '支撑臂前转结构设计',
            alt: '支撑臂前转结构设计',
            width: 1400,
            height: 705,
          },
          {
            src: './assets/img/rehab/finray.webp',
            cap: '仿生鱼鳍（Fin-Ray）柔性支撑结构及其仿生来源',
            alt: '仿生鱼鳍（Fin-Ray）柔性支撑结构及其仿生来源',
            width: 958,
            height: 643,
          },
        ],
        subBlocks: [
          {
            heading: '有无回转装置对比',
            images: [
              {
                src: './assets/img/rehab/cmp-i-a.webp',
                cap: '无回转装置：患者与机器人产生干涉',
                alt: '无回转装置：患者与机器人产生干涉',
                width: 1400,
                height: 690,
              },
              {
                src: './assets/img/rehab/cmp-i-b.webp',
                cap: '回转装置介入：不再干涉',
                alt: '回转装置介入：不再干涉',
                width: 1400,
                height: 690,
              },
            ],
          },
        ],
      },
      {
        title: '绳索拉力反馈',
        text: '基于电机壳体反作用力矩感知，经卷线轮半径换算、摩擦补偿与绳路效率修正间接估算绳索张力，形成限力、减速、释放、停止的分级保护策略。',
        images: [
          {
            src: './assets/img/rehab/tension.webp',
            cap: '绳索拉力反馈系统渲染图（电机壳体、弹簧、钢丝绳）',
            alt: '绳索拉力反馈系统渲染图（电机壳体、弹簧、钢丝绳）',
            width: 1293,
            height: 855,
          },
        ],
      },
      {
        title: '适配、缓冲与服务模块',
        text: '可调节腿部连接杆适配不同腿长；液压节流缓冲减震装置吸收步态换向与足端接触冲击；康养服务机械臂完成取物、递物等低速轻载辅助任务。',
        images: [
          {
            src: './assets/img/rehab/leg-rod.webp',
            cap: '可调节腿部连接杆',
            alt: '可调节腿部连接杆',
            width: 1400,
            height: 709,
          },
          {
            src: './assets/img/rehab/damper.webp',
            cap: '缓冲减震装置结构设计',
            alt: '缓冲减震装置结构设计',
            width: 1400,
            height: 788,
          },
          {
            src: './assets/img/rehab/damper-principle.webp',
            cap: '油气阻尼减震器工作原理示意图',
            alt: '油气阻尼减震器工作原理示意图',
            width: 1400,
            height: 788,
          },
          {
            src: './assets/img/rehab/service-arm.webp',
            cap: '机器手臂服务执行模块设计',
            alt: '机器手臂服务执行模块设计',
            width: 1400,
            height: 765,
          },
        ],
      },
    ],
    simChapters: [
      {
        title: '运动学',
        text: '建立单侧腿部空间运动学模型，分析髋关节屈曲角、收线量与参考点轨迹；中后期训练面向髋部 15°、膝部 30° 的低幅度步态引导。',
        images: [
          {
            src: './assets/img/rehab/kin-ellipse.webp',
            cap: '腿部参考点 O 的 Z 向小幅往复运动：X–Z 平面投影与位移时程',
            alt: '腿部参考点 O 的 Z 向小幅往复运动：X–Z 平面投影与位移时程',
            width: 1400,
            height: 724,
          },
        ],
      },
      {
        title: '稳定性',
        text: '采用“重心投影—支撑多边形—稳定裕度”方法，分析人机协同训练时的重心轨迹，并划分“安全—预警—保护”三级。',
        images: [
          {
            src: './assets/img/rehab/cog.webp',
            cap: '人机协同作业时的重心投影稳定性分析',
            alt: '人机协同作业时的重心投影稳定性分析',
            width: 1400,
            height: 1107,
          },
        ],
      },
      {
        title: '结构优化 · 拓扑优化',
        text: '对膝关节底板进行拓扑优化，减重约 60%，最大位移变化不足 0.1%，最大等效应力基本保持不变。',
        compare: {
          beforeLabel: '优化前',
          afterLabel: '优化后',
          legendNote: '两图色标范围不同，请以图例数值为准',
          pairs: [
            {
              label: '应力云图',
              beforeSrc: './assets/img/rehab/cmp-s-a.webp',
              afterSrc: './assets/img/rehab/cmp-s-b.webp',
              aspectRatio: 700 / 572,
              legendBeforeSrc: './assets/img/rehab/leg-s-a.webp',
              legendAfterSrc: './assets/img/rehab/leg-s-b.webp',
              cap: '膝关节底板 · 应力云图 · 优化前 / 优化后',
              width: 700,
              height: 572,
            },
            {
              label: '位移云图',
              beforeSrc: './assets/img/rehab/cmp-d-a.webp',
              afterSrc: './assets/img/rehab/cmp-d-b.webp',
              aspectRatio: 700 / 572,
              legendBeforeSrc: './assets/img/rehab/leg-d-a.webp',
              legendAfterSrc: './assets/img/rehab/leg-d-b.webp',
              cap: '膝关节底板 · 位移云图 · 优化前 / 优化后',
              width: 700,
              height: 572,
            },
          ],
        },
      },
      {
        title: '驱动选型',
        text: 'Maxon EC-i 52 无刷直流电机（24 V、180 W）配 GP 52 C 行星减速器（43:1）。',
        specs: [
          { value: '电机', label: 'Maxon EC-i 52 无刷直流电机（24 V、180 W）' },
          { value: '减速器', label: 'GP 52 C 行星减速器（43:1）' },
        ],
      },
    ],
  },

  {
    id: 'wind',
    no: '02',
    name: '御风护翼',
    sub: '风电叶片强抗扰运维机器人',
    meta: '第十七届全国大学生过程装备实践与创新大赛 · 国家一等奖 · 研究报告 · 4 人团队 · 已完成样机制作与部分功能测试',
    badge: '国家一等奖',
    hero: {
      src: './assets/img/wind/hero-prototype.webp',
      cap: '整机样机实拍（含三角机身、三组麦克纳姆全向履带、弧形导流翼片与机械臂模块）',
      alt: '御风护翼风电叶片运维机器人整机样机实拍图',
      width: 608,
      height: 380,
    },
    heroWide: false,
    heroMore: [
      {
        src: './assets/img/wind/ppt-9.webp',
        cap: '答辩材料 · 机器人整体结构与核心系统设计：核心部件标注图',
        alt: '答辩材料 · 机器人整体结构与核心系统设计：核心部件标注图',
        width: 1600,
        height: 900,
      },
      {
        src: './assets/img/wind/windtest.webp',
        cap: '模拟风场抗风扰实验（风机出口风速 ≈10 m/s）',
        alt: '御风护翼样机模拟风场抗风扰实验实拍图',
        width: 1057,
        height: 484,
      },
      {
        src: './assets/img/wind/ppt-8.webp',
        cap: '答辩材料 · 主体结构设计、负压吸附系统与能量回收装置',
        alt: '答辩材料 · 主体结构设计、负压吸附系统与能量回收装置',
        width: 1600,
        height: 900,
      },
    ],
    role: '参赛队员（排位第二）',
    roleLine: '主要负责装配与改善设计。',
    tabs: ['overview', 'design', 'sim', 'video', 'role'],
    lead: '针对风电叶片高空人工运维风险高、强风扰动下贴附不稳、复杂曲面移动困难等问题，设计轻量化三角机身运维机器人，集成负压吸附、绳牵引安全冗余、分段导流翼片抗扰、麦克纳姆全向履带移动、机械臂作业与视觉感知，形成“稳定贴附—全向移动—智能识别—机械作业—效果复核”的闭环。',
    status:
      '项目状态：已完成整机样机装配，并开展全向移动、机械臂模块、负压吸附及模拟风场抗风扰等功能验证。',
    specs: [
      { value: '3 组', label: '麦克纳姆全向履带，三角形机身边缘布置' },
      { value: '3 台', label: '高压离心风机，分布式负压吸附' },
      { value: '≈10 m/s', label: '风机模拟侧向风扰实验出口风速' },
      { value: '57%', label: '支撑板拓扑优化材料用量减少（仿真）' },
    ],
    tools: ['SolidWorks', '运动学仿真', '拓扑优化', '样机装配调试', '负压吸附'],
    videos: [
      {
        title: '项目演示视频',
        cap: '御风护翼 项目演示视频（约 4 分 11 秒，含样机运动、吸附与抗风扰实测曲线）',
        src: './assets/video/wind-demo.mp4',
        poster: './assets/video/wind-demo.jpg',
        posterWidth: 1280,
        posterHeight: 720,
      },
    ],
    duties: ['装配', '改善设计'],
    facts: [
      { label: '竞赛', value: '第十七届全国大学生过程装备实践与创新大赛' },
      { label: '奖项', value: '国家一等奖' },
      { label: '形式', value: '研究报告 · 参赛作品' },
      { label: '团队', value: '4 人团队，排位第二' },
      { label: '状态', value: '已完成样机制作与部分功能测试' },
    ],
    certKey: 'wind',
    designChapters: [
      {
        title: '整体与爆炸视图',
        text: '形成“稳定贴附—全向移动—智能识别—机械作业—效果复核”的闭环。',
        images: [
          {
            src: './assets/img/wind/poster.webp',
            cap: '基于多模态感知的风电叶片智能运维闭环体系',
            alt: '基于多模态感知的风电叶片智能运维闭环体系',
            width: 1189,
            height: 776,
          },
          {
            src: './assets/img/wind/exploded.webp',
            cap: '机器人整体爆炸视图',
            alt: '机器人整体爆炸视图',
            width: 687,
            height: 387,
          },
          {
            src: './assets/img/wind/ppt-9.webp',
            cap: '答辩材料 · 机器人整体结构与核心系统设计：核心部件标注图',
            alt: '答辩材料 · 机器人整体结构与核心系统设计：核心部件标注图',
            width: 1600,
            height: 900,
          },
          {
            src: './assets/img/wind/ppt-8.webp',
            cap: '答辩材料 · 主体结构设计、负压吸附系统与能量回收装置',
            alt: '答辩材料 · 主体结构设计、负压吸附系统与能量回收装置',
            width: 1600,
            height: 900,
          },
        ],
      },
      {
        title: '协同强抗扰贴附',
        text: '负压吸附、绳牵引机械锚固与顶部弧形分段导流翼片协同，削弱强侧风导致的滑移与倾覆风险。',
        images: [
          {
            src: './assets/img/wind/suction.webp',
            cap: '负压吸附模块样机（三台高压离心风机）',
            alt: '负压吸附模块样机（三台高压离心风机）',
            width: 437,
            height: 291,
          },
          {
            src: './assets/img/wind/windtest.webp',
            cap: '模拟风场抗风扰实验',
            alt: '模拟风场抗风扰实验',
            width: 1057,
            height: 484,
          },
          {
            src: './assets/img/wind/ppt-10.webp',
            cap: '答辩材料 · 双重稳定系统的调控：负压吸附系统与绳牵引锚固系统',
            alt: '答辩材料 · 双重稳定系统的调控：负压吸附系统与绳牵引锚固系统',
            width: 1600,
            height: 900,
          },
          {
            src: './assets/img/wind/ppt-11.webp',
            cap: '答辩材料 · 双重稳定系统的调控：吸附保障功能与极端天气下的保护机制',
            alt: '答辩材料 · 双重稳定系统的调控：吸附保障功能与极端天气下的保护机制',
            width: 1600,
            height: 900,
          },
        ],
      },
      {
        title: '全向履带移动',
        text: '三组麦克纳姆履带通过速度矢量合成实现前进、横移、斜向与原地旋转，并集成自动张紧机构。',
        images: [
          {
            src: './assets/img/wind/running.webp',
            cap: '样机运动实验',
            alt: '样机运动实验',
            width: 674,
            height: 380,
          },
          {
            src: './assets/img/wind/ppt-12.webp',
            cap: '答辩材料 · 全向自适应移动系统研究：系统构成、自适应调节与实测性能数据',
            alt: '答辩材料 · 全向自适应移动系统研究：系统构成、自适应调节与实测性能数据',
            width: 1600,
            height: 900,
          },
        ],
      },
      {
        title: '样机与实验',
        text: '已完成整机样机装配，并开展全向移动、机械臂模块、负压吸附及模拟风场抗风扰等功能验证。报告所述发明专利已进入实质审查阶段。',
        images: [
          {
            src: './assets/img/wind/prototype.webp',
            cap: '整机样机',
            alt: '整机样机',
            width: 436,
            height: 291,
          },
          {
            src: './assets/img/wind/ppt-15.webp',
            cap: '答辩材料 · 一体化运维作业系统的开发：作业系统效能、清洁执行机构与机械臂机构',
            alt: '答辩材料 · 一体化运维作业系统的开发：作业系统效能、清洁执行机构与机械臂机构',
            width: 1600,
            height: 900,
          },
        ],
      },
    ],
    simChapters: [
      {
        title: '运动学仿真',
        text: '对三条履带驱动轮施加角速度，验证质心位移与理论计算吻合：例如 0–1 s 左移 170 mm，1–3 s 下降 350 mm。',
        images: [
          {
            src: './assets/img/wind/sim.webp',
            cap: '全向移动运动学仿真：质心位移曲线',
            alt: '全向移动运动学仿真：质心位移曲线',
            width: 466,
            height: 376,
          },
        ],
      },
      {
        title: '支撑板拓扑优化',
        text: '支撑板拓扑优化后材料用量减少 57%（仿真）。',
        compare: {
          beforeLabel: '优化前',
          afterLabel: '优化后',
          legendNote: '两图色标范围不同，请以图例数值为准',
          pairs: [
            {
              label: '拓扑优化',
              beforeSrc: './assets/img/wind/cmp-w-a.webp',
              afterSrc: './assets/img/wind/cmp-w-b.webp',
              aspectRatio: 720 / 678,
              legendBeforeSrc: './assets/img/wind/leg-w-a.webp',
              legendAfterSrc: './assets/img/wind/leg-w-b.webp',
              legendRow: true,
              cap: '支撑板拓扑优化 · 仿真云图 · 优化前 / 优化后',
              width: 720,
              height: 678,
            },
          ],
        },
      },
    ],
  },

  {
    id: 'innov',
    no: '03',
    name: '省级大学生创新训练项目',
    sub: 'Gyroid–Diamond 复合 TPMS 点阵局部拓扑非加性压缩响应研究',
    meta: 'Non-additive effects of local topology modifications on the compressive response of hybrid Gyroid–Diamond sheet lattices',
    badge: '省级',
    hero: {
      src: './assets/img/innov/paper-fig1-blend.webp',
      cap: '公式重建的混合 TPMS 构型：纯 Gyroid (B0)、纯 Diamond (B1)、平面混合 (B2)、复合构型 F21 及其 y = 0 截面与 B2 过渡权重曲线（5×5×5 单元域，50% 采样体积分数）',
      alt: 'Gyroid–Diamond 混合 TPMS 构型重建与截面过渡曲线（Fig. 1）',
      width: 1530,
      height: 1221,
    },
    heroWide: false,
    heroMore: [
      {
        src: './assets/img/innov/paper-fig2-features.webp',
        cap: '5 类局部 Diamond 富集特征区域（w ≥ 0.50）：F01 中心柱 V、F02 中心十字连筋 H、F03 四角柱 C、F04 两层外围连筋 R、F05 双斜撑 X 及 F31 全特征激活',
        alt: '5 类局部 Diamond 富集特征与全激活 F31（Fig. 2）',
        width: 1431,
        height: 920,
      },
      {
        src: './assets/img/innov/paper-fig9-cxr.webp',
        cap: '角柱 C 对外围连筋 R 压缩功增量的非加性调制：7 个主分析背景中 6 个呈负交互，V+X 背景出现符号反转（含线性相对密度归一化与 8 组背景对照表）',
        alt: '角柱 C 与外围连筋 R 的压缩功交互对比（Fig. 9）',
        width: 1660,
        height: 1238,
      },
      {
        src: './assets/img/innov/paper-fig10-curves.webp',
        cap: 'V+X 四构型（F09 / F21 / F20 / F29）全行程压缩反力、累积压缩功与交互偏差 I_W 演化曲线（20% 名义应变后累积 85.7% 净交互偏差）',
        alt: 'V+X 四构型压缩反力、累积压缩功与交互偏差曲线（Fig. 10）',
        width: 1800,
        height: 775,
      },
    ],
    role: '项目负责人',
    roleLine: '负责仿真部分，开展有限元压缩仿真、构型对比与交互效应数据分析。',
    tabs: ['overview', 'design', 'sim', 'role'],
    lead: '围绕“同一局部 Diamond 拓扑强化在不同周围 Gyroid–Diamond 混合点阵布局下是否产生相同压缩做功增量”这一问题，独立变化 5 类局部富集区域（V / H / C / R / X），基于 2⁵ 全因子设计（共 34 构型、33 个主分析构型）与 10 对特征 70 组四构型对比，通过位移控制有限元单轴压缩仿真量化了局部拓扑修改的非加性效应。',
    status:
      '研究进展：已形成英文论文手稿（Non-additive effects of local topology modifications on the compressive response of hybrid Gyroid–Diamond sheet lattices），仿真与交互效应分析已完成。',
    specs: [
      {
        value: '34 / 33',
        label: '2⁵ 全因子与基准总构型 / 主分析构型（相对密度 50.27%–52.06%）',
      },
      {
        value: '70 组 / 10 对',
        label: '主分析四构型交互对比 / 覆盖全部双特征对（C×R 在 6/7 背景下负交互）',
      },
      {
        value: '+8.9% → −5.3%',
        label: 'V+X 背景 49.98% 应变处加入外围连筋 R：无角柱 C 增功、有 C 反降功',
      },
      {
        value: '−13.0% / ≈86%',
        label: 'F29 相对加性参考值的压缩功偏差 / 20% 应变后累积占比（85.7%）',
      },
    ],
    bullets: [
      '在 5×5×5 周期隐式混合场中独立组合 5 类局部 Diamond 富集特征（V/H/C/R/X），34 个构型相对密度控制在 50.27%–52.06%',
      '通过 10 对特征 70 组四构型对比，发现角柱 C × 外围连筋 R 在 V+X 背景下出现明显符号反转（+80.23 → −48.31 模型能量单位），F29 低于加性参考 13.0%',
      '解析混合重叠度 G_CR 在全部 8 组背景中均为 2.117 个百分点，证明几何重叠无法单独预测大变形压缩功交互（85.7% 净偏差在 20% 应变后累积）',
    ],
    tools: ['Abaqus/Explicit', 'TPMS 隐式建模', '2⁵ 全因子设计', '非线性仿真', '结构吸能'],
    duties: ['仿真分析'],
    facts: [
      { label: '项目', value: '省级大学生创新训练项目' },
      { label: '担任', value: '项目负责人' },
      {
        label: '英文手稿',
        value:
          'Non-additive effects of local topology modifications on the compressive response of hybrid Gyroid–Diamond sheet lattices',
      },
      {
        label: '研究规模',
        value:
          '34 构型（33 主分析）· 10 对特征 70 组四构型对比 · Abaqus/Explicit 2024 单轴压缩（目标 50% 名义应变）',
      },
    ],
    designChapters: [
      {
        title: '隐式场混合与 5 类局部特征（V / H / C / R / X）',
        text: '在 [−2.5, 2.5]³（5×5×5 周期单元）无量纲设计域内，通过 Φ = (1 − w)φ_G + wφ_D 与实体约束 |Φ| ≤ t₀ 连续混合 Gyroid 与 Diamond 片状极小曲面。采用陡度为 10 的逻辑门函数 g(q_ij) = [1 + exp(−10 q_ij)]⁻¹ 及乘积并集规则 w = 1 − ∏(1 − w_i) 定义 5 类局部 Diamond 富集特征：中心柱 V（半径 0.45）、中心十字连筋 H、四角柱 C（半径 0.38，中心 |x| = |y| = 1.7）、两层外围连筋 R（z = ±0.75）与双斜撑平面 X，各特征在空间上允许交叠。',
        images: [
          {
            src: './assets/img/innov/paper-fig1-blend.webp',
            cap: '公式重建的纯 Gyroid (B0)、纯 Diamond (B1)、平面混合 (B2) 与复合构型 F21，以及 F21 的 y = 0 截面与 B2 沿 z 轴过渡权重曲线',
            alt: '混合 TPMS 构型重建与截面过渡曲线（Fig. 1）',
            width: 1530,
            height: 1221,
          },
          {
            src: './assets/img/innov/paper-fig2-features.webp',
            cap: '5 类局部 Diamond 富集区域（w ≥ 0.50）：(a) F01 中心柱 V、(b) F02 中心十字连筋 H、(c) F03 四角柱 C、(d) F04 两层外围连筋 R、(e) F05 双斜撑 X、(f) F31 全特征激活',
            alt: '5 类局部 Diamond 富集特征与 F31 全激活示意（Fig. 2）',
            width: 1431,
            height: 920,
          },
        ],
      },
      {
        title: '2⁵ 全因子设计与相对密度控制（50.27%–52.06%）',
        text: '5 因素两水平全因子设计共生成 32 个构型（含全关基准纯 Gyroid B0），再纳入纯 Diamond (B1) 与平面过渡混合 (B2) 扩展至 34 个构型；主分析涵盖 33 个构型（31 个因子点 + B1/B2，F26 因数值参数不同列入补充对比）。研究以 50% 相对密度为目标，基于 125 模型体积单位包络与初始积分点体积统计，34 个有限元模型相对密度实测范围为 50.27%–52.06%，并同步记录各构型初始实体体积加权的平均 Diamond 场权重。',
        images: [
          {
            src: './assets/img/innov/paper-fig3-rd-matrix.webp',
            cap: '全部 34 个构型的相对密度（50.27%–52.06%）与平均 Diamond 场权重分布，及 32 个 2⁵ 全因子构型（B0–F31）特征开关矩阵',
            alt: '34 构型相对密度分布与 2⁵ 全因子特征矩阵（Fig. 3）',
            width: 1782,
            height: 1462,
          },
        ],
      },
      {
        title: 'Abaqus/Explicit 2024 压缩模型与数值一致性校核',
        text: '在 Abaqus/Explicit 2024 中建立单轴位移控制压缩模型：点阵试件采用 C3D4 四面体单元（V+X 与 F26 基准网格规模约 99.9 万–142.4 万单元），上下刚性压板采用 R3D4 单元；下压板全固定，上压板沿全局 −Y 方向加载至目标 50% 名义应变，由参考节点反力 −RF2 积分计算压缩功 W(ε)。以 H₀、E₀ 与步长 T_s 构建无量纲参考体系。10 个主分析算例在 5% 应变后的峰值动能/内能比 ALLKE/ALLIE 为 0.021%–0.046%，终点能量平衡 |ETOTAL/ALLWK| 为 0.007%–0.025%；F26 网格加密 +27.72%（1,459,742 单元）后初始刚度变化 −0.14%、50% 应变压缩功变化 −3.93%。',
        images: [
          {
            src: './assets/img/innov/paper-fig4-fem-mesh.webp',
            cap: 'Abaqus/Explicit 2024 单轴压缩有限元装配与网格：(a) 上刚性压板沿全局 −Y 位移加载与下压板全固定边界，(b) 试件整体网格，(c) 片状曲面三角化网格细节',
            alt: '有限元压缩装配与 C3D4/R3D4 网格细节（Fig. 4）',
            width: 1800,
            height: 1149,
          },
        ],
      },
    ],
    simChapters: [
      {
        title: '基准响应与 33 构型压缩功–载荷 CV 权衡',
        text: '三个基准构型中，平面混合 B2 的初始刚度（742.5）、10%–40% 窗口平均载荷（389.3）与 50% 行程压缩功（947.7）均介于纯 Gyroid B0（693.5 / 359.8 / 872.9）与纯 Diamond B1（774.9 / 400.1 / 971.3）之间。在 33 构型主分析中，F21 取得最高未归一化压缩功（985.70 模型能量单位），分别高于 B0 12.93%、高于 B1 1.48%（线性相对密度归一化后相对 B1 的优势收窄至 0.35%），但同时对应最高的载荷变异系数 CV；功–CV 非支配（Pareto）构型在线性密度归一化前后分别为 13 个与 11 个。固定 V/H/C 将斜撑 X 替换为外围连筋 R 在全部 7 组主分析对比中均提升了压缩功（+21.31 至 +67.06 模型能量单位）。',
        images: [
          {
            src: './assets/img/innov/paper-fig7-pareto.webp',
            cap: '33 个主分析构型在 50% 行程下的压缩功与 10%–40% 名义应变载荷变异系数（CV）权衡对比：(a) 原始压缩功，(b) 线性相对密度归一化压缩功（空心标记为非支配集）',
            alt: '压缩功与载荷 CV 权衡散点图（Fig. 7）',
            width: 1800,
            height: 1518,
          },
        ],
      },
      {
        title: '10 对特征 70 组对比与 C × R 符号反转（+8.9% → −5.3%）',
        text: '主分析完成了全部 10 对特征共 70 组四构型非加性交互对比 I_W = W₁₁ − W₁₀ − W₀₁ + W₀₀。针对外围连筋 R，加入角柱 C 在 7 个主分析背景中有 6 个降低了 R 的做功增量（I_W 跨度 −127.93 至 +95.62，线性密度归一化保持各背景符号不变）。在 V+X（中心柱 + 斜撑）背景下，49.98% 共同名义应变处：无角柱 C 时加入 R（F09 → F21，905.47 → 985.70）使压缩功提高 +80.23（+8.9%）；已有角柱 C 时加入相同 R（F20 → F29，908.59 → 860.28）反而使压缩功下降 −48.31（−5.3%）。组合构型 F29 低于加性预测参考值（988.81）128.54 模型能量单位（η_I = −13.0%），且 85.7%（≈86%）的净交互偏差在 20% 名义应变之后累积（20% 应变时 I_W 仅 −18.42，40% 应变达 −76.00，49.98% 达 −128.54）。',
        images: [
          {
            src: './assets/img/innov/paper-fig9-cxr.webp',
            cap: '角柱 C 开关状态下外围连筋 R 的压缩功增量对比：(a) 各背景增量变化，(b) 原始与线性相对密度归一化交互量 I_W，(c) 8 组背景对应构型与增量明细表',
            alt: 'C×R 交互量与 8 组背景对比表（Fig. 9）',
            width: 1660,
            height: 1238,
          },
          {
            src: './assets/img/innov/paper-fig10-curves.webp',
            cap: 'V+X 四构型（F09 / F21 / F20 / F29）压缩历程：(a) 上压板反力 −RF2，(b) 共同应变区间累积压缩功，(c) C 关/开下 R 增量及交互偏差 I_W 演化',
            alt: 'V+X 四构型压缩反力、压缩功与交互偏差演化曲线（Fig. 10）',
            width: 1800,
            height: 775,
          },
        ],
      },
      {
        title: '塑性场演化与几何重叠度独立验证（G_CR = 2.117 个百分点）',
        text: '在 14.65% 名义应变（第 27 帧，统一 PEEQ 色标 0–0.20）下，V+X 四构型外观轮廓接近但孔缘已出现斑片状塑性应变集中；F29 在约 25% 应变时已有 68.3% 初始实体体积 PEEQ > 0.05，40% 应变升至 87.7%，终点 98.8% 体积 PEEQ > 0.01，塑性耗散占终点外功的 70.8%。基于解析混合规则 I_w = −(1 − w_B) w_C w_R ≤ 0 计算可得，全部 8 组背景的平均几何重叠度 G_CR 均为 2.117 个百分点（包括交互符号完全相反的 V+X 与 V+H+X），表明几何重叠是设计场的固有属性，同一局部拓扑修改的做功增量必须在目标布局的大变形力学响应中具体评估。',
        images: [
          {
            src: './assets/img/innov/paper-fig12-peeq.webp',
            cap: '14.65% 名义应变（第 27 帧）下 V+X 四构型表面等效塑性应变（PEEQ）分布（共享色标 0–0.20，高于 0.20 截断显示）',
            alt: '14.65% 应变下四构型表面 PEEQ 云图（Fig. 12）',
            width: 1633,
            height: 1278,
          },
          {
            src: './assets/img/innov/paper-fig13-overlap.webp',
            cap: '(a) z = 0.75 截面角柱 C 与外围连筋 R 掩膜重叠区（w ≥ 0.50），(b) F29 全试件超过指定 PEEQ 阈值的实体体积分数演化，(c) F29 全试件 PEEQ 空间分位数（P50 / P95 与 P1–P99 带）',
            alt: 'C/R 几何重叠掩膜与 F29 全试件 PEEQ 体积分数及分位数演化（Fig. 13）',
            width: 1796,
            height: 809,
          },
        ],
      },
    ],
    simFea: {
      intro:
        '单轴压缩过程中的场量演化：选择构型与压缩阶段切换查看，每个阶段并列给出 S22 轴向应力、Mises 等效应力与 PEEQ 等效塑性应变云图。阶段性仿真结果。',
      switcher: INNOV_FEA_SWITCHER,
    },
  },

  {
    id: 'dualarm',
    no: '04',
    name: '移动双臂机器人',
    sub: '机械结构优化与机电协同控制研究',
    meta: '2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级） · 2027.01 – 2027.12 · 指导教师：代鹤',
    badge: '已立项 · 保底省级',
    hero: {
      src: './assets/img/dualarm/dualarm-overview.webp',
      cap: 'V6 移动双臂机器人整机结构标注与载荷传递路径（双臂机构 / 躯干与包覆 / 末端夹持器 / 感知与电控 / 升降立柱 / 差速移动底盘）',
      alt: '移动双臂机器人 V6 整机结构标注与载荷传递图',
      width: 1193,
      height: 948,
    },
    heroWide: false,
    heroMore: [
      {
        src: './assets/img/dualarm/dualarm-torso.webp',
        cap: '双臂与肩部连接、躯干包覆及肩部安装接口、单臂侧向轮廓（本人负责躯干结构与肩部安装基准设计）',
        alt: '移动双臂机器人肩部安装与躯干包覆三维模型',
        width: 1234,
        height: 494,
      },
      {
        src: './assets/img/dualarm/dualarm-lift.webp',
        cap: 'V6 后置立柱与上身支架连接关系及齿轮齿条竖直升降传动方案',
        alt: 'V6 上身与立柱连接及齿轮齿条升降方案',
        width: 1024,
        height: 542,
      },
      {
        src: './assets/img/dualarm/dualarm-pcb.webp',
        cap: '自研 STM32H743VIT6 主站板元件面顶层走线与物理层接口设计（LAN8720A / HR911105A）',
        alt: 'STM32H743VIT6 自研 EtherCAT 主站 PCB 顶层布局图',
        width: 995,
        height: 647,
      },
    ],
    role: '核心成员（排序第三）',
    roleLine: '负责躯干的结构设计，校核肩部安装位置、关节活动范围及双臂共同工作区。',
    tabs: ['overview', 'design', 'role'],
    lead: '面向具身智能场景下的双臂协同持件与工件交接作业，项目以 V6 整机三维模型和自研 STM32H743VIT6 EtherCAT/SOEM 主站 PCB 为基础，研制十四自由度移动双臂机器人平台（双 7-DOF 机械臂、齿轮齿条升降立柱、差速移动底盘及仿生眼 D1/D3 头部视觉）。研究将结构刚度与包络边界显式转化为控制约束，在速度级 QP 框架与 EtherCAT 分布式时钟（DC + CSP）下验证双臂协同精度。本人负责躯干结构设计，校核肩部安装位置、关节活动范围及双臂共同工作区。',
    status:
      '项目状态：2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级，2027.01 – 2027.12，指导教师：代鹤）；已完成 V6 整机三维建模与 STM32H7 主站 PCB 制板，正推进躯干与整机试制及多轴联调。',
    specs: [
      {
        value: '14-DOF',
        label: '双侧 7 自由度机械臂（X2 轴 1–7 / X3 轴 8–14，X4 预留腰部）',
      },
      {
        value: '300 μs / 1 ms',
        label: 'EtherCAT DC + CSP 主站目标周期（±8 μs 抖动目标 / 分层执行周期）',
      },
      {
        value: '≤ 5 ms',
        label: '同周期触发两臂起动时差中位数验收目标（较逐臂触发降 ≥ 50%）',
      },
      {
        value: 'STM32H743',
        label: '自研主站 PCB（SOEM 主站、LAN8720A RMII、RS485 夹爪 / CAN 视觉）',
      },
    ],
    tools: [
      'SolidWorks',
      '机械结构设计',
      '躯干与工作区校核',
      'EtherCAT / SOEM',
      'STM32H7',
      '速度级 QP',
    ],
    duties: [
      '躯干结构设计',
      '肩部安装位置校核',
      '关节活动范围校核',
      '双臂共同工作区校核',
    ],
    facts: [
      {
        label: '项目全称',
        value: '移动双臂机器人的机械结构优化与机电协同控制研究',
      },
      {
        label: '立项级别',
        value: '2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级）',
      },
      {
        label: '研究周期',
        value: '2027.01 – 2027.12（2028 年春季结题）',
      },
      {
        label: '指导教师',
        value: '代鹤（合肥工业大学机械工程学院）',
      },
      {
        label: '个人分工',
        value:
          '核心成员（排序第三）· 负责躯干的结构设计，校核肩部安装位置、关节活动范围及双臂共同工作区',
      },
    ],
    designChapters: [
      {
        title: '躯干结构与双臂共同工作区基准（本人核心分工）',
        text: '左右两套 7 自由度机械臂经肩部安装面共享同一躯干基准，机械载荷由工件、夹爪、腕部与臂杆逐级传至躯干与后置支架，再经立柱传递到底盘。本人承担躯干结构设计，重点确定肩距、肩部安装面基准与关节轴向，校核双臂在机体前方共同持件及胸前工件交接时的共同工作区、肘腕自干涉边界与拆装检修空间，为后续将结构边界写入规划参数提供依据。',
        images: [
          {
            src: './assets/img/dualarm/dualarm-torso.webp',
            cap: '双臂与肩部连接、躯干包覆及肩部接口、单臂侧向轮廓（V6 模型）',
            alt: '移动双臂机器人肩部安装与躯干包覆三维模型',
            width: 1234,
            height: 494,
          },
          {
            src: './assets/img/dualarm/dualarm-overview.webp',
            cap: 'V6 整机结构分区与载荷传递路径（工件与夹爪 → 腕部与机械臂 → 躯干与连接支架 → 立柱与底盘）',
            alt: 'V6 移动双臂机器人整机结构与载荷传递图',
            width: 1193,
            height: 948,
          },
        ],
      },
      {
        title: '齿轮齿条升降立柱与差速移动底盘',
        text: '后置升降立柱通过前向支架承接躯干与双臂，由电机驱动齿轮与竖直齿条啮合实现上身高度调节，并配合导向件、行程限位、停机保持与线束导向应对高位偏载弯矩。V6 底座采用侧向驱动轮加前后支承轮的差速移动方案（替代早期麦克纳姆轮构型），统筹上身高度、双臂前伸姿态与底盘支承稳定性；胸部上方预留仿生眼 D1/D3 头部视觉安装与标定空间。',
        images: [
          {
            src: './assets/img/dualarm/dualarm-lift.webp',
            cap: 'V6 上身与后置立柱的连接关系及齿轮齿条竖直升降方案',
            alt: 'V6 立柱连接关系与齿轮齿条升降机构模型',
            width: 1024,
            height: 542,
          },
        ],
      },
      {
        title: 'STM32H7 EtherCAT/SOEM 主站电控与分层协同架构',
        text: '电控以自研 STM32H743VIT6 主站 PCB（LAN8720A RMII 物理层 + HR911105A 网口）为起点，经四口 EtherCAT 分支器连接左臂 1–7 轴（X2）、右臂 8–14 轴（X3）及腰部预留口（X4），并配置 RS485 夹爪与 CAN 头部视觉接口。主站计划移植 SOEM，采用分布式时钟（DC）与循环同步位置（CSP）模式（目标周期 300 μs / 分层执行层 1 ms、抖动目标 ±8 μs），上层通过 200–500 Hz 速度级 QP 统一处理相对位姿、关节限位与臂间避碰约束，并以编码器关节反馈直接检验两臂起动时差（验收目标中位数 ≤ 5 ms）。',
        images: [
          {
            src: './assets/img/dualarm/dualarm-ethercat.webp',
            cap: '上位机、STM32H7 自制主站 PCB（拟移植 SOEM）与四口 EtherCAT 分支器接线拓扑',
            alt: 'STM32H7 EtherCAT 主站与左右臂 14 轴总线拓扑图',
            width: 1800,
            height: 600,
          },
          {
            src: './assets/img/dualarm/dualarm-pcb.webp',
            cap: 'STM32H743VIT6 主站板元件面顶层走线、焊盘与元件丝印设计图',
            alt: 'STM32H743VIT6 主站 PCB 元件面顶层走线设计图',
            width: 995,
            height: 647,
          },
          {
            src: './assets/img/dualarm/dualarm-control.webp',
            cap: '双臂机器人五层分层控制与时间尺度架构（EtherCAT 执行层 / 关节安全层 / 速度级 QP 协调层 / 感知规划层 / 任务学习层）',
            alt: '双臂机器人分层控制与时间尺度架构图',
            width: 1210,
            height: 787,
          },
        ],
      },
    ],
  },

  {
    id: 'spray',
    no: '05',
    name: '一种高层建筑喷涂机器人',
    sub: '高层建筑外墙喷涂作业与双绳变距吊装力学 / 运动学仿真',
    meta: '2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级） · 指导教师：王玉琳',
    badge: '已立项 · 保底省级',
    hero: {
      src: './assets/img/spray/spray-install.webp',
      cap: '项目双绳变距吊装机构安装状态结构示意（屋顶滑轨底座 1 / 安装轴 20 与双绕线筒 21 / 八字形导向板 28 / 双钢丝绳 27 / 力传感连接组件 30 / 喷涂机器人本体 3）',
      alt: '高层建筑喷涂机器人双绳变距吊装机构安装状态结构示意图',
      width: 947,
      height: 803,
    },
    heroWide: false,
    heroMore: [
      {
        src: './assets/img/spray/spray-assembly.webp',
        cap: '项目双绳变距吊装机构整体装配结构示意（底座 1 / 收放绳组件 2 / 居中调节丝杆 24 / 驱动块 25 / 双连杆 26 / 滑移座 22 / 滑轮 23 / 机器人本体 3）',
        alt: '高层建筑喷涂机器人双绳变距吊装机构整体结构示意图',
        width: 926,
        height: 795,
      },
      {
        src: './assets/img/spray/spray-hoist.webp',
        cap: '项目收放绳与同步变距机构结构示意（双绕线筒 21、居中调节丝杆 24、驱动块 25、对称连杆 26、滑移座 22、滑轮 23 与八字形导向板 28）',
        alt: '双绳同步变距收放绳机构局部结构示意图',
        width: 1303,
        height: 806,
      },
      {
        src: './assets/img/spray/spray-connector.webp',
        cap: '项目力传感器连接组件局部放大结构示意（固定环 301 / 连接部 302 / 调节螺杆 303 / 滑动连接杆 304 / 可旋转连接环 305 / 限位块 306 与力传感器安装位）',
        alt: '双绳均载测力连接组件局部放大结构示意图',
        width: 1037,
        height: 779,
      },
    ],
    role: '核心成员（排序第二）',
    roleLine: '负责高层建筑喷涂机器人及双绳变距吊装机构的力学与运动学仿真分析。',
    tabs: ['overview', 'design', 'role'],
    lead: '针对高层建筑外墙固定吊距双绳悬吊中，随机器人下降放绳长度增大导致绳路夹角持续减小、受力方向变化及本体晃动倾斜的问题，项目围绕屋顶轨行式双绳变距吊装机构与外墙喷涂机器人本体开展研究：通过居中调节丝杆经驱动块与双连杆同步驱动两滑移座随升降高度补偿吊点间距，并结合八字形防跳槽导绳通道与力传感器均载连接组件保障升降平稳。本人作为项目排序第二的核心成员，负责该机构与机器人的力学仿真分析与运动学仿真分析。',
    status:
      '项目状态：2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级，指导教师：王玉琳）；正围绕高层建筑外墙升降工况推进双绳变距吊装机构的力学与运动学仿真分析。',
    specs: [
      {
        value: '双绳变距',
        label: '居中调节丝杆 + 驱动块 + 双连杆同步驱动两滑移座，随升降高度补偿绳路偏角',
      },
      {
        value: '八字形导绳',
        label: '滑移座双导向板构成收窄导绳通道，逐级导正防跳槽脱槽并减小钢丝绳磨损',
      },
      {
        value: '力传感均载',
        label: '连接组件内置限位块与力传感器，配合调节螺杆微调绳长实现双绳拉力均载',
      },
      {
        value: '力学 / 运动学',
        label: '本人负责关键承载件受力特性校核与外墙升降运动学仿真分析（立项推进中）',
      },
    ],
    tools: ['Ansys', 'Abaqus', '力学仿真分析', '运动学仿真分析', '双绳变距吊装'],
    duties: ['力学仿真分析', '运动学仿真分析'],
    facts: [
      { label: '项目名称', value: '一种高层建筑喷涂机器人' },
      {
        label: '立项级别',
        value: '2027 级大学生创新训练项目（已立项 · 已申报国家级，保底省级）',
      },
      { label: '指导教师', value: '王玉琳（合肥工业大学）' },
      {
        label: '个人分工',
        value: '核心成员（排序第二）· 负责力学仿真分析与运动学仿真分析',
      },
    ],
    designChapters: [
      {
        title: '外墙悬吊作业布局与双绳变距原理',
        text: '底座（1）沿屋顶轨道水平滑移，带动悬吊于建筑外墙的喷涂机器人本体（3，配喷涂机械手与底部吸附足）沿立面移动。传统固定吊距双绳悬吊在下降放绳时，绳段变长使钢丝绳与竖直方向夹角不断变小，引发吊拉方向漂移与本体摆动；项目方案在机器人下降时增大两滑轮（23）间距、上升时减小间距，在底座允许行程内主动补偿绳路角度变化，抑制升降过程中的晃动与倾斜。',
        images: [
          {
            src: './assets/img/spray/spray-install.webp',
            cap: '项目双绳变距吊装机构安装状态结构示意（屋顶滑轨底座 1 / 安装轴 20 / 绕线筒 21 / 钢丝绳 27 / 连接组件 30 / 机器人本体 3）',
            alt: '项目双绳变距吊装机构安装状态结构示意',
            width: 947,
            height: 803,
          },
          {
            src: './assets/img/spray/spray-assembly.webp',
            cap: '项目双绳变距吊装机构整体结构示意（展示收放绳组件 2、滑移座 22、连杆 26 与连接组件 30 局部放大区域 A）',
            alt: '项目双绳变距吊装机构整体结构示意',
            width: 926,
            height: 795,
          },
        ],
      },
      {
        title: '同步变距收放绳与八字形防跳槽导绳机构',
        text: '两根钢丝绳（27）绕设于同一水平安装轴（20）上的两个绕线筒（21），确保同步收放避免单侧偏斜；调节丝杆（24）居中布置在两绕线筒正中，转动时经螺纹驱动块（25）与对称铰接的双连杆（26）同步驱动两滑移座（22）沿平行于安装轴的直线轨相向或背向移动，保持两侧绳路对称。每个滑移座在滑轮朝向绕线筒一侧设八字形导向板（28），形成由宽渐窄的导绳通道，在变距过程中逐级导正钢丝绳切入绳槽，防止跳槽脱槽与轮缘刮擦磨损。',
        images: [
          {
            src: './assets/img/spray/spray-hoist.webp',
            cap: '项目双绳变距吊装机构收放绳组件结构示意（底座 1 / 安装轴 20 / 绕线筒 21 / 滑移座 22 / 滑轮 23 / 调节丝杆 24 / 驱动块 25 / 连杆 26 / 八字形导向板 28）',
            alt: '项目双绳变距吊装机构收放绳组件结构示意',
            width: 1303,
            height: 806,
          },
        ],
      },
      {
        title: '双绳均载测力连接组件与力学 / 运动学仿真分析要点',
        text: '机器人本体两侧连接组件（30）由固定环（301）、长条形连接部（302）、调节螺杆（303）、可轴向滑动的连接杆（304）、可旋转连接环（305）及限位块（306）构成，并在限位块与连接部之间内置力传感器：钢丝绳拉力依次经连接杆、限位块传递至力传感器以实时监测双绳张力，再通过旋动调节螺杆微调有效绳长实现双绳均载。围绕上述机构，本人当前立项阶段的仿真工作聚焦于：① 运动学仿真——建立丝杆转角—连杆滑移座位移—不同下降高度下双绳夹角变化规律模型，评估角度补偿边界与绳槽对中轨迹；② 力学仿真——分析不同吊点间距与偏载工况下底座、调节丝杆、双连杆、滑移座及连接组件的受力分布与均载响应（仿真计算按立项进度推进中，待完整工况闭环后补充量化结果）。',
        images: [
          {
            src: './assets/img/spray/spray-connector.webp',
            cap: '项目双绳变距吊装机构力传感器连接组件局部放大示意（固定环 301 / 连接部 302 / 调节螺杆 303 / 连接杆 304 / 连接环 305 / 限位块 306）',
            alt: '项目力传感器连接组件局部放大结构示意',
            width: 1037,
            height: 779,
          },
        ],
      },
    ],
  },
];

export const PROJECTS_BY_ID: Record<ProjectId, Project> = {
  rehab: PROJECTS[0],
  wind: PROJECTS[1],
  innov: PROJECTS[2],
  dualarm: PROJECTS[3],
  spray: PROJECTS[4],
};

/* ============================================================================
 * AWARDS (竞赛获奖明细表)
 * ========================================================================== */

export const AWARDS: readonly AwardItem[] = [
  {
    id: 'a-meicc',
    level: '国家级',
    short: '智态步导 · 一等奖',
    name: '2026 年中国大学生机械工程创新创意大赛 · 机械产品数字化设计赛',
    result: '国家一等奖',
    date: '2026 年 8 月',
    organizer: '中国机械工程学会',
    sub: '机械产品数字化设计赛 · 本科组 · 作品《智态步导——面向下肢步态引导的康复机器人》 · 中国机械工程学会 · 2026 年 8 月',
    certKey: 'meicc',
    projectId: 'rehab',
  },
  {
    id: 'a-wind',
    level: '国家级',
    short: '御风护翼 · 一等奖',
    name: '2026 年中国大学生机械工程创新创意大赛 · 过程装备实践与创新赛',
    result: '国家一等奖',
    date: '2026 年 8 月 20 日',
    organizer: '中国机械工程学会',
    sub: '过程装备实践与创新赛 · 本科生组 · 作品《御风护翼—风电叶片强抗扰运维机器人》 · 中国机械工程学会 · 2026 年 8 月 20 日',
    certKey: 'wind',
    projectId: 'wind',
  },
  {
    id: 'a-neccs',
    level: '国家级',
    short: 'NECCS · C 类三等奖',
    name: '2025 年全国大学生英语竞赛（NECCS）',
    result: 'C 类三等奖',
    date: '2025 年',
    sub: '2025 年全国大学生英语竞赛（NECCS）C 类三等奖',
    certKey: 'neccs',
  },
  {
    id: 'a-ee',
    level: '省级',
    short: '节能减排 · 二等奖',
    name: '第三届安徽省大学生节能减排社会实践与科技竞赛',
    result: '二等奖',
    date: '2026 年 7 月',
    organizer: '安徽省教育厅',
    sub: '第三届安徽省大学生节能减排社会实践与科技竞赛 二等奖（2026 年 7 月，安徽省教育厅）',
    facts: [
      {
        label: '作品',
        value: '《珠联璧合——铸铁余热高效回收与多联产利用系统设计》',
      },
      { label: '参赛学生', value: '黎翠芳、唐铭池、刘诗祺' },
      { label: '指导老师', value: '李小军' },
      { label: '学校', value: '合肥工业大学（宣城校区）' },
    ],
    certKey: 'energy',
  },
  {
    id: 'a-craw',
    level: '校级',
    short: '工程制图竞赛',
    name: '合肥工业大学第十九届工程制图竞赛',
    result: '二等奖',
  },
];

/* ============================================================================
 * GRADES & ENGLISH
 * ========================================================================== */

export const GRADES: GradesData = {
  rank: {
    value: '9/360',
    detail: '当前综合成绩在 2023 级中排名 9/360（前 2.5%）',
  },
  coreCourses: [
    { name: '高等数学', score: 97 },
    { name: '理论力学', score: 93 },
    { name: '电工与电子技术', score: 92 },
    { name: '线性代数', score: 91 },
    { name: '工程图学', score: 88 },
  ],
  otherCoursesNote:
    '其他课程：机械原理、互换性与测量技术、技术文件交流与写作、材料力学、C/C++语言程序设计',
  scholarship: {
    title: '2024–2025 学年三等奖学金',
    kicker: '合肥工业大学 · 校级',
    detail: '荣获 2024–2025 学年三等奖学金（2025 年 12 月）',
    date: '2025 年 12 月',
    certKey: 'scholarship',
  },
  cet6: {
    score: 583,
    kicker: 'CET-6 · 2025 年 6 月',
    title: '全国大学英语六级考试成绩报告单',
    breakdown: [
      { value: '193', label: '听力' },
      { value: '235', label: '阅读' },
      { value: '155', label: '写作和翻译' },
      { value: '2025 年 6 月', label: '考试时间' },
    ],
    privacyNote: '证件号、准考证号、报告单编号、校验码与二维码已在图中隐去。',
    certKey: 'cet6',
  },
};

/* ============================================================================
 * INTERNSHIP (威拉里)
 * ========================================================================== */

export const INTERNSHIP: InternshipData = {
  company: '江苏威拉里新材料股份有限公司',
  short: '实习 · 威拉里',
  period: '2026.1.26 – 2026.2.12',
  role: '装备测试调试专员',
  bullets: [
    '协助工程师完成生产装备的测试、调试、运行检查及数据记录工作。',
    '参与设备压力、温度、气体流量及送粉等参数校准，协助闭环处理 3 项运行异常。',
    '优化送粉速率、雾化器与喷嘴角度尺寸，使设备单次调试周期缩短约 5%。',
  ],
  metrics: [
    {
      value: '2 台',
      numericTarget: 2,
      suffix: ' 台',
      label: '参与设备',
    },
    {
      value: '10 轮',
      numericTarget: 10,
      suffix: ' 轮',
      label: '工艺调试',
    },
    {
      value: '~70 组',
      numericTarget: 70,
      prefix: '~',
      suffix: ' 组',
      label: '关键运行参数整理',
    },
    {
      value: '3 项',
      numericTarget: 3,
      suffix: ' 项',
      label: '协助闭环处理异常',
    },
    {
      value: '≈5%',
      numericTarget: 5,
      prefix: '≈',
      suffix: '%',
      label: '单次调试周期缩短',
    },
  ],
  certKey: 'intern',
};

/* ============================================================================
 * SKILLS
 * ========================================================================== */

export const SKILLS: readonly SkillGroup[] = [
  {
    category: '三维建模与装配设计',
    items: ['SolidWorks', 'Inventor', 'CATIA'],
  },
  {
    category: '仿真与拓扑优化',
    items: ['Abaqus', 'Ansys'],
  },
  {
    category: '机械设计基础',
    items: ['机械结构设计', '工程图识读', '装配分析'],
  },
  {
    category: '设备测试调试',
    items: ['运行检查', '参数校准', '数据记录'],
  },
  {
    category: '办公与语言',
    items: ['Word', 'Excel', 'PPT', 'CET-6 583'],
  },
];

/* ============================================================================
 * EDUCATION
 * ========================================================================== */

export const EDUCATION: EducationData = {
  school: '合肥工业大学',
  meta: '211 · 双一流 | 机械工程 / 本科 | 2028 届',
  period: '2024.09 – 2028.06',
  courses: [
    '机械原理',
    '工程图学',
    '互换性与测量技术',
    '技术文件交流与写作',
    '材料力学',
    '理论力学',
    '电工与电子技术',
    'C/C++语言程序设计',
    '线性代数',
    '高等数学',
  ],
};

/* ============================================================================
 * 360° VIEWER / EXPLODED MODEL
 * ========================================================================== */

export const VIEWER_3D: Viewer3DData = {
  eyebrow: '// 360° VIEWER',
  title: '齿轮传动关节模块',
  note: '示意模型：自制的参数化机械装配，仅用于演示交互，不是项目实物。拖动旋转，滚轮缩放。',
  disclaimer: '示意模型：自制的参数化机械装配，仅用于演示交互，不是项目实物。',
  modelPath: './models/gear-module.glb',
  parts: [
    { key: 'base', name: '底板', index: 1 },
    { key: 'housing', name: '壳体', index: 2 },
    { key: 'bearing', name: '轴承', index: 3 },
    { key: 'shaft', name: '输出轴', index: 4 },
    { key: 'gear', name: '大齿轮', index: 5 },
    { key: 'pinion', name: '小齿轮及轴', index: 6 },
    { key: 'cover', name: '透明盖板', index: 7 },
    { key: 'bolts', name: '紧固件', index: 8 },
  ],
  actions: {
    explode: '拆解',
    assemble: '重组',
    hideCover: '隐藏盖板',
    showCover: '显示盖板',
  },
};

/* ============================================================================
 * TPMS IMPLICIT-SURFACE LAB DATA (Verbatim from TPMS_Revised.pdf)
 * ========================================================================== */

export type TpmsFeatureId = 'V' | 'H' | 'C' | 'R' | 'X';
export type TpmsPresetMode = 'factorial' | 'pure-diamond' | 'planar-hybrid';

export interface TpmsFeatureDef {
  id: TpmsFeatureId;
  nameZh: string;
  nameEn: string;
  singleConfig: string;
  locationZh: string;
  /** Exact Table A.1 region equations q_ij(x, y, z) in design coordinates [-2.5, 2.5]^3 */
  regionEquations: readonly string[];
}

export interface TpmsPreset {
  id: 'B0' | 'B1' | 'B2' | 'F09' | 'F21' | 'F20' | 'F29' | 'F31';
  label: string;
  mode: TpmsPresetMode;
  features: readonly TpmsFeatureId[];
  /** Finite element relative density (%) if explicitly printed in PDF; null if only plotted in Fig. 3a */
  RD: number | null;
  /** Prescribed-stroke compressive work W_50 (model energy units; Table 3 / Fig. 6c) */
  W50: number | null;
  /** Force CV over 10%–40% nominal strain (%) if explicitly printed; null if only plotted in Fig. 7 */
  CV: number | null;
  /** Initial stiffness 0–2% strain (model force/length; Fig. 6a) */
  k0: number | null;
  /** Window mean force 10%–40% strain (model force; Fig. 6b) */
  meanForce: number | null;
  /** Initial-volume-weighted mean Diamond field weight (%) if explicitly printed */
  meanDiamondWeight: number | null;
  /** C3D4 tetrahedral element count (Table A.3) */
  elements: number | null;
  deltaVsBase: string;
  note: string;
}

export interface TpmsReversalSummary {
  background: string;
  commonStrainPct: number;
  withoutC: { from: 'F09'; to: 'F21'; wFrom: number; wTo: number; deltaW: number; deltaPct: string };
  withC: { from: 'F20'; to: 'F29'; wFrom: number; wTo: number; deltaW: number; deltaPct: string };
  additiveRefF29: number;
  interactionIW: number;
  departureEtaIPct: number;
  post20StrainSharePct: number;
  iwAt20Pct: number;
  iwAt40Pct: number;
  negativeBackgroundsCount: number;
  primaryBackgroundsCount: number;
  geometricOverlapGcrPp: number;
  rdRangeText: string;
}

export interface TpmsLabData {
  title: string;
  subtitle: string;
  domainHalfWidth: number;
  periodsPerAxis: number;
  gateSteepness: number;
  blendFormulaText: string;
  gyroidFormulaText: string;
  diamondFormulaText: string;
  gateFormulaText: string;
  planarHybridFormulaText: string;
  features: readonly TpmsFeatureDef[];
  regionFormulas: Record<TpmsFeatureId, readonly string[]>;
  presets: readonly TpmsPreset[];
  reversalSummary: TpmsReversalSummary;
}

export const TPMS_LAB_DATA: TpmsLabData = {
  title: 'Gyroid–Diamond 复合 TPMS 隐式场实时实验室',
  subtitle:
    '严格依据论文 Eq. (1)–(2) 与 Table A.1 解析混合场实时切片（设计域 [−2.5, 2.5]³，5×5×5 周期单元）',
  domainHalfWidth: 2.5,
  periodsPerAxis: 5,
  gateSteepness: 10,
  blendFormulaText: 'Φ = (1 − w)φ_G + wφ_D，实体 |Φ| ≤ t₀（目标相对密度 50%）',
  gyroidFormulaText: 'φ_G = sin(2πx)cos(2πy) + sin(2πy)cos(2πz) + sin(2πz)cos(2πx)',
  diamondFormulaText:
    'φ_D = sin(2πx)sin(2πy)sin(2πz) + sin(2πx)cos(2πy)cos(2πz) + cos(2πx)sin(2πy)cos(2πz) + cos(2πx)cos(2πy)sin(2πz)',
  gateFormulaText: 'g(q_ij) = [1 + exp(−10 q_ij)]⁻¹，w_i = 1 − ∏_j g(q_ij)，w = 1 − ∏_{i∈S}(1 − w_i)',
  planarHybridFormulaText: 'w = [1 + exp(10 z)]⁻¹',
  features: [
    {
      id: 'V',
      nameZh: '中心柱',
      nameEn: 'Central column',
      singleConfig: 'F01',
      locationZh: '中央竖柱（半径 0.45）',
      regionEquations: ['x² + y² − 0.2025'],
    },
    {
      id: 'H',
      nameZh: '十字连筋',
      nameEn: 'Central cross ties',
      singleConfig: 'F02',
      locationZh: '中心正交双横筋（半径 0.35）',
      regionEquations: ['y² + z² − 0.1225', 'x² + z² − 0.1225'],
    },
    {
      id: 'C',
      nameZh: '四角柱',
      nameEn: 'Four corner columns',
      singleConfig: 'F03',
      locationZh: '四角竖柱（|x|=|y|=1.7，半径 0.38）',
      regionEquations: ['(|x| − 1.7)² + (|y| − 1.7)² − 0.1444'],
    },
    {
      id: 'R',
      nameZh: '外围连筋',
      nameEn: 'Two perimeter layers',
      singleConfig: 'F04',
      locationZh: 'z = ±0.75 双层外围环筋（半径 0.30）',
      regionEquations: [
        '(|y| − 1.7)² + (|z| − 0.75)² − 0.09',
        '(|x| − 1.7)² + (|z| − 0.75)² − 0.09',
      ],
    },
    {
      id: 'X',
      nameZh: '双斜撑',
      nameEn: 'Two diagonal planes',
      singleConfig: 'F05',
      locationZh: '双平面斜向支撑（半径 0.30）',
      regionEquations: [
        'y² + 0.5(x + z)² − 0.09',
        'y² + 0.5(x − z)² − 0.09',
        'x² + 0.5(y + z)² − 0.09',
        'x² + 0.5(y − z)² − 0.09',
      ],
    },
  ],
  regionFormulas: {
    V: ['x² + y² − 0.2025'],
    H: ['y² + z² − 0.1225', 'x² + z² − 0.1225'],
    C: ['(|x| − 1.7)² + (|y| − 1.7)² − 0.1444'],
    R: [
      '(|y| − 1.7)² + (|z| − 0.75)² − 0.09',
      '(|x| − 1.7)² + (|z| − 0.75)² − 0.09',
    ],
    X: [
      'y² + 0.5(x + z)² − 0.09',
      'y² + 0.5(x − z)² − 0.09',
      'x² + 0.5(y + z)² − 0.09',
      'x² + 0.5(y − z)² − 0.09',
    ],
  },
  presets: [
    {
      id: 'B0',
      label: 'B0 纯 Gyroid',
      mode: 'factorial',
      features: [],
      RD: null,
      W50: 872.9,
      CV: null,
      k0: 693.5,
      meanForce: 359.8,
      meanDiamondWeight: 0,
      elements: null,
      deltaVsBase: '基准对照（全关纯 Gyroid）',
      note: '纯 Gyroid 全关因子基准，初始刚度 693.5、10%–40% 均载 359.8、50% 行程压缩功 872.9 模型能量单位。',
    },
    {
      id: 'B1',
      label: 'B1 纯 Diamond',
      mode: 'pure-diamond',
      features: [],
      RD: null,
      W50: 971.3,
      CV: null,
      k0: 774.9,
      meanForce: 400.1,
      meanDiamondWeight: 100,
      elements: null,
      deltaVsBase: '33 构型最高初始刚度与窗口均载',
      note: '纯 Diamond 基准，初始刚度 774.9、10%–40% 窗口均载 400.1 均为 33 构型主分析最高，50% 行程功 971.3。',
    },
    {
      id: 'B2',
      label: 'B2 平面混合',
      mode: 'planar-hybrid',
      features: [],
      RD: null,
      W50: 947.7,
      CV: null,
      k0: 742.5,
      meanForce: 389.3,
      meanDiamondWeight: null,
      elements: null,
      deltaVsBase: '三项基准指标均介于 B0 与 B1 之间',
      note: '沿 z 轴平滑过渡的平面混合构型 w = [1 + exp(10z)]⁻¹，初始刚度 742.5、均载 389.3、压缩功 947.7。',
    },
    {
      id: 'F09',
      label: 'F09 (V+X)',
      mode: 'factorial',
      features: ['V', 'X'],
      RD: null,
      W50: 905.47,
      CV: null,
      k0: null,
      meanForce: null,
      meanDiamondWeight: null,
      elements: 998617,
      deltaVsBase: 'V+X 背景基线（C 关、R 关）',
      note: 'V+X 四构型交互对比基线；49.98% 共同应变处压缩功 905.47 模型能量单位（998,617 C3D4 单元）。',
    },
    {
      id: 'F21',
      label: 'F21 (V+X+R · +8.9%)',
      mode: 'factorial',
      features: ['V', 'R', 'X'],
      RD: null,
      W50: 985.7,
      CV: null,
      k0: null,
      meanForce: null,
      meanDiamondWeight: 26.09,
      elements: 1106673,
      deltaVsBase: '+80.23（+8.9% vs F09）',
      note: '33 构型未归一化最高压缩功（985.70，高于 B0 12.93%、高于 B1 1.48%，载荷 CV 亦最高）；V+X 无 C 时加 R 增功 +8.9%。',
    },
    {
      id: 'F20',
      label: 'F20 (V+X+C)',
      mode: 'factorial',
      features: ['V', 'C', 'X'],
      RD: null,
      W50: 908.59,
      CV: null,
      k0: null,
      meanForce: null,
      meanDiamondWeight: null,
      elements: 1086206,
      deltaVsBase: 'V+X 含角柱 C 背景（R 关）',
      note: '在 V+X 基础上激活四角柱 C；49.98% 共同应变处压缩功 908.59 模型能量单位（1,086,206 C3D4 单元）。',
    },
    {
      id: 'F29',
      label: 'F29 (V+X+C+R · −5.3%反转)',
      mode: 'factorial',
      features: ['V', 'C', 'R', 'X'],
      RD: null,
      W50: 860.28,
      CV: null,
      k0: null,
      meanForce: null,
      meanDiamondWeight: null,
      elements: 1423795,
      deltaVsBase: '−48.31（−5.3% vs F20）· η_I = −13.0%',
      note: '已有角柱 C 时再加外围连筋 R 反向降功 −5.3%，低于加性参考（988.81）128.54（−13.0%）；85.7% 偏差于 20% 应变后累积。',
    },
    {
      id: 'F31',
      label: 'F31 全特征',
      mode: 'factorial',
      features: ['V', 'H', 'C', 'R', 'X'],
      RD: null,
      W50: null,
      CV: null,
      k0: null,
      meanForce: null,
      meanDiamondWeight: null,
      elements: null,
      deltaVsBase: '+56.80 vs F27（V+H+X 背景）',
      note: '全部 5 类局部 Diamond 富集特征同时激活（V+H+C+R+X）；在 V+H+X 背景下加入 R 增功 +56.80。',
    },
  ],
  reversalSummary: {
    background: 'V+X',
    commonStrainPct: 49.98,
    withoutC: {
      from: 'F09',
      to: 'F21',
      wFrom: 905.47,
      wTo: 985.7,
      deltaW: 80.23,
      deltaPct: '+8.9%',
    },
    withC: {
      from: 'F20',
      to: 'F29',
      wFrom: 908.59,
      wTo: 860.28,
      deltaW: -48.31,
      deltaPct: '−5.3%',
    },
    additiveRefF29: 988.81,
    interactionIW: -128.54,
    departureEtaIPct: -13.0,
    post20StrainSharePct: 85.7,
    iwAt20Pct: -18.42,
    iwAt40Pct: -76.0,
    negativeBackgroundsCount: 6,
    primaryBackgroundsCount: 7,
    geometricOverlapGcrPp: 2.117,
    rdRangeText: '50.27%–52.06%（34 构型目标 50%）',
  },
};
