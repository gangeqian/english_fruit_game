import { isSpeechAvailable, stop } from '../../learning/speech'
import { STORY_SENTENCE_AUDIO } from '../data/storyAudioMap'

/** 语速档位：底层不支持变速时优雅降级为 1x */
export const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const
export type StorySpeed = (typeof SPEED_OPTIONS)[number]

/** 绘本音频与企业词库音频共用浏览器的单元素复用策略，避免频繁 new Audio 导致静默失败 */
let storyAudio: HTMLAudioElement | null = null

function stopCustom(): void {
  if (storyAudio) {
    try {
      storyAudio.pause()
      storyAudio.currentTime = 0
      storyAudio.onended = null
      storyAudio.onerror = null
    } catch {
      /* 忽略 */
    }
  }
}

/** 停止绘本相关所有音频（句子、单词、自定义音频） */
export function stopStoryAudio(): void {
  stopCustom()
  stop()
}

interface SpeakOutcome {
  ok: boolean
  message?: string
  /** 语音播放结束的 Promise（可支撑逐句自动播放） */
  ended: Promise<void>
}

/** 句子原文对应的内置音频地址，无内置音频时返回 null */
export function sentenceAudioUrl(text: string): string | null {
  return STORY_SENTENCE_AUDIO[text] ?? null
}

function englishVoice(): SpeechSynthesisVoice | undefined {
  try {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.lang?.toLowerCase().startsWith('en-us')) ??
      voices.find((v) => v.lang?.toLowerCase().startsWith('en'))
    )
  } catch {
    return undefined
  }
}

/** 浏览器语音合成兜底：内置音频缺失或加载失败时使用 */
function speakViaTTS(text: string, rate: StorySpeed): SpeakOutcome {
  if (!isSpeechAvailable()) {
    return {
      ok: false,
      message: '这台设备暂时没有英语发音能力，可以继续看句子学习',
      ended: Promise.resolve(),
    }
  }
  try {
    const synth = window.speechSynthesis
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = rate
    u.pitch = 1.05
    u.volume = 1
    const voice = englishVoice()
    if (voice) u.voice = voice
    const ended = new Promise<void>((resolve) => {
      u.onend = () => resolve()
      u.onerror = () => resolve()
    })
    synth.speak(u)
    return { ok: true, ended }
  } catch {
    return { ok: false, message: '播放失败，请稍后重试', ended: Promise.resolve() }
  }
}

/** 播放一个音频地址（内置句子或家长自定义），支持变速；失败回退语音合成 */
function playAudio(url: string, rate: StorySpeed, fallbackText: string): SpeakOutcome {
  stopStoryAudio()
  if (typeof Audio === 'undefined') return speakViaTTS(fallbackText, rate)
  const ended = new Promise<void>((resolve) => {
    try {
      if (!storyAudio) storyAudio = new Audio()
      const audio = storyAudio
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        resolve()
      }
      const fail = () => {
        if (settled) return
        settled = true
        speakViaTTS(fallbackText, rate)
        resolve()
      }
      audio.onended = finish
      audio.onerror = fail
      audio.src = url
      audio.playbackRate = rate
      audio.currentTime = 0
      const p = audio.play()
      if (p && typeof p.catch === 'function') p.catch(fail)
    } catch {
      speakViaTTS(fallbackText, rate)
      resolve()
    }
  })
  return { ok: true, ended }
}

/**
 * 朗读句子：优先播放内置音频（随包发布，不依赖设备语音能力），
 * 内置音频缺失或加载失败时回退浏览器语音合成。
 */
export function speakSentence(text: string, rate: StorySpeed = 1): SpeakOutcome {
  const url = sentenceAudioUrl(text)
  if (url) return playAudio(url, rate, text)
  return speakViaTTS(text, rate)
}

/**
 * 播放家长自定义 MP3（Blob URL）。支持播放速率；失败时回退语音合成。
 */
export function playCustomAudio(blobUrl: string, rate: StorySpeed, fallbackText: string): SpeakOutcome {
  return playAudio(blobUrl, rate, fallbackText)
}

/** 从 IndexedDB 读取自定义音频并生成 Blob URL，调用方负责 revokeObjectURL */
export async function customAudioUrl(
  getBlob: (key: string) => Promise<Blob | null>,
  key: string,
): Promise<string | null> {
  try {
    const blob = await getBlob(key)
    return blob ? URL.createObjectURL(blob) : null
  } catch {
    return null
  }
}
