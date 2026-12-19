import { describe, expect, it } from 'vitest'
import {
  animalDef,
  buyAnimal,
  collectEggs,
  createInitialFarm,
  cropDef,
  cropStage,
  feedAnimal,
  harvestCrop,
  migrateFarm,
  plantCrop,
  rollEgg,
  roundRewards,
  sellBasket,
  sellEggs,
  sellPig,
  sellWool,
  tillPlot,
  unlockLand,
  waterCrop,
} from '../src/farm/logic'
import { ANIMAL_DEFS, LAND_PRICES, MAX_LAND, type OwnedAnimal } from '../src/types'
import { createInitialSave, migrateSave, SAVE_VERSION } from '../src/platform/storage'
import { settleRound } from '../src/platform/rewards'

function animal(type: OwnedAnimal['type'], over: Partial<OwnedAnimal> = {}): OwnedAnimal {
  return { uid: 'a1', type, feedCount: 0, grown: false, pendingCommon: 0, pendingGolden: 0, pendingWool: 0, ...over }
}

describe('农场逻辑', () => {
  it('下蛋概率：金蛋、普通蛋、空窝三档边界', () => {
    const chick = animal('chicken')
    const { golden, common } = { golden: animalDef('chicken').goldenRate, common: animalDef('chicken').commonRate }
    expect(rollEgg(chick, golden - 0.001)).toBe('golden')
    expect(rollEgg(chick, golden + 0.001)).toBe('common')
    expect(rollEgg(chick, golden + common + 0.001)).toBeNull()
  })

  it('长大后金蛋概率提高', () => {
    const young = animal('duck')
    const grown = animal('duck', { grown: true })
    const line = animalDef('duck').goldenRate + 0.02
    expect(rollEgg(young, line)).toBe('common')
    expect(rollEgg(grown, line)).toBe('golden')
  })

  it('产蛋动物金蛋率递增，且概率总和不超 1', () => {
    const eggLayers = ANIMAL_DEFS.filter((d) => d.product === 'egg')
    let lastGolden = 0
    for (const def of eggLayers) {
      expect(def.goldenRate).toBeGreaterThan(lastGolden)
      lastGolden = def.goldenRate
      expect(def.commonRate + def.goldenRate).toBeLessThanOrEqual(1)
    }
  })

  it('喂食扣饲料、掷蛋、累计成长；长大当次按新概率', () => {
    let farm = createInitialFarm()
    farm = { ...farm, feed: 20 }
    farm = buyAnimal(farm, 'chicken', 100, 'a1')!.farm
    const need = animalDef('chicken').growNeed
    let last
    for (let i = 0; i < need; i++) {
      last = feedAnimal(farm, 'a1', 0.99)!
      farm = last.farm
    }
    expect(farm.feed).toBe(20 - need)
    expect(farm.animals[0].grown).toBe(true)
    expect(last!.grew).toBe(true)
    expect(farm.totalEggs).toBe(0) // 0.99 落在空窝
  })

  it('饲料不足时喂食返回 null，不改动存档', () => {
    const farm = createInitialFarm()
    expect(feedAnimal(farm, 'x', 0.1)).toBeNull()
  })

  it('收蛋转入库存并清空待收', () => {
    let farm = createInitialFarm()
    farm = { ...farm, animals: [animal('goose', { pendingCommon: 2, pendingGolden: 1 })] }
    const next = collectEggs(farm, 'a1')!
    expect(next.commonEggs).toBe(2)
    expect(next.goldenEggs).toBe(1)
    expect(next.animals[0].pendingCommon).toBe(0)
  })

  it('兑换：3 普通蛋换 5 星，1 金蛋换 15 星，不足返回 null', () => {
    let farm = createInitialFarm()
    expect(sellEggs(farm, 'common')).toBeNull()
    farm = { ...farm, commonEggs: 3, goldenEggs: 1 }
    expect(sellEggs(farm, 'common')!.stars).toBe(5)
    expect(sellEggs(farm, 'golden')!.stars).toBe(15)
  })

  it('翻土后才能播种，荒地直接播种返回 null', () => {
    const farm = createInitialFarm()
    expect(plantCrop(farm, 0, 'carrot')).toBeNull()
    const tilled = tillPlot(farm, 0)!
    expect(tilled.plots[0].tilled).toBe(true)
    expect(tillPlot(tilled, 0)).toBeNull() // 已翻土不重复
    expect(plantCrop(tilled, 0, 'carrot')).toBeTruthy()
  })

  it('生长阶段：种子、出芽、长叶、开花、结果依次推进', () => {
    let farm = { ...createInitialFarm(), water: 10 }
    farm = plantCrop(tillPlot(farm, 0)!, 0, 'apple')!
    const def = cropDef('apple')
    const stages: number[] = [cropStage(farm.plots[0], def)] // 0 埋土
    for (let i = 0; i < def.waterNeed; i++) {
      farm = waterCrop(farm, 0)!.farm
      stages.push(cropStage(farm.plots[0], def))
    }
    expect(stages[0]).toBe(0)
    expect(stages[stages.length - 1]).toBe(4)
    for (let i = 1; i < stages.length; i++) expect(stages[i]).toBeGreaterThanOrEqual(stages[i - 1])
  })

  it('播种浇水收获闭环：成熟果子进果篮，饲料照常给', () => {
    let farm = { ...createInitialFarm(), water: 10 }
    farm = plantCrop(tillPlot(farm, 0)!, 0, 'carrot')!
    const def = cropDef('carrot')
    for (let i = 0; i < def.waterNeed - 1; i++) {
      const r = waterCrop(farm, 0)!
      farm = r.farm
      expect(r.ready).toBe(false)
    }
    const final = waterCrop(farm, 0)!
    expect(final.ready).toBe(true)
    farm = final.farm
    const harvest = harvestCrop(farm, 0)!
    expect(harvest.crop).toBe('carrot')
    expect(harvest.feed).toBe(def.rewardFeed)
    expect(harvest.farm.plots[0].crop).toBeNull()
    expect(harvest.farm.plots[0].tilled).toBe(true) // 收完仍是翻好的空地
    expect(harvest.farm.basket.carrot).toBe(1)
  })

  it('果篮集中卖出换星，按各作物单价累加，卖后清空', () => {
    const farm = { ...createInitialFarm(), basket: { carrot: 2, corn: 1 } }
    const result = sellBasket(farm)!
    expect(result.count).toBe(3)
    expect(result.stars).toBe(cropDef('carrot').rewardStars * 2 + cropDef('corn').rewardStars)
    expect(Object.keys(result.farm.basket)).toHaveLength(0)
    expect(sellBasket(result.farm)).toBeNull()
  })

  it('浇水次数不足不能浇，未成熟不能收', () => {
    const farm = createInitialFarm()
    expect(waterCrop(farm, 0)).toBeNull()
    expect(harvestCrop(farm, 0)).toBeNull()
  })

  it('开垦地块按价格递增，最多 6 块', () => {
    let farm = createInitialFarm()
    for (let i = 1; i < MAX_LAND; i++) {
      const r = unlockLand(farm)!
      expect(r.cost).toBe(LAND_PRICES[i])
      farm = r.farm
    }
    expect(farm.landUnlocked).toBe(MAX_LAND)
    expect(unlockLand(farm)).toBeNull()
  })

  it('每局产出：全对 3 饲料 2 浇水，六成 2 饲料 1 浇水，其余 1 和 1', () => {
    expect(roundRewards(1)).toEqual({ feed: 3, water: 2 })
    expect(roundRewards(0.6)).toEqual({ feed: 2, water: 1 })
    expect(roundRewards(0.3)).toEqual({ feed: 1, water: 1 })
  })

  it('迁移旧存档补齐农场，保留已有进度', () => {
    const migrated = migrateFarm({ feed: 7, goldenEggs: 2 } as never)
    expect(migrated.feed).toBe(7)
    expect(migrated.goldenEggs).toBe(2)
    expect(migrated.plots).toHaveLength(MAX_LAND)
    expect(migrated.basket).toEqual({})
    expect(migrated.plots.every((p) => p.tilled === false)).toBe(true)
    expect(migrateFarm(undefined).feed).toBe(0)
  })

  it('迁移旧地块：已种作物的自动视为已翻土，避免卡住', () => {
    const migrated = migrateFarm({
      plots: [{ crop: 'carrot', waterCount: 1, ready: false }],
      basket: { carrot: 2, bogus: 9 },
    } as never)
    expect(migrated.plots[0].tilled).toBe(true)
    expect(migrated.basket.carrot).toBe(2)
    expect(migrated.basket).not.toHaveProperty('bogus')
  })

  it('结算一局同时产出星星与农场资源', () => {
    const save = createInitialSave('2026-12-13')
    const result = {
      roundId: 'r1',
      wordIds: ['w_get'],
      level: 'core' as const,
      attempts: [{ wordId: 'w_get', firstSubmitCorrect: true, usedHint: false, candidateCountAtSubmit: 4 }],
      containsNewWord: true,
      containsDueReview: false,
      isDefault: false,
    }
    const { save: next, settlement } = settleRound(save, result, '2026-12-13')
    expect(next.farm!.feed).toBe(3)
    expect(next.farm!.water).toBe(2)
    expect(settlement.feedEarned).toBe(3)
    expect(settlement.waterEarned).toBe(2)
  })

  it('羊喂食产羊毛，收起来进库存', () => {
    let farm = { ...createInitialFarm(), feed: 5 }
    farm = buyAnimal(farm, 'sheep', 100, 'sheep1')!.farm
    const fed = feedAnimal(farm, 'sheep1', 0.5)!
    expect(fed.egg).toBeNull()
    expect(fed.produced).toBeGreaterThan(0)
    farm = fed.farm
    expect(farm.animals[0].pendingWool).toBeGreaterThan(0)
    farm = collectEggs(farm, 'sheep1')!
    expect(farm.wool).toBeGreaterThan(0)
    expect(farm.animals[0].pendingWool).toBe(0)
  })

  it('羊毛攒够 3 团换 8 星，不足返回 null', () => {
    const farm = createInitialFarm()
    expect(sellWool(farm)).toBeNull()
    expect(sellWool({ ...farm, wool: 3 })!.stars).toBe(8)
  })

  it('小猪长大才能出栏，出栏移除猪并给 60 星', () => {
    const young = { ...createInitialFarm(), animals: [animal('pig', { grown: false })] }
    expect(sellPig(young, 'a1')).toBeNull()
    const grown = { ...createInitialFarm(), animals: [animal('pig', { grown: true })] }
    const result = sellPig(grown, 'a1')!
    expect(result.stars).toBe(60)
    expect(result.farm.animals).toHaveLength(0)
  })

  it('猪喂食不下蛋，只累计成长', () => {
    let farm = { ...createInitialFarm(), feed: 3 }
    farm = buyAnimal(farm, 'pig', 100, 'pig1')!.farm
    const fed = feedAnimal(farm, 'pig1', 0.01)!
    expect(fed.egg).toBeNull()
    expect(fed.produced).toBe(0)
    expect(fed.farm.animals[0].feedCount).toBe(1)
  })

  it('存档版本升级到最新且农场字段存在', () => {
    const { farm: _drop, ...oldFields } = createInitialSave()
    const migrated = migrateSave(oldFields, '2026-12-13')
    expect(migrated.version).toBe(SAVE_VERSION)
    expect(migrated.farm).toBeTruthy()
  })
})
