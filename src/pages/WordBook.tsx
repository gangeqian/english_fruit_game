import { useMemo, useState } from 'react'
import type { Category, SaveData, WordEntry } from '../types'
import { CATEGORIES } from '../types'
import { VOCAB } from '../data/vocab'
import { markBrowsed, wordStatus } from '../learning/records'
import { playExample, playWord, stop } from '../learning/speech'
import { today } from '../utils/date'

type StatusFilter = 'all' | 'untouched' | 'due' | 'practiced' | 'familiar'

const STATUS_LABELS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'untouched', label: '没见过' },
  { id: 'due', label: '待复习' },
  { id: 'practiced', label: '练过' },
  { id: 'familiar', label: '已熟悉' },
]

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

export default function WordBook({ save, onSave, onBack }: Props) {
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [active, setActive] = useState<WordEntry | null>(null)
  const date = today()

  const stats = useMemo(() => {
    const values = Object.values(save.records)
    return {
      touched: values.filter((r) => !!r.firstSeen).length,
      due: values.filter((r) => !!r.nextReviewDate && r.nextReviewDate <= date).length,
      familiar: values.filter((r) => r.familiar).length,
    }
  }, [save.records, date])

  const list = useMemo(
    () =>
      VOCAB.filter((w) => {
        if (category !== 'all' && w.category !== category) return false
        if (status === 'all') return true
        return wordStatus(save.records[w.id], date) === status
      }),
    [category, status, save.records, date],
  )

  const openWord = (w: WordEntry) => {
    stop()
    setActive(w)
    onSave({ ...save, records: markBrowsed(save.records, w.id, date) })
  }

  return (
    <div className="app-shell book-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回乐园首页">‹</button>
        <h2>单词图鉴</h2>
        <span className="book-count">{list.length} 词</span>
      </header>

      <main className="book-main">
        <section className="book-stats">
          <div><strong>{stats.touched}</strong><span>已接触</span></div>
          <div><strong>{stats.due}</strong><span>待复习</span></div>
          <div><strong>{stats.familiar}</strong><span>已熟悉</span></div>
        </section>

        <div className="filter-block">
          <span className="filter-label">按分类</span>
          <div className="filter-row">
            <button
              className={`filter-chip ${category === 'all' ? 'active' : ''}`}
              onClick={() => setCategory('all')}
            >
              全部
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                className={`filter-chip ${category === c ? 'active' : ''}`}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <span className="filter-label">按状态</span>
          <div className="filter-row">
            {STATUS_LABELS.map((s) => (
              <button
                key={s.id}
                className={`filter-chip ${status === s.id ? 'active' : ''}`}
                onClick={() => setStatus(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="word-list">
          {list.map((w) => {
            const rec = save.records[w.id]
            const st = wordStatus(rec, date)
            return (
              <button key={w.id} className="word-row" onClick={() => openWord(w)}>
                <span className={`status-dot status-${st}`} aria-hidden="true" />
                <span className="word-row-en">{w.en}</span>
                <span className="word-row-zh">{w.zh}</span>
                <span className="word-row-tag">{w.level === 'basic' ? '基础' : w.level === 'core' ? '核心' : '拓展'}</span>
              </button>
            )
          })}
          {list.length === 0 && <p className="empty-note">这个筛选下还没有词</p>}
        </div>
      </main>

      {active && (
        <div className="drawer-mask" onClick={() => setActive(null)}>
          <div className="word-drawer" onClick={(e) => e.stopPropagation()}>
            <button className="drawer-close" onClick={() => setActive(null)} aria-label="关闭">×</button>
            <span className="drawer-category">{active.category}</span>
            <h3>{active.en}</h3>
            <p className="drawer-meaning">{active.meaning} · {active.zh}</p>
            <div className="drawer-actions">
              <button className="soft-btn" onClick={() => playWord(active)}>🔊 听单词</button>
              <button className="soft-btn" onClick={() => playExample(active)}>🔊 听例句</button>
            </div>
            <div className="drawer-example">
              <strong>Example</strong>
              <p>{active.example}</p>
              <p>{active.exampleZh}</p>
            </div>
            <div className="drawer-hint">
              <strong>小提示</strong>
              <p>{active.hint}</p>
            </div>
            {active.collocation && (
              <p className="drawer-collocation">搭配：{active.collocation}</p>
            )}
            <p className="drawer-record">
              {save.records[active.id]
                ? `练过 ${save.records[active.id].practiceCount} 次，看过 ${save.records[active.id].browseCount} 次`
                : '还没练过，先听听看'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
