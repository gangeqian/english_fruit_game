import type { SceneHotspot, StoryScene as StorySceneData } from '../types'

/** 图形标识 → 本地 emoji（不依赖在线图库） */
const GLYPH_EMOJI: Record<string, string> = {
  apple: '🍎', orange: '🍊', banana: '🍌', color: '🎨', circle: '⭕',
  basket: '🧺', sun: '☀️', plate: '🍽️', tree: '🌳', smile: '😊',
  balloon: '🎈', rabbit: '🐰', flower: '🌸', butterfly: '🦋', bear: '🐻',
  fox: '🦊', bird: '🐦', mushroom: '🍄', friend: '🧑‍🤝‍🧑', cave: '🕳️',
  honey: '🍯', fish: '🐟', turtle: '🐢', coral: '🪸', bubble: '🫧',
  whale: '🐳', wave: '🌊', shell: '🐚', crab: '🦀', drum: '🥁',
  chick: '🐤', door: '🚪', dog: '🐶', cow: '🐮', hen: '🐔',
  tractor: '🚜', hay: '🌾', field: '🌾', barn: '🏠', duck: '🦆',
  sheep: '🐑', cake: '🎂', leaf: '🍃', corn: '🌽', egg: '🥚',
  dino: '🦕', rock: '🪨', hill: '⛰️', flag: '🚩', footprint: '🐾',
  fruit: '🍓', house: '🏠', candy: '🍬', cookie: '🍪', river: '🏞️',
  boat: '⛵', baker: '🧑‍🍳', castle: '🏰', key: '🔑', shop: '🏪',
  queen: '👸', firework: '🎆', kingdom: '🏰', star: '⭐', moon: '🌙',
  earth: '🌍', rocket: '🚀', astronaut: '🧑‍🚀', rover: '🛸', alien: '👽',
  spaceship: '🛸', planet: '🪐', princess: '👸', fountain: '⛲',
  book: '📖', library: '📚', knight: '🛡️', dragon: '🐉', mountain: '🏔️',
  shelf: '🗄️', family: '👨‍👩‍👧', fire: '🔥',
}

function emojiFor(glyph: string): string {
  return GLYPH_EMOJI[glyph] ?? '✨'
}

interface Props {
  scene: StorySceneData
  onHotspot: (h: SceneHotspot) => void
  /** 已发现的词 id 集合，用于轻微高亮 */
  discovered?: Set<string>
}

export default function StoryScene({ scene, onHotspot, discovered }: Props) {
  const gid = `scene-${scene.theme}-${scene.caption.replace(/\W/g, '')}`
  return (
    <div className="story-scene" style={{ background: `linear-gradient(180deg, ${scene.sky[0]}, ${scene.sky[1]})` }}>
      <svg className="story-scene-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={scene.sky[0]} />
            <stop offset="100%" stopColor={scene.sky[1]} />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${gid})`} />
        <path d="M0 68 Q 25 60 50 68 T 100 66 L100 100 L0 100 Z" fill={scene.ground} />
        {/* 场景装饰：云朵与小草，纯本地 SVG */}
        <ellipse cx="18" cy="20" rx="11" ry="4" fill="rgba(255,255,255,.65)" />
        <ellipse cx="72" cy="14" rx="9" ry="3.2" fill="rgba(255,255,255,.55)" />
        <circle cx="88" cy="18" r="5" fill="rgba(255,255,255,.4)" />
      </svg>
      {scene.hotspots.map((h) => (
        <button
          key={h.id}
          className={`story-hotspot ${discovered?.has(h.en) ? 'discovered' : ''}`}
          style={{ left: `${h.x}%`, top: `${h.y}%` }}
          onClick={() => onHotspot(h)}
          aria-label={`点一点：${h.en} ${h.zh}`}
          title={`${h.en} ${h.zh}`}
        >
          <span className="story-hotspot-art" aria-hidden="true">{emojiFor(h.glyph)}</span>
          <span className="story-hotspot-label">{h.en}</span>
        </button>
      ))}
    </div>
  )
}
