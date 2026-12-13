import type { PracticeType, WordAttempt, WordRecord } from '../types'
import { addDays, nextStage, reviewInterval } from '../utils/date'

export function createRecord(wordId: string, date: string): WordRecord {
  return {
    wordId,
    firstSeen: date,
    practiceCount: 0,
    firstSubmitCorrect: null,
    usedHint: false,
    independentSuccessDates: [],
    independentSuccessCount: 0,
    reviewStage: 0,
    nextReviewDate: null,
    recentHard: false,
    familiar: false,
    browseCount: 0,
    typeStats: {},
  }
}

/**
 * 独立配对成功的三个必要条件：
 * 1. 本局第一次提交就正确
 * 2. 没用语义提示或缩小候选提示
 * 3. 提交时至少还有两个有效中文候选
 */
export function isIndependentSuccess(a: WordAttempt): boolean {
  return a.firstSubmitCorrect && !a.usedHint && a.candidateCountAtSubmit >= 2
}

/**
 * 把一局结果并入学习记录。纯函数，不修改入参。
 * 同一天重复独立成功不推进跨日阶段。
 */
export function applyAttempts(
  records: Record<string, WordRecord>,
  attempts: WordAttempt[],
  date: string,
): Record<string, WordRecord> {
  const next: Record<string, WordRecord> = { ...records }
  for (const a of attempts) {
    const rec = next[a.wordId] ? { ...next[a.wordId] } : createRecord(a.wordId, date)
    rec.practiceCount += 1
    if (rec.firstSubmitCorrect === null) rec.firstSubmitCorrect = a.firstSubmitCorrect
    if (a.usedHint) rec.usedHint = true

    // 按练习类型分别累计表现，不影响跨类型共享的复习阶段
    const pt: PracticeType = a.practiceType ?? 'en-to-zh'
    const stats = { ...(rec.typeStats ?? {}) }
    const prev = stats[pt] ?? { count: 0, firstCorrect: 0 }
    stats[pt] = {
      count: prev.count + 1,
      firstCorrect: prev.firstCorrect + (a.firstSubmitCorrect ? 1 : 0),
    }
    rec.typeStats = stats

    const correct = a.firstSubmitCorrect
    const independent = isIndependentSuccess(a)

    if (!correct || a.usedHint) {
      // 配错或用过提示：进入近期困难队列，安排次日复习
      rec.recentHard = true
      rec.nextReviewDate = addDays(date, 1)
    } else {
      // 做对：可移出近期困难队列，但保留次日复习机会
      if (rec.recentHard) rec.recentHard = false
      if (independent) {
        // 累计独立答对次数：同一天也累加，满两次即熟悉，不必隔天
        rec.independentSuccessCount = (rec.independentSuccessCount ?? 0) + 1
        if (rec.independentSuccessCount >= 2) rec.familiar = true
        // 跨日复习阶段仍按不同日期推进，保持原来的间隔节奏
        if (!rec.independentSuccessDates.includes(date)) {
          rec.independentSuccessDates.push(date)
          if (rec.independentSuccessDates.length === 1) {
            rec.reviewStage = 1
            rec.nextReviewDate = addDays(date, 1)
          } else {
            const prev = rec.independentSuccessDates[rec.independentSuccessDates.length - 2]
            if (prev < date) {
              rec.reviewStage = nextStage(rec.reviewStage)
              rec.nextReviewDate = addDays(date, reviewInterval(rec.reviewStage))
            }
          }
        }
      } else if (!rec.nextReviewDate) {
        // 最后唯一候选等情形：照常切开，记作已练习但不算独立成功
        rec.nextReviewDate = addDays(date, 1)
      }
    }
    next[a.wordId] = rec
  }
  return next
}

/** 图鉴浏览与练习分开记录 */
export function markBrowsed(records: Record<string, WordRecord>, wordId: string, date: string): Record<string, WordRecord> {
  const rec = records[wordId] ? { ...records[wordId] } : createRecord(wordId, date)
  rec.browseCount += 1
  return { ...records, [wordId]: rec }
}

export function familiarCount(records: Record<string, WordRecord>): number {
  return Object.values(records).filter((r) => r.familiar).length
}

/** 到期复习词，按最早到期排序 */
export function dueWordIds(records: Record<string, WordRecord>, date: string): string[] {
  return Object.values(records)
    .filter((r) => !!r.nextReviewDate && r.nextReviewDate <= date)
    .sort((a, b) => (a.nextReviewDate ?? '').localeCompare(b.nextReviewDate ?? ''))
    .map((r) => r.wordId)
}

/** 图鉴状态 */
export type WordStatus = 'untouched' | 'due' | 'practiced' | 'familiar'
export function wordStatus(rec: WordRecord | undefined, date: string): WordStatus {
  if (!rec) return 'untouched'
  if (rec.familiar) return 'familiar'
  if (rec.nextReviewDate && rec.nextReviewDate <= date) return 'due'
  if (rec.practiceCount > 0) return 'practiced'
  return 'untouched'
}
