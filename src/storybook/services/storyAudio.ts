import { isSpeechAvailable, stop } from '../../learning/speech'

/** 语速档位：底层不支持变速时优雅降级为 1x */
export const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const
export type StorySpeed = (typeof SPEED_OPTIONS)[number]

let storyAudio: HTMLAudioElement | null = null

function stopCustom(): void {
  if (storyAudio) {
    try {
      storyAudio.pause()
      storyAudio.currentTime = 0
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

/**
 * 用语音合成朗读句子，支持语速。
 * 处理：语音列表为空、首次播放限制、onerror、不支持 SpeechSynthesis。
 */
export function speakSentence(text: string, rate: StorySpeed = 1): SpeakOutcome {
  stopStoryAudio()
  if (!isSpeechAvailable()) {
    return {
      ok: false,
      message: '这台设备暂时没有英语发音能力，可以继续看句子学习',
      ended: Promise.resolve(),
    }
  }
  try {
    const synth = window.speechSynthesis
    // 部分浏览器首次 getVoices() 为空，需等待 voiceschanged；这里不阻塞，先朗读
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

/**
 * 播放家长自定义 MP3（Blob URL）。支持播放速率；失败时回退语音合成。
 */
export function playCustomAudio(blobUrl: string, rate: StorySpeed, fallbackText: string): SpeakOutcome {
  stopStoryAudio()
  if (typeof Audio === 'undefined') return speakSentence(fallbackText, rate)
  const ended = new Promise<void>((resolve) => {
    try {
      if (!storyAudio) {
        storyAudio = new Audio()
        storyAudio.addEventListener('ended', () => resolve(), { once: true })
        storyAudio.addEventListener('error', () => resolve(), { once: true })
      }
      storyAudio.src = blobUrl
      storyAudio.playbackRate = rate
      storyAudio.currentTime = 0
      const p = storyAudio.play()
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          speakSentence(fallbackText, rate)
          resolve()
        })
      }
    } catch {
      speakSentence(fallbackText, rate)
      resolve()
    }
  })
  return { ok: true, ended }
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
