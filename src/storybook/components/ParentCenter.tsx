import { useRef, useState } from 'react'
import type { SaveData } from '../../types'
import { STORY_BOOKS } from '../data/books'
import { deleteBlob, getBlob, isIdbAvailable, saveBlob } from '../services/idb'
import { removeRecordingMeta } from '../logic/progress'

interface Props {
  save: SaveData
  onSave: (save: SaveData) => void
  onBack: () => void
}

/** 家长中心：录音清单 + 自定义 MP3 上传/试听/替换/恢复默认 */
export default function ParentCenter({ save, onSave, onBack }: Props) {
  const story = save.storybook
  const recordings = [...(story?.recordings ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const custom = story?.customAudio ?? []
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState<'recordings' | 'audio'>('recordings')
  const [uploadBook, setUploadBook] = useState(STORY_BOOKS[0].id)
  const [uploadScope, setUploadScope] = useState<'book' | 'sentence'>('book')
  const [uploadIndex, setUploadIndex] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  const playRecording = async (blobKey: string) => {
    try {
      const blob = await getBlob(blobKey)
      if (!blob) { setNotice('录音文件不存在，可能已被清理'); return }
      const audio = new Audio(URL.createObjectURL(blob))
      void audio.play().catch(() => setNotice('回放失败，请重试'))
    } catch {
      setNotice('回放失败，请重试')
    }
  }

  const removeRecording = (id: string, blobKey: string) => {
    void deleteBlob(blobKey).catch(() => undefined)
    onSave(removeRecordingMeta(save, id))
    setNotice('录音已删除')
  }

  const exportList = () => {
    const lines = [
      '# 绘本录音清单',
      `导出时间：${new Date().toLocaleString()}`,
      '',
      ...recordings.map((r) => {
        const book = STORY_BOOKS.find((b) => b.id === r.bookId)
        const label = r.sentenceIndex < 0 ? '整篇跟读' : `第 ${r.sentenceIndex + 1} 句`
        return `- ${book?.title ?? r.bookId} | ${label} | ${new Date(r.createdAt).toLocaleString()} | ${r.durationSec.toFixed(1)}s`
      }),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '绘本录音清单.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  const onUpload = async (file: File | undefined) => {
    if (!file) return
    if (!isIdbAvailable()) { setNotice('当前浏览器不支持本地音频存储'); return }
    if (!file.type.startsWith('audio/')) { setNotice('请选择音频文件（MP3 等）'); return }
    const key = uploadScope === 'book'
      ? `book:${uploadBook}`
      : `sentence:${uploadBook}:${uploadIndex}`
    const blobKey = `custom_${key.replace(/[:]/g, '_')}`
    try {
      await saveBlob(blobKey, file)
      const base = save.storybook!
      const others = base.customAudio.filter((c) => c.key !== key)
      onSave({
        ...save,
        storybook: {
          ...base,
          customAudio: [...others, { key, name: file.name, blobKey, updatedAt: new Date().toISOString() }],
        },
      })
      setNotice(`已替换「${key}」的音频`)
    } catch {
      setNotice('保存音频失败，请重试')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const restore = (key: string) => {
    const base = save.storybook!
    const target = base.customAudio.find((c) => c.key === key)
    if (target) void deleteBlob(target.blobKey).catch(() => undefined)
    onSave({ ...save, storybook: { ...base, customAudio: base.customAudio.filter((c) => c.key !== key) } })
    setNotice('已恢复默认音频')
  }

  const book = STORY_BOOKS.find((b) => b.id === uploadBook)!
  const uploadKey = uploadScope === 'book' ? `book:${uploadBook}` : `sentence:${uploadBook}:${uploadIndex}`
  const current = custom.find((c) => c.key === uploadKey)

  return (
    <div className="app-shell story-parent">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>家长中心</h2>
        <span className="level-tag">👨‍👩‍👧</span>
      </div>
      <div className="parent-tabs">
        <button className={tab === 'recordings' ? 'active' : ''} onClick={() => setTab('recordings')}>录音清单</button>
        <button className={tab === 'audio' ? 'active' : ''} onClick={() => setTab('audio')}>自定义音频</button>
      </div>
      {notice && <p className="parent-notice">{notice}</p>}

      {tab === 'recordings' ? (
        <div className="parent-section">
          <div className="parent-head">
            <strong>孩子的跟读录音（{recordings.length}）</strong>
            <button className="text-btn" onClick={exportList}>导出清单</button>
          </div>
          {recordings.length === 0 ? (
            <p className="empty-note">还没有录音记录。进入绘本点「跟读」即可录制。</p>
          ) : (
            <div className="recording-list">
              {recordings.map((r) => {
                const bk = STORY_BOOKS.find((b) => b.id === r.bookId)
                return (
                  <div className="recording-row" key={r.id}>
                    <div className="recording-info">
                      <strong>{bk?.title ?? r.bookId}</strong>
                      <small>{r.sentenceIndex < 0 ? '整篇跟读' : `第 ${r.sentenceIndex + 1} 句`} · {new Date(r.createdAt).toLocaleString()} · {r.durationSec.toFixed(1)}s</small>
                    </div>
                    <button className="soft-btn" onClick={() => void playRecording(r.blobKey)}>▶</button>
                    <button className="soft-btn quiet" onClick={() => removeRecording(r.id, r.blobKey)}>删除</button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="parent-section">
          <p className="extra-hint">为绘本替换自定义 MP3：可替换整篇朗读或某句发音；可随时试听与恢复默认。音频仅保存在本机。</p>
          <label className="field-label">选择绘本</label>
          <select className="field-select" value={uploadBook} onChange={(e) => { setUploadBook(e.target.value); setUploadIndex(0) }}>
            {STORY_BOOKS.map((b) => <option key={b.id} value={b.id}>{b.level} · {b.title}</option>)}
          </select>
          <div className="scope-row">
            <button className={`soft-btn ${uploadScope === 'book' ? 'active' : ''}`} onClick={() => setUploadScope('book')}>整篇</button>
            <button className={`soft-btn ${uploadScope === 'sentence' ? 'active' : ''}`} onClick={() => setUploadScope('sentence')}>单句</button>
          </div>
          {uploadScope === 'sentence' && (
            <select className="field-select" value={uploadIndex} onChange={(e) => setUploadIndex(Number(e.target.value))}>
              {book.sentences.map((s, i) => <option key={i} value={i}>第 {i + 1} 句：{s.slice(0, 40)}</option>)}
            </select>
          )}
          <div className="upload-current">
            {current ? <span>当前：{current.name}（自定义）</span> : <span>当前：默认音频</span>}
          </div>
          <input ref={fileRef} type="file" accept="audio/*" onChange={(e) => void onUpload(e.target.files?.[0])} />
          <div className="drawer-actions">
            <button className="soft-btn" onClick={() => {
              if (!current) { setNotice('还没有自定义音频'); return }
              void getBlob(current.blobKey).then((blob) => {
                if (!blob) { setNotice('音频文件不存在'); return }
                void new Audio(URL.createObjectURL(blob)).play().catch(() => setNotice('试听失败'))
              })
            }}>试听</button>
            <button className="soft-btn quiet" onClick={() => restore(uploadKey)}>恢复默认</button>
          </div>
        </div>
      )}
    </div>
  )
}
