import type { SaveData } from '../types'
import { today } from '../utils/date'
import { createStorybookSave, migrateStorybookSave } from '../storybook/logic/save'
import { createInitialFarm, migrateFarm } from '../farm/logic'
import { createInitialZoo, migrateZoo } from '../zoo/logic'
import { FRUIT_TREES, TREE_SLOTS, type FruitTreeId } from '../types'

export const SAVE_VERSION = 6
export const PLACEMENT_SLOTS = 9
const STORAGE_KEY = 'english-game-paradise.save'

/** 测试环境（node）没有 localStorage，用内存存储兜底 */
const memoryStore = new Map<string, string>()

function readRaw(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key)
  } catch {
    /* 隐私模式等场景下降级到内存 */
  }
  return memoryStore.get(key) ?? null
}

function writeRaw(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value)
      return
    }
  } catch {
    /* 降级到内存 */
  }
  memoryStore.set(key, value)
}

export function createInitialSave(date = today()): SaveData {
  return {
    version: SAVE_VERSION,
    stars: 0,
    lastLevel: 'core',
    records: {},
    dailyRewards: { date, clear: false, newWord: false, dueReview: false },
    inventory: [],
    placements: Array.from({ length: PLACEMENT_SLOTS }, () => null),
    giftEligible: false,
    giftClaimed: false,
    eggUnlocked: 0,
    milestoneUnlocked: [],
    activeOrchard: 0,
    starUnlockedOrchards: [],
    treeInventory: [],
    treePlacements: Array.from({ length: TREE_SLOTS }, () => null),
    zoo: createInitialZoo(),
    settledRounds: [],
    lastRoundWordIds: [],
    firstRoundDone: false,
    demoSeen: false,
    eggClaimedRounds: [],
    storybook: createStorybookSave(),
    farm: createInitialFarm(),
  }
}

/** 版本升级时保留兼容存档，只补缺失字段，不重置已有进度 */
export function migrateSave(raw: Partial<SaveData>, date = today()): SaveData {
  const base = createInitialSave(date)
  const merged: SaveData = {
    ...base,
    ...raw,
    records: Object.fromEntries(
      Object.entries({ ...base.records, ...(raw.records ?? {}) }).map(([id, rec]) => [
        id,
        {
          ...rec,
          typeStats: rec.typeStats ?? {},
          independentSuccessCount:
            rec.independentSuccessCount ??
            (rec.familiar ? 2 : (rec.independentSuccessDates?.length ?? 0)),
        },
      ]),
    ),
    dailyRewards: { ...base.dailyRewards, ...(raw.dailyRewards ?? {}) },
    inventory: Array.isArray(raw.inventory) ? raw.inventory : base.inventory,
    placements: Array.isArray(raw.placements) && raw.placements.length > 0
      ? Array.from({ length: PLACEMENT_SLOTS }, (_, i) => raw.placements![i] ?? null)
      : base.placements,
    settledRounds: Array.isArray(raw.settledRounds) ? raw.settledRounds : base.settledRounds,
    lastRoundWordIds: Array.isArray(raw.lastRoundWordIds) ? raw.lastRoundWordIds : base.lastRoundWordIds,
    eggClaimedRounds: Array.isArray(raw.eggClaimedRounds) ? raw.eggClaimedRounds : base.eggClaimedRounds,
    milestoneUnlocked: Array.isArray(raw.milestoneUnlocked) ? raw.milestoneUnlocked : base.milestoneUnlocked,
    activeOrchard: typeof raw.activeOrchard === 'number' ? raw.activeOrchard : 0,
    // v6 新增：用星星解锁的果园主题，过滤掉无效 id；旧存档补空
    starUnlockedOrchards: Array.isArray(raw.starUnlockedOrchards)
      ? raw.starUnlockedOrchards.filter((id): id is number => typeof id === 'number')
      : [],
    // v4 新增绘本子存档：旧存档缺失时补默认值，已有进度原样保留
    storybook: migrateStorybookSave(raw.storybook),
    // v5 新增农场子存档：旧存档缺失时补默认值，已有进度原样保留
    farm: migrateFarm(raw.farm),
    // v7 新增：果树库存与果园树坑，过滤无效 id 并补齐空坑
    treeInventory: Array.isArray(raw.treeInventory)
      ? raw.treeInventory.filter((id): id is FruitTreeId => FRUIT_TREES.some((t) => t.id === id))
      : [],
    treePlacements: Array.from({ length: TREE_SLOTS }, (_, i) => {
      const id = raw.treePlacements?.[i]
      return id && FRUIT_TREES.some((t) => t.id === id) ? id : null
    }),
    // v7 新增动物园子存档：旧存档缺失时补默认值，已有进度原样保留
    zoo: migrateZoo(raw.zoo),
    version: SAVE_VERSION,
  }
  return merged
}

export function loadSave(date = today()): SaveData {
  const raw = readRaw(STORAGE_KEY)
  if (!raw) return createInitialSave(date)
  try {
    return migrateSave(JSON.parse(raw) as Partial<SaveData>, date)
  } catch {
    return createInitialSave(date)
  }
}

export function writeSave(data: SaveData): void {
  writeRaw(STORAGE_KEY, JSON.stringify(data))
}

/** 仅供测试使用 */
export function clearSaveForTest(): void {
  memoryStore.delete(STORAGE_KEY)
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
