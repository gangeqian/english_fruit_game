import { useState } from 'react'
import type { SaveData } from '../types'
import type { ExplorationReward, StoryBook, StoryLevelId } from './types'
import { booksForLevel, STORY_BOOK_BY_ID } from './data/books'
import { STORY_LEVEL_BY_ID } from './data/levels'
import { markRead, recordPractice, settleStoryQuiz, removeRecordingMeta } from './logic/progress'
import { availableLocations, exploreLocation, refreshAchievements, refreshAreaBadges } from './logic/rewards'
import StoryReader from './components/StoryReader'
import StoryQuiz from './components/StoryQuiz'
import ExplorationPanel from './components/ExplorationPanel'
import { AnimalCollection, AchievementPanel, LevelTiles } from './components/StoryExtras'
import ParentCenter from './components/ParentCenter'
import './storybook.css'

type View = 'world' | 'level' | 'reader' | 'quiz' | 'explore' | 'collection' | 'achievements' | 'parent'

interface Props {
  save: SaveData
  onSave: (save: SaveData) => void
  onBack: () => void
}

export default function StorybookApp({ save, onSave, onBack }: Props) {
  const [view, setView] = useState<View>('world')
  const [levelId, setLevelId] = useState<StoryLevelId>('AA')
  const [bookId, setBookId] = useState<string | null>(null)
  const [canExplore, setCanExplore] = useState(false)
  const [reward, setReward] = useState<ExplorationReward | null>(null)

  const level = STORY_LEVEL_BY_ID[levelId]
  const book: StoryBook | undefined = bookId ? STORY_BOOK_BY_ID[bookId] : undefined

  const openBook = (id: string) => {
    onSave(markRead(save, id))
    setBookId(id)
    setView('reader')
  }

  const submitQuiz = (answers: number[]) => {
    if (!book) return { grade: { correctCount: 0, stars: 0, coinsEarned: 0, firstClear: false, explorationTokenGranted: false } }
    const settled = settleStoryQuiz(save, book, answers)
    const allBooks = Object.values(STORY_BOOK_BY_ID)
    const withBadges = refreshAreaBadges(settled.save, allBooks)
    const withAchievements = refreshAchievements(withBadges, allBooks)
    onSave(withAchievements)
    setCanExplore(withAchievements.storybook!.explorationTokens > 0)
    return { grade: settled.grade }
  }

  const doExplore = (locationId: string) => {
    const res = exploreLocation(save, levelId, locationId)
    if (res.reward) {
      setReward(res.reward)
      onSave(res.save)
    }
  }

  // ---- 各视图 ----
  if (view === 'world') {
    return (
      <div className="app-shell story-world">
        <header className="topbar">
          <div className="brand">
            <span className="world-brand-emoji">🌈</span>
            <div>
              <h1>英语绘本奇幻世界</h1>
              <p>读故事 · 听发音 · 玩游戏</p>
            </div>
          </div>
          <button className="icon-btn" onClick={onBack} aria-label="返回首页">⌂</button>
        </header>
        <div className="world-hero">
          <StorySceneMini />
          <p>从果园小镇到童话城堡，读完每本书都有一次探索机会</p>
        </div>
        <LevelTiles
          save={save}
          onSelect={(id) => { setLevelId(id); setView('level') }}
          onCollection={() => setView('collection')}
          onAchievements={() => setView('achievements')}
          onParent={() => setView('parent')}
        />
      </div>
    )
  }

  if (view === 'level') {
    const books = booksForLevel(levelId)
    return (
      <div className="app-shell story-level">
        <div className="simple-topbar">
          <button className="icon-btn" onClick={() => setView('world')} aria-label="返回世界地图">‹</button>
          <h2>{level.id} · {level.name}</h2>
          <span className="level-tag">{books.length} 本</span>
        </div>
        <p className="level-desc">{level.description}</p>
        <div className="book-grid">
          {books.map((b, i) => {
            const p = save.storybook?.progress?.[b.id]
            return (
              <button className="book-card" key={b.id} onClick={() => openBook(b.id)}>
                <span className="book-cover" style={{ background: level.color }}>
                  <span className="book-emoji">{level.emoji}</span>
                  <span className="book-index">{i + 1}</span>
                </span>
                <strong>{b.title}</strong>
                <small>{p?.completed ? `★ ${p.bestStars}` : '未开始'}</small>
              </button>
            )
          })}
        </div>
        <div className="level-explore-entry">
          <button className="soft-btn" onClick={() => { setReward(null); setView('explore') }}>
            🗺️ 去{level.name}探索（{save.storybook?.explorationTokens ?? 0} 次机会）
          </button>
        </div>
      </div>
    )
  }

  if (view === 'reader' && book) {
    return (
      <StoryReader
        save={save}
        book={book}
        onRecorded={(meta) => {
          const res = recordPractice(save, meta)
          onSave(res.save)
        }}
        onDeleteRecording={(id) => onSave(removeRecordingMeta(save, id))}
        onFinish={() => setView('quiz')}
        onBack={() => setView('level')}
      />
    )
  }

  if (view === 'quiz' && book) {
    return (
      <StoryQuiz
        book={book}
        onSubmit={submitQuiz}
        onRetry={() => { openBook(book.id) }}
        onExplore={() => { setReward(null); setLevelId(book.level); setView('explore') }}
        onBack={() => setView('level')}
        canExplore={canExplore}
      />
    )
  }

  if (view === 'explore') {
    return (
      <ExplorationPanel
        level={level}
        tokens={save.storybook?.explorationTokens ?? 0}
        available={availableLocations(save, levelId)}
        reward={reward}
        onExplore={doExplore}
        onDone={() => setView('level')}
        onBack={() => setView('level')}
      />
    )
  }

  if (view === 'collection') {
    return <AnimalCollection save={save} onBack={() => setView('world')} />
  }
  if (view === 'achievements') {
    return <AchievementPanel save={save} onBack={() => setView('world')} />
  }
  if (view === 'parent') {
    return <ParentCenter save={save} onSave={onSave} onBack={() => setView('world')} />
  }

  return null
}

function StorySceneMini() {
  return (
    <div className="world-mini" aria-hidden="true">
      <span>🍎</span><span>🐰</span><span>🐠</span><span>🦕</span><span>🍬</span><span>🚀</span><span>🏰</span>
    </div>
  )
}
