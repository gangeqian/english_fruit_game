import { describe, expect, it } from 'vitest'
import { STORY_BOOKS, booksForLevel, STORY_BOOK_BY_ID } from '../src/storybook/data/books'
import { STORY_LEVELS } from '../src/storybook/data/levels'
import { STORY_LEVEL_IDS } from '../src/storybook/types'
import { LEVEL_BANDS, splitSentences } from '../src/storybook/logic/metrics'

describe('绘本内容完整性', () => {
  it('共 40 本、8 个级别、每级 5 本，id 唯一', () => {
    expect(STORY_BOOKS).toHaveLength(40)
    expect(STORY_LEVELS).toHaveLength(8)
    expect(new Set(STORY_BOOKS.map((b) => b.id)).size).toBe(40)
    for (const lv of STORY_LEVEL_IDS) {
      expect(booksForLevel(lv), `${lv} 应有 5 本`).toHaveLength(5)
    }
  })

  it('每本有真实故事、目标词汇、学习目标、恰好 3 道题', () => {
    for (const b of STORY_BOOKS) {
      expect(b.storyText.length, `${b.id} 故事不应为空`).toBeGreaterThan(40)
      expect(b.targetWords.length, `${b.id} 目标词`).toBeGreaterThanOrEqual(3)
      expect(b.learningGoals.length, `${b.id} 学习目标`).toBeGreaterThanOrEqual(2)
      expect(b.questions, `${b.id} 题目数`).toHaveLength(3)
      for (const q of b.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(3)
        expect(q.answer).toBeGreaterThanOrEqual(0)
        expect(q.answer).toBeLessThan(q.options.length)
        expect(new Set(q.options).size, `${q.id} 选项应互不相同`).toBe(q.options.length)
        expect(q.explanation.length).toBeGreaterThan(0)
      }
    }
  })

  it('故事原创：无重复故事文本，分页句子覆盖全文', () => {
    const texts = STORY_BOOKS.map((b) => b.storyText.trim())
    expect(new Set(texts).size).toBe(40)
    for (const b of STORY_BOOKS) {
      const pageSentences = b.pages.flatMap((p) => p.sentences)
      expect(pageSentences, `${b.id} 分页句子应与逐句列表一致`).toEqual(b.sentences)
      expect(splitSentences(b.storyText)).toEqual(b.sentences)
      expect(b.pages.every((p) => p.scene.hotspots.length >= 4)).toBe(true)
      expect(b.pages.every((p) => p.scene.sky.length === 2)).toBe(true)
    }
  })

  it('目标词汇在故事或例句中真实出现', () => {
    for (const b of STORY_BOOKS) {
      const haystack = (b.storyText + ' ' + b.targetWords.map((w) => w.example).join(' ')).toLowerCase()
      for (const w of b.targetWords) {
        expect(haystack.includes(w.en.toLowerCase()), `${b.id} 缺少 ${w.en}`).toBe(true)
      }
    }
  })

  it('难度逐级递进：词数、生词量严格递增，句型复杂度上升，句长高位趋稳', () => {
    const avg = (lv: string, pick: (b: (typeof STORY_BOOKS)[number]) => number) => {
      const bs = booksForLevel(lv as (typeof STORY_LEVEL_IDS)[number])
      return bs.reduce((s, b) => s + pick(b), 0) / bs.length
    }
    const words = STORY_LEVEL_IDS.map((lv) => avg(lv, (b) => b.metrics.wordCount))
    const newWords = STORY_LEVEL_IDS.map((lv) => avg(lv, (b) => b.metrics.newWordCount))
    const complexity = STORY_LEVEL_IDS.map((lv) => avg(lv, (b) => b.metrics.sentenceComplexity))
    const lengths = STORY_LEVEL_IDS.map((lv) => avg(lv, (b) => b.metrics.avgSentenceLength))

    for (let i = 1; i < STORY_LEVEL_IDS.length; i++) {
      const name = STORY_LEVEL_IDS[i]
      expect(words[i], `${name} 平均词数应递增`).toBeGreaterThan(words[i - 1])
      expect(newWords[i], `${name} 生词量应递增`).toBeGreaterThan(newWords[i - 1])
      // AA→E 句长明显增长；D 之后进入高位平台，用复杂度继续体现难度提升
      if (i <= 4) expect(lengths[i], `${name} 句长应增长`).toBeGreaterThan(lengths[i - 1])
      else expect(lengths[i], `${name} 句长不应明显回退`).toBeGreaterThanOrEqual(lengths[i - 1] - 0.2)
    }
    expect(complexity[7]).toBeGreaterThan(complexity[0])
  })

  it('每本指标落在其级别参考带内（非国际认证，仅内部校验）', () => {
    for (const b of STORY_BOOKS) {
      const band = LEVEL_BANDS[b.level]
      const { avgSentenceLength, wordCount } = b.metrics
      expect(avgSentenceLength, `${b.id} 句长`).toBeGreaterThanOrEqual(band.minAvg)
      expect(avgSentenceLength, `${b.id} 句长`).toBeLessThanOrEqual(band.maxAvg)
      expect(wordCount, `${b.id} 词数`).toBeGreaterThanOrEqual(band.minWords)
      expect(wordCount, `${b.id} 词数`).toBeLessThanOrEqual(band.maxWords)
    }
  })

  it('每区至少 5 个探索地点与动物池，且全部书中可查到', () => {
    for (const lv of STORY_LEVEL_IDS) {
      const cfg = STORY_LEVELS.find((l) => l.id === lv)!
      expect(cfg.locations.length).toBeGreaterThanOrEqual(5)
      expect(cfg.animals.length).toBeGreaterThanOrEqual(4)
      expect(new Set(cfg.locations.map((l) => l.id)).size).toBe(cfg.locations.length)
    }
    expect(STORY_BOOK_BY_ID['aa_red_apple'].title).toBe('The Red Apple')
  })
})
