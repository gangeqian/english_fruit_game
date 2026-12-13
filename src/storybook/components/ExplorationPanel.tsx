import type { StoryLevelConfig, ExplorationReward } from '../types'
import { RARITY_LABEL } from '../logic/rewards'

interface Props {
  level: StoryLevelConfig
  tokens: number
  available: { id: string; name: string; en: string; emoji: string }[]
  reward: ExplorationReward | null
  onExplore: (locationId: string) => void
  onDone: () => void
  onBack: () => void
}

/** 探索地点选择 + 奖励展示（玩家自选，每个地点仅一次） */
export default function ExplorationPanel({
  level, tokens, available, reward, onExplore, onDone, onBack,
}: Props) {
  return (
    <div className="app-shell story-explore">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>{level.name} · 探索</h2>
        <span className="level-tag">🎟️ {tokens}</span>
      </div>

      {reward && (
        <div className={`reward-banner rarity-${reward.rarity}`}>
          <div className="reward-emoji">{reward.emoji}</div>
          <div>
            <strong>获得：{reward.name}</strong>
            <p>{RARITY_LABEL[reward.rarity]}{reward.amount ? ` · +${reward.amount} 金币` : ''}</p>
          </div>
        </div>
      )}

      {tokens > 0 ? (
        <>
          <p className="explore-hint">选一个地点去探索，每次都会带回惊喜（每个地点只能去一次）</p>
          <div className="location-grid">
            {available.map((loc) => (
              <button className="location-card" key={loc.id} onClick={() => onExplore(loc.id)}>
                <span className="location-emoji">{loc.emoji}</span>
                <strong>{loc.name}</strong>
                <small>{loc.en}</small>
              </button>
            ))}
          </div>
          {available.length === 0 && <p className="explore-empty">这个区域的地点都探索过啦</p>}
        </>
      ) : (
        <div className="explore-empty-card">
          <span>🎟️</span>
          <p>探索机会用完啦</p>
          <small>再读完一本绘本，就能获得新的探索机会</small>
        </div>
      )}

      <button className="primary-btn big" onClick={onDone}>完成探索</button>
    </div>
  )
}
