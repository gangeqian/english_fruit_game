import { describe, expect, it } from 'vitest'
import { SHOP_ITEMS, type DecorId } from '../src/types'
import { ORCHARD_THEMES, isOrchardUnlocked } from '../src/data/orchards'
import { createInitialSave, migrateSave } from '../src/platform/storage'
import { unlockOrchardByStars } from '../src/platform/rewards'

describe('果园扩充', () => {
  it('商店装饰无重复 id，且价格都为正', () => {
    const ids = SHOP_ITEMS.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const item of SHOP_ITEMS) expect(item.price).toBeGreaterThan(0)
  })

  it('新增的一批装饰都在商店里', () => {
    const added: DecorId[] = ['chick', 'duckling', 'frog', 'bee', 'sunflower', 'mushroom', 'cactus', 'beehive', 'wagon', 'well', 'scarecrow', 'balloon']
    for (const id of added) expect(SHOP_ITEMS.some((i) => i.id === id)).toBe(true)
    expect(SHOP_ITEMS.length).toBeGreaterThanOrEqual(35)
  })

  it('果园主题 id 连续且名称唯一，默认第 0 套免费', () => {
    ORCHARD_THEMES.forEach((t, i) => expect(t.id).toBe(i))
    expect(new Set(ORCHARD_THEMES.map((t) => t.name)).size).toBe(ORCHARD_THEMES.length)
    expect(ORCHARD_THEMES[0].unlockAt).toBe(0)
    expect(ORCHARD_THEMES[0].starPrice).toBe(0)
  })

  it('新增场景数量达到 12 套，解锁门槛依次递增', () => {
    expect(ORCHARD_THEMES.length).toBeGreaterThanOrEqual(12)
    for (let i = 1; i < ORCHARD_THEMES.length; i++) {
      expect(ORCHARD_THEMES[i].unlockAt).toBeGreaterThan(ORCHARD_THEMES[i - 1].unlockAt)
    }
  })

  it('星星解锁价格 valid：默认场景不可买，其余都有价格', () => {
    expect(ORCHARD_THEMES[0].starPrice).toBe(0)
    for (const t of ORCHARD_THEMES.slice(1)) expect(t.starPrice).toBeGreaterThan(0)
  })

  it('星星解锁场景：扣星、记录、幂等，星星不足不变', () => {
    const base = { ...createInitialSave('2026-12-19'), stars: 100 }
    const poor = unlockOrchardByStars(base, 8, 260)
    expect(poor).toBe(base) // 星星不足
    const rich = { ...base, stars: 300 }
    const unlocked = unlockOrchardByStars(rich, 8, 260)
    expect(unlocked.stars).toBe(40)
    expect(unlocked.starUnlockedOrchards).toContain(8)
    expect(unlockOrchardByStars(unlocked, 8, 260)).toBe(unlocked) // 重复解锁不扣星
  })

  it('星星解锁价格 <=0 时原样返回', () => {
    const save = { ...createInitialSave('2026-12-19'), stars: 100 }
    expect(unlockOrchardByStars(save, 7, 0)).toBe(save)
  })

  it('旧存档迁移补齐 starUnlockedOrchards，保留已有值', () => {
    const migrated = migrateSave({ starUnlockedOrchards: [3, 5, 99] } as never, '2026-12-19')
    expect(migrated.starUnlockedOrchards).toContain(3)
    expect(migrated.starUnlockedOrchards).toContain(5)
    const fresh = migrateSave({}, '2026-12-19')
    expect(fresh.starUnlockedOrchards).toEqual([])
  })

  it('熟悉词达标与星星解锁是两条独立路径', () => {
    const t = ORCHARD_THEMES[1]
    expect(isOrchardUnlocked(t, 0)).toBe(false)
    expect(isOrchardUnlocked(t, t.unlockAt)).toBe(true)
    // 星星解锁不改 isOrchardUnlocked，由调用方 OR 判断
    const save = unlockOrchardByStars({ ...createInitialSave('2026-12-19'), stars: 100 }, t.id, t.starPrice)
    expect(isOrchardUnlocked(t, 0)).toBe(false)
    expect(save.starUnlockedOrchards).toContain(t.id)
  })
})
