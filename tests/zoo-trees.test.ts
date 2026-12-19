import { describe, expect, it } from 'vitest'
import type { SaveData } from '../src/types'
import {
  buyZooAnimal, createInitialZoo, feedZooAnimal, migrateZoo, photoZooAnimal,
  PHOTO_STARS, zooFeed, zooOf,
} from '../src/zoo/logic'
import { buyFruitTree, plantTree, removeTree } from '../src/platform/rewards'
import { createInitialSave, migrateSave } from '../src/platform/storage'
import { FRUIT_TREES, TREE_SLOTS, ZOO_ANIMALS, ZOO_HABITATS } from '../src/types'
import { ORCHARD_THEMES } from '../src/data/orchards'

function withStars(n: number): SaveData {
  const s = createInitialSave()
  return { ...s, stars: n }
}

function withFeed(feed: number, stars = 200): SaveData {
  const s = createInitialSave()
  return { ...s, stars, farm: { ...s.farm!, feed } }
}

describe('动物园', () => {
  it('13 种动物分属 4 个展区，价格与_id 均有效', () => {
    expect(ZOO_ANIMALS).toHaveLength(13)
    expect(ZOO_HABITATS).toHaveLength(4)
    for (const a of ZOO_ANIMALS) {
      expect(a.price).toBeGreaterThan(0)
      expect(a.name.length).toBeGreaterThan(0)
      expect(ZOO_HABITATS.some((h) => h.id === a.habitat)).toBe(true)
    }
    const ids = ZOO_ANIMALS.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('买动物扣星并进园，余额不足原样返回', () => {
    const rich = withStars(100)
    const next = buyZooAnimal(rich, 'deer')
    expect(next.stars).toBe(100 - 12)
    expect(zooOf(next).animals).toHaveLength(1)
    expect(zooOf(next).animals[0].type).toBe('deer')
    const poor = withStars(0)
    expect(buyZooAnimal(poor, 'lion')).toBe(poor)
  })

  it('喂食消耗农场饲料，亲密度加一，满 10 不再涨', () => {
    let s = withFeed(20)
    s = buyZooAnimal(s, 'panda')
    const uid = zooOf(s).animals[0].uid
    for (let i = 0; i < 10; i++) {
      const r = feedZooAnimal(s, uid)
      expect(r).not.toBe(s)
      s = r
    }
    expect(zooOf(s).animals[0].affection).toBe(10)
    expect(s.farm!.feed).toBe(10)
    expect(zooFeed(s)).toBe(10)
    // 满 10 后再喂原样返回
    expect(feedZooAnimal(s, uid)).toBe(s)
  })

  it('没有饲料时喂食原样返回', () => {
    let s = withStars(50)
    s = buyZooAnimal(s, 'fox')
    const uid = zooOf(s).animals[0].uid
    expect(feedZooAnimal(s, uid)).toBe(s)
  })

  it('合影换星后亲密度归零，可再次养成', () => {
    let s = withFeed(10)
    s = buyZooAnimal(s, 'penguin')
    const uid = zooOf(s).animals[0].uid
    for (let i = 0; i < 10; i++) s = feedZooAnimal(s, uid)
    const before = s.stars
    const after = photoZooAnimal(s, uid)
    expect(after.stars).toBe(before + PHOTO_STARS)
    expect(zooOf(after).animals[0].affection).toBe(0)
    // 未满不能合影
    expect(photoZooAnimal(after, uid)).toBe(after)
  })

  it('迁移旧存档补齐动物园，保留已有动物', () => {
    const base = createInitialZoo()
    expect(base.animals).toHaveLength(0)
    const migrated = migrateZoo({ animals: [{ uid: 'z1', type: 'tiger', affection: 99 }] } as never)
    expect(migrated.animals).toHaveLength(1)
    expect(migrated.animals[0].affection).toBe(10)
    expect(migrateZoo(undefined).animals).toHaveLength(0)
  })
})

describe('果树坑', () => {
  it('8 种果树价格递增，id 唯一', () => {
    expect(FRUIT_TREES).toHaveLength(8)
    for (let i = 1; i < FRUIT_TREES.length; i++) {
      expect(FRUIT_TREES[i].price).toBeGreaterThan(FRUIT_TREES[i - 1].price)
    }
    expect(new Set(FRUIT_TREES.map((t) => t.id)).size).toBe(8)
  })

  it('买果树扣星入库，可重复购买同种', () => {
    let s = withStars(100)
    s = buyFruitTree(s, 'appleTree')
    s = buyFruitTree(s, 'appleTree')
    expect(s.stars).toBe(100 - 15 * 2)
    expect(s.treeInventory).toEqual(['appleTree', 'appleTree'])
    expect(buyFruitTree(withStars(0), 'appleTree')).toEqual(withStars(0))
  })

  it('种下果树进坑，替换时旧树回库存，挖掉也回库存', () => {
    let s = withStars(100)
    s = buyFruitTree(s, 'appleTree')
    s = buyFruitTree(s, 'orangeTree')
    s = plantTree(s, 'appleTree', 0)
    expect(s.treePlacements[0]).toBe('appleTree')
    expect(s.treeInventory).toEqual(['orangeTree'])
    s = plantTree(s, 'orangeTree', 0)
    expect(s.treePlacements[0]).toBe('orangeTree')
    expect(s.treeInventory).toContain('appleTree')
    s = removeTree(s, 0)
    expect(s.treePlacements[0]).toBeNull()
    expect(s.treeInventory).toContain('orangeTree')
  })

  it('越界树坑原样返回', () => {
    const s = withStars(50)
    expect(plantTree(s, 'appleTree', TREE_SLOTS)).toBe(s)
    expect(removeTree(s, -1)).toBe(s)
  })

  it('迁移旧存档补齐树坑与库存，过滤无效 id', () => {
    const s = createInitialSave()
    const raw = { ...s, treeInventory: undefined, treePlacements: undefined }
    const migrated = migrateSave(raw as never)
    expect(migrated.treeInventory).toEqual([])
    expect(migrated.treePlacements).toHaveLength(TREE_SLOTS)
    expect(migrated.treePlacements.every((x) => x === null)).toBe(true)
    expect(migrated.zoo).toBeDefined()
  })
})

describe('新增果园主题', () => {
  it('主题总数达 16，id 连续且唯一', () => {
    expect(ORCHARD_THEMES).toHaveLength(16)
    const ids = ORCHARD_THEMES.map((t) => t.id).sort((a, b) => a - b)
    expect(ids).toEqual(Array.from({ length: 16 }, (_, i) => i))
  })

  it('新主题都有解锁门槛与星星价', () => {
    for (const t of ORCHARD_THEMES.filter((x) => x.id >= 12)) {
      expect(t.unlockAt).toBeGreaterThan(1000)
      expect(t.starPrice).toBeGreaterThan(0)
      expect(t.canopy).toHaveLength(3)
    }
  })
})
