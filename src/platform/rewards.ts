import type {
  DecorId,
  FruitTreeId,
  RoundResult,
  SaveData,
  Settlement,
  WordAttempt,
} from '../types'
import { EGG_COLLECTIBLES, FRUIT_TREES, GIFT_ITEMS, MILESTONES, SHOP_ITEMS, TREE_SLOTS } from '../types'
import { applyAttempts, familiarCount } from '../learning/records'
import { roundRewards } from '../farm/logic'

function replayWords(attempts: WordAttempt[]): string[] {
  return attempts
    .filter((a) => !a.firstSubmitCorrect || a.usedHint)
    .slice(0, 2)
    .map((a) => a.wordId)
}

/**
 * 结算一局：学习记录、每日奖励、余额、里程碑、幂等标记在一次调用中完成。
 * 重复传入同一个 roundId 不会重复计星，也不会突破每日上限。
 */
export function settleRound(
  save: SaveData,
  result: RoundResult,
  date: string,
): { save: SaveData; settlement: Settlement } {
  const replayWordIds = replayWords(result.attempts)
  const untouched: Settlement = {
    starsEarned: 0,
    reasons: [],
    replayWordIds,
    giftEligible: save.giftEligible,
    newlyUnlockedMilestones: [],
    feedEarned: 0,
    waterEarned: 0,
  }
  if (save.settledRounds.includes(result.roundId)) {
    return { save, settlement: untouched }
  }

  const next: SaveData = { ...save, records: { ...save.records } }
  // 游戏组件未显式标注类型时，用本局类型补齐，保证分类型记录落库
  const attempts = result.attempts.map((a) => ({
    ...a,
    practiceType: a.practiceType ?? result.practiceType ?? 'en-to-zh',
  }))
  next.records = applyAttempts(save.records, attempts, date)

  // 每日奖励归属日按结算时的本地日期确定
  const daily =
    save.dailyRewards.date === date
      ? { ...save.dailyRewards }
      : { date, clear: false, newWord: false, dueReview: false }
  const reasons: string[] = []
  let starsEarned = 0

  // 表现星：每局都给，按第一次答对的比例分档，不设每日上限。
  // 全对 3 颗，答对六成以上 2 颗，其余完成即 1 颗。
  const total = attempts.length
  const correct = attempts.filter((a) => a.firstSubmitCorrect).length
  const rate = total > 0 ? correct / total : 0
  let perfStars = 1
  if (total > 0 && correct === total) perfStars = 3
  else if (rate >= 0.6) perfStars = 2
  starsEarned += perfStars
  if (total === 0) {
    reasons.push(`认真做完一局，+${perfStars} 星`)
  } else if (correct === total) {
    reasons.push(`这一局 ${total} 个全对，+${perfStars} 星`)
  } else {
    reasons.push(`答对 ${correct}/${total}，+${perfStars} 星`)
  }

  // 每日首次奖励，作为额外叠加
  if (!daily.clear) {
    daily.clear = true
    starsEarned += 1
    reasons.push('今天第一次装满果篮，+1 星')
  }
  if (!daily.newWord && result.containsNewWord) {
    daily.newWord = true
    starsEarned += 2
    reasons.push('今天第一次学到新词，+2 星')
  }
  if (!daily.dueReview && result.containsDueReview) {
    daily.dueReview = true
    starsEarned += 2
    reasons.push('今天第一次完成到期复习，+2 星')
  }

  next.dailyRewards = daily
  next.stars = save.stars + starsEarned

  // 农场资源：每局按表现产出饲料与浇水机会，驱动牧场与农田循环
  const farmGain = roundRewards(total > 0 ? correct / total : 0)
  const farmBase = save.farm ?? { feed: 0, water: 0, commonEggs: 0, goldenEggs: 0, wool: 0, animals: [], plots: [], landUnlocked: 1, basket: {}, totalEggs: 0, totalHarvest: 0 }
  next.farm = {
    ...farmBase,
    feed: farmBase.feed + farmGain.feed,
    water: farmBase.water + farmGain.water,
  }
  reasons.push(`收获饲料 +${farmGain.feed}，浇水 +${farmGain.water}，去农场用吧`)

  // 首次清盘获得赠礼资格，资格保留到领取成功
  if (!save.firstRoundDone) {
    next.firstRoundDone = true
    next.giftEligible = true
  }

  const familiar = familiarCount(next.records)
  const newlyUnlockedMilestones = MILESTONES.filter(
    (m) => familiar >= m && !save.milestoneUnlocked.includes(m),
  )
  next.milestoneUnlocked = [...save.milestoneUnlocked, ...newlyUnlockedMilestones]
  next.settledRounds = [...save.settledRounds, result.roundId]
  next.lastRoundWordIds = result.wordIds

  return {
    save: next,
    settlement: {
      starsEarned,
      reasons,
      replayWordIds,
      giftEligible: next.giftEligible,
      newlyUnlockedMilestones,
      feedEarned: farmGain.feed,
      waterEarned: farmGain.water,
    },
  }
}

/** 购买装饰：扣款与入库同时完成，余额不足不扣成负数 */
export function buyDecor(save: SaveData, itemId: DecorId): SaveData {
  const item = SHOP_ITEMS.find((i) => i.id === itemId)
  if (!item) return save
  const owned = [...save.inventory, ...save.placements.filter(Boolean)].includes(itemId)
  if (owned) return save
  if (save.stars < item.price) return save
  return {
    ...save,
    stars: save.stars - item.price,
    inventory: [...save.inventory, itemId],
  }
}

/**
 * 用星星提前解锁一个果园主题。
 * 已解锁（熟悉词达标或已买过）、星星不足、主题无效时原样返回。
 */
export function unlockOrchardByStars(save: SaveData, themeId: number, price: number): SaveData {
  if (!Number.isFinite(price) || price <= 0) return save
  if (save.starUnlockedOrchards.includes(themeId)) return save
  if (save.stars < price) return save
  return {
    ...save,
    stars: save.stars - price,
    starUnlockedOrchards: [...save.starUnlockedOrchards, themeId],
  }
}

/** 领取首次赠礼：资格永久保留到领取成功，重复领取幂等 */
export function claimGift(save: SaveData, itemId: DecorId): SaveData {
  if (!save.giftEligible || save.giftClaimed) return save
  if (!GIFT_ITEMS.some((i) => i.id === itemId)) return save
  const owned = [...save.inventory, ...save.placements.filter(Boolean)].includes(itemId)
  if (owned) return save
  return {
    ...save,
    giftEligible: false,
    giftClaimed: true,
    inventory: [...save.inventory, itemId],
  }
}

/** 彩蛋果子：每局最多一张，按顺序解锁；收齐后仍可切开看动画 */
export function claimEgg(save: SaveData, roundId: string): SaveData {
  if (save.eggClaimedRounds.includes(roundId)) return save
  if (save.eggUnlocked >= EGG_COLLECTIBLES.length) return save
  return {
    ...save,
    eggUnlocked: save.eggUnlocked + 1,
    eggClaimedRounds: [...save.eggClaimedRounds, roundId],
  }
}

/** 摆放与换下：同一件装饰只能出现在一个位置 */
export function placeDecor(save: SaveData, itemId: DecorId, slot: number): SaveData {
  if (slot < 0 || slot >= save.placements.length) return save
  const inventory = [...save.inventory]
  const placements = [...save.placements]

  // 该装饰当前所在的位置先取下
  const from = placements.indexOf(itemId)
  if (from >= 0 && from !== slot) placements[from] = null

  // 目标位置原有装饰回到库存
  const replaced = placements[slot]
  if (replaced && replaced !== itemId && !inventory.includes(replaced)) inventory.push(replaced)

  // 从库存取出
  const inInventory = inventory.indexOf(itemId)
  if (inInventory >= 0) inventory.splice(inInventory, 1)

  placements[slot] = itemId
  return { ...save, inventory, placements }
}

export function removeDecor(save: SaveData, slot: number): SaveData {
  if (slot < 0 || slot >= save.placements.length) return save
  const placements = [...save.placements]
  const item = placements[slot]
  if (!item) return save
  placements[slot] = null
  const inventory = save.inventory.includes(item) ? save.inventory : [...save.inventory, item]
  return { ...save, placements, inventory }
}

/** 买果树：扣星并入库，可重复购买同种果树 */
export function buyFruitTree(save: SaveData, treeId: FruitTreeId): SaveData {
  const def = FRUIT_TREES.find((t) => t.id === treeId)
  if (!def || save.stars < def.price) return save
  return {
    ...save,
    stars: save.stars - def.price,
    treeInventory: [...save.treeInventory, treeId],
  }
}

/** 把库存里的果树种到某个树坑：坑里原有的果树回到库存 */
export function plantTree(save: SaveData, treeId: FruitTreeId, slot: number): SaveData {
  if (slot < 0 || slot >= TREE_SLOTS) return save
  const inInventory = save.treeInventory.indexOf(treeId)
  if (inInventory < 0) return save
  const inventory = [...save.treeInventory]
  inventory.splice(inInventory, 1)
  const placements = [...save.treePlacements]
  const replaced = placements[slot]
  if (replaced) inventory.push(replaced)
  placements[slot] = treeId
  return { ...save, treeInventory: inventory, treePlacements: placements }
}

/** 把树坑里的果树收起回库存 */
export function removeTree(save: SaveData, slot: number): SaveData {
  if (slot < 0 || slot >= TREE_SLOTS) return save
  const placements = [...save.treePlacements]
  const tree = placements[slot]
  if (!tree) return save
  placements[slot] = null
  return {
    ...save,
    treePlacements: placements,
    treeInventory: [...save.treeInventory, tree],
  }
}

/** 下一个熟悉度里程碑进度 */
export function nextMilestone(save: SaveData): { current: number; target: number; name: string } | null {
  const familiar = familiarCount(save.records)
  const target = MILESTONES.find((m) => m > familiar)
  if (!target) return null
  return {
    current: familiar,
    target,
    name: `${target} 词果园图`,
  }
}
