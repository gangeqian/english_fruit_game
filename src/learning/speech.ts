import type { WordEntry } from '../types'

export interface SpeechResult {
  ok: boolean
  message?: string
}

let activeUtterance: SpeechSynthesisUtterance | null = null
/** 全局复用一个 audio 元素。移动端/微信里频繁 new Audio() 会导致后续 play() 静默失败 */
let sharedAudio: HTMLAudioElement | null = null
/** 已确认加载失败的音频地址，避免每次重听都重复请求 */
const audioFailures = new Set<string>()
/** 标记当前播放请求，避免上一次的异步失败回调误伤下一次播放 */
let playToken = 0

function engine(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null
  if (typeof window.speechSynthesis === 'undefined') return null
  return window.speechSynthesis
}

export function isSpeechAvailable(): boolean {
  return engine() !== null && typeof window.SpeechSynthesisUtterance !== 'undefined'
}

/** 切换单词时立即停止上一段语音，避免叠音 */
export function stop(): void {
  const synth = engine()
  if (synth) {
    try {
      synth.cancel()
    } catch {
      /* 某些浏览器在快速切换时会抛错，忽略 */
    }
  }
  if (sharedAudio) {
    try {
      sharedAudio.pause()
      sharedAudio.currentTime = 0
    } catch {
      /* 忽略 */
    }
  }
  activeUtterance = null
}

function englishVoice(): SpeechSynthesisVoice | undefined {
  const synth = engine()
  if (!synth) return undefined
  try {
    const voices = synth.getVoices()
    return (
      voices.find((v) => v.lang?.toLowerCase().startsWith('en-us')) ??
      voices.find((v) => v.lang?.toLowerCase().startsWith('en'))
    )
  } catch {
    return undefined
  }
}

function speak(text: string, rate: number, volume: number): SpeechResult {
  const synth = engine()
  if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
    return { ok: false, message: '这台设备暂时不能发音，可以看着单词继续配对' }
  }
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = rate
    u.pitch = 1.05
    u.volume = volume
    const voice = englishVoice()
    if (voice) u.voice = voice
    u.onend = () => {
      if (activeUtterance === u) activeUtterance = null
    }
    u.onerror = () => {
      if (activeUtterance === u) activeUtterance = null
    }
    activeUtterance = u
    synth.speak(u)
    return { ok: true }
  } catch {
    return { ok: false, message: '这台设备暂时不能发音，可以看着单词继续配对' }
  }
}

/**
 * 播放内置音频。成功返回 true；文件缺失或加载失败返回 false 由调用方回退。
 * 全程复用一个 audio 元素：移动端和微信里反复 new Audio() 会让后续 play() 静默失败，
 * 表现为「读着读着就没声音」。复用元素并在每次播放前复位，能稳定持续发声。
 */
function playLocalAudio(url: string, volume: number, onFail: () => void): boolean {
  if (!url || audioFailures.has(url) || typeof Audio === 'undefined') return false
  try {
    const fresh = !sharedAudio
    if (fresh) {
      sharedAudio = new Audio()
      // 事件监听只绑定一次：复用元素时避免每次播放都累积监听器
      sharedAudio.addEventListener('ended', () => { playToken++ })
    }
    const audio = sharedAudio!
    // dataset 记住我们设置的相对地址，避免与 audio.src 的绝对地址比较出错
    const sameSource = audio.dataset.src === url
    if (!sameSource) {
      audio.dataset.src = url
      audio.src = url
      audio.load()
    } else {
      try { audio.currentTime = 0 } catch { /* 忽略 */ }
    }
    audio.volume = volume

    // error 与 play() reject 可能都触发，用 token 保证只对本次播放回退一次
    const token = ++playToken
    let settled = false
    const fail = () => {
      if (settled || playToken !== token) return
      settled = true
      audioFailures.add(url)
      onFail()
    }
    const p = audio.play()
    if (p && typeof p.catch === 'function') p.catch(fail)
    return true
  } catch {
    audioFailures.add(url)
    return false
  }
}

/** 优先播放随词库内置的单词音频，失败回退语音合成 */
export function playWord(entry: WordEntry): SpeechResult {
  stop()
  if (entry.audio && playLocalAudio(entry.audio, 1, () => speak(entry.en, 0.82, 1))) {
    return { ok: true }
  }
  return speak(entry.en, 0.82, 1)
}

/** 优先播放随词库内置的例句音频，失败回退语音合成 */
export function playExample(entry: WordEntry): SpeechResult {
  stop()
  if (entry.exampleAudio && playLocalAudio(entry.exampleAudio, 0.95, () => speak(entry.example, 0.86, 0.95))) {
    return { ok: true }
  }
  return speak(entry.example, 0.86, 0.95)
}

/** 轻量合成音效，音量明显低于英语发音 */
let audioCtx: AudioContext | null = null
export function playSfx(kind: 'success' | 'wrong' | 'slice'): void {
  if (typeof window === 'undefined') return
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    const ctx = audioCtx
    if (ctx.state === 'suspended') void ctx.resume()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const now = ctx.currentTime
    if (kind === 'success') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(660, now)
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.12)
      gain.gain.setValueAtTime(0.06, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.2)
      return
    } else if (kind === 'wrong') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(300, now)
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.14)
      gain.gain.setValueAtTime(0.045, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.22)
      return
    } else {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(520, now)
      gain.gain.setValueAtTime(0.04, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.12)
    }
  } catch {
    /* 音效失败不影响游戏 */
  }
}
