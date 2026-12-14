import type {
  AnimalDef,
  AnimalId,
  CropDef,
  CropId,
  EggKind,
  FarmPlot,
  FarmSave,
  OwnedAnimal,
} from '../types'
import { ANIMAL_DEFS, CROP_DEFS, LAND_PRICES, MAX_LAND } from '../types'

export function createInitialFarm(): FarmSave {
  return {
    feed: 0,
    water: 0,
    commonEggs: 0,
    goldenEggs: 0,
    wool: 0,
    animals: [],
    plots: Array.from({ length: MAX_LAND }, () => ({ crop: null, waterCount: 0, ready: false, tilled: false })),
    landUnlocked: 1,
    basket: {},
    totalEggs: 0,
    totalHarvest: 0,
  }
}

/** 旧存档升级到 v5 时补齐农场字段，已有进度原样保留 */
export function migrateFarm(raw: Partial<FarmSave> | undefined): FarmSave {
  const base = createInitialFarm()
  if (!raw || typeof raw !== 'object') return base
  const animals = Array.isArray(raw.animals)
    ? raw.animals.filter((a): a is OwnedAnimal => !!a && typeof a.uid === 'string' && !!ANIMAL_DEFS.some((d) => d.id === a.type))
    : []
  const plots = Array.isArray(raw.plots)
    ? Array.from({ length: MAX_LAND }, (_, i) => {
        const p = raw.plots?.[i]
        if (!p || typeof p !== 'object') return base.plots[i]
        const crop = CROP_DEFS.some((c) => c.id === p.crop) ? p.crop! : null
        return {
          crop,
          waterCount: Math.max(0, Number(p.waterCount) || 0),
          ready: !!p.ready,
          // 已种过或浇过水的地块视为已翻土，避免旧存档卡住无法再种
          tilled: typeof p.tilled === 'boolean' ? p.tilled : !!(crop || p.ready || (Number(p.waterCount) || 0) > 0),
        }
      })
    : base.plots
  // 果篮：旧存档缺失补空，已有则逐个校验作物与数量
  const basket: Partial<Record<CropId, number>> = {}
  if (raw.basket && typeof raw.basket === 'object') {
    for (const c of CROP_DEFS) {
      const n = Math.max(0, Math.floor(Number((raw.basket as Partial<Record<CropId, number>>)[c.id]) || 0))
      if (n > 0) basket[c.id] = n
    }
  }
  return {
    feed: Math.max(0, Number(raw.feed) || 0),
    water: Math.max(0, Number(raw.water) || 0),
    commonEggs: Math.max(0, Number(raw.commonEggs) || 0),
    goldenEggs: Math.max(0, Number(raw.goldenEggs) || 0),
    wool: Math.max(0, Number(raw.wool) || 0),
    animals: animals.map((a) => ({ ...a, pendingWool: Math.max(0, Number(a.pendingWool) || 0) })),
    plots,
    landUnlocked: Math.min(MAX_LAND, Math.max(1, Number(raw.landUnlocked) || 1)),
    basket,
    totalEggs: Math.max(0, Number(raw.totalEggs) || 0),
    totalHarvest: Math.max(0, Number(raw.totalHarvest) || 0),
  }
}

export function animalDef(id: AnimalId): AnimalDef {
  return ANIMAL_DEFS.find((d) => d.id === id)!
}

export function cropDef(id: CropId): CropDef {
  return CROP_DEFS.find((d) => d.id === id)!
}

/** 长大后普通蛋率提高，金蛋率也提高，空窝概率相应下降 */
function rates(animal: OwnedAnimal): { common: number; golden: number } {
  const def = animalDef(animal.type)
  const bonus = animal.grown ? 0.06 : 0
  return { common: def.commonRate + bonus, golden: def.goldenRate + bonus }
}

/**
 * 喂食掷蛋：传入 0 至 1 的随机数，返回蛋类型或 null（空窝）。
 * 概率按西部数值区间划分：[0, golden) 金蛋，[golden, golden+common) 普通蛋，其余空窝。
 */
export function rollEgg(animal: OwnedAnimal, random: number): EggKind | null {
  const { common, golden } = rates(animal)
  if (random < golden) return 'golden'
  if (random < golden + common) return 'common'
  return null
}

/** 购买动物，返回新存档；星星不足返回 null */
export function buyAnimal(farm: FarmSave, type: AnimalId, stars: number, uid: string): { farm: FarmSave; cost: number } | null {
  const def = animalDef(type)
  if (stars < def.price) return null
  return {
    farm: {
      ...farm,
      animals: [...farm.animals, { uid, type, feedCount: 0, grown: false, pendingCommon: 0, pendingGolden: 0, pendingWool: 0 }],
    },
    cost: def.price,
  }
}

/** 喂一只动物：扣 1 饲料，掷蛋并累加成长；不足饲料返回 null */
export function feedAnimal(farm: FarmSave, uid: string, random: number): { farm: FarmSave; egg: EggKind | null; grew: boolean; produced: number } | null {
  if (farm.feed < 1) return null
  const idx = farm.animals.findIndex((a) => a.uid === uid)
  if (idx < 0) return null
  const before = farm.animals[idx]
  const wasGrown = before.grown
  const feedCount = before.feedCount + 1
  const def = animalDef(before.type)
  const after: OwnedAnimal = {
    ...before,
    feedCount,
    grown: wasGrown || feedCount >= def.growNeed,
  }
  // 成长当次也按新概率结算，让孩子立刻看到变化
  let egg: EggKind | null = null
  if (def.product === 'egg') {
    egg = rollEgg(after, random)
    if (egg === 'common') after.pendingCommon += 1
    else if (egg === 'golden') after.pendingGolden += 1
  } else if (def.product === 'wool') {
    // 羊每次喂食都有羊毛，长大前普通羊毛，长大后按随机数决定金羊毛
    after.pendingWool += after.grown && random < def.goldenRate ? 2 : 1
  }
  // 猪只长肉，不出产物
  const animals = [...farm.animals]
  animals[idx] = after
  const produced = egg ? 1 : def.product === 'wool' ? after.pendingWool - before.pendingWool : 0
  return {
    farm: {
      ...farm,
      feed: farm.feed - 1,
      animals,
      totalEggs: farm.totalEggs + (egg ? 1 : 0),
    },
    egg,
    grew: !wasGrown && after.grown,
    produced,
  }
}

/** 收一只动物的蛋，转入库存；没有可收返回 null */
export function collectEggs(farm: FarmSave, uid: string): FarmSave | null {
  const idx = farm.animals.findIndex((a) => a.uid === uid)
  if (idx < 0) return null
  const animal = farm.animals[idx]
  if (animal.pendingCommon === 0 && animal.pendingGolden === 0 && animal.pendingWool === 0) return null
  const animals = [...farm.animals]
  animals[idx] = { ...animal, pendingCommon: 0, pendingGolden: 0, pendingWool: 0 }
  return {
    ...farm,
    animals,
    commonEggs: farm.commonEggs + animal.pendingCommon,
    goldenEggs: farm.goldenEggs + animal.pendingGolden,
    wool: farm.wool + animal.pendingWool,
  }
}

/** 开垦下一块地，返回花费；已达上限或资金不足由调用方校验星星后传入 */
export function unlockLand(farm: FarmSave): { farm: FarmSave; cost: number } | null {
  if (farm.landUnlocked >= MAX_LAND) return null
  return {
    farm: { ...farm, landUnlocked: farm.landUnlocked + 1 },
    cost: LAND_PRICES[farm.landUnlocked],
  }
}

/** 翻土：把开垦好的空地翻松，才能播种。返回 null 表示无需翻土 */
export function tillPlot(farm: FarmSave, index: number): FarmSave | null {
  if (index < 0 || index >= farm.landUnlocked) return null
  const plot = farm.plots[index]
  if (plot.crop || plot.tilled) return null
  const plots = [...farm.plots]
  plots[index] = { ...plot, tilled: true }
  return { ...farm, plots }
}

/** 播种：地块必须先翻好土、且没有作物，扣种子费由调用方处理星星 */
export function plantCrop(farm: FarmSave, index: number, crop: CropId): FarmSave | null {
  if (index < 0 || index >= farm.landUnlocked) return null
  const plot = farm.plots[index]
  if (plot.crop || !plot.tilled) return null
  const plots = [...farm.plots]
  plots[index] = { crop, waterCount: 0, ready: false, tilled: true }
  return { ...farm, plots }
}

/** 浇水：消耗 1 次机会，浇满所需次数即成熟 */
export function waterCrop(farm: FarmSave, index: number): { farm: FarmSave; ready: boolean } | null {
  if (index < 0 || index >= farm.landUnlocked) return null
  const plot = farm.plots[index]
  if (!plot.crop || plot.ready || farm.water < 1) return null
  const waterCount = plot.waterCount + 1
  const ready = waterCount >= cropDef(plot.crop).waterNeed
  const plots = [...farm.plots]
  plots[index] = { ...plot, waterCount, ready }
  return { farm: { ...farm, water: farm.water - 1, plots }, ready }
}

/**
 * 作物生长阶段：0 埋土种子、1 破土出芽、2 长叶、3 开花、4 结果。
 * 按浇水进度映射到 0..4，浇满即结果。
 */
export function cropStage(plot: FarmPlot, def: CropDef): number {
  if (!plot.crop || !plot.tilled) return 0
  if (plot.ready) return 4
  const ratio = plot.waterCount / def.waterNeed
  if (ratio <= 0) return 0
  if (ratio < 0.34) return 1
  if (ratio < 0.67) return 2
  return 3
}

/** 收获：成熟作物收进果篮，同时得一点饲料，地块恢复为已翻空的空地 */
export function harvestCrop(farm: FarmSave, index: number): { farm: FarmSave; crop: CropId; feed: number } | null {
  if (index < 0 || index >= farm.landUnlocked) return null
  const plot = farm.plots[index]
  if (!plot.crop || !plot.ready) return null
  const def = cropDef(plot.crop)
  const plots = [...farm.plots]
  plots[index] = { crop: null, waterCount: 0, ready: false, tilled: true }
  const basket = { ...farm.basket }
  basket[plot.crop] = (basket[plot.crop] ?? 0) + 1
  return {
    farm: {
      ...farm,
      plots,
      basket,
      feed: farm.feed + def.rewardFeed,
      totalHarvest: farm.totalHarvest + 1,
    },
    crop: plot.crop,
    feed: def.rewardFeed,
  }
}

/** 果篮里的作物集中卖出换星，返回本次星星与清空后的果篮 */
export function sellBasket(farm: FarmSave): { farm: FarmSave; stars: number; count: number } | null {
  const entries = CROP_DEFS.filter((c) => (farm.basket[c.id] ?? 0) > 0)
  if (entries.length === 0) return null
  let stars = 0
  let count = 0
  for (const c of entries) {
    const n = farm.basket[c.id] ?? 0
    stars += c.rewardStars * n
    count += n
  }
  return { farm: { ...farm, basket: {} }, stars, count }
}

/** 兑换蛋：普通蛋可换星或饲料，金蛋换大量星星 */
export function sellEggs(farm: FarmSave, kind: EggKind): { farm: FarmSave; stars: number; feed: number } | null {
  if (kind === 'common') {
    if (farm.commonEggs < 3) return null
    return {
      farm: { ...farm, commonEggs: farm.commonEggs - 3 },
      stars: 5,
      feed: 0,
    }
  }
  if (farm.goldenEggs < 1) return null
  return {
    farm: { ...farm, goldenEggs: farm.goldenEggs - 1 },
    stars: 15,
    feed: 0,
  }
}

/** 羊毛换星星：3 团羊毛换 8 星 */
export function sellWool(farm: FarmSave): { farm: FarmSave; stars: number } | null {
  if (farm.wool < 3) return null
  return {
    farm: { ...farm, wool: farm.wool - 3 },
    stars: 8,
  }
}

/** 小猪长大出栏：移除猪并换星星，需已长大 */
export function sellPig(farm: FarmSave, uid: string): { farm: FarmSave; stars: number } | null {
  const animal = farm.animals.find((a) => a.uid === uid)
  if (!animal || animal.type !== 'pig' || !animal.grown) return null
  return {
    farm: { ...farm, animals: farm.animals.filter((a) => a.uid !== uid) },
    stars: animalDef('pig').sellValue,
  }
}

/** 一局结算产出的饲料与浇水次数：按表现分档，全对给最多 */
export function roundRewards(firstCorrectRate: number): { feed: number; water: number } {
  if (firstCorrectRate >= 1) return { feed: 3, water: 2 }
  if (firstCorrectRate >= 0.6) return { feed: 2, water: 1 }
  return { feed: 1, water: 1 }
}
