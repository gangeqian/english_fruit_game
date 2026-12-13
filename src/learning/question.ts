import { VOCAB_BY_ID, WORDS_BY_LEVEL } from '../data/vocab'
import type { Level, SaveData, WordEntry } from '../types'
import { dueWordIds } from './records'

/** 默认难度首次开局固定四词 */
export const DEFAULT_WORD_IDS = ['w_bring', 'w_both', 'w_ready', 'w_again']

/** 语义冲突：中文答案相同，或属于同一义项冲突组 */
export function areConflicting(a: WordEntry, b: WordEntry): boolean {
  return a.zh === b.zh || (!!a.conflictGroup && a.conflictGroup === b.conflictGroup)
}

/**
 * 一局可解：指定数量的不同词。
 * strict=true（看英文选中文）要求中文唯一且两两语义不冲突；
 * strict=false（听音辨词）只要求英文 id 唯一，因为棋盘没有中文答案。
 */
export function isSolvable(words: WordEntry[], count = 4, strict = true): boolean {
  if (words.length !== count) return false
  if (new Set(words.map((w) => w.id)).size !== count) return false
  if (strict) {
    if (new Set(words.map((w) => w.zh)).size !== count) return false
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        if (areConflicting(words[i], words[j])) return false
      }
    }
  }
  return true
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface PickOptions {
  level: Level
  date: string
  /** 本局词数，默认 4；听音游戏用 10 */
  count?: number
  /** 是否要求中文唯一且语义不冲突；听音辨词无需中文答案，传 false */
  strict?: boolean
  /** 是否优先抽基础档简单词；听音游戏给一年级孩子用，传 true */
  preferBasic?: boolean
  /** 首次进入且未主动改难度时使用默认四词（仅 count=4 生效） */
  forceDefault?: boolean
  lastRoundWordIds?: string[]
  rng?: () => number
}

export interface PickResult {
  words: WordEntry[]
  containsNewWord: boolean
  containsDueReview: boolean
  isDefault: boolean
}

function uniqueById(words: WordEntry[]): WordEntry[] {
  const seen = new Set<string>()
  return words.filter((w) => {
    if (seen.has(w.id)) return false
    seen.add(w.id)
    return true
  })
}

/** 逐级扩大候选池：当前难度 → 核心 → 基础 → 拓展 → 全库；一年级优先基础档 */
function candidatePool(level: Level, preferBasic = false): WordEntry[] {
  const order: Level[] = preferBasic
    ? ['basic', 'core', 'extended']
    : level === 'core'
      ? ['core', 'basic', 'extended']
      : level === 'basic'
        ? ['basic', 'core', 'extended']
        : ['extended', 'core', 'basic']
  return uniqueById(order.flatMap((lv) => WORDS_BY_LEVEL[lv] ?? []))
}

export function pickWords(save: SaveData, opts: PickOptions): PickResult {
  const rng = opts.rng ?? Math.random
  const count = opts.count ?? 4
  const strict = opts.strict ?? true

  // 默认开局：首次且未主动改难度，固定四词（仅 4 词游戏）
  if (count === 4 && opts.forceDefault && !save.firstRoundDone) {
    const defaultWords = DEFAULT_WORD_IDS.map((id) => VOCAB_BY_ID[id]).filter(Boolean)
    if (isSolvable(defaultWords, 4, true)) {
      return { words: defaultWords, containsNewWord: true, containsDueReview: false, isDefault: true }
    }
  }

  const preferBasic = opts.preferBasic ?? false
  const pool = candidatePool(opts.level, preferBasic)
  const primary = preferBasic ? WORDS_BY_LEVEL.basic : (WORDS_BY_LEVEL[opts.level] ?? [])
  const primaryIds = new Set(primary.map((w) => w.id))
  const selected: WordEntry[] = []
  const usedIds = new Set<string>()

  const conflicts = (a: WordEntry, b: WordEntry) => strict && areConflicting(a, b)
  const tryAdd = (w: WordEntry | undefined): boolean => {
    if (!w || usedIds.has(w.id)) return false
    if (selected.some((s) => conflicts(s, w))) return false
    selected.push(w)
    usedIds.add(w.id)
    return true
  }

  // 1) 到期复习词与近期困难词，到期积压优先最早到期；10 词局放宽到 4 个
  const priorityQuota = Math.min(4, Math.floor(count / 2))
  const dueIds = dueWordIds(save.records, opts.date)
  const hardIds = Object.values(save.records)
    .filter((r) => r.recentHard)
    .sort((a, b) => (a.nextReviewDate ?? '9999').localeCompare(b.nextReviewDate ?? '9999'))
    .map((r) => r.wordId)
  const priorityIds = uniqueById([...dueIds, ...hardIds].map((id) => VOCAB_BY_ID[id]).filter(Boolean))
    .map((w) => w.id)
  let added = 0
  const basicIds = new Set((WORDS_BY_LEVEL.basic ?? []).map((w) => w.id))
  for (const id of shuffle(priorityIds, rng)) {
    if (added >= priorityQuota) break
    // 一年级优先时，难词的复习让位给基础词（复习机会仍保留，只是不在听音局）
    if (preferBasic && !basicIds.has(id)) continue
    if (tryAdd(VOCAB_BY_ID[id])) added++
  }

  // 2) 当前难度中还没练过的词；10 词局放宽到 6 个
  const unseenQuota = Math.min(6, Math.ceil(count * 0.6))
  const unseen = shuffle(
    pool.filter((w) => primaryIds.has(w.id) && !save.records[w.id]),
    rng,
  )
  added = 0
  for (const w of unseen) {
    if (added >= unseenQuota) break
    if (tryAdd(w)) added++
  }

  // 3) 已见词补齐；一年级优先时只在基础档内补，避免混入难词
  const fillPool = preferBasic ? (WORDS_BY_LEVEL.basic ?? []) : pool
  for (const w of shuffle(fillPool.filter((w) => !!save.records[w.id]), rng)) {
    if (selected.length >= count) break
    tryAdd(w)
  }

  // 4) 全池补齐（新档案见词不足或候选不足时放宽）
  for (const w of shuffle(fillPool, rng)) {
    if (selected.length >= count) break
    tryAdd(w)
  }

  // 尽量避免与上一局四词完全相同；符合复习条件的词允许连续出现
  const last = opts.lastRoundWordIds ?? []
  if (last.length === count && selected.length === count && selected.every((w) => last.includes(w.id))) {
    const idx = selected.findIndex((w) => !priorityIds.includes(w.id))
    const target = idx >= 0 ? idx : 0
    const rest = selected.filter((_, i) => i !== target)
    const replacement = shuffle(
      pool.filter((w) => !usedIds.has(w.id) && !rest.some((s) => conflicts(s, w))),
      rng,
    )[0]
    if (replacement) {
      selected[target] = replacement
    }
  }

  // 兜底：任意组合都冲突时，从全词库贪心补足
  if (!isSolvable(selected, count, strict)) {
    selected.length = 0
    usedIds.clear()
    for (const w of shuffle(fillPool, rng)) {
      if (selected.length >= count) break
      tryAdd(w)
    }
  }

  return {
    words: selected,
    containsNewWord: selected.some((w) => !save.records[w.id]),
    containsDueReview: selected.some((w) => {
      const r = save.records[w.id]
      return !!r?.nextReviewDate && r.nextReviewDate <= opts.date
    }),
    isDefault: false,
  }
}

/** 左右两列独立打乱 */
export function shuffledAnswers(words: WordEntry[], rng: () => number = Math.random): WordEntry[] {
  return shuffle(words, rng)
}
