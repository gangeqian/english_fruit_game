import { useState } from 'react'
import type { RoundSnapshot, SaveData, Settlement } from '../types'
import { EGG_COLLECTIBLES, GIFT_ITEMS } from '../types'
import { VOCAB_BY_ID } from '../data/vocab'
import { claimGift } from '../platform/rewards'
import { playWord, stop } from '../learning/speech'
import { BasketArt, DecorArt, EggArt } from '../components/Art'
import { familiarCount } from '../learning/records'

interface Props {
  save: SaveData
  round: RoundSnapshot
  settlement: Settlement
  onAgain: () => void
  onOrchard: () => void
  onFarm: () => void
  onHome: () => void
  onEgg: () => void
  onSave: (s: SaveData) => void
}

export default function Result({
  save,
  round,
  settlement,
  onAgain,
  onOrchard,
  onFarm,
  onHome,
  onEgg,
  onSave,
}: Props) {
  const [eggOpen, setEggOpen] = useState(false)
  const [giftPicked, setGiftPicked] = useState<string | null>(null)

  const eggClaimed = save.eggClaimedRounds.includes(round.roundId)
  const eggIndex = Math.min(Math.max(0, save.eggUnlocked - 1), EGG_COLLECTIBLES.length - 1)
  const familiar = familiarCount(save.records)

  const replayWords = settlement.replayWordIds
    .map((id) => VOCAB_BY_ID[id])
    .filter(Boolean)
    .slice(0, 2)

  const handleEgg = () => {
    if (eggOpen) return
    setEggOpen(true)
    onEgg()
    stop()
  }

  return (
    <div className="app-shell result-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onHome} aria-label="返回乐园首页">‹</button>
        <h2>果篮装满啦</h2>
        <span className="star-pill small"><span className="star-icon">★</span>{save.stars}</span>
      </header>

      <main className="result-main">
        <section className="result-hero">
          <BasketArt count={round.wordIds.length} total={round.wordIds.length} />
          <div className="result-stars">
            <span className="big-star">★</span>
            <strong>{settlement.starsEarned}</strong>
            <span>颗星星</span>
          </div>
          <ul className="reason-list">
            {settlement.reasons.length > 0 ? (
              settlement.reasons.map((r) => <li key={r}>{r}</li>)
            ) : (
              <li>完成一局就有星星，答对越多星星越多</li>
            )}
          </ul>
          <div className="farm-gain">
            <span>🌾 饲料 +{settlement.feedEarned}</span>
            <span>💧 浇水 +{settlement.waterEarned}</span>
            <button className="text-btn" onClick={onFarm}>去农场用 ›</button>
          </div>
        </section>

        {settlement.newlyUnlockedMilestones.length > 0 && (
          <div className="unlock-banner">
            🏆 新收藏图解锁：{settlement.newlyUnlockedMilestones.join('、')} 词果园图
          </div>
        )}

        {save.giftEligible && !save.giftClaimed && (
          <section className="gift-section">
            <h3>挑一件装饰带回家</h3>
            <p>第一次清盘的小礼物，选好了就一直归你</p>
            <div className="gift-options">
              {GIFT_ITEMS.map((item) => (
                <button
                  key={item.id}
                  className={`gift-option ${giftPicked === item.id ? 'picked' : ''}`}
                  onClick={() => {
                    const next = claimGift(save, item.id)
                    if (next !== save) {
                      onSave(next)
                      setGiftPicked(item.id)
                    }
                  }}
                >
                  <DecorArt id={item.id} />
                  <strong>{item.name}</strong>
                </button>
              ))}
            </div>
            {giftPicked && <p className="gift-done">已经放进果园啦，去摆好吧</p>}
          </section>
        )}

        <section className="egg-section">
          <div className="egg-head">
            <div>
              <h3>彩蛋果子</h3>
              <p>每局可以划开一次，按顺序收集图画</p>
            </div>
            <span className="egg-progress">{save.eggUnlocked}/{EGG_COLLECTIBLES.length}</span>
          </div>
          <button
            className={`egg-button ${eggOpen ? 'opened' : ''}`}
            onClick={handleEgg}
            aria-label="划开彩蛋果子"
          >
            <EggArt unlocked={eggClaimed} />
            {!eggOpen && <span className="egg-hint">划开看看</span>}
          </button>
          {eggOpen && (
            <div className="egg-reward">
              {eggClaimed && save.eggUnlocked > 0 ? (
                <>
                  <strong>收集到：{EGG_COLLECTIBLES[eggIndex]}</strong>
                  <p>去单词图鉴里可以翻看</p>
                </>
              ) : (
                <p>这一局的彩蛋已经划过了，去单词图鉴翻看收藏吧</p>
              )}
            </div>
          )}
        </section>

        {replayWords.length > 0 && (
          <section className="replay-section">
            <h3>这几个词值得再听一次</h3>
            <div className="replay-list">
              {replayWords.map((w) => (
                <button
                  key={w.id}
                  className="replay-item"
                  onClick={() => {
                    stop()
                    playWord(w)
                  }}
                >
                  <span className="replay-word">{w.en}</span>
                  <span className="replay-zh">{w.zh}</span>
                  <span className="replay-icon" aria-hidden="true">🔊</span>
                </button>
              ))}
            </div>
            <p className="replay-note">愿意的话可以跟着读一遍，不算用提示</p>
          </section>
        )}

        <p className="familiar-line">已经熟悉 {familiar} 个词了</p>
      </main>

      <footer className="result-actions">
        <button className="primary-btn big" onClick={onAgain}>再来一局</button>
        <button className="soft-btn big" onClick={onOrchard}>去果园</button>
      </footer>
    </div>
  )
}
