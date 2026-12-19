import type { ComponentType } from 'react'
import type { StorybookSave } from './storybook/types'

// ===== 词库与分类 =====
export const CATEGORIES = [
  '日常动作与交流',
  '想法、意愿与感受',
  '性质、状态与比较',
  '时间、频率与顺序',
  '空间、方向与位置',
  '数量、范围与逻辑关系',
  '生活、学校与故事常见名词',
] as const
export type Category = (typeof CATEGORIES)[number]

/** basic=基础巩固，core=日常核心，extended=阅读拓展 */
export type Level = 'basic' | 'core' | 'extended'

/** en-to-zh：看英文选中文；audio-to-word：听发音选英文 */
export type PracticeType = 'en-to-zh' | 'audio-to-word'

/** 一条词条。字段含义见方案第 5 节。 */
export interface WordEntry {
  id: string
  en: string
  category: Category
  level: Level
  /** 当前义项的中文说明，区别于简短答案 */
  meaning: string
  /** 棋盘木牌上的简短中文答案，全局唯一 */
  zh: string
  example: string
  exampleZh: string
  /** 语义提示，不直接暴露答案 */
  hint: string
  /** 仅在多义消歧时显示的简短搭配 */
  collocation?: string
  /** 内置单词发音音频，随词库一起发布 */
  audio?: string
  /** 内置例句发音音频，随词库一起发布 */
  exampleAudio?: string
  image?: string
  /** 语义冲突组：同组词不得出现在同一局 */
  conflictGroup?: string
}

// ===== 学习记录 =====
export interface WordRecord {
  wordId: string
  /** 首次接触日期 YYYY-MM-DD */
  firstSeen: string
  practiceCount: number
  /** 首次提交是否正确；null 表示尚未提交 */
  firstSubmitCorrect: boolean | null
  usedHint: boolean
  /** 满足三条件的独立成功日期列表，用于跨日复习间隔 */
  independentSuccessDates: string[]
  /** 累计独立答对次数（同一天也累加），达到 2 次即熟悉 */
  independentSuccessCount: number
  /** 0=未独立成功；1=1天；2=3天；3=7天；>=4 维持7天 */
  reviewStage: number
  nextReviewDate: string | null
  /** 近期困难队列 */
  recentHard: boolean
  familiar: boolean
  /** 图鉴浏览次数，与练习分开记录 */
  browseCount: number
  /** 按练习类型分别记录表现：次数与首次正确次数 */
  typeStats?: Partial<Record<PracticeType, { count: number; firstCorrect: number }>>
}

/** 一局内某个词的提交过程记录，用于判定独立成功 */
export interface WordAttempt {
  wordId: string
  /** 本局第一次提交是否正确 */
  firstSubmitCorrect: boolean
  /** 本局是否用过语义提示或缩小候选提示 */
  usedHint: boolean
  /** 提交时剩余的有效候选数 */
  candidateCountAtSubmit: number
  /** 本次练习类型，缺省为 en-to-zh */
  practiceType?: PracticeType
}

// ===== 每日奖励 =====
export interface DailyRewards {
  date: string
  /** 当日首次清盘 +1 */
  clear: boolean
  /** 当日首次完成含新词的一局 +2 */
  newWord: boolean
  /** 当日首次完成含到期复习词的一局 +2 */
  dueReview: boolean
}

/** 开局快照：新词与到期词资格在开局时确定 */
export interface RoundSnapshot {
  roundId: string
  wordIds: string[]
  level: Level
  containsNewWord: boolean
  containsDueReview: boolean
  createdAt: string
  settled: boolean
  /** 开局词条是否为默认固定四词 */
  isDefault: boolean
  /** 本局练习类型，缺省为看英文选中文 */
  practiceType?: PracticeType
  /** 产生本局的游戏单元 ID */
  gameId?: string
}

// ===== 装饰与收藏 =====
export type DecorId =
  | 'windmill'
  | 'flag'
  | 'woodsign'
  | 'flowerpot'
  | 'fence'
  | 'picnic'
  | 'swing'
  | 'fruittree'
  | 'flowerbed'
  | 'table'
  | 'chair'
  | 'bench'
  | 'lamp'
  | 'pond'
  | 'mailbox'
  | 'bunny'
  | 'bird'
  | 'cat'
  | 'puppy'
  | 'squirrel'
  | 'butterfly'
  | 'squaretable'
  | 'stool'
  | 'parasol'
  | 'rocker'
  | 'birdhouse'
  | 'chick'
  | 'duckling'
  | 'frog'
  | 'bee'
  | 'sunflower'
  | 'mushroom'
  | 'cactus'
  | 'beehive'
  | 'wagon'
  | 'well'
  | 'scarecrow'
  | 'balloon'

export interface ShopItem {
  id: DecorId
  name: string
  price: number
  /** 纯 CSS/SVG 绘制的图形标识 */
  glyph: string
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'flowerpot', name: '花盆', price: 4, glyph: 'pot' },
  { id: 'flowerbed', name: '花丛', price: 6, glyph: 'flowerbed' },
  { id: 'chair', name: '小椅子', price: 8, glyph: 'chair' },
  { id: 'fence', name: '围栏', price: 6, glyph: 'fence' },
  { id: 'mailbox', name: '小邮箱', price: 10, glyph: 'mailbox' },
  { id: 'table', name: '小圆桌', price: 12, glyph: 'table' },
  { id: 'bench', name: '长椅', price: 14, glyph: 'bench' },
  { id: 'lamp', name: '路灯', price: 18, glyph: 'lamp' },
  { id: 'fruittree', name: '小果树', price: 20, glyph: 'fruittree' },
  { id: 'picnic', name: '野餐垫', price: 16, glyph: 'picnic' },
  { id: 'pond', name: '小池塘', price: 22, glyph: 'pond' },
  { id: 'swing', name: '秋千', price: 24, glyph: 'swing' },
  { id: 'stool', name: '小板凳', price: 6, glyph: 'stool' },
  { id: 'squaretable', name: '小方桌', price: 12, glyph: 'squaretable' },
  { id: 'butterfly', name: '小蝴蝶', price: 8, glyph: 'butterfly' },
  { id: 'bird', name: '小鸟', price: 10, glyph: 'bird' },
  { id: 'bunny', name: '小白兔', price: 14, glyph: 'bunny' },
  { id: 'squirrel', name: '小松鼠', price: 16, glyph: 'squirrel' },
  { id: 'parasol', name: '遮阳伞', price: 18, glyph: 'parasol' },
  { id: 'birdhouse', name: '小鸟屋', price: 18, glyph: 'birdhouse' },
  { id: 'cat', name: '小猫咪', price: 22, glyph: 'cat' },
  { id: 'rocker', name: '摇摇椅', price: 24, glyph: 'rocker' },
  { id: 'puppy', name: '小狗狗', price: 28, glyph: 'puppy' },
  { id: 'chick', name: '小鸡', price: 9, glyph: 'chick' },
  { id: 'duckling', name: '小鸭', price: 11, glyph: 'duckling' },
  { id: 'frog', name: '小青蛙', price: 13, glyph: 'frog' },
  { id: 'bee', name: '小蜜蜂', price: 15, glyph: 'bee' },
  { id: 'sunflower', name: '向日葵', price: 17, glyph: 'sunflower' },
  { id: 'mushroom', name: '小蘑菇', price: 12, glyph: 'mushroom' },
  { id: 'cactus', name: '仙人掌', price: 14, glyph: 'cactus' },
  { id: 'beehive', name: '小蜂巢', price: 20, glyph: 'beehive' },
  { id: 'wagon', name: '小木车', price: 22, glyph: 'wagon' },
  { id: 'well', name: '小水井', price: 26, glyph: 'well' },
  { id: 'scarecrow', name: '稻草人', price: 30, glyph: 'scarecrow' },
  { id: 'balloon', name: '气球', price: 16, glyph: 'balloon' },
]

export const GIFT_ITEMS: ShopItem[] = [
  { id: 'windmill', name: '风车', price: 0, glyph: 'windmill' },
  { id: 'flag', name: '小旗子', price: 0, glyph: 'flag' },
  { id: 'woodsign', name: '木牌', price: 0, glyph: 'woodsign' },
]

export const MILESTONES = [10, 25, 50, 100, 200, 300] as const

export const EGG_COLLECTIBLES = [
  '小兔与胡萝卜',
  '清晨的果园',
  '会唱歌的小鸟',
  '雨后的彩虹',
] as const

// ===== 农场与牧场 =====
export type AnimalId = 'chicken' | 'duck' | 'goose' | 'sheep' | 'pig'
export type CropId = 'carrot' | 'corn' | 'strawberry' | 'apple'
export type EggKind = 'common' | 'golden'

export interface AnimalDef {
  id: AnimalId
  name: string
  price: number
  /** 幼年普通蛋概率 */
  commonRate: number
  /** 幼年金蛋概率；空窝概率 = 1 - commonRate - goldenRate */
  goldenRate: number
  /** 喂多少次长大 */
  growNeed: number
  /** 出栏换星数；仅猪使用，其它动物为 0 */
  sellValue: number
  /** 产物类型：蛋、羊毛或出栏 */
  product: 'egg' | 'wool' | 'meat'
}

export interface CropDef {
  id: CropId
  name: string
  seedPrice: number
  waterNeed: number
  rewardStars: number
  rewardFeed: number
}

export interface OwnedAnimal {
  uid: string
  type: AnimalId
  feedCount: number
  grown: boolean
  /** 待收的普通蛋与金蛋 */
  pendingCommon: number
  pendingGolden: number
  /** 待剪的羊毛（羊专用） */
  pendingWool: number
}

export interface FarmPlot {
  crop: CropId | null
  waterCount: number
  ready: boolean
  /** 是否已翻土：空地要先翻土才能播种（v6 新增，旧地块自动补齐） */
  tilled: boolean
}

export interface FarmSave {
  /** 饲料：喂动物消耗 */
  feed: number
  /** 浇水机会：农田浇水消耗 */
  water: number
  /** 蛋库存 */
  commonEggs: number
  goldenEggs: number
  /** 羊毛库存 */
  wool: number
  animals: OwnedAnimal[]
  plots: FarmPlot[]
  /** 已开垦地块数 */
  landUnlocked: number
  /** 果篮：收获的作物先存这里，可集中卖出换星（v6 新增） */
  basket: Partial<Record<CropId, number>>
  totalEggs: number
  totalHarvest: number
}

export const ANIMAL_DEFS: AnimalDef[] = [
  { id: 'chicken', name: '小鸡', price: 12, commonRate: 0.65, goldenRate: 0.08, growNeed: 6, sellValue: 0, product: 'egg' },
  { id: 'duck', name: '小鸭', price: 20, commonRate: 0.72, goldenRate: 0.15, growNeed: 8, sellValue: 0, product: 'egg' },
  { id: 'goose', name: '小鹅', price: 32, commonRate: 0.78, goldenRate: 0.22, growNeed: 10, sellValue: 0, product: 'egg' },
  { id: 'sheep', name: '小羊', price: 40, commonRate: 0.85, goldenRate: 0.12, growNeed: 10, sellValue: 0, product: 'wool' },
  { id: 'pig', name: '小猪', price: 36, commonRate: 0, goldenRate: 0, growNeed: 12, sellValue: 60, product: 'meat' },
]

export const CROP_DEFS: CropDef[] = [
  { id: 'carrot', name: '胡萝卜', seedPrice: 3, waterNeed: 2, rewardStars: 4, rewardFeed: 2 },
  { id: 'corn', name: '玉米', seedPrice: 6, waterNeed: 3, rewardStars: 9, rewardFeed: 3 },
  { id: 'strawberry', name: '草莓', seedPrice: 10, waterNeed: 4, rewardStars: 16, rewardFeed: 4 },
  { id: 'apple', name: '苹果树', seedPrice: 16, waterNeed: 5, rewardStars: 26, rewardFeed: 6 },
]

/** 第 n 块地的开垦价格（第 1 块免费，索引从 0 开始） */
export const LAND_PRICES = [0, 16, 24, 32, 40, 48] as const
export const MAX_LAND = LAND_PRICES.length

// ===== 平台存档 =====
export interface SaveData {
  version: number
  stars: number
  lastLevel: Level
  records: Record<string, WordRecord>
  dailyRewards: DailyRewards
  /** 拥有但未摆放的装饰；同一件装饰只有一份 */
  inventory: DecorId[]
  /** 4 个摆放位，null 表示空位 */
  placements: (DecorId | null)[]
  giftEligible: boolean
  giftClaimed: boolean
  eggUnlocked: number
  milestoneUnlocked: number[]
  /** 当前选中的果园主题 id */
  activeOrchard: number
  /** 用星星提前解锁的果园主题 id（v6 新增，旧存档自动补齐） */
  starUnlockedOrchards: number[]
  /** 已结算的 roundId，用于幂等 */
  settledRounds: string[]
  lastRoundWordIds: string[]
  firstRoundDone: boolean
  /** 是否已看过划线示范 */
  demoSeen: boolean
  /** 每局已领取的彩蛋标记，key 为 roundId */
  eggClaimedRounds: string[]
  /** 英语绘本奇幻世界子存档（v4 新增，旧存档自动补齐） */
  storybook?: StorybookSave
  /** 农场与牧场子存档（v5 新增，旧存档自动补齐） */
  farm?: FarmSave
}

// ===== 游戏注册表 =====
export interface GameDefinition {
  id: string
  title: string
  cover: string
  description: string
  Component: ComponentType<GameProps>
}

export interface GameProps {
  onExit: () => void
  onSettled: (result: RoundResult) => void
  round: RoundSnapshot
  words: WordEntry[]
  demoSeen: boolean
  onDemoSeen: () => void
}

/** 结算结果，交给平台统一落库 */
export interface RoundResult {
  roundId: string
  wordIds: string[]
  level: Level
  attempts: WordAttempt[]
  containsNewWord: boolean
  containsDueReview: boolean
  isDefault: boolean
  practiceType?: PracticeType
  gameId?: string
}

/** 结算页展示用 */
export interface Settlement {
  starsEarned: number
  reasons: string[]
  replayWordIds: string[]
  giftEligible: boolean
  newlyUnlockedMilestones: number[]
  /** 本局产出的农场资源 */
  feedEarned: number
  waterEarned: number
}
