import type { CSSProperties } from 'react'
import type { SaveData } from '../../types'
import type { StoryLevelId } from '../types'
import { ALL_STORY_ANIMALS, STORY_LEVELS, STORY_LEVEL_BY_ID } from '../data/levels'
import { STORY_ACHIEVEMENTS } from '../logic/rewards'
import { STORY_BOOKS, booksForLevel } from '../data/books'

/** 动物图鉴 */
export function AnimalCollection({ save, onBack }: { save: SaveData; onBack: () => void }) {
  const animals = save.storybook?.animals ?? {}
  const found = ALL_STORY_ANIMALS.filter((a) => (animals[a.id] ?? 0) > 0).length
  return (
    <div className="app-shell story-extras">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>动物图鉴</h2>
        <span className="level-tag">{found}/{ALL_STORY_ANIMALS.length}</span>
      </div>
      <p className="extra-hint">探索绘本世界时遇到的小动物，会住进这里</p>
      <div className="animal-grid">
        {ALL_STORY_ANIMALS.map((a) => {
          const count = animals[a.id] ?? 0
          return (
            <div className={`animal-card ${count > 0 ? 'found' : ''}`} key={a.id}>
              <span className="animal-art">{count > 0 ? a.emoji : '❔'}</span>
              <strong>{count > 0 ? a.name : '未发现'}</strong>
              <small>{count > 0 ? a.en : STORY_LEVEL_BY_ID[a.level as StoryLevelId].name}</small>
              {count > 1 && <span className="animal-count">×{count}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 成就与阅读统计 */
export function AchievementPanel({ save, onBack }: { save: SaveData; onBack: () => void }) {
  const story = save.storybook
  const progress = story?.progress ?? {}
  const completed = Object.values(progress).filter((p) => p.completed).length
  const threeStars = Object.values(progress).filter((p) => p.bestStars === 3).length
  const readCount = Object.values(progress).reduce((s, p) => s + p.readCount, 0)
  const unlocked = story?.achievements ?? []
  return (
    <div className="app-shell story-extras">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>我的成就</h2>
        <span className="level-tag">{unlocked.length}</span>
      </div>
      <div className="extra-stats">
        <div><strong>{completed}</strong><span>已通关</span></div>
        <div><strong>{threeStars}</strong><span>三星绘本</span></div>
        <div><strong>{readCount}</strong><span>阅读次数</span></div>
      </div>
      <div className="achievement-list">
        {STORY_ACHIEVEMENTS.map((a) => {
          const on = unlocked.includes(a.id)
          return (
            <div className={`achievement-card ${on ? 'on' : ''}`} key={a.id}>
              <span className="achievement-art">{on ? a.emoji : '🔒'}</span>
              <div>
                <strong>{a.name}</strong>
                <small>{a.description}</small>
              </div>
              <span className="achievement-check">{on ? '已达成' : '未解锁'}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 关卡地图（世界地图用）：显示每级完成度 */
export function LevelTiles({
  save, onSelect, onCollection, onAchievements, onParent,
}: {
  save: SaveData
  onSelect: (id: StoryLevelId) => void
  onCollection: () => void
  onAchievements: () => void
  onParent: () => void
}) {
  const progress = save.storybook?.progress ?? {}
  return (
    <>
      <div className="level-map">
        {STORY_LEVELS.map((lv) => {
          const books = booksForLevel(lv.id)
          const done = books.filter((b) => progress[b.id]?.completed).length
          return (
            <button className="level-tile" key={lv.id} onClick={() => onSelect(lv.id)} style={{ '--tile-color': lv.color } as CSSProperties}>
              <span className="level-tile-emoji">{lv.emoji}</span>
              <strong>{lv.id} · {lv.name}</strong>
              <small>{lv.enName}</small>
              <span className="level-tile-progress">已完成 {done}/5</span>
            </button>
          )
        })}
      </div>
      <div className="world-shortcuts">
        <button className="quick-card" onClick={onCollection}>
          <span className="quick-icon">🐾</span>
          <span className="quick-text"><strong>动物图鉴</strong><small>看看探索到的朋友</small></span>
          <span className="chevron">›</span>
        </button>
        <button className="quick-card" onClick={onAchievements}>
          <span className="quick-icon">🏅</span>
          <span className="quick-text"><strong>我的成就</strong><small>阅读进度与勋章</small></span>
          <span className="chevron">›</span>
        </button>
        <button className="quick-card" onClick={onParent}>
          <span className="quick-icon">👨‍👩‍👧</span>
          <span className="quick-text"><strong>家长中心</strong><small>录音清单与自定义音频</small></span>
          <span className="chevron">›</span>
        </button>
      </div>
      <p className="world-note">共 {STORY_BOOKS.length} 本原创绘本 · 8 个级别 · 由易到难</p>
    </>
  )
}
