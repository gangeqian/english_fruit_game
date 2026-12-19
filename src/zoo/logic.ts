import type {
  OwnedZooAnimal,
  SaveData,
  ZooAnimalDef,
  ZooAnimalId,
  ZooSave,
} from '../types'
import { ZOO_ANIMALS } from '../types'

export const PHOTO_STARS = 10

export function createInitialZoo(): ZooSave {
  return { animals: [], totalFeed: 0 }
}

/** 旧存档升级时补齐动物园字段，已有动物原样保留 */
export function migrateZoo(raw: Partial<ZooSave> | undefined): ZooSave {
  const base = createInitialZoo()
  if (!raw || typeof raw !== 'object') return base
  const animals = Array.isArray(raw.animals)
    ? raw.animals
        .filter((a): a is OwnedZooAnimal =>
          !!a && typeof a.uid === 'string' && ZOO_ANIMALS.some((d) => d.id === a.type))
        .map((a) => ({ ...a, affection: Math.min(10, Math.max(0, Number(a.affection) || 0)) }))
    : []
  return {
    animals,
    totalFeed: Math.max(0, Number(raw.totalFeed) || 0),
  }
}

export function zooAnimalDef(id: ZooAnimalId): ZooAnimalDef {
  return ZOO_ANIMALS.find((d) => d.id === id)!
}

export function zooOf(save: SaveData): ZooSave {
  return save.zoo ?? createInitialZoo()
}

/** 农场每局产出的饲料，动物园直接拿来喂 */
export function zooFeed(save: SaveData): number {
  return save.farm?.feed ?? 0
}

/**
 * 买动物：扣星并新增一只到园区。余额不足或无效动物原样返回。
 * 同种动物可以买多只，各自独立养成。
 */
export function buyZooAnimal(save: SaveData, type: ZooAnimalId): SaveData {
  const def = ZOO_ANIMALS.find((d) => d.id === type)
  if (!def || save.stars < def.price) return save
  const zoo = zooOf(save)
  const uid = `z_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  return {
    ...save,
    stars: save.stars - def.price,
    zoo: {
      ...zoo,
      animals: [...zoo.animals, { uid, type, affection: 0 }],
    },
  }
}

/** 喂食：消耗农场 1 份饲料，亲密度 +1（满 10 不再涨），累计喂食次数 +1 */
export function feedZooAnimal(save: SaveData, uid: string): SaveData {
  const zoo = zooOf(save)
  const idx = zoo.animals.findIndex((a) => a.uid === uid)
  if (idx < 0 || zoo.animals[idx].affection >= 10) return save
  if (zooFeed(save) < 1 || !save.farm) return save
  const animals = [...zoo.animals]
  animals[idx] = { ...animals[idx], affection: animals[idx].affection + 1 }
  return {
    ...save,
    farm: { ...save.farm, feed: save.farm.feed - 1 },
    zoo: { ...zoo, animals, totalFeed: zoo.totalFeed + 1 },
  }
}

/** 合影：亲密度满 10 才能换星星，换完亲密度归零，可再次养成 */
export function photoZooAnimal(save: SaveData, uid: string): SaveData {
  const zoo = zooOf(save)
  const idx = zoo.animals.findIndex((a) => a.uid === uid)
  if (idx < 0 || zoo.animals[idx].affection < 10) return save
  const animals = [...zoo.animals]
  animals[idx] = { ...animals[idx], affection: 0 }
  return {
    ...save,
    stars: save.stars + PHOTO_STARS,
    zoo: { ...zoo, animals },
  }
}
