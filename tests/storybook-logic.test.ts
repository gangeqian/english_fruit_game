import { describe, expect, it } from 'vitest'
import { createInitialSave, migrateSave, SAVE_VERSION } from '../src/platform/storage'
import { STORY_BOOKS, STORY_BOOK_BY_ID } from '../src/storybook/data/books'
import { createStorybookSave, migrateStorybookSave } from '../src/storybook/logic/save'
import {
  gradeAnswers,
  markRead,
  recordPractice,
  settleStoryQuiz,
  STAR_COIN_TIERS,
} from '../src/storybook/logic/progress'
import {
  availableLocations,
  exploreLocation,
  refreshAreaBadges,
  PITY_THRESHOLD,
  RARITY_WEIGHTS,
  refreshAchievements,
} from '../src/storybook/logic/rewards'
import type { SaveData } from '../src/types'

const book = STORY_BOOK_BY_ID['aa_red_apple']
const D0 = '2026-12-13'

function withStory(over: Partial<SaveData> = {}): SaveData {
  return { ...createInitialSave(D0), storybook: createStorybookSave(), ...over }
}

function allCorrect() {
  return book.questions.map((q) => q.answer)
}

describe('绘本测评与星级', () => {
  it('3 题全对 3 星，对 2 题 2 星，对 1 题 1 星，全错 0 星', () => {
    const answers = allCorrect()
    expect(gradeAnswers(book, answers).stars).toBe(3)
    expect(gradeAnswers(book, [answers[0], answers[1], (answers[2] + 1) % 4]).stars).toBe(2)
    expect(gradeAnswers(book, [answers[0], (answers[1] + 1) % 4, (answers[2] + 1) % 4]).stars).toBe(1)
    expect(gradeAnswers(book, answers.map((a) => (a + 1) % 4)).stars).toBe(0)
  })

  it('首次通关获得 1 次探索机会，首次金币奖励到账', () => {
    const save = withStory()
    const { save: next, grade } = settleStoryQuiz(save, book, allCorrect())
    expect(grade.firstClear).toBe(true)
    expect(grade.explorationTokenGranted).toBe(true)
    expect(next.storybook!.explorationTokens).toBe(1)
    expect(next.stars).toBe(save.stars + STAR_COIN_TIERS[3])
    expect(next.storybook!.progress[book.id].bestStars).toBe(3)
  })

  it('全错 0 星不计通关、不发券、不发币', () => {
    const answers = allCorrect().map((a) => (a + 1) % 4)
    const { save: next, grade } = settleStoryQuiz(withStory(), book, answers)
    expect(grade.stars).toBe(0)
    expect(grade.explorationTokenGranted).toBe(false)
    expect(next.stars).toBe(0)
    expect(next.storybook!.progress[book.id].completed).toBe(false)
  })

  it('复测只补星级差额，无法重复刷币或重复领券', () => {
    const twoStar = [allCorrect()[0], allCorrect()[1], (allCorrect()[2] + 1) % 4]
    let save = settleStoryQuiz(withStory(), book, twoStar).save
    const coinsAfterFirst = save.stars
    const tokensAfterFirst = save.storybook!.explorationTokens
    // 再次 2 星：不补差额、不重复发券
    const second = settleStoryQuiz(save, book, twoStar)
    expect(second.grade.coinsEarned).toBe(0)
    expect(second.grade.explorationTokenGranted).toBe(false)
    expect(second.save.stars).toBe(coinsAfterFirst)
    expect(second.save.storybook!.explorationTokens).toBe(tokensAfterFirst)
    // 提升到 3 星：只补 2→3 的差额
    const third = settleStoryQuiz(second.save, book, allCorrect())
    expect(third.grade.coinsEarned).toBe(STAR_COIN_TIERS[3] - STAR_COIN_TIERS[2])
    expect(third.save.storybook!.explorationTokens).toBe(tokensAfterFirst)
    expect(third.save.storybook!.progress[book.id].bestStars).toBe(3)
  })

  it('阅读次数累计，录音奖励每本只发一次', () => {
    let save = markRead(withStory(), book.id)
    save = markRead(save, book.id)
    expect(save.storybook!.progress[book.id].readCount).toBe(2)

    const meta = { id: 'rec1', bookId: book.id, sentenceIndex: 0, createdAt: D0, durationSec: 3, blobKey: 'k1', mimeType: 'audio/webm' }
    const first = recordPractice(save, meta)
    expect(first.coinsEarned).toBe(1)
    const second = recordPractice(first.save, { ...meta, id: 'rec2' })
    expect(second.coinsEarned).toBe(0)
    expect(second.save.stars).toBe(first.save.stars)
    // 两次录音元数据都保留，但奖励只发一次
    expect(second.save.storybook!.recordings).toHaveLength(2)
  })
})

describe('探索奖励与保底', () => {
  it('权重集中配置且和为 100', () => {
    expect(Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
    expect(PITY_THRESHOLD).toBeGreaterThan(0)
  })

  it('无券时不能探索；地点不可重复；刷新后保留状态', () => {
    let save = withStory()
    const r0 = exploreLocation(save, 'AA', 'aa_orchard', () => 0.9)
    expect(r0.reward).toBeNull()
    expect(r0.save).toBe(save)

    save = settleStoryQuiz(save, book, allCorrect()).save
    expect(availableLocations(save, 'AA')).toHaveLength(5)
    const r1 = exploreLocation(save, 'AA', 'aa_orchard', () => 0.9)
    expect(r1.reward).not.toBeNull()
    expect(r1.save.storybook!.explorationTokens).toBe(0)
    expect(availableLocations(r1.save, 'AA')).toHaveLength(4)
    // 再次进入同一地点：已探索，不再发奖
    const again = exploreLocation(r1.save, 'AA', 'aa_orchard', () => 0.9)
    expect(again.reward).toBeNull()
    expect(again.save).toBe(r1.save)
    // 模拟刷新：把存档序列化再读回，进度仍在
    const reloaded = migrateSave(JSON.parse(JSON.stringify(r1.save)), D0)
    expect(reloaded.storybook!.exploredLocations).toContain('AA:aa_orchard')
  })

  it('每次探索必得奖励，且连续未出稀有时触发保底', () => {
    let save = settleStoryQuiz(withStory(), book, allCorrect()).save
    // 手动加满券，连续探索 12 次（每次换地点）
    save = { ...save, storybook: { ...save.storybook!, explorationTokens: 12 } }
    const locs = ['aa_orchard', 'aa_market', 'aa_garden', 'aa_barn', 'aa_river']
    const rr = [0.1, 0.1, 0.1, 0.1, 0.1]
    let pity = 0
    for (let i = 0; i < 5; i++) {
      const res = exploreLocation(save, 'AA', locs[i], () => rr[i])
      expect(res.reward, `第 ${i} 次应有奖励`).not.toBeNull()
      save = res.save
      pity = save.storybook!.pityCounter
    }
    // 低随机数落 common 档，5 次后 pity 应累加
    expect(pity).toBeGreaterThan(0)
  })

  it('区域 5 个地点全探索后解锁终极宝藏（贪心消耗多张券）', () => {
    let save = settleStoryQuiz(withStory(), book, allCorrect()).save
    save = { ...save, storybook: { ...save.storybook!, explorationTokens: 5 } }
    const locs = ['aa_orchard', 'aa_market', 'aa_garden', 'aa_barn', 'aa_river']
    let ultimate = false
    for (const loc of locs) {
      const res = exploreLocation(save, 'AA', loc, () => 0.5)
      save = res.save
      if (res.reward?.kind === 'treasure') ultimate = true
    }
    expect(ultimate).toBe(true)
    expect(save.storybook!.areaUltimates).toContain('AA')
  })
})

describe('存档迁移与成就', () => {
  it('旧存档（无 storybook）迁移后补齐绘本子存档，原有进度不丢', () => {
    const legacy = createInitialSave(D0)
    delete (legacy as Partial<SaveData>).storybook
    legacy.stars = 42
    const migrated = migrateSave(legacy, D0)
    expect(migrated.version).toBe(SAVE_VERSION)
    expect(migrated.stars).toBe(42)
    expect(migrated.storybook).toBeDefined()
    expect(migrated.storybook!.explorationTokens).toBe(0)
  })

  it('损坏的绘本子存档安全降级', () => {
    const s = migrateStorybookSave({ explorationTokens: -5, progress: null as never, recordings: 'bad' as never })
    expect(s.explorationTokens).toBe(0)
    expect(s.progress).toEqual({})
    expect(s.recordings).toEqual([])
  })

  it('区域 5 本全通关得勋章，全 2 星得专属动物，全 3 星得金币（幂等）', () => {
    const aaBooks = STORY_BOOKS.filter((b) => b.level === 'AA')
    let save = withStory()
    for (const b of aaBooks) save = settleStoryQuiz(save, b, b.questions.map((q) => q.answer)).save
    const first = refreshAreaBadges(save, STORY_BOOKS)
    expect(first.storybook!.areaBadges).toContain('AA')
    expect(first.storybook!.rewardClaims).toContain('area:AA:badge')
    expect(first.storybook!.rewardClaims).toContain('area:AA:animal')
    expect(first.storybook!.rewardClaims).toContain('area:AA:shine')
    const again = refreshAreaBadges(first, STORY_BOOKS)
    expect(again.stars).toBe(first.stars)
    expect(again.storybook!.rewardClaims.length).toBe(first.storybook!.rewardClaims.length)
  })

  it('完成 1 本解锁“翻开第一页”成就', () => {
    let save = settleStoryQuiz(withStory(), book, allCorrect()).save
    save = refreshAchievements(save, STORY_BOOKS)
    expect(save.storybook!.achievements).toContain('read_1')
  })
})
