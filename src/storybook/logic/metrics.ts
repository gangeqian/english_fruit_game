import type { StoryMetrics } from '../types'

/**
 * 儿童英语高频词表（Dolch Sight Words 思路的精简集合），用于估算高频词占比与生词量。
 * 这里只做"难度参考指标"，不代表 Lexile / CEFR 等任何国际标准认证。
 */
export const HIGH_FREQUENCY_WORDS = new Set(
  `a an the and or but is are am was were be been being do does did done have has had
   i you he she it we they me him her us them my your his its our their this that these those
   in on at to for with from of by up down out over under into onto here there where
   one two three four five six seven eight nine ten big little small red yellow blue green
   orange good happy sad new old yes no not so very too can can't cannot will would should
   let's it's i'm don't what who how why when which about after before then now again
   see look see saw look like likes liked go goes went come comes came get gets got give gives
   make makes made play plays played run runs jump jumps like likes help helps find finds
   is are the a an and or is it my we you they he she friend friends mom dad
   mommy daddy the a is are can see look like love eat drink sleep walk fly swim jump run
   mommy daddy baby boy girl mom dad family mommy daddy`.split(/\s+/).filter(Boolean),
)

/** 句型复杂度标记词：连接词、从句引导词、顺序词 */
const COMPLEXITY_MARKERS = new Set(
  `because so but and then when while after before although if though since
   who which that what where why how first next finally suddenly slowly quickly
   however maybe thought knew said told asked wanted decided hoped`.split(/\s+/).filter(Boolean),
)

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

/** 把故事文本拆成句子（英文句末标点） */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** 句型归一化：用于估算重复句型比例（去掉具体名词，只保留结构骨架长度档位） */
function sentenceShape(sentence: string): string {
  const ws = words(sentence)
  // 以长度档（每 2 词一档）+ 是否含连接词作为结构标识
  const bucket = Math.floor(ws.length / 2)
  const hasMarker = ws.some((w) => COMPLEXITY_MARKERS.has(w)) ? 'c' : 's'
  const question = sentence.includes('?') ? 'q' : '.'
  return `${hasMarker}${bucket}${question}`
}

/**
 * 由故事文本计算难度指标。纯函数，可被测试与内容构建脚本复用。
 */
export function computeMetrics(storyText: string, targetWordEn: string[] = []): StoryMetrics {
  const sentences = splitSentences(storyText)
  const allWords = words(storyText)
  const uniqueWords = new Set(allWords)
  const targetSet = new Set(targetWordEn.map((w) => w.toLowerCase()))

  const wordCount = allWords.length
  const sentenceCount = sentences.length
  const avgSentenceLength = sentenceCount > 0 ? wordCount / sentenceCount : 0
  const highCount = allWords.filter((w) => HIGH_FREQUENCY_WORDS.has(w)).length
  const highFrequencyRatio = wordCount > 0 ? highCount / wordCount : 0

  // 生词：既非高频词、也非目标词的词种
  const newWordCount = [...uniqueWords].filter(
    (w) => !HIGH_FREQUENCY_WORDS.has(w) && !targetSet.has(w),
  ).length

  // 句型复杂度：含连接词/从句标记的句子比例，叠加平均句长的温和加成
  const complexSentences = sentences.filter((s) =>
    words(s).some((w) => COMPLEXITY_MARKERS.has(w)),
  ).length
  const complexityBySentence = sentenceCount > 0 ? complexSentences / sentenceCount : 0
  const lengthBonus = Math.min(1, avgSentenceLength / 12)
  const sentenceComplexity = Math.min(1, complexityBySentence * 0.7 + lengthBonus * 0.3)

  // 重复句型比例：出现多次的句型骨架占句子数的比例
  const shapes = sentences.map(sentenceShape)
  const shapeCounts = new Map<string, number>()
  shapes.forEach((s) => shapeCounts.set(s, (shapeCounts.get(s) ?? 0) + 1))
  const repeated = [...shapeCounts.values()].filter((c) => c > 1).reduce((a, b) => a + b, 0)
  const repetitionRatio = sentenceCount > 0 ? repeated / sentenceCount : 0

  return {
    wordCount,
    sentenceCount,
    avgSentenceLength: round2(avgSentenceLength),
    highFrequencyRatio: round2(highFrequencyRatio),
    newWordCount,
    sentenceComplexity: round2(sentenceComplexity),
    repetitionRatio: round2(repetitionRatio),
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** 各级别的难度参考带（用于校验逐级递进；非国际认证） */
export const LEVEL_BANDS: Record<
  string,
  { minAvg: number; maxAvg: number; minWords: number; maxWords: number }
> = {
  AA: { minAvg: 3.0, maxAvg: 4.0, minWords: 14, maxWords: 22 },
  A: { minAvg: 4.5, maxAvg: 5.5, minWords: 26, maxWords: 33 },
  B: { minAvg: 5.3, maxAvg: 6.7, minWords: 40, maxWords: 52 },
  C: { minAvg: 6.2, maxAvg: 7.8, minWords: 55, maxWords: 68 },
  D: { minAvg: 7.0, maxAvg: 8.5, minWords: 72, maxWords: 86 },
  E: { minAvg: 7.2, maxAvg: 9.0, minWords: 85, maxWords: 100 },
  F: { minAvg: 6.7, maxAvg: 9.5, minWords: 100, maxWords: 118 },
  G: { minAvg: 7.4, maxAvg: 8.6, minWords: 115, maxWords: 140 },
}
