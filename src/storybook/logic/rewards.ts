import type { SaveData } from '../../types'
import type {
  AchievementDef,
  ExplorationReward,
  Rarity,
  StoryBook,
  StorybookSave,
} from '../types'
import { STORY_LEVELS } from '../data/levels'
import { createStorybookSave } from './save'

/** 稀有度权重（百分比），集中配置 */
export const RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 55,
  rare: 27,
  epic: 13,
  legendary: 5,
}

/** 连续 N 次未出稀有及以上则保底稀有 */
export const PITY_THRESHOLD = 8

export const RARITY_LABEL: Record<Rarity, string> = {
  common: '普通',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说',
}

/** 复测/重复动物的金币折算 */
export const DUPLICATE_ANIMAL_COINS = 2

function pickRarity(rng: number, pity: number): Rarity {
  if (pity >= PITY_THRESHOLD) return 'rare'
  const r = rng * 100
  if (r < RARITY_WEIGHTS.common) return 'common'
  if (r < RARITY_WEIGHTS.common + RARITY_WEIGHTS.rare) return 'rare'
  if (r < RARITY_WEIGHTS.common + RARITY_WEIGHTS.rare + RARITY_WEIGHTS.epic) return 'epic'
  return 'legendary'
}

function isRareOrAbove(r: Rarity): boolean {
  return r === 'rare' || r === 'epic' || r === 'legendary'
}

/**
 * 执行一次探索。玩家自选地点（每个地点仅一次），消耗 1 次探索机会。
 * 奖励按权重+保底随机；重复动物折算金币。全部在纯函数内完成，保证幂等。
 */
export function exploreLocation(
  save: SaveData,
  levelId: string,
  locationId: string,
  rng: () => number = Math.random,
): { save: SaveData; reward: ExplorationReward | null } {
  const story: StorybookSave = { ...(save.storybook ?? createStorybookSave()) }
  const locationKey = `${levelId}:${locationId}`
  if (story.explorationTokens <= 0) return { save, reward: null }
  if (story.exploredLocations.includes(locationKey)) return { save, reward: null }

  const level = STORY_LEVELS.find((l) => l.id === levelId)
  if (!level) return { save, reward: null }
  const location = level.locations.find((l) => l.id === locationId)
  if (!location) return { save, reward: null }

  const rarity = pickRarity(rng(), story.pityCounter | 0)
  const pityCounter = isRareOrAbove(rarity) ? 0 : (story.pityCounter | 0) + 1

  const animalPool = level.animals.filter((a) => a.rarity === rarity)
  const fallbackPool = level.animals
  const chosen = (animalPool.length ? animalPool : fallbackPool)[Math.floor(rng() * (animalPool.length || fallbackPool.length))]

  // 掉落动物或金币/宝物；此处保证每次探索必得奖励
  const dropAnimal = rng() < 0.6 || !animalPool.length
  const alreadyOwned = (story.animals[chosen.id] ?? 0) > 0
  let reward: ExplorationReward

  if (dropAnimal && !alreadyOwned) {
    reward = {
      kind: 'animal',
      animalId: chosen.id,
      name: chosen.name,
      emoji: chosen.emoji,
      rarity,
    }
    story.animals = { ...story.animals, [chosen.id]: 1 }
  } else if (dropAnimal && alreadyOwned) {
    reward = {
      kind: 'coins',
      amount: DUPLICATE_ANIMAL_COINS,
      name: `${chosen.name}重复`,
      emoji: '🪙',
      rarity,
    }
    story.animals = { ...story.animals, [chosen.id]: story.animals[chosen.id] + 1 }
  } else {
    const amount = rarity === 'legendary' ? 12 : rarity === 'epic' ? 8 : rarity === 'rare' ? 5 : 2
    reward = { kind: 'coins', amount, name: '金币', emoji: '🪙', rarity }
  }

  story.explorationTokens = story.explorationTokens - 1
  story.exploredLocations = [...story.exploredLocations, locationKey]
  story.pityCounter = pityCounter

  // 区域终极探索：该区域 5 个地点全部探索后开启
  const allDone = level.locations.every((l) =>
    [...story.exploredLocations, locationKey].includes(`${levelId}:${l.id}`),
  )
  if (allDone && !story.areaUltimates.includes(levelId)) {
    story.areaUltimates = [...story.areaUltimates, levelId]
    reward = {
      kind: 'treasure',
      name: `${level.name}·终极宝藏`,
      emoji: '🏆',
      rarity: 'legendary',
      amount: 15,
    }
  }

  const coins = reward.amount ?? 0
  return {
    save: {
      ...save,
      stars: save.stars + coins,
      storybook: { ...story, lastBookId: story.lastBookId },
    },
    reward,
  }
}

/** 该级别尚未探索的地点 */
export function availableLocations(save: SaveData, levelId: string) {
  const story = save.storybook ?? createStorybookSave()
  const level = STORY_LEVELS.find((l) => l.id === levelId)
  if (!level) return []
  return level.locations.filter((l) => !story.exploredLocations.includes(`${levelId}:${l.id}`))
}

/** 幂等领取一次性奖励（首次通关券、区域勋章等） */
export function claimStoryReward(
  save: SaveData,
  claimKey: string,
  apply: (story: StorybookSave) => StorybookSave,
): SaveData {
  const story = save.storybook ?? createStorybookSave()
  if (story.rewardClaims.includes(claimKey)) return save
  const next = apply(story)
  return {
    ...save,
    storybook: { ...next, rewardClaims: [...next.rewardClaims, claimKey] },
  }
}

/**
 * 区域成就：完成 5 本得勋章；5 本均 ≥2 星得区域专属动物；5 本全 3 星得闪耀装饰。
 * 动物直接加入图鉴，金币/装饰折算为金币发放（复用现有账户，幂等由 rewardClaims 保证）。
 */
export function refreshAreaBadges(save: SaveData, books: StoryBook[]): SaveData {
  const story = save.storybook ?? createStorybookSave()
  let next: StorybookSave = { ...story, progress: { ...story.progress } }
  let coins = 0

  for (const level of STORY_LEVELS) {
    const levelBooks = books.filter((b) => b.level === level.id)
    if (levelBooks.length < 5) continue
    const stars = levelBooks.map((b) => next.progress[b.id]?.bestStars ?? 0)
    const claimKey = `area:${level.id}`

    if (stars.every((s) => s >= 1) && !next.rewardClaims.includes(`${claimKey}:badge`)) {
      next.areaBadges = [...new Set([...next.areaBadges, level.id])]
      next.rewardClaims = [...next.rewardClaims, `${claimKey}:badge`]
    }
    if (stars.every((s) => s >= 2) && !next.rewardClaims.includes(`${claimKey}:animal`)) {
      const mascot = level.animals[0]
      next.animals = { ...next.animals, [mascot.id]: (next.animals[mascot.id] ?? 0) + 1 }
      next.rewardClaims = [...next.rewardClaims, `${claimKey}:animal`]
    }
    if (stars.every((s) => s === 3) && !next.rewardClaims.includes(`${claimKey}:shine`)) {
      coins += 20
      next.rewardClaims = [...next.rewardClaims, `${claimKey}:shine`]
    }
  }

  if (next.rewardClaims.length === story.rewardClaims.length && coins === 0) return save
  return { ...save, stars: save.stars + coins, storybook: next }
}

// ===== 成就 =====
export const STORY_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'read_1', name: '翻开第一页', description: '完成 1 本绘本', emoji: '📖',
    check: (s) => Object.values(s.progress).filter((p) => p.completed).length >= 1,
  },
  {
    id: 'read_10', name: '小书虫', description: '完成 10 本绘本', emoji: '📚',
    check: (s) => Object.values(s.progress).filter((p) => p.completed).length >= 10,
  },
  {
    id: 'read_20', name: '阅读小达人', description: '完成 20 本绘本', emoji: '🎓',
    check: (s) => Object.values(s.progress).filter((p) => p.completed).length >= 20,
  },
  {
    id: 'read_30', name: '故事大王', description: '完成 30 本绘本', emoji: '👑',
    check: (s) => Object.values(s.progress).filter((p) => p.completed).length >= 30,
  },
  {
    id: 'read_40', name: '奇幻世界探险家', description: '完成全部 40 本', emoji: '🏆',
    check: (s) => Object.values(s.progress).filter((p) => p.completed).length >= 40,
  },
  {
    id: 'perfect_40', name: '完美收藏', description: '40 本全部 3 星', emoji: '💎',
    check: (s, books) => books.length > 0 && books.every((b) => (s.progress[b.id]?.bestStars ?? 0) === 3),
  },
  {
    id: 'animal_10', name: '动物收藏家', description: '图鉴收集 10 种动物', emoji: '🐾',
    check: (s) => Object.keys(s.animals).length >= 10,
  },
]

/** 重新计算并解锁成就（幂等：已解锁的不会重复） */
export function refreshAchievements(save: SaveData, books: StoryBook[]): SaveData {
  const story = save.storybook ?? createStorybookSave()
  const unlocked = [...story.achievements]
  for (const a of STORY_ACHIEVEMENTS) {
    if (!unlocked.includes(a.id) && a.check(story, books)) {
      unlocked.push(a.id)
    }
  }
  if (unlocked.length === story.achievements.length) return save
  return { ...save, storybook: { ...story, achievements: unlocked } }
}
