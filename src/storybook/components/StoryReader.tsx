import { useEffect, useRef, useState } from 'react'
import type { SaveData } from '../../types'
import type { StoryBook, StoryRecordingMeta, StoryWord } from '../types'
import { SPEED_OPTIONS, customAudioUrl, playCustomAudio, speakSentence, stopStoryAudio, type StorySpeed } from '../services/storyAudio'
import { getBlob } from '../services/idb'
import WordCard from './WordCard'
import RecordingPanel from './RecordingPanel'
import StoryScene from './StoryScene'

interface Props {
  save: SaveData
  book: StoryBook
  onRecorded: (meta: StoryRecordingMeta) => void
  onDeleteRecording: (id: string) => void
  onFinish: () => void
  onBack: () => void
}

/** 从句子中拆出单词，找出目标词用于点词 */
function findWord(sentence: string, book: StoryBook): StoryWord | null {
  const lower = sentence.toLowerCase()
  const ordered = [...book.targetWords].sort((a, b) => b.en.length - a.en.length)
  for (const w of ordered) {
    if (lower.includes(w.en.toLowerCase())) return w
  }
  return null
}

export default function StoryReader({
  save, book, onRecorded, onDeleteRecording, onFinish, onBack,
}: Props) {
  const [pageIndex, setPageIndex] = useState(0)
  const [activeSentence, setActiveSentence] = useState(-1)
  const [speed, setSpeed] = useState<StorySpeed>(1)
  const [mode, setMode] = useState<'single' | 'loop' | 'auto'>('single')
  const [cardWord, setCardWord] = useState<StoryWord | null>(null)
  const [recordIndex, setRecordIndex] = useState<number | null>(null)
  const [audioNotice, setAudioNotice] = useState('')
  const [discovered, setDiscovered] = useState<Set<string>>(new Set())
  const stoppedRef = useRef(false)

  const page = book.pages[pageIndex]
  const story = save.storybook
  const custom = story?.customAudio ?? []
  const recordings = story?.recordings ?? []

  useEffect(() => {
    stoppedRef.current = false
    return () => { stoppedRef.current = true; stopStoryAudio() }
  }, [])

  /** 自定义音频：单句优先，其次整篇替换 */
  const resolveCustom = (index: number) =>
    custom.find((c) => c.key === `sentence:${book.id}:${index}`) ??
    custom.find((c) => c.key === `book:${book.id}`)

  const playSentence = async (text: string, index: number, loop = false) => {
    setActiveSentence(index)
    setAudioNotice('')
    const override = resolveCustom(index)
    let outcome: { ok: boolean; message?: string; ended: Promise<void> }
    if (override) {
      const url = await customAudioUrl(getBlob, override.blobKey)
      outcome = url ? playCustomAudio(url, speed, text) : speakSentence(text, speed)
    } else {
      outcome = speakSentence(text, speed)
    }
    if (!outcome.ok) setAudioNotice(outcome.message ?? '播放失败')
    await outcome.ended
    if (stoppedRef.current) return
    if (loop && mode === 'loop') {
      window.setTimeout(() => void playSentence(text, index, true), 400)
    } else if (mode === 'auto') {
      const next = index + 1
      if (next < book.sentences.length) {
        const targetPage = book.pages.findIndex((p) => p.sentences.includes(book.sentences[next]))
        if (targetPage >= 0) setPageIndex(targetPage)
        window.setTimeout(() => void playSentence(book.sentences[next], next), 500)
      }
    }
  }

  const readWhole = () => {
    setMode('auto')
    setActiveSentence(0)
    void (async () => {
      for (let i = 0; i < book.sentences.length; i++) {
        if (stoppedRef.current) break
        const override = resolveCustom(i)
        const url = override ? await customAudioUrl(getBlob, override.blobKey) : null
        const outcome = url ? playCustomAudio(url, speed, book.sentences[i]) : speakSentence(book.sentences[i], speed)
        if (!outcome.ok) setAudioNotice(outcome.message ?? '播放失败')
        setActiveSentence(i)
        const targetPage = book.pages.findIndex((p) => p.sentences.includes(book.sentences[i]))
        if (targetPage >= 0) setPageIndex(targetPage)
        await outcome.ended
      }
      setActiveSentence(-1)
    })()
  }

  const openWord = (w: StoryWord) => {
    setDiscovered((d) => new Set(d).add(w.en))
    setCardWord(w)
  }

  const ambientWord = (sentence: string) => findWord(sentence, book)

  return (
    <div className="app-shell story-reader">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>{book.title}</h2>
        <span className="level-tag">{book.level}</span>
      </div>

      <div className="reader-progress" aria-label={`第 ${pageIndex + 1} / ${book.pages.length} 页`}>
        {book.pages.map((_, i) => (
          <span key={i} className={i === pageIndex ? 'active' : i < pageIndex ? 'done' : ''} />
        ))}
      </div>

      <StoryScene
        scene={page.scene}
        discovered={discovered}
        onHotspot={(h) => openWord({ en: h.en, zh: h.zh, ipa: h.ipa, example: h.en, exampleZh: h.zh })}
      />

      <div className="reader-sentences">
        {page.sentences.map((sentence, i) => {
          const globalIndex = book.sentences.indexOf(sentence)
          const active = activeSentence === globalIndex
          const w = ambientWord(sentence)
          return (
            <div
              key={i}
              className={`reader-sentence ${active ? 'active' : ''}`}
              onClick={() => void playSentence(sentence, globalIndex)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') void playSentence(sentence, globalIndex) }}
            >
              <span className="sentence-play">{active ? '🔊' : '▶'}</span>
              <span className="sentence-text">
                {sentence.split(' ').map((token, ti) => {
                  const clean = token.replace(/[^A-Za-z']/g, '')
                  const isTarget = w && clean.toLowerCase() === w.en.toLowerCase()
                  return (
                    <span
                      key={ti}
                      className={isTarget ? 'story-word-hit' : ''}
                      onClick={(e) => { if (isTarget && w) { e.stopPropagation(); openWord(w) } }}
                    >
                      {token}{' '}
                    </span>
                  )
                })}
              </span>
            </div>
          )
        })}
      </div>

      {audioNotice && <p className="reader-notice">{audioNotice}</p>}

      <div className="reader-controls">
        <div className="speed-row" role="group" aria-label="语速">
          <span>语速</span>
          {SPEED_OPTIONS.map((s) => (
            <button key={s} className={`speed-chip ${speed === s ? 'active' : ''}`} onClick={() => setSpeed(s)}>
              {({ 0.75: '0.75x', 1: '1x', 1.25: '1.25x', 1.5: '1.5x' })[s]}
            </button>
          ))}
        </div>
        <div className="play-mode-row" role="group" aria-label="播放模式">
          <button className={`soft-btn ${mode === 'single' ? 'active' : ''}`} onClick={() => setMode('single')}>单句</button>
          <button className={`soft-btn ${mode === 'loop' ? 'active' : ''}`} onClick={() => setMode('loop')}>单句循环</button>
          <button className="soft-btn" onClick={readWhole}>整篇连读</button>
        </div>
        <div className="record-row">
          <button className="soft-btn" onClick={() => setRecordIndex(-1)}>🎤 整篇跟读</button>
          {page.sentences.map((_, i) => (
            <button key={i} className="soft-btn quiet" onClick={() => setRecordIndex(book.sentences.indexOf(page.sentences[i]))}>
              🎤 第{i + 1}句
            </button>
          ))}
        </div>
      </div>

      <div className="reader-nav">
        <button className="soft-btn" disabled={pageIndex === 0} onClick={() => { stopStoryAudio(); setPageIndex((p) => Math.max(0, p - 1)); setActiveSentence(-1) }}>上一页</button>
        <button className="soft-btn quiet" onClick={() => { stopStoryAudio(); setPageIndex(0); setActiveSentence(-1) }}>重新阅读</button>
        {pageIndex < book.pages.length - 1 ? (
          <button className="soft-btn" onClick={() => { stopStoryAudio(); setPageIndex((p) => Math.min(book.pages.length - 1, p + 1)); setActiveSentence(-1) }}>下一页</button>
        ) : (
          <button className="primary-btn" onClick={onFinish}>读完啦，去测评</button>
        )}
      </div>

      {cardWord && <WordCard word={cardWord} onClose={() => setCardWord(null)} />}
      {recordIndex !== null && (
        <RecordingPanel
          bookId={book.id}
          sentenceIndex={recordIndex}
          label={recordIndex === -1 ? '整篇跟读' : `跟读第 ${recordIndex + 1} 句`}
          existing={recordings.find((r) => r.bookId === book.id && r.sentenceIndex === recordIndex)}
          onRecorded={onRecorded}
          onDelete={onDeleteRecording}
          onClose={() => setRecordIndex(null)}
        />
      )}
    </div>
  )
}
