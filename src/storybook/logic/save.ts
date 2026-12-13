import type { StoryBookProgress, StorybookSave } from '../types'

export const STORY_SAVE_VERSION = 1

export function createStorybookSave(): StorybookSave {
  return {
    version: STORY_SAVE_VERSION,
    progress: {},
    explorationTokens: 0,
    exploredLocations: [],
    rewardClaims: [],
    animals: {},
    achievements: [],
    areaBadges: [],
    areaUltimates: [],
    recordings: [],
    customAudio: [],
    pityCounter: 0,
    lastBookId: null,
  }
}

/** 默认单本进度 */
export function createBookProgress(): StoryBookProgress {
  return {
    completed: false,
    readCount: 0,
    bestStars: 0,
    lastStars: 0,
    starRewardedTier: 0,
    firstClearRewarded: false,
    recordingRewarded: false,
    quizAttempts: 0,
  }
}

/**
 * 迁移/补齐绘本存档：只补缺失字段，不重置已有进度。
 * 大音频 Blob 不在此结构中（存 IndexedDB），这里仅元数据。
 */
export function migrateStorybookSave(raw: Partial<StorybookSave> | null | undefined): StorybookSave {
  const base = createStorybookSave()
  if (!raw || typeof raw !== 'object') return base
  const progress: Record<string, StoryBookProgress> = {}
  for (const [id, p] of Object.entries(raw.progress ?? {})) {
    progress[id] = { ...createBookProgress(), ...(p ?? {}) }
  }
  return {
    version: STORY_SAVE_VERSION,
    progress,
    explorationTokens: nonNegativeInt(raw.explorationTokens, 0),
    exploredLocations: Array.isArray(raw.exploredLocations) ? [...raw.exploredLocations] : [],
    rewardClaims: Array.isArray(raw.rewardClaims) ? [...raw.rewardClaims] : [],
    animals: raw.animals && typeof raw.animals === 'object' ? { ...raw.animals } : {},
    achievements: Array.isArray(raw.achievements) ? [...raw.achievements] : [],
    areaBadges: Array.isArray(raw.areaBadges) ? [...raw.areaBadges] : [],
    areaUltimates: Array.isArray(raw.areaUltimates) ? [...raw.areaUltimates] : [],
    recordings: Array.isArray(raw.recordings) ? [...raw.recordings] : [],
    customAudio: Array.isArray(raw.customAudio) ? [...raw.customAudio] : [],
    pityCounter: nonNegativeInt(raw.pityCounter, 0),
    lastBookId: typeof raw.lastBookId === 'string' ? raw.lastBookId : null,
  }
}

function nonNegativeInt(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback
}

/** 读取某本进度（不修改存档） */
export function bookProgress(save: StorybookSave, bookId: string): StoryBookProgress {
  return save.progress[bookId] ?? createBookProgress()
}
