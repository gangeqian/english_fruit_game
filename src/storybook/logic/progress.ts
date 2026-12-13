import type { SaveData } from '../../types'
import type { StoryBook, StoryBookProgress, StorybookSave } from '../types'
import { createBookProgress, createStorybookSave } from './save'

/** 星级 → 金币档位（复用现有 stars 账户作为统一货币） */
export const STAR_COIN_TIERS: Record<number, number> = { 0: 0, 1: 2, 2: 5, 3: 10 }

export interface QuizGrade {
  correctCount: number
  stars: number
  /** 本次实际发放金币（只补历史最高档差额，防止复测刷币） */
  coinsEarned: number
  /** 是否首次通关（首次达到 >=1 星） */
  firstClear: boolean
  /** 是否获得探索机会 */
  explorationTokenGranted: boolean
}

/** 3 题全对=3 星，答对 2=2 星，答对 1=1 星，全错=0 星 */
export function gradeAnswers(book: StoryBook, answers: number[]): { correctCount: number; stars: number } {
  const correctCount = book.questions.reduce(
    (n, q, i) => n + (answers[i] === q.answer ? 1 : 0),
    0,
  )
  const stars = Math.min(3, correctCount)
  return { correctCount, stars }
}

/**
 * 结算一次测评。纯函数，不修改入参。
 * - 保存最新成绩与历史最高星级
 * - 首次通关（从未完成到完成）只发一次探索机会，并奖励金币
 * - 金币按"历史已发放最高档 → 本次星级"的差额发放，复测无法重复领取
 */
export function settleStoryQuiz(
  save: SaveData,
  book: StoryBook,
  answers: number[],
): { save: SaveData; grade: QuizGrade } {
  const story: StorybookSave = { ...(save.storybook ?? createStorybookSave()), progress: { ...(save.storybook?.progress ?? {}) } }
  const prev: StoryBookProgress = story.progress[book.id] ?? createBookProgress()
  const { correctCount, stars } = gradeAnswers(book, answers)

  const firstClear = !prev.completed && stars >= 1
  const prevTier = Math.min(3, Math.max(0, prev.starRewardedTier | 0))
  const coinsEarned = Math.max(0, STAR_COIN_TIERS[stars] - STAR_COIN_TIERS[prevTier])
  const newTier = Math.max(prevTier, stars)
  const explorationTokenGranted = firstClear && !prev.firstClearRewarded

  const nextProgress: StoryBookProgress = {
    ...prev,
    completed: prev.completed || stars >= 1,
    bestStars: Math.max(prev.bestStars, stars),
    lastStars: stars,
    starRewardedTier: newTier,
    firstClearRewarded: prev.firstClearRewarded || explorationTokenGranted,
    quizAttempts: prev.quizAttempts + 1,
  }
  story.progress[book.id] = nextProgress
  story.lastBookId = book.id
  if (explorationTokenGranted) story.explorationTokens = (story.explorationTokens | 0) + 1

  return {
    save: { ...save, storybook: story, stars: save.stars + coinsEarned },
    grade: { correctCount, stars, coinsEarned, firstClear, explorationTokenGranted },
  }
}

/** 记录一次阅读（进入并读完一遍） */
export function markRead(save: SaveData, bookId: string): SaveData {
  const base = save.storybook ?? createStorybookSave()
  const prev = base.progress[bookId] ?? createBookProgress()
  return {
    ...save,
    storybook: {
      ...base,
      lastBookId: bookId,
      progress: {
        ...base.progress,
        [bookId]: { ...prev, readCount: prev.readCount + 1 },
      },
    },
  }
}

/**
 * 记录一次真实录音完成，并发放一次性录音奖励。
 * blobKey 由录音服务生成，音频本体存 IndexedDB。
 */
export function recordPractice(
  save: SaveData,
  meta: { id: string; bookId: string; sentenceIndex: number; createdAt: string; durationSec: number; blobKey: string; mimeType: string },
): { save: SaveData; coinsEarned: number } {
  const base = save.storybook ?? createStorybookSave()
  const prev = base.progress[meta.bookId] ?? createBookProgress()
  const coinsEarned = prev.recordingRewarded ? 0 : 1
  const nextProgress: StoryBookProgress = { ...prev, recordingRewarded: true }
  return {
    save: {
      ...save,
      stars: save.stars + coinsEarned,
      storybook: {
        ...base,
        progress: { ...base.progress, [meta.bookId]: nextProgress },
        recordings: [...base.recordings, meta],
      },
    },
    coinsEarned,
  }
}

/** 删除录音元数据（音频本体由调用方从 IndexedDB 删除） */
export function removeRecordingMeta(save: SaveData, id: string): SaveData {
  const base = save.storybook
  if (!base) return save
  return { ...save, storybook: { ...base, recordings: base.recordings.filter((r) => r.id !== id) } }
}
