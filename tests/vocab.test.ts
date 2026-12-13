import { describe, expect, it } from 'vitest'
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { VOCAB, VOCAB_BY_ID, WORDS_BY_LEVEL } from '../src/data/vocab'
import { CATEGORIES } from '../src/types'
import type { Category } from '../src/types'
import { isSolvable } from '../src/learning/question'

const AUDIO_DIR = resolve(process.cwd(), 'public/audio')

const QUOTAS: Record<Category, number> = {
  '日常动作与交流': 75,
  '想法、意愿与感受': 35,
  '性质、状态与比较': 58,
  '时间、频率与顺序': 35,
  '空间、方向与位置': 25,
  '数量、范围与逻辑关系': 45,
  '生活、学校与故事常见名词': 87,
}
const TOTAL = 360

describe('词库校验', () => {
  it('恰好 360 个词条', () => {
    expect(VOCAB).toHaveLength(TOTAL)
  })

  it('英文词形全部唯一', () => {
    expect(new Set(VOCAB.map((w) => w.en)).size).toBe(TOTAL)
  })

  it('ID 全部唯一且格式正确', () => {
    expect(new Set(VOCAB.map((w) => w.id)).size).toBe(TOTAL)
    for (const w of VOCAB) {
      expect(w.id).toBe(`w_${w.en.toLowerCase()}`)
    }
  })

  it('中文答案全部唯一', () => {
    const zh = VOCAB.map((w) => w.zh)
    expect(new Set(zh).size).toBe(TOTAL)
  })

  it('七个主分类配额准确', () => {
    for (const c of CATEGORIES) {
      expect(VOCAB.filter((w) => w.category === c)).toHaveLength(QUOTAS[c])
    }
  })

  it('必填字段齐全且不含失效资源', () => {
    for (const w of VOCAB) {
      expect(w.meaning.length).toBeGreaterThan(0)
      expect(w.zh.length).toBeGreaterThan(0)
      expect(w.example.length).toBeGreaterThan(0)
      expect(w.exampleZh.length).toBeGreaterThan(0)
      expect(w.hint.length).toBeGreaterThan(0)
      expect(['basic', 'core', 'extended']).toContain(w.level)
      // 内置音频随词库绑定，指向相对路径的本地文件
      expect(w.audio).toBe(`./audio/${w.id}.mp3`)
      expect(w.exampleAudio).toBe(`./audio/${w.id}_ex.mp3`)
      expect(w.image).toBeUndefined()
    }
  })

  it('语义提示不直接暴露中文答案', () => {
    for (const w of VOCAB) {
      expect(w.hint.includes(w.zh)).toBe(false)
    }
  })

  it('三档难度各自至少 12 词', () => {
    expect(WORDS_BY_LEVEL.basic.length).toBeGreaterThanOrEqual(12)
    expect(WORDS_BY_LEVEL.core.length).toBeGreaterThanOrEqual(12)
    expect(WORDS_BY_LEVEL.extended.length).toBeGreaterThanOrEqual(12)
  })

  it('默认四词存在且可解', () => {
    const ids = ['w_bring', 'w_both', 'w_ready', 'w_again']
    const words = ids.map((id) => VOCAB_BY_ID[id])
    expect(words.every(Boolean)).toBe(true)
    expect(isSolvable(words)).toBe(true)
    expect(words.every((w) => w.level === 'core')).toBe(true)
  })

  it('三个难度档都能组成可解的一局', () => {
    for (const level of ['basic', 'core', 'extended'] as const) {
      const pool = WORDS_BY_LEVEL[level]
      let found = false
      for (let i = 0; i < pool.length && !found; i++) {
        for (let j = i + 1; j < pool.length && !found; j++) {
          for (let k = j + 1; k < pool.length && !found; k++) {
            for (let l = k + 1; l < pool.length; l++) {
              if (isSolvable([pool[i], pool[j], pool[k], pool[l]])) {
                found = true
                break
              }
            }
          }
        }
      }
      expect(found, `${level} 档应能凑出可解局`).toBe(true)
    }
  })

  it('易错词字段符合方案要求', () => {
    expect(VOCAB_BY_ID.w_both.zh).toBe('两个都')
    expect(VOCAB_BY_ID.w_both.example).toBe('I like both.')
    expect(VOCAB_BY_ID.w_again.zh).toBe('再一次')
    expect(VOCAB_BY_ID.w_again.example).toBe('Try again.')
    expect(VOCAB_BY_ID.w_need.zh).toBe('需要')
    expect(VOCAB_BY_ID.w_need.example).toBe('I need an umbrella.')
    expect(VOCAB_BY_ID.w_still.zh).toBe('仍然')
    expect(VOCAB_BY_ID.w_still.collocation).toBe('still here')
    expect(VOCAB_BY_ID.w_right.zh).toBe('右边')
    expect(VOCAB_BY_ID.w_right.collocation).toBe('turn right')
    expect(VOCAB_BY_ID.w_before.example).toBe('Wash your hands before lunch.')
  })

  it('抽查 20 个抽象词与多义词的义项一致性', () => {
    const samples = [
      'get', 'take', 'leave', 'hard', 'light', 'right', 'left', 'back',
      'first', 'late', 'book', 'name', 'order', 'mind', 'mean', 'still',
      'before', 'need', 'both', 'again',
    ]
    for (const en of samples) {
      const w = VOCAB_BY_ID[`w_${en}`]
      expect(w, `${en} 应存在`).toBeDefined()
      expect(w.meaning.length).toBeGreaterThan(0)
      expect(w.example.toLowerCase()).toContain(en)
      expect(w.hint.length).toBeGreaterThan(4)
    }
  })

  it('每条词条的单词与例句音频均已落盘且非空', () => {
    for (const w of VOCAB) {
      for (const rel of [w.audio!, w.exampleAudio!]) {
        const path = resolve(process.cwd(), 'public', rel.replace(/^\//, ''))
        expect(existsSync(path), `${w.id} 缺少音频 ${rel}`).toBe(true)
        expect(statSync(path).size, `${w.id} 音频为空 ${rel}`).toBeGreaterThan(1000)
      }
    }
    expect(AUDIO_DIR).toBeTruthy()
  })
})
