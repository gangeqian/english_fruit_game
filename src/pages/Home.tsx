import { useState } from 'react'
import type { Level, SaveData } from '../types'
import { GAMES } from '../platform/registry'
import { familiarCount } from '../learning/records'
import { nextMilestone } from '../platform/rewards'
import { WordCloudArt } from '../components/Art'
import { VERSION_LABEL } from '../version'

const LEVELS: { id: Level; label: string; note: string }[] = [
  { id: 'basic', label: '简单一点', note: '熟悉的词' },
  { id: 'core', label: '日常核心', note: '每天用到的词' },
  { id: 'extended', label: '更有挑战', note: '故事里的词' },
]

interface Props {
  save: SaveData
  onStart: (level: Level, forceDefault: boolean, gameId: string) => void
  onOrchard: () => void
  onFarm: () => void
  onZoo: () => void
  onBook: () => void
  onStorybook: () => void
}

export default function Home({ save, onStart, onBook, onOrchard, onFarm, onZoo, onStorybook }: Props) {
  const [chosen, setChosen] = useState<Level | null>(null)
  const [gameIndex, setGameIndex] = useState(0)
  const level = chosen ?? save.lastLevel
  const game = GAMES[gameIndex] ?? GAMES[0]
  const milestone = nextMilestone(save)

  return (
    <div className="app-shell home-page">
      <header className="topbar">
        <div className="brand">
          <WordCloudArt />
          <div>
            <h1>英语游戏乐园</h1>
            <p>每天玩一会儿，单词记得牢</p>
          </div>
        </div>
        <div className="star-pill" aria-label={`星星余额 ${save.stars}`}>
          <span className="star-icon">★</span>
          <strong>{save.stars}</strong>
        </div>
      </header>

      <main className="home-main">
        <section className="hero-card">
          <div className="game-tabs" role="tablist" aria-label="选择游戏">
            {GAMES.map((g, i) => (
              <button
                key={g.id}
                role="tab"
                aria-selected={i === gameIndex}
                className={`game-tab ${i === gameIndex ? 'active' : ''}`}
                onClick={() => setGameIndex(i)}
              >
                {g.title}
              </button>
            ))}
          </div>
          <div className="hero-art" aria-hidden="true">
            {game.cover === 'listen' ? (
              <>
                <div className="hero-fruit drop d1">get</div>
                <div className="hero-fruit drop d2">both</div>
                <div className="hero-fruit drop d3">ready</div>
                <div className="hero-speaker">🔊</div>
              </>
            ) : (
              <>
                <div className="hero-tree">🌳</div>
                <div className="hero-fruit f1">get</div>
                <div className="hero-fruit f2">both</div>
                <div className="hero-fruit f3">ready</div>
                <div className="hero-basket">🧺</div>
              </>
            )}
          </div>
          <div className="hero-copy">
            <span className="eyebrow">第 {gameIndex + 1} 个游戏</span>
            <h2>{game.title}</h2>
            <p>{game.description}</p>
          </div>
          <button
            className="primary-btn big"
            onClick={() => onStart(level, chosen === null, game.id)}
          >
            {game.cover === 'listen' ? '开始听音' : '开始削果子'}
          </button>
          <div className="level-row" role="group" aria-label="选择难度">
            {LEVELS.map((lv) => (
              <button
                key={lv.id}
                className={`level-chip ${level === lv.id ? 'active' : ''}`}
                aria-pressed={level === lv.id}
                onClick={() => setChosen(lv.id)}
              >
                <strong>{lv.label}</strong>
                <small>{lv.note}</small>
              </button>
            ))}
          </div>
          <p className="level-hint">默认使用日常核心，点一下就能换难度，进度会一直留着</p>
        </section>

        <section className="quick-grid">
          <button className="quick-card storybook-entry" onClick={onStorybook}>
            <span className="quick-icon">🌈</span>
            <span className="quick-text">
              <strong>绘本奇幻世界</strong>
              <small>8 级 40 本 · 读故事听发音</small>
            </span>
            <span className="chevron">›</span>
          </button>
          <button className="quick-card" onClick={onOrchard}>
            <span className="quick-icon">🏡</span>
            <span className="quick-text">
              <strong>我的果园</strong>
              <small>摆放装饰，看看收藏</small>
            </span>
            <span className="chevron">›</span>
          </button>
          <button className="quick-card farm-entry" onClick={onFarm}>
            <span className="quick-icon">🐔</span>
            <span className="quick-text">
              <strong>我的农场</strong>
              <small>养鸡下蛋、种地收获</small>
            </span>
            <span className="chevron">›</span>
          </button>
          <button className="quick-card zoo-entry" onClick={onZoo}>
            <span className="quick-icon">🦒</span>
            <span className="quick-text">
              <strong>我的动物园</strong>
              <small>13 种动物 · 喂食合影</small>
            </span>
            <span className="chevron">›</span>
          </button>
          <button className="quick-card" onClick={onBook}>
            <span className="quick-icon">📖</span>
            <span className="quick-text">
              <strong>单词图鉴</strong>
              <small>已熟悉 {familiarCount(save.records)} 词</small>
            </span>
            <span className="chevron">›</span>
          </button>
        </section>

        {save.giftEligible && (
          <div className="gift-banner">
            <span>🎁</span>
            <div>
              <strong>有一件新装饰等你去挑</strong>
              <small>去果园选风车、小旗子或木牌</small>
            </div>
            <button className="text-btn" onClick={onOrchard}>去挑</button>
          </div>
        )}

        {milestone && (
          <p className="milestone-line">
            再熟悉 {milestone.target - milestone.current} 个词，就能获得{milestone.name}
          </p>
        )}

        <p className="version-line">英语游戏乐园 {VERSION_LABEL}</p>
      </main>
    </div>
  )
}
