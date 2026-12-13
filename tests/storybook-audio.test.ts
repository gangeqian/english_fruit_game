import { describe, expect, it } from 'vitest'
import { STORY_BOOKS } from '../src/storybook/data/books'
import { STORY_SENTENCE_AUDIO } from '../src/storybook/data/storyAudioMap'
import { sentenceAudioUrl } from '../src/storybook/services/storyAudio'

describe('绘本内置音频映射', () => {
  it('每本书的每个句子都有内置音频', () => {
    for (const book of STORY_BOOKS) {
      for (const sentence of book.sentences) {
        const url = STORY_SENTENCE_AUDIO[sentence]
        expect(url, `${book.id} 缺音频：${sentence}`).toBeTruthy()
        expect(url, `${book.id} 音频路径应为相对路径`).toMatch(/^\.\/audio\/story\/s_\d{4}_[0-9a-f]{12}\.mp3$/)
      }
    }
  })

  it('sentenceAudioUrl 命中内置音频，未知句子返回 null', () => {
    const first = STORY_BOOKS[0].sentences[0]
    expect(sentenceAudioUrl(first)).toBe(STORY_SENTENCE_AUDIO[first])
    expect(sentenceAudioUrl('this sentence does not exist in any book')).toBeNull()
  })

  it('映射表条目数与去重句子数一致', () => {
    const unique = new Set(STORY_BOOKS.flatMap((b) => b.sentences))
    expect(Object.keys(STORY_SENTENCE_AUDIO).length).toBe(unique.size)
  })
})
