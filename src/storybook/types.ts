/**
 * 英语绘本奇幻世界（Storybook Wonderland）类型定义。
 * 本模块挂接在现有 SaveData 之上，复用 stars 作为统一货币，不另建账户。
 */

export const STORY_LEVEL_IDS = ['AA', 'A', 'B', 'C', 'D', 'E', 'F', 'G'] as const
export type StoryLevelId = (typeof STORY_LEVEL_IDS)[number]

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'

/** 词卡：点词后展示 */
export interface StoryWord {
  en: string
  zh: string
  /** 音标，可用时展示 */
  ipa?: string
  /** 例句（英文） */
  example: string
  /** 例句中文 */
  exampleZh: string
}

/** 场景可交互对象（热区） */
export interface SceneHotspot {
  id: string
  /** 英文词汇 */
  en: string
  /** 中文释义 */
  zh: string
  /** 归一化坐标 0-100（相对场景宽高），用于定位热区 */
  x: number
  y: number
  /** 简单图形标识，交给 StoryScene 用本地 SVG 绘制 */
  glyph: string
  /** 音标，可选 */
  ipa?: string
}

/** 绘本场景：本地 SVG 绘制，不依赖在线图库 */
export interface StoryScene {
  /** 主题，决定背景配色与装饰 */
  theme: string
  /** 天空渐变色（起止） */
  sky: [string, string]
  /** 地面色 */
  ground: string
  /** 场景标题（英文） */
  caption: string
  /** 至少 4 个可交互对象 */
  hotspots: SceneHotspot[]
}

/** 测评题：每题恰好一个正确答案 */
export interface StoryQuestion {
  id: string
  /** 题型 */
  type: 'picture' | 'word-meaning' | 'sentence-meaning' | 'story'
  /** 题干（中文提问，儿童可读） */
  prompt: string
  /** 选项文本 */
  options: string[]
  /** 正确选项下标 */
  answer: number
  /** 答后解释（中文） */
  explanation: string
}

/** 难度度量，由内容自动计算，写入每本书数据 */
export interface StoryMetrics {
  wordCount: number
  sentenceCount: number
  /** 平均句长（词/句） */
  avgSentenceLength: number
  /** 高频词占比 0-1 */
  highFrequencyRatio: number
  /** 生词数量（非高频且非目标词之外的词种数） */
  newWordCount: number
  /** 句型复杂度 0-1（连接词/从句标记密度） */
  sentenceComplexity: number
  /** 重复句型比例 0-1 */
  repetitionRatio: number
}

/** 一页绘本：包含若干句子与对应场景 */
export interface StoryPage {
  index: number
  /** 该页句子（英文），逐句可点读 */
  sentences: string[]
  scene: StoryScene
}

/** 一本绘本的完整数据 */
export interface StoryBook {
  id: string
  title: string
  level: StoryLevelId
  /** 完整故事文本（英文） */
  storyText: string
  /** 分页内容 */
  pages: StoryPage[]
  /** 逐句列表（英文），与 pages 顺序一致 */
  sentences: string[]
  /** 目标词汇 */
  targetWords: StoryWord[]
  /** 学习目标（中文） */
  learningGoals: string[]
  metrics: StoryMetrics
  /** 恰好 3 道测评题 */
  questions: StoryQuestion[]
}

/** 级别区域配置 */
export interface StoryLevelConfig {
  id: StoryLevelId
  /** 中文区名 */
  name: string
  /** 英文区名 */
  enName: string
  emoji: string
  /** 主题色 */
  color: string
  /** 描述 */
  description: string
  /** 该区域至少 5 个可探索地点 */
  locations: { id: string; name: string; en: string; emoji: string }[]
  /** 该区域动物图鉴池 */
  animals: { id: string; name: string; en: string; emoji: string; rarity: Rarity }[]
}

/** 探索奖励结果 */
export interface ExplorationReward {
  kind: 'coins' | 'animal' | 'treasure' | 'decor' | 'shard'
  amount?: number
  animalId?: string
  name: string
  emoji: string
  rarity: Rarity
}

/** 单本绘本进度 */
export interface StoryBookProgress {
  /** 是否完成过测评通关（至少 1 星） */
  completed: boolean
  /** 累计阅读次数 */
  readCount: number
  /** 历史最高星级 0-3 */
  bestStars: number
  /** 最近一次星级 0-3 */
  lastStars: number
  /** 已就星级领取过的金币档位（防止重复/刷分）：记录已发放到的最高星级 */
  starRewardedTier: number
  /** 首次通关探索机会是否已发放 */
  firstClearRewarded: boolean
  /** 是否已完成过一次真实录音并发过奖励 */
  recordingRewarded: boolean
  /** 测评次数 */
  quizAttempts: number
}

/** 录音元数据（音频 Blob 存 IndexedDB，这里只存元信息） */
export interface StoryRecordingMeta {
  id: string
  bookId: string
  /** 对应句子序号；-1 表示整篇/自由录音 */
  sentenceIndex: number
  createdAt: string
  /** 时长（秒） */
  durationSec: number
  /** IndexedDB 中的 key */
  blobKey: string
  mimeType: string
}

/** 家长自定义 MP3 元数据 */
export interface StoryCustomAudio {
  /** key：book:<bookId> 或 sentence:<bookId>:<index> */
  key: string
  name: string
  blobKey: string
  updatedAt: string
}

/** 绘本模块完整存档（作为 SaveData.storybook 子结构） */
export interface StorybookSave {
  version: number
  /** 每本进度，key=bookId */
  progress: Record<string, StoryBookProgress>
  /** 未使用的探索机会数 */
  explorationTokens: number
  /** 已探索地点 id（含级别前缀），每个仅一次 */
  exploredLocations: string[]
  /** 已领取奖励的幂等 key */
  rewardClaims: string[]
  /** 动物图鉴：id -> 发现次数 */
  animals: Record<string, number>
  /** 已解锁成就 id */
  achievements: string[]
  /** 区域勋章（区域 id） */
  areaBadges: string[]
  /** 区域终极探索完成标记 */
  areaUltimates: string[]
  /** 录音元数据 */
  recordings: StoryRecordingMeta[]
  /** 自定义音频 */
  customAudio: StoryCustomAudio[]
  /** 连续未获得稀有及以上奖励的次数（保底机制） */
  pityCounter: number
  /** 最近打开的绘本 */
  lastBookId: string | null
}

export interface AchievementDef {
  id: string
  name: string
  description: string
  emoji: string
  /** 是否满足 */
  check: (save: StorybookSave, allBooks: StoryBook[]) => boolean
}
