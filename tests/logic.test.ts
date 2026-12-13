import { describe, expect, it } from 'vitest'
import { VOCAB } from '../src/data/vocab'
import type { DecorId, RoundResult, WordAttempt, WordRecord } from '../src/types'
import { createInitialSave, SAVE_VERSION, migrateSave } from '../src/platform/storage'
import { areConflicting, isSolvable, pickWords } from '../src/learning/question'
import {
  applyAttempts,
  dueWordIds,
  familiarCount,
  isIndependentSuccess,
} from '../src/learning/records'
import {
  buyDecor,
  claimEgg,
  claimGift,
  placeDecor,
  removeDecor,
  settleRound,
} from '../src/platform/rewards'
import { addDays } from '../src/utils/date'

const D0 = '2026-12-02'
const D1 = addDays(D0, 1)
const D2 = addDays(D0, 2)

function attempt(over: Partial<WordAttempt> = {}): WordAttempt {
  return {
    wordId: 'w_get',
    firstSubmitCorrect: true,
    usedHint: false,
    candidateCountAtSubmit: 4,
    ...over,
  }
}

function result(over: Partial<RoundResult> = {}): RoundResult {
  return {
    roundId: 'r1',
    wordIds: ['w_bring', 'w_both', 'w_ready', 'w_again'],
    level: 'core',
    attempts: [
      attempt({ wordId: 'w_bring' }),
      attempt({ wordId: 'w_both' }),
      attempt({ wordId: 'w_ready' }),
      attempt({ wordId: 'w_again' }),
    ],
    containsNewWord: true,
    containsDueReview: false,
    isDefault: true,
    ...over,
  }
}

describe('出题算法', () => {
  it('首次开局使用固定默认四词', () => {
    const save = createInitialSave(D0)
    const picked = pickWords(save, { level: 'core', date: D0, forceDefault: true })
    expect(picked.isDefault).toBe(true)
    expect(picked.words.map((w) => w.id).sort()).toEqual(
      ['w_bring', 'w_both', 'w_ready', 'w_again'].sort(),
    )
    expect(picked.containsNewWord).toBe(true)
  })

  it('三个难度档都能生成可解局', () => {
    for (const level of ['basic', 'core', 'extended'] as const) {
      const save = createInitialSave(D0)
      const picked = pickWords(save, { level, date: D0 })
      expect(isSolvable(picked.words), `${level} 应可解`).toBe(true)
    }
  })

  it('听音游戏生成 10 个英文唯一、非默认的词', () => {
    for (const level of ['basic', 'core', 'extended'] as const) {
      const save = createInitialSave(D0)
      const picked = pickWords(save, { level, date: D0, count: 10, strict: false, forceDefault: true })
      expect(picked.words.length, `${level} 应为 10 词`).toBe(10)
      expect(new Set(picked.words.map((w) => w.id)).size).toBe(10)
      expect(isSolvable(picked.words, 10, false), `${level} 10 词应英文唯一`).toBe(true)
      // 听音游戏忽略默认四词，即使首次开局也是 10 词
      expect(picked.isDefault).toBe(false)
    }
  })

  it('听音游戏优先基础档，一年级不出现难词', () => {
    for (const level of ['basic', 'core', 'extended'] as const) {
      const save = createInitialSave(D0)
      const picked = pickWords(save, {
        level, date: D0, count: 10, strict: false, preferBasic: true, forceDefault: true,
      })
      expect(picked.words.length).toBe(10)
      expect(picked.words.every((w) => w.level === 'basic'), `${level} 应全为基础词`).toBe(true)
    }
  })

  it('每个词都能通过正常出题进入棋盘', () => {
    for (const w of VOCAB) {
      const others = VOCAB.filter((o) => o.id !== w.id && !areConflicting(o, w)).slice(0, 18)
      let ok = false
      for (let i = 0; i < others.length && !ok; i++) {
        for (let j = i + 1; j < others.length && !ok; j++) {
          for (let k = j + 1; k < others.length; k++) {
            if (isSolvable([w, others[i], others[j], others[k]])) {
              ok = true
              break
            }
          }
        }
      }
      expect(ok, `${w.en} 应能进入棋盘`).toBe(true)
    }
  })

  it('优先取到期复习词', () => {
    const save = createInitialSave(D0)
    save.records.w_get = {
      wordId: 'w_get',
      firstSeen: D0,
      practiceCount: 1,
      firstSubmitCorrect: false,
      usedHint: false,
      independentSuccessDates: [],
      independentSuccessCount: 0,
      reviewStage: 0,
      nextReviewDate: D0,
      recentHard: true,
      familiar: false,
      browseCount: 0,
    }
    const picked = pickWords(save, { level: 'core', date: D0 })
    expect(picked.words.some((w) => w.id === 'w_get')).toBe(true)
    expect(picked.containsDueReview).toBe(true)
  })

  it('尽量避免连续两局四词完全相同', () => {
    const save = createInitialSave(D0)
    const first = pickWords(save, { level: 'core', date: D0 })
    const second = pickWords(save, {
      level: 'core',
      date: D0,
      lastRoundWordIds: first.words.map((w) => w.id),
      rng: () => 0.42,
    })
    const a = new Set(first.words.map((w) => w.id))
    const b = second.words.map((w) => w.id)
    expect(b.every((id) => a.has(id))).toBe(false)
  })
})

describe('独立成功判定', () => {
  it('三条件同时满足才算独立成功', () => {
    expect(isIndependentSuccess(attempt())).toBe(true)
    expect(isIndependentSuccess(attempt({ firstSubmitCorrect: false }))).toBe(false)
    expect(isIndependentSuccess(attempt({ usedHint: true }))).toBe(false)
    expect(isIndependentSuccess(attempt({ candidateCountAtSubmit: 1 }))).toBe(false)
  })

  it('首次答错或用过提示进入困难队列', () => {
    let records = applyAttempts({}, [attempt({ firstSubmitCorrect: false })], D0)
    expect(records.w_get.recentHard).toBe(true)
    expect(records.w_get.nextReviewDate).toBe(D1)
    expect(records.w_get.independentSuccessDates).toHaveLength(0)

    records = applyAttempts({}, [attempt({ usedHint: true })], D0)
    expect(records.w_get.recentHard).toBe(true)
    expect(records.w_get.usedHint).toBe(true)
  })

  it('同日再次做对移出困难队列但保留次日复习', () => {
    let records = applyAttempts({}, [attempt({ firstSubmitCorrect: false })], D0)
    records = applyAttempts(records, [attempt()], D0)
    expect(records.w_get.recentHard).toBe(false)
    expect(records.w_get.nextReviewDate).toBe(D1)
  })

  it('累计独立答对两次即熟悉，不必隔天；复习阶段仍按跨日推进', () => {
    let records = applyAttempts({}, [attempt()], D0)
    expect(records.w_get.reviewStage).toBe(1)
    expect(records.w_get.nextReviewDate).toBe(D1)
    expect(records.w_get.familiar).toBe(false)

    // 同一天第二次独立答对：熟悉，但复习阶段与到期日不推进
    records = applyAttempts(records, [attempt()], D0)
    expect(records.w_get.independentSuccessCount).toBe(2)
    expect(records.w_get.familiar).toBe(true)
    expect(records.w_get.reviewStage).toBe(1)
    expect(records.w_get.independentSuccessDates).toHaveLength(1)

    records = applyAttempts(records, [attempt()], D1)
    expect(records.w_get.reviewStage).toBe(2)
    expect(records.w_get.nextReviewDate).toBe(addDays(D1, 3))

    records = applyAttempts(records, [attempt()], D2)
    expect(records.w_get.reviewStage).toBe(3)
    expect(records.w_get.nextReviewDate).toBe(addDays(D2, 7))
  })

  it('到期词按最早到期排序', () => {
    const records = {
      w_a: { ...applyAttempts({}, [attempt({ wordId: 'w_a' })], D0).w_a, nextReviewDate: D1 },
      w_b: { ...applyAttempts({}, [attempt({ wordId: 'w_b' })], D0).w_b, nextReviewDate: D2 },
    }
    expect(dueWordIds(records, D1)).toEqual(['w_a'])
    expect(dueWordIds(records, D2)).toEqual(['w_a', 'w_b'])
    expect(familiarCount(records)).toBe(0)
  })
})

describe('奖励与幂等', () => {
  it('新档案首局全对得 6 星并获得赠礼资格', () => {
    const save = createInitialSave(D0)
    const { save: next, settlement } = settleRound(save, result({ roundId: 'r1' }), D0)
    // 表现星 3（4 个全对）+ 首次清盘 1 + 首次新词 2
    expect(settlement.starsEarned).toBe(6)
    expect(next.stars).toBe(6)
    expect(settlement.reasons.some((r) => r.includes('全对'))).toBe(true)
    expect(next.giftEligible).toBe(true)
    expect(next.firstRoundDone).toBe(true)
  })

  it('重复结算不重复计星', () => {
    const save = createInitialSave(D0)
    const first = settleRound(save, result({ roundId: 'r1' }), D0)
    const again = settleRound(first.save, result({ roundId: 'r1' }), D0)
    expect(again.settlement.starsEarned).toBe(0)
    expect(again.save.stars).toBe(first.save.stars)
  })

  it('同日每日奖励只叠加一次，但每局表现星照发', () => {
    let save = createInitialSave(D0)
    const first = settleRound(save, result({ roundId: 'r1' }), D0)
    save = first.save
    // 第二局全对：表现星 3 + 首次复习 2（清盘、新词首局已领）
    const second = settleRound(
      save,
      result({ roundId: 'r2', containsNewWord: true, containsDueReview: true }),
      D0,
    )
    expect(second.settlement.starsEarned).toBe(5)
    // 第三局全对：每日奖励已领满，只剩表现星 3
    const third = settleRound(
      second.save,
      result({ roundId: 'r3', containsNewWord: true, containsDueReview: true }),
      D0,
    )
    expect(third.settlement.starsEarned).toBe(3)
    expect(third.save.stars).toBe(14)
  })

  it('隔天一局兼有新词和到期词可得 8 星', () => {
    let save = createInitialSave(D0)
    save = settleRound(save, result({ roundId: 'r1' }), D0).save
    const next = settleRound(
      save,
      result({ roundId: 'r2', containsNewWord: true, containsDueReview: true }),
      D1,
    )
    // 表现星 3（全对）+ 清盘 1 + 新词 2 + 复习 2
    expect(next.settlement.starsEarned).toBe(8)
  })

  it('表现星按第一次答对比例分档，全对 3 颗大部分 2 颗其余 1 颗', () => {
    const mk = (correct: number, total: number): RoundResult => ({
      roundId: `perf_${correct}_${total}`,
      wordIds: [],
      level: 'core',
      attempts: Array.from({ length: total }, (_, i) =>
        attempt({ wordId: `w_p${i}`, firstSubmitCorrect: i < correct }),
      ),
      containsNewWord: false,
      containsDueReview: false,
      isDefault: false,
    })
    // 用已经领过每日奖励的存档，隔离出纯表现星
    const primed = settleRound(createInitialSave(D0), result({ roundId: 'prime' }), D0).save
    expect(settleRound(primed, mk(4, 4), D0).settlement.starsEarned).toBe(3)
    expect(settleRound(primed, mk(3, 4), D0).settlement.starsEarned).toBe(2)
    expect(settleRound(primed, mk(6, 10), D0).settlement.starsEarned).toBe(2)
    expect(settleRound(primed, mk(2, 4), D0).settlement.starsEarned).toBe(1)
    expect(settleRound(primed, mk(0, 4), D0).settlement.starsEarned).toBe(1)
  })

  it('熟悉词达到阈值时永久解锁收藏图', () => {
    const records: Record<string, WordRecord> = {}
    for (let i = 0; i < 10; i++) {
      const id = `w_test${i}`
      records[id] = {
        wordId: id,
        firstSeen: D0,
        practiceCount: 2,
        firstSubmitCorrect: true,
        usedHint: false,
        independentSuccessDates: [D0, D1],
        independentSuccessCount: 2,
        reviewStage: 2,
        nextReviewDate: addDays(D1, 3),
        recentHard: false,
        familiar: true,
        browseCount: 0,
      }
    }
    const save = { ...createInitialSave(D0), records }
    const { save: next, settlement } = settleRound(save, result({ roundId: 'r_milestone' }), D0)
    expect(settlement.newlyUnlockedMilestones).toContain(10)
    expect(next.milestoneUnlocked).toContain(10)
  })

  it('购买装饰幂等且余额不为负', () => {
    const save = { ...createInitialSave(D0), stars: 10 }
    const bought = buyDecor(save, 'flowerpot')
    expect(bought.stars).toBe(6)
    expect(bought.inventory).toContain('flowerpot')
    expect(buyDecor(bought, 'flowerpot')).toBe(bought)
    const poor = buyDecor({ ...createInitialSave(D0), stars: 1 }, 'swing')
    expect(poor.stars).toBe(1)
    expect(poor.inventory).toHaveLength(0)
  })

  it('赠礼资格保留到领取成功，重复领取幂等', () => {
    const save = { ...createInitialSave(D0), giftEligible: true }
    const claimed = claimGift(save, 'windmill')
    expect(claimed.giftEligible).toBe(false)
    expect(claimed.inventory).toContain('windmill')
    expect(claimGift(claimed, 'flag')).toBe(claimed)
  })

  it('彩蛋每局最多一张，按顺序解锁', () => {
    let save = claimEgg(createInitialSave(D0), 'r1')
    expect(save.eggUnlocked).toBe(1)
    save = claimEgg(save, 'r1')
    expect(save.eggUnlocked).toBe(1)
    save = claimEgg(save, 'r2')
    expect(save.eggUnlocked).toBe(2)
  })

  it('同一装饰只能出现在一个摆放位，换下回库存', () => {
    let save = { ...createInitialSave(D0), inventory: ['flowerpot', 'fence'] as DecorId[] }
    expect(save.inventory).toContain('flowerpot')
    save = placeDecor(save, 'flowerpot', 0)
    expect(save.placements[0]).toBe('flowerpot')
    save = placeDecor(save, 'flowerpot', 1)
    expect(save.placements.filter((x) => x === 'flowerpot')).toHaveLength(1)
    expect(save.inventory).not.toContain('flowerpot')
    save = removeDecor(save, 1)
    expect(save.inventory).toContain('flowerpot')
    expect(save.placements[1]).toBeNull()
  })

  it('第 7、8、9 个摆放位也能放置和收起新装饰', () => {
    let save = { ...createInitialSave(D0), inventory: ['bunny', 'bird', 'puppy'] as DecorId[] }
    save = placeDecor(save, 'bunny', 6)
    save = placeDecor(save, 'bird', 7)
    save = placeDecor(save, 'puppy', 8)
    expect(save.placements[6]).toBe('bunny')
    expect(save.placements[7]).toBe('bird')
    expect(save.placements[8]).toBe('puppy')
    expect(save.inventory).not.toContain('bunny')
    expect(save.inventory).not.toContain('bird')
    expect(save.inventory).not.toContain('puppy')
    save = removeDecor(save, 6)
    save = removeDecor(save, 7)
    save = removeDecor(save, 8)
    expect(save.inventory).toContain('bunny')
    expect(save.inventory).toContain('bird')
    expect(save.inventory).toContain('puppy')
    expect(save.placements[6]).toBeNull()
    expect(save.placements[7]).toBeNull()
    expect(save.placements[8]).toBeNull()
  })

  it('练习按类型分别记录，听音与配对互不混算', () => {
    const mk = (pt: 'en-to-zh' | 'audio-to-word', correct: boolean): WordAttempt => ({
      wordId: 'w_get', firstSubmitCorrect: correct, usedHint: false,
      candidateCountAtSubmit: 4, practiceType: pt,
    })
    let rec = applyAttempts({}, [mk('en-to-zh', true)], D0)
    rec = applyAttempts(rec, [mk('audio-to-word', false)], D0)
    const stats = rec['w_get'].typeStats!
    expect(stats['en-to-zh']).toEqual({ count: 1, firstCorrect: 1 })
    expect(stats['audio-to-word']).toEqual({ count: 1, firstCorrect: 0 })
  })

  it('结算把本局类型透传到练习记录', () => {
    const result: RoundResult = {
      roundId: 'rl1', wordIds: ['w_get'], level: 'core',
      attempts: [{ wordId: 'w_get', firstSubmitCorrect: true, usedHint: false, candidateCountAtSubmit: 4 }],
      containsNewWord: true, containsDueReview: false, isDefault: false,
      practiceType: 'audio-to-word', gameId: 'listen',
    }
    const settled = settleRound(createInitialSave(D0), result, D0)
    const stats = settled.save.records['w_get'].typeStats!
    expect(stats['audio-to-word']).toEqual({ count: 1, firstCorrect: 1 })
    expect(stats['en-to-zh']).toBeUndefined()
  })

  it('旧存档迁移补齐 typeStats 且不丢进度', () => {
    const legacy = {
      version: 1, stars: 7, lastLevel: 'core' as const,
      records: { w_get: {
        wordId: 'w_get', firstSeen: D0, practiceCount: 2, firstSubmitCorrect: true,
        usedHint: false, independentSuccessDates: [D0], reviewStage: 1,
        nextReviewDate: D1, recentHard: false, familiar: false, browseCount: 0,
      } },
      dailyRewards: { date: D0, clear: true, newWord: false, dueReview: false },
      inventory: [], placements: [null, null, null, null], giftEligible: false,
      giftClaimed: false, eggUnlocked: 0, milestoneUnlocked: [], settledRounds: [],
      lastRoundWordIds: [], firstRoundDone: true, demoSeen: true, eggClaimedRounds: [],
    }
    const migrated = migrateSave(legacy as any, D0)
    expect(migrated.version).toBe(SAVE_VERSION)
    expect(migrated.stars).toBe(7)
    expect(migrated.records['w_get'].typeStats).toEqual({})
    expect(migrated.records['w_get'].independentSuccessCount).toBe(1)
    expect(migrated.placements).toHaveLength(9)
  })

  it('已有摆放位的旧存档迁移到 9 位时不丢原有装饰', () => {
    const legacy = {
      version: 2, stars: 3, lastLevel: 'core' as const,
      records: {}, dailyRewards: { date: D0, clear: false, newWord: false, dueReview: false },
      placements: ['flowerpot', null, 'fence', 'windmill'] as any,
      inventory: [], giftEligible: false, giftClaimed: false, eggUnlocked: 0,
      milestoneUnlocked: [], settledRounds: [], lastRoundWordIds: [],
      firstRoundDone: true, demoSeen: true, eggClaimedRounds: [],
    }
    const migrated = migrateSave(legacy, D0)
    expect(migrated.placements).toHaveLength(9)
    expect(migrated.placements.slice(0, 4)).toEqual(['flowerpot', null, 'fence', 'windmill'])
    expect(migrated.placements.slice(4)).toEqual([null, null, null, null, null])
  })
})
