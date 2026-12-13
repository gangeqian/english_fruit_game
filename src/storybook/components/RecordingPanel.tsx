import { useEffect, useRef, useState } from 'react'
import type { StoryRecordingMeta } from '../types'
import {
  isRecordingSupported,
  isSecureContextForRecording,
  makeRecordingKey,
  startRecording,
  type RecordingSession,
} from '../services/recorder'
import { deleteBlob, getBlob } from '../services/idb'

interface Props {
  bookId: string
  sentenceIndex: number
  label: string
  existing?: StoryRecordingMeta
  onRecorded: (meta: StoryRecordingMeta) => void
  onDelete: (id: string) => void
  onClose: () => void
}

/** 跟读录音面板：权限/开始/停止/回放/重录/删除，全程处理不支持与拒绝 */
export default function RecordingPanel({
  bookId, sentenceIndex, label, existing, onRecorded, onDelete, onClose,
}: Props) {
  const [status, setStatus] = useState<'idle' | 'recording' | 'saved' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [duration, setDuration] = useState(existing?.durationSec ?? 0)
  const [playUrl, setPlayUrl] = useState<string | null>(null)
  const sessionRef = useRef<RecordingSession | null>(null)
  const timerRef = useRef<number | null>(null)

  const canRecord = isRecordingSupported() && isSecureContextForRecording()

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
      sessionRef.current?.cancel()
      if (playUrl) URL.revokeObjectURL(playUrl)
    }
  }, [playUrl])

  const start = async () => {
    setMessage('')
    setStatus('recording')
    const blobKey = makeRecordingKey(bookId, sentenceIndex)
    try {
      const session = await startRecording(blobKey)
      sessionRef.current = session
      setDuration(0)
      timerRef.current = window.setInterval(() => {
        setDuration((d) => Math.round((d + 0.1) * 10) / 10)
      }, 100)
      setMessage('正在录音，读完点「停止」')
    } catch (e) {
      setStatus('error')
      setMessage(e instanceof Error ? e.message : '无法开始录音')
    }
  }

  const stop = async () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current)
    try {
      const res = await sessionRef.current?.stop()
      sessionRef.current = null
      if (!res) throw new Error('录音会话已结束')
      setDuration(res.durationSec)
      setStatus('saved')
      setMessage('录音已保存')
      onRecorded({
        id: `meta_${Date.now()}`,
        bookId,
        sentenceIndex,
        createdAt: new Date().toISOString(),
        durationSec: res.durationSec,
        blobKey: res.blobKey,
        mimeType: res.mimeType,
      })
    } catch (e) {
      setStatus('error')
      setMessage(e instanceof Error ? e.message : '保存录音失败')
    }
  }

  const replay = async () => {
    const target = existing?.blobKey
    if (!target) {
      setMessage('还没有可回放的录音')
      return
    }
    try {
      const blob = await getBlob(target)
      if (!blob) {
        setMessage('录音文件丢失，请重新录制')
        return
      }
      if (playUrl) URL.revokeObjectURL(playUrl)
      const url = URL.createObjectURL(blob)
      setPlayUrl(url)
      const audio = new Audio(url)
      void audio.play().catch(() => setMessage('回放失败，请重试'))
    } catch {
      setMessage('回放失败，请重试')
    }
  }

  const remove = async () => {
    if (existing) {
      try { await deleteBlob(existing.blobKey) } catch { /* 忽略删除失败 */ }
      onDelete(existing.id)
    }
    if (playUrl) URL.revokeObjectURL(playUrl)
    setPlayUrl(null)
    setStatus('idle')
    setDuration(0)
    setMessage('录音已删除')
  }

  return (
    <div className="drawer-mask" onClick={onClose} role="presentation">
      <div className="word-drawer record-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="跟读录音">
        <button className="drawer-close" onClick={onClose} aria-label="关闭">×</button>
        <span className="drawer-category">跟读练习</span>
        <h3>{label}</h3>
        {!canRecord && (
          <div className="record-warn">
            当前环境无法录音：{!isRecordingSupported() ? '浏览器不支持录音' : '录音需要 HTTPS 安全环境'}
          </div>
        )}
        <div className={`record-orb ${status === 'recording' ? 'active' : ''}`} aria-hidden="true">🎤</div>
        {status === 'recording' && <p className="record-timer">录音中… {duration.toFixed(1)} 秒</p>}
        {status === 'saved' && <p className="record-timer">已录 {duration.toFixed(1)} 秒</p>}
        {message && <p className="record-msg">{message}</p>}
        <div className="drawer-actions">
          {status !== 'recording' && (
            <button className="soft-btn" disabled={!canRecord} onClick={start}>● 开始录音</button>
          )}
          {status === 'recording' && (
            <button className="soft-btn" onClick={stop}>■ 停止</button>
          )}
          <button className="soft-btn quiet" disabled={!existing} onClick={replay}>▶ 回放</button>
        </div>
        <div className="drawer-actions">
          <button className="text-btn" disabled={!existing} onClick={remove}>🗑 删除录音</button>
          <button className="text-btn" onClick={onClose}>完成</button>
        </div>
      </div>
    </div>
  )
}
