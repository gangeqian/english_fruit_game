import { saveBlob } from './idb'

/** 选择当前浏览器可用的 MediaRecorder MIME 类型 */
export function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ]
  for (const m of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m
    } catch {
      /* 忽略不支持的类型 */
    }
  }
  return null
}

export function isRecordingSupported(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  )
}

/** 录音需要 HTTPS 或 localhost；给出清晰提示 */
export function isSecureContextForRecording(): boolean {
  if (typeof window === 'undefined') return false
  return window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1'
}

export interface RecordingSession {
  stop: () => Promise<{ blobKey: string; durationSec: number; mimeType: string }>
  cancel: () => void
}

/**
 * 开始录音：申请麦克风权限 → MediaRecorder 录制 → 停止时把 Blob 写入 IndexedDB。
 * 权限拒绝、MIME 不支持、非 HTTPS 都会 reject 带可读信息。
 */
export async function startRecording(blobKey: string): Promise<RecordingSession> {
  if (!isRecordingSupported()) {
    throw new Error('这台设备不支持录音，或浏览器未开放麦克风接口')
  }
  if (!isSecureContextForRecording()) {
    throw new Error('录音需要 HTTPS 安全环境（本地 localhost 除外），请使用安全连接')
  }
  const mimeType = pickMimeType()
  if (!mimeType) throw new Error('浏览器没有可用的录音格式，无法开始录音')

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (e) {
    const name = (e as { name?: string })?.name
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw new Error('麦克风权限被拒绝，请在浏览器设置里允许使用麦克风')
    }
    if (name === 'NotFoundError') throw new Error('没有检测到麦克风设备')
    throw new Error('无法打开麦克风，请检查设备或稍后重试')
  }

  const recorder = new MediaRecorder(stream, { mimeType })
  const chunks: BlobPart[] = []
  const startAt = Date.now()
  let cancelled = false

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }

  const stopped = new Promise<{ blobKey: string; durationSec: number; mimeType: string }>((resolve, reject) => {
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      if (cancelled) return
      try {
        const blob = new Blob(chunks, { type: mimeType })
        await saveBlob(blobKey, blob)
        resolve({ blobKey, durationSec: Math.max(0, (Date.now() - startAt) / 1000), mimeType })
      } catch (e) {
        reject(e instanceof Error ? e : new Error('保存录音失败'))
      }
    }
    recorder.onerror = () => reject(new Error('录音过程中出错'))
  })

  recorder.start()

  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
      return stopped
    },
    cancel: () => {
      cancelled = true
      if (recorder.state !== 'inactive') recorder.stop()
      stream.getTracks().forEach((t) => t.stop())
    },
  }
}

/** 生成唯一录音 Blob key */
export function makeRecordingKey(bookId: string, index: number): string {
  return `rec_${bookId}_${index}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}
