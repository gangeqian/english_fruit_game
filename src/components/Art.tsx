import type { DecorId } from '../types'
import { ORCHARD_BY_ID } from '../data/orchards'

export function WordCloudArt() {
  return (
    <svg className="brand-art" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#fff3d6" />
      <path d="M24 38c-9 0-15-5-15-12 0-6 5-11 11-11 3 0 5 1 6 3 2-3 5-4 8-3 6 1 9 6 9 12 0 6-7 11-19 11z" fill="#ff8a65" />
      <path d="M23 17c0-4 3-7 7-8-1 4-3 7-7 8z" fill="#4caf50" />
      <text x="24" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">ABC</text>
    </svg>
  )
}

const FRUIT_STYLES = [
  { skin: '#ff7a59', dark: '#e8553a', leaf: '#4e9d46', shape: 'apple' },
  { skin: '#ffc23d', dark: '#e9a21e', leaf: '#5aa844', shape: 'orange' },
  { skin: '#a678e8', dark: '#8455c9', leaf: '#57a547', shape: 'grape' },
  { skin: '#ff9bb3', dark: '#e87091', leaf: '#4e9d46', shape: 'pear' },
  { skin: '#7fc97f', dark: '#54a656', leaf: '#3f8b3a', shape: 'apple' },
] as const

export function fruitStyleFor(index: number) {
  return FRUIT_STYLES[index % FRUIT_STYLES.length]
}

interface FruitArtProps {
  id: string
  index: number
  word: string
  collocation?: string
  selected: boolean
  hinted: boolean
  slicing: boolean
  sliceDir: { x: number; y: number }
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerCancel?: (e: React.PointerEvent<HTMLDivElement>) => void
  onClick?: () => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void
  hidden?: boolean
  shaking?: boolean
}

/** 果子图形与单词绑定顺序无关，颜色和形状按位置轮换 */
export function FruitArt({
  id,
  index,
  word,
  collocation,
  selected,
  hinted,
  slicing,
  sliceDir,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
  onKeyDown,
  hidden,
  shaking,
}: FruitArtProps) {
  const s = FRUIT_STYLES[index % FRUIT_STYLES.length]
  const angle = Math.atan2(sliceDir.y, sliceDir.x) * (180 / Math.PI)
  if (hidden) return <div className="slot-empty" aria-hidden="true" />
  return (
    <div
      className={`fruit-unit ${selected ? 'selected' : ''} ${hinted ? 'hinted' : ''} ${slicing ? 'slicing' : ''} ${shaking ? 'shaking' : ''}`}
      data-fruit="true"
      data-fruit-id={id}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`英文果子 ${word}`}
    >
      <div className="fruit-body" style={{ transform: `rotate(${selected ? -4 : 0}deg)` }}>
        <svg viewBox="0 0 100 100" className="fruit-svg" aria-hidden="true">
          <path d="M50 18c-18 0-31 13-31 30 0 18 14 33 31 33s31-15 31-33c0-17-13-30-31-30z" fill={s.skin} />
          <ellipse cx="38" cy="43" rx="9" ry="14" fill="#fff" opacity="0.22" transform="rotate(-25 38 43)" />
          <path d="M50 20c0-8 5-13 13-15-1 8-5 13-13 15z" fill={s.leaf} />
          <path d="M50 22c-7-5-14-6-20-4 5 6 12 8 20 6z" fill={s.leaf} opacity="0.85" />
        </svg>
        <span className="fruit-word">{word}</span>
      </div>
      {collocation && <span className="fruit-collocation">{collocation}</span>}
      {slicing && (
        <>
          <div className="fruit-half left" style={{ background: s.skin, ['--slice-angle' as string]: `${angle}deg` }}>
            <span>{word}</span>
          </div>
          <div className="fruit-half right" style={{ background: s.dark, ['--slice-angle' as string]: `${angle}deg` }}>
            <span>{word}</span>
          </div>
          <div className="pulp pulp-1" style={{ background: s.skin }} />
          <div className="pulp pulp-2" style={{ background: s.dark }} />
          <div className="pulp pulp-3" style={{ background: s.skin }} />
        </>
      )}
    </div>
  )
}

interface WoodCardProps {
  id: string
  word: string
  highlighted: boolean
  eliminated: boolean
  shaking: boolean
  candidateShown: boolean
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void
  onClick?: () => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void
}

export function WoodCard({
  id,
  word,
  highlighted,
  eliminated,
  shaking,
  candidateShown,
  onPointerDown,
  onPointerUp,
  onClick,
  onKeyDown,
}: WoodCardProps) {
  if (eliminated) return <div className="slot-empty" aria-hidden="true" />
  return (
    <div
      className={`wood-card ${highlighted ? 'highlighted' : ''} ${shaking ? 'shaking' : ''} ${candidateShown ? 'candidate' : ''}`}
      data-card="true"
      data-card-id={id}
      data-word={word}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`中文答案 ${word}`}
    >
      <span className="wood-grain" aria-hidden="true" />
      <strong>{word}</strong>
      <span className="wood-nail" aria-hidden="true" />
    </div>
  )
}

export function BasketArt({ count, total = 4 }: { count: number; total?: number }) {
  return (
    <div className="basket-art" aria-label={`果篮已有 ${count} 个果子`}>
      <svg viewBox="0 0 80 60" aria-hidden="true">
        <path d="M10 22h60l-6 32H16z" fill="#d79a54" stroke="#a86c34" strokeWidth="3" />
        <path d="M22 22c0-12 8-18 18-18s18 6 18 18" fill="none" stroke="#a86c34" strokeWidth="4" />
        <path d="M16 34h48M14 44h52" stroke="#b87b3d" strokeWidth="2" />
      </svg>
      <div className="basket-fruits" aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => (
          <span key={i} style={{ background: FRUIT_STYLES[i % FRUIT_STYLES.length].skin }} />
        ))}
      </div>
      <span className="basket-count">{count}/{total}</span>
    </div>
  )
}

export function DecorArt({ id, spinning }: { id: DecorId; spinning?: boolean }) {
  switch (id) {
    case 'windmill':
      return (
        <svg className={`decor-svg ${spinning ? 'spinning' : ''}`} viewBox="0 0 100 100" aria-hidden="true">
          <path d="M47 45h6v45h-6z" fill="#a86c34" />
          <g className="windmill-blades">
            <path d="M50 42L46 8h8z" fill="#ff7a59" />
            <path d="M52 46l34-6v8z" fill="#ffc23d" />
            <path d="M50 50l4 34h-8z" fill="#7fc97f" />
            <path d="M48 46l-34 6v-8z" fill="#a678e8" />
          </g>
          <circle cx="50" cy="46" r="6" fill="#fff3d6" stroke="#a86c34" strokeWidth="2" />
        </svg>
      )
    case 'flag':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M30 90V14h4v76z" fill="#a86c34" />
          <path className="flag-cloth" d="M34 18h48l-12 14 12 14H34z" fill="#ff7a59" />
        </svg>
      )
    case 'woodsign':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M30 52h40v34H30z" fill="#d79a54" stroke="#a86c34" strokeWidth="3" />
          <text x="50" y="74" textAnchor="middle" fontSize="18" fill="#fff3d6">ABC</text>
        </svg>
      )
    case 'flowerpot':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M32 52h36l-6 36H38z" fill="#e08a5d" stroke="#b25f38" strokeWidth="3" />
          <g className="flower-bloom">
            <circle cx="50" cy="36" r="14" fill="#ff9bb3" />
            <circle cx="38" cy="44" r="11" fill="#ffc23d" />
            <circle cx="62" cy="44" r="11" fill="#a678e8" />
          </g>
          <path d="M50 52V30" stroke="#4e9d46" strokeWidth="4" />
        </svg>
      )
    case 'fence':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M22 40h8v45h-8zM46 40h8v45h-8zM70 40h8v45h-8z" fill="#d79a54" stroke="#a86c34" strokeWidth="2" />
          <path d="M14 52h72v8H14zM14 70h72v8H14z" fill="#c98a48" stroke="#a86c34" strokeWidth="2" />
        </svg>
      )
    case 'picnic':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="18" y="46" width="64" height="40" rx="4" fill="#ff9bb3" stroke="#d16f8e" strokeWidth="2" />
          <path d="M18 62h64M18 72h64M34 46v40M50 46v40M66 46v40" stroke="#fff" strokeWidth="3" opacity="0.7" />
        </svg>
      )
    case 'swing':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M18 88L38 24M52 88L72 24" stroke="#a86c34" strokeWidth="6" />
          <path d="M26 24h58" stroke="#a86c34" strokeWidth="6" />
          <g className="swing-seat">
            <path d="M40 24v34M68 24v34" stroke="#8a6a3a" strokeWidth="3" />
            <rect x="34" y="58" width="40" height="8" rx="3" fill="#d79a54" />
          </g>
        </svg>
      )
    case 'fruittree':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M46 90h8V56h-8z" fill="#a86c34" />
          <circle cx="50" cy="42" r="24" fill="#5faa52" />
          <circle cx="34" cy="50" r="16" fill="#6bbb5c" />
          <circle cx="66" cy="50" r="16" fill="#6bbb5c" />
          <circle cx="50" cy="30" r="15" fill="#7cc86a" />
          <circle cx="38" cy="38" r="5" fill="#ff7a59" />
          <circle cx="62" cy="36" r="5" fill="#ffc23d" />
          <circle cx="50" cy="52" r="5" fill="#ff7a59" />
          <circle cx="70" cy="52" r="4" fill="#ff9bb3" />
          <circle cx="30" cy="44" r="4" fill="#ffc23d" />
        </svg>
      )
    case 'flowerbed':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M14 82c10-14 22-14 36-8 14-8 26-6 36 8z" fill="#6bbb5c" />
          <g className="flower-bloom">
            <path d="M28 76V52M50 74V44M72 76V52" stroke="#4e9d46" strokeWidth="3" />
            <g fill="#ff9bb3">
              <circle cx="28" cy="46" r="7" /><circle cx="20" cy="52" r="6" /><circle cx="36" cy="52" r="6" />
            </g>
            <circle cx="28" cy="49" r="4" fill="#ffc23d" />
            <g fill="#a678e8">
              <circle cx="50" cy="38" r="7" /><circle cx="42" cy="44" r="6" /><circle cx="58" cy="44" r="6" />
            </g>
            <circle cx="50" cy="41" r="4" fill="#ffc23d" />
            <g fill="#ff7a59">
              <circle cx="72" cy="46" r="7" /><circle cx="64" cy="52" r="6" /><circle cx="80" cy="52" r="6" />
            </g>
            <circle cx="72" cy="49" r="4" fill="#ffc23d" />
          </g>
        </svg>
      )
    case 'table':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="44" rx="34" ry="12" fill="#e8b877" stroke="#b87b3d" strokeWidth="2" />
          <path d="M16 44v6c0 7 15 12 34 12s34-5 34-12v-6z" fill="#d79a54" stroke="#b87b3d" strokeWidth="2" />
          <path d="M46 62h8v26h-8z" fill="#a86c34" />
          <ellipse cx="50" cy="88" rx="20" ry="5" fill="#a86c34" />
          <ellipse cx="50" cy="43" rx="9" ry="4" fill="#fff3d6" />
          <path d="M50 39v8M46 43h8" stroke="#ff9bb3" strokeWidth="2" />
        </svg>
      )
    case 'chair':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M30 30h40v34H30z" fill="#d79a54" stroke="#a86c34" strokeWidth="2" />
          <path d="M34 34h32v24H34z" fill="#e8b877" />
          <path d="M26 62h48v8H26z" fill="#c98a48" stroke="#a86c34" strokeWidth="2" />
          <path d="M30 70v18M70 70v18" stroke="#a86c34" strokeWidth="5" />
        </svg>
      )
    case 'bench':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M18 40h64v9H18zM18 54h64v9H18z" fill="#d79a54" stroke="#a86c34" strokeWidth="2" />
          <path d="M18 30h64v9H18z" fill="#e8b877" stroke="#a86c34" strokeWidth="2" />
          <path d="M26 63v22M74 63v22" stroke="#a86c34" strokeWidth="6" />
        </svg>
      )
    case 'lamp':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M46 88h8V34h-8z" fill="#8a6a4a" />
          <ellipse cx="50" cy="88" rx="16" ry="5" fill="#6b5038" />
          <path d="M34 30h32l-6-14H40z" fill="#ffc23d" stroke="#a86c34" strokeWidth="2" />
          <path d="M32 30h36v6H32z" fill="#a86c34" />
          <g className="lamp-light">
            <circle cx="50" cy="30" r="13" fill="#ffe08a" opacity="0.28" />
            <circle cx="50" cy="30" r="7" fill="#fff3d6" />
            <path d="M44 40l-4 8M56 40l4 8M50 42v9" stroke="#ffe08a" strokeWidth="2" />
          </g>
        </svg>
      )
    case 'pond':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="62" rx="38" ry="22" fill="#7ec8e3" stroke="#4a9fc4" strokeWidth="2" />
          <ellipse cx="50" cy="60" rx="30" ry="16" fill="#a3dcef" />
          <g className="pond-ripple">
            <ellipse cx="50" cy="60" rx="12" ry="6" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.75" />
            <ellipse cx="50" cy="60" rx="22" ry="11" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.5" />
          </g>
          <path d="M28 58c6-3 12-3 18 0M54 66c6-3 12-3 18 0" stroke="#fff" strokeWidth="2" fill="none" opacity="0.7" />
          <circle cx="42" cy="54" r="3" fill="#fff" opacity="0.8" />
          <circle cx="62" cy="58" r="2" fill="#fff" opacity="0.8" />
          <path d="M60 46l6-10 6 10z" fill="#6bbb5c" />
          <circle cx="66" cy="40" r="5" fill="#ff9bb3" />
          <circle cx="63" cy="43" r="4" fill="#ff9bb3" />
          <circle cx="69" cy="43" r="4" fill="#ff9bb3" />
          <circle cx="66" cy="43" r="2" fill="#ffc23d" />
        </svg>
      )
    case 'mailbox':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M47 88h6V52h-6z" fill="#a86c34" />
          <path d="M30 46h40a0 0 0 0 1 0 0v22a12 12 0 0 1-12 12H42a12 12 0 0 1-12-12z" fill="#ff7a59" stroke="#d1553a" strokeWidth="2" />
          <path d="M30 46a20 20 0 0 1 40 0z" fill="#ff8a65" stroke="#d1553a" strokeWidth="2" />
          <path d="M34 50h32v8H34z" fill="#fff3d6" opacity="0.85" />
          <g className="mail-flag">
            <rect x="58" y="44" width="8" height="11" rx="1.5" fill="#c0392b" />
          </g>
          <path d="M36 88h28" stroke="#a86c34" strokeWidth="5" />
          <path d="M38 30v8l6-4z" fill="#ffc23d" />
        </svg>
      )
    case 'stool':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="46" rx="26" ry="10" fill="#e8b877" stroke="#b87b3d" strokeWidth="2" />
          <path d="M26 46v5c0 5 11 9 24 9s24-4 24-9v-5z" fill="#d79a54" stroke="#b87b3d" strokeWidth="2" />
          <path d="M32 58l-4 28M68 58l4 28M50 60v26" stroke="#a86c34" strokeWidth="5" strokeLinecap="round" />
        </svg>
      )
    case 'squaretable':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="22" y="38" width="56" height="18" rx="3" fill="#e8b877" stroke="#b87b3d" strokeWidth="2" />
          <rect x="28" y="56" width="6" height="30" fill="#a86c34" />
          <rect x="66" y="56" width="6" height="30" fill="#a86c34" />
          <rect x="31" y="84" width="38" height="5" rx="2" fill="#a86c34" />
          <circle cx="50" cy="47" r="5" fill="#fff3d6" />
          <path d="M50 42v10M45 47h10" stroke="#ff9bb3" strokeWidth="2" />
        </svg>
      )
    case 'butterfly':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <g className="butterfly-fly">
            <path d="M50 50c-20-24-34-10-26 4 4 7 16 8 26 2z" fill="#ff9bb3" stroke="#e0789a" strokeWidth="1.5" />
            <path d="M50 50c20-24 34-10 26 4-4 7-16 8-26 2z" fill="#ffc23d" stroke="#e0a01c" strokeWidth="1.5" />
            <path d="M50 52c-14 12-20 24-10 24 5 0 8-8 10-14z" fill="#c99be8" />
            <path d="M50 52c14 12 20 24 10 24-5 0-8-8-10-14z" fill="#a678e8" />
            <ellipse cx="50" cy="52" rx="3" ry="12" fill="#8a6a3a" />
            <path d="M48 40c-3-6-8-8-11-7M52 40c3-6 8-8 11-7" stroke="#8a6a3a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      )
    case 'bird':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M46 88h8V50h-8z" fill="#a86c34" />
          <ellipse cx="50" cy="88" rx="14" ry="4" fill="#8a6a3a" />
          <g className="bird-hop">
            <ellipse cx="50" cy="42" rx="20" ry="17" fill="#5fb8e0" />
            <circle cx="62" cy="32" r="12" fill="#6fc4e8" />
            <path d="M60 32l14 3-14 4z" fill="#ffc23d" />
            <circle cx="65" cy="30" r="2.4" fill="#3a3a3a" />
            <path d="M40 44c-12 2-16 10-8 12 5 1 9-3 12-6z" fill="#4aa6d0" />
            <path d="M50 58c-4 6-8 8-12 7" stroke="#4aa6d0" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      )
    case 'bunny':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="90" rx="22" ry="5" fill="rgba(60,80,40,.15)" />
          <g className="bunny-bob">
            <ellipse cx="50" cy="70" rx="22" ry="18" fill="#fffaf2" stroke="#e6dccb" strokeWidth="1.5" />
            <circle cx="50" cy="48" r="16" fill="#fffaf2" stroke="#e6dccb" strokeWidth="1.5" />
            <g className="bunny-ears">
              <ellipse cx="42" cy="26" rx="6" ry="16" fill="#fffaf2" stroke="#e6dccb" strokeWidth="1.5" transform="rotate(-12 42 26)" />
              <ellipse cx="58" cy="26" rx="6" ry="16" fill="#fffaf2" stroke="#e6dccb" strokeWidth="1.5" transform="rotate(12 58 26)" />
              <ellipse cx="42" cy="26" rx="2.6" ry="10" fill="#ffc0d8" transform="rotate(-12 42 26)" />
              <ellipse cx="58" cy="26" rx="2.6" ry="10" fill="#ffc0d8" transform="rotate(12 58 26)" />
            </g>
            <circle cx="44" cy="47" r="2.4" fill="#4a4a4a" />
            <circle cx="56" cy="47" r="2.4" fill="#4a4a4a" />
            <path d="M47 54l3 3 3-3z" fill="#ff9bb3" />
            <circle cx="50" cy="70" r="7" fill="#fff" opacity="0.8" />
          </g>
        </svg>
      )
    case 'squirrel':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="90" rx="20" ry="5" fill="rgba(60,80,40,.15)" />
          <g className="bunny-bob">
            <path d="M62 74c18-6 20-26 8-34 6 14-4 20-10 18z" fill="#c9762f" />
            <ellipse cx="48" cy="70" rx="16" ry="17" fill="#d98a3c" />
            <circle cx="42" cy="46" r="13" fill="#e0974a" />
            <path d="M32 36l-2-10 9 6zM52 36l2-10-9 6z" fill="#c9762f" />
            <circle cx="38" cy="45" r="2.2" fill="#3a3a3a" />
            <circle cx="47" cy="45" r="2.2" fill="#3a3a3a" />
            <path d="M40 51l3 2 3-2z" fill="#8a5a2a" />
            <ellipse cx="52" cy="62" rx="9" ry="11" fill="#f0b070" />
            <circle cx="50" cy="58" r="5" fill="#a86c34" />
          </g>
        </svg>
      )
    case 'parasol':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M48 88h4V44h-4z" fill="#a86c34" />
          <ellipse cx="50" cy="88" rx="16" ry="4" fill="#8a6a3a" />
          <path d="M14 44a36 36 0 0 1 72 0z" fill="#ff8a65" stroke="#d1553a" strokeWidth="2" />
          <path d="M32 44a18 36 0 0 1 36 0z" fill="#fff3d6" opacity="0.55" />
          <path d="M50 12v32M24 30l14 14M76 30L62 44" stroke="#fff3d6" strokeWidth="2" opacity="0.6" />
          <circle cx="50" cy="12" r="3" fill="#ffc23d" />
        </svg>
      )
    case 'birdhouse':
      return (
        <svg className="decor-svg decor-float" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M46 88h8V52h-8z" fill="#a86c34" />
          <path d="M28 52h44v26H28z" fill="#d79a54" stroke="#a86c34" strokeWidth="2" />
          <path d="M22 52l28-22 28 22z" fill="#c0703a" stroke="#a86c34" strokeWidth="2" />
          <circle cx="50" cy="62" r="8" fill="#8a5a2a" />
          <path d="M36 78h28" stroke="#a86c34" strokeWidth="4" />
          <g className="bird-hop">
            <circle cx="50" cy="62" r="2" fill="#ffc23d" />
          </g>
        </svg>
      )
    case 'cat':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="90" rx="22" ry="5" fill="rgba(60,80,40,.15)" />
          <g className="bunny-bob">
            <path d="M50 76c-10 0-16-8-10-14 4-4 16-4 20 0 6 6 0 14-10 14z" fill="#e8a95c" />
            <path d="M34 46l-4-12 10 6zM60 40l10-6-4 12z" fill="#e8a95c" />
            <circle cx="50" cy="46" r="15" fill="#f0b86e" />
            <path d="M42 40l4 2-4 2zM58 40l-4 2 4 2z" fill="#fff" />
            <circle cx="44" cy="45" r="2.4" fill="#4a4a4a" />
            <circle cx="56" cy="45" r="2.4" fill="#4a4a4a" />
            <path d="M47 51l3 2 3-2z" fill="#ff9bb3" />
            <path d="M28 52l-14-4M28 58l-14 4" stroke="#f0b86e" strokeWidth="2" strokeLinecap="round" />
            <path d="M72 52l14-4M72 58l14 4" stroke="#f0b86e" strokeWidth="2" strokeLinecap="round" />
            <path d="M64 70c14-4 16-16 8-20" stroke="#e8a95c" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      )
    case 'rocker':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <g className="rocker-rock">
            <path d="M22 78q28 14 56 0" stroke="#8a6a3a" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M30 30h40v34H30z" fill="#e8b877" stroke="#b87b3d" strokeWidth="2" />
            <path d="M34 34h32v22H34z" fill="#d79a54" />
            <path d="M26 64h48v8H26z" fill="#c98a48" stroke="#a86c34" strokeWidth="2" />
            <path d="M32 72l-6 8M68 72l6 8" stroke="#a86c34" strokeWidth="4" />
          </g>
        </svg>
      )
    case 'puppy':
      return (
        <svg className="decor-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="90" rx="22" ry="5" fill="rgba(60,80,40,.15)" />
          <g className="bunny-bob">
            <ellipse cx="50" cy="70" rx="20" ry="17" fill="#f0d0a0" />
            <circle cx="50" cy="46" r="15" fill="#f7dcb0" />
            <path d="M34 40c-8-4-12 4-8 12 2 4 8 4 10 0zM66 40c8-4 12 4 8 12-2 4-8 4-10 0z" fill="#c99a5c" />
            <circle cx="44" cy="45" r="2.4" fill="#4a4a4a" />
            <circle cx="56" cy="45" r="2.4" fill="#4a4a4a" />
            <ellipse cx="50" cy="53" rx="5" ry="4" fill="#8a5a2a" />
            <path d="M50 57v3" stroke="#8a5a2a" strokeWidth="2" />
            <path d="M50 60c-4 4-8 2-8 0M50 60c4 4 8 2 8 0" stroke="#8a5a2a" strokeWidth="1.5" fill="none" />
            <circle cx="44" cy="62" r="3" fill="#fff" opacity="0.7" />
          </g>
        </svg>
      )
  }
}

export function EggArt({ unlocked }: { unlocked: boolean }) {
  return (
    <svg className="egg-art" viewBox="0 0 80 100" aria-hidden="true">
      <path d="M40 6c18 0 30 26 30 48 0 22-13 38-30 38S10 76 10 54C10 32 22 6 40 6z" fill={unlocked ? '#ffe08a' : '#fff3d6'} stroke="#e0b45c" strokeWidth="3" />
      <circle cx="30" cy="42" r="5" fill="#ff9bb3" />
      <circle cx="50" cy="56" r="7" fill="#7fc97f" />
      <circle cx="40" cy="70" r="4" fill="#a678e8" />
    </svg>
  )
}

/** 果子：苹果、梨、橘子，让玩家一眼认出是什么果树 */
function AppleFruit({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="7" fill="#e8453c" />
      <ellipse cx={x - 2.5} cy={y - 2.5} rx="2" ry="1.2" fill="#fff" opacity="0.5" />
      <path d={`M${x} ${y - 7}v-4`} stroke="#6b4a2a" strokeWidth="1.8" />
      <path d={`M${x} ${y - 10}c4-3 8-2 9 1-3 2-7 2-9-1z`} fill="#4e9d46" />
    </g>
  )
}

function PearFruit({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 8}c-2.6 0-3.6 4-3.6 6.5 0 5 3.6 8.5 3.6 8.5s3.6-3.5 3.6-8.5c0-2.5-1-6.5-3.6-6.5z`} fill="#e7d24a" />
      <ellipse cx={x - 1.6} cy={y + 2} rx="1.3" ry="2.2" fill="#fff" opacity="0.45" />
      <path d={`M${x} ${y - 8}v-4`} stroke="#6b4a2a" strokeWidth="1.8" />
      <path d={`M${x} ${y - 11}c4-3 8-2 9 1-3 2-7 2-9-1z`} fill="#4e9d46" />
    </g>
  )
}

function OrangeFruit({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="7" fill="#f49d1c" />
      <circle cx={x} cy={y} r="7" fill="none" stroke="#df800f" strokeWidth="0.8" />
      <ellipse cx={x - 2.5} cy={y - 2.5} rx="2" ry="1.2" fill="#fff" opacity="0.5" />
      <path d={`M${x} ${y - 7}v-3`} stroke="#6b4a2a" strokeWidth="1.8" />
      <path d={`M${x} ${y - 9}c4-3 8-2 9 1-3 2-7 2-9-1z`} fill="#4e9d46" />
    </g>
  )
}

function GrassTuft({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y}q-1-6-4-8M${x} ${y}q0-8 1-10M${x} ${y}q2-6 5-8`}
      fill="none" stroke="#4e9d46" strokeWidth="1.8" strokeLinecap="round"
    />
  )
}

function TinyFlower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <circle cx={x} cy={y - 4} r="3" fill={color} />
      <circle cx={x + 4} cy={y} r="3" fill={color} />
      <circle cx={x} cy={y + 4} r="3" fill={color} />
      <circle cx={x - 4} cy={y} r="3" fill={color} />
      <circle cx={x} cy={y} r="2.2" fill="#ffd23d" />
    </g>
  )
}

/** 各主题的特色点缀：花瓣、向日葵、落叶、雪花、星光、彩虹 */
function OrchardSignatureArt({ themeId }: { themeId: number }) {
  if (themeId === 1) { // 春日：飘落的花瓣
    return (
      <g className="sig-petals">
        {[[54, 120], [118, 96], [176, 132], [232, 104], [300, 118], [352, 140], [86, 168], [264, 160]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4" ry="2.6" fill="#ffc0d8" transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}
      </g>
    )
  }
  if (themeId === 2) { // 夏日：两朵向日葵
    return (
      <g>
        {[[112, 250], [300, 258]].map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y + 18}v40`} stroke="#4e9d46" strokeWidth="3" />
            {Array.from({ length: 8 }).map((_, k) => {
              const a = (k * Math.PI) / 4
              return <ellipse key={k} cx={x + Math.cos(a) * 11} cy={y + Math.sin(a) * 11} rx="5" ry="8" fill="#ffd23d" transform={`rotate(${k * 45} ${x + Math.cos(a) * 11} ${y + Math.sin(a) * 11})`} />
            })}
            <circle cx={x} cy={y} r="7" fill="#8a5a2a" />
          </g>
        ))}
      </g>
    )
  }
  if (themeId === 3) { // 秋日：飘落的黄叶
    return (
      <g className="sig-leaves">
        {[[60, 120], [130, 150], [200, 110], [268, 145], [330, 118], [96, 190], [356, 190], [240, 200]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y}q7-8 14 0-7 8-14 0z`} fill={i % 2 ? '#e8933f' : '#d9b23d'} transform={`rotate(${i * 29} ${x} ${y})`} />
        ))}
      </g>
    )
  }
  if (themeId === 4) { // 冬日：雪花
    return (
      <g className="sig-snow">
        {[[48, 100], [104, 140], [160, 96], [216, 150], [272, 110], [328, 138], [376, 100], [80, 210], [188, 220], [300, 210]].map(([x, y], i) => (
          <g key={i} fill="#fff" opacity="0.95">
            <circle cx={x} cy={y} r="3" />
            <path d={`M${x - 6} ${y}h12M${x} ${y - 6}v12M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} stroke="#fff" strokeWidth="1" />
          </g>
        ))}
      </g>
    )
  }
  if (themeId === 5) { // 星夜：月亮与星星
    return (
      <g className="sig-stars">
        <path d="M320 52a26 26 0 1 0 24 34 22 22 0 1 1-24-34z" fill="#fff6c8" />
        {[[40, 60], [78, 110], [130, 54], [180, 100], [230, 62], [270, 118], [110, 150], [60, 168], [360, 130], [300, 92]].map(([x, y], i) => (
          <g key={i} fill="#fffbe6">
            <circle cx={x} cy={y} r="1.8" />
            <path d={`M${x} ${y - 5}v3M${x} ${y + 2}v3M${x - 5} ${y}h3M${x + 2} ${y}h3`} stroke="#fffbe6" strokeWidth="0.9" />
          </g>
        ))}
      </g>
    )
  }
  if (themeId === 6) { // 彩虹
    return (
      <g className="sig-rainbow" opacity="0.72">
        {['#ff7a7a', '#ffb84d', '#ffe23d', '#6fd88a', '#7ec8ff', '#b48cff'].map((c, i) => (
          <path key={c} d={`M${84 + i * 6} 150a${116 - i * 6} ${116 - i * 6} 0 0 1 ${232 - i * 12} 0`} fill="none" stroke={c} strokeWidth="7" />
        ))}
      </g>
    )
  }
  return (
    <g opacity="0.9">
      <path d="M198 78c5-7 12-7 17 0-5 7-12 7-17 0z" fill="#ff8a65" />
      <path d="M214 78c5-7 12-7 17 0-5 7-12 7-17 0z" fill="#ffc23d" />
      <circle cx="207" cy="78" r="2.5" fill="#8a6a3a" />
    </g>
  )
}

/** 我的果园场景背景：按主题渲染天空、太阳、树林、果树和特色点缀 */
export function OrchardSceneArt({ themeId = 0 }: { themeId?: number }) {
  const theme = ORCHARD_BY_ID[themeId] ?? ORCHARD_BY_ID[0]
  return (
    <svg className="orchard-scene-art" viewBox="0 0 400 380" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.skyTop} />
          <stop offset="100%" stopColor={theme.skyBottom} />
        </linearGradient>
        <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.grassTop} />
          <stop offset="100%" stopColor={theme.grassBottom} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="400" height="380" fill="url(#skyGrad)" />
      <circle cx="344" cy="52" r="26" fill={theme.sun} />
      <circle cx="344" cy="52" r="36" fill={theme.sunGlow} opacity="0.35" />
      <g fill={theme.cloud} opacity="0.92">
        {/* 左上大云 */}
        <ellipse cx="70" cy="44" rx="28" ry="12" />
        <ellipse cx="92" cy="37" rx="19" ry="9" />
        <ellipse cx="50" cy="37" rx="16" ry="8" />
        {/* 中上大云 */}
        <ellipse cx="238" cy="40" rx="24" ry="10" />
        <ellipse cx="256" cy="34" rx="16" ry="7" />
        <ellipse cx="222" cy="34" rx="13" ry="6" />
        {/* 顶部小云 */}
        <ellipse cx="150" cy="22" rx="18" ry="7" opacity="0.85" />
        <ellipse cx="162" cy="18" rx="11" ry="5" opacity="0.85" />
        {/* 右上角薄云 */}
        <ellipse cx="392" cy="96" rx="26" ry="9" opacity="0.7" />
        <ellipse cx="374" cy="92" rx="16" ry="6" opacity="0.7" />
        {/* 左侧中部小云 */}
        <ellipse cx="18" cy="120" rx="22" ry="8" opacity="0.7" />
        <ellipse cx="34" cy="116" rx="13" ry="5" opacity="0.7" />
        {/* 中右散云 */}
        <ellipse cx="300" cy="72" rx="15" ry="6" opacity="0.6" />
        <ellipse cx="128" cy="92" rx="14" ry="5" opacity="0.6" />
      </g>
      <OrchardSignatureArt themeId={theme.id} />
      {/* 远山 */}
      <path d="M0 188 Q70 148 140 182 T290 174 T400 186 V224 H0Z" fill={theme.hill} />
      {/* 远处成片树林：高低错落的树冠剪影 */}
      <g>
        <ellipse cx="40" cy="180" rx="30" ry="24" fill={theme.forest[0]} />
        <ellipse cx="92" cy="172" rx="34" ry="28" fill={theme.forest[1]} />
        <ellipse cx="150" cy="182" rx="28" ry="22" fill={theme.forest[0]} />
        <ellipse cx="210" cy="168" rx="36" ry="30" fill={theme.forest[2]} />
        <ellipse cx="272" cy="180" rx="30" ry="24" fill={theme.forest[0]} />
        <ellipse cx="330" cy="174" rx="34" ry="27" fill={theme.forest[1]} />
        <ellipse cx="386" cy="184" rx="28" ry="22" fill={theme.forest[0]} />
        <path d="M122 186l10-26 10 26zM242 184l11-28 11 28zM356 186l10-24 10 24z" fill={theme.forest[2]} />
      </g>
      <path d="M0 206 Q90 172 180 202 T400 196 V236 H0Z" fill={theme.hillNear} />
      <rect x="0" y="222" width="400" height="158" fill="url(#grassGrad)" />
      <path d="M158 380 Q184 306 214 292 Q244 306 270 380Z" fill={theme.id === 4 ? '#f4fbff' : '#e9d5a8'} opacity="0.9" />
      {/* 苹果树（红苹果） */}
      <g>
        <path d="M30 292h10V212h-10z" fill="#a86c34" />
        <circle cx="35" cy="190" r="36" fill={theme.canopy[0]} />
        <circle cx="10" cy="206" r="26" fill={theme.canopy[1]} />
        <circle cx="60" cy="206" r="26" fill={theme.canopy[1]} />
        <circle cx="35" cy="164" r="26" fill={theme.canopy[2]} />
        <AppleFruit x={18} y={182} />
        <AppleFruit x={52} y={176} />
        <AppleFruit x={36} y={204} />
        <AppleFruit x={64} y={198} />
        <AppleFruit x={10} y={196} />
        <path d="M-4 196l5-13 5 13z" fill={theme.canopy[1]} />
      </g>
      {/* 梨树（黄梨） */}
      <g>
        <path d="M356 290h9V218h-9z" fill="#a86c34" />
        <circle cx="361" cy="198" r="32" fill={theme.canopy[0]} />
        <circle cx="338" cy="212" r="22" fill={theme.canopy[1]} />
        <circle cx="384" cy="212" r="22" fill={theme.canopy[1]} />
        <circle cx="361" cy="174" r="22" fill={theme.canopy[2]} />
        <PearFruit x={344} y={192} />
        <PearFruit x={378} y={190} />
        <PearFruit x={361} y={210} />
        <PearFruit x={388} y={206} />
      </g>
      {/* 橘子树（橙子）：放在远景树林边，稍小 */}
      <g>
        <path d="M292 254h7V208h-7z" fill="#a86c34" />
        <circle cx="295" cy="194" r="24" fill={theme.canopy[0]} />
        <circle cx="277" cy="204" r="17" fill={theme.canopy[1]} />
        <circle cx="313" cy="204" r="17" fill={theme.canopy[1]} />
        <circle cx="295" cy="176" r="18" fill={theme.canopy[2]} />
        <OrangeFruit x={283} y={190} />
        <OrangeFruit x={307} y={188} />
        <OrangeFruit x={295} y={204} />
      </g>
      {/* 满地小草 */}
      <g>
        <GrassTuft x={78} y={338} /><GrassTuft x={96} y={350} />
        <GrassTuft x={120} y={336} /><GrassTuft x={140} y={352} />
        <GrassTuft x={270} y={340} /><GrassTuft x={290} y={352} />
        <GrassTuft x={316} y={338} /><GrassTuft x={336} y={350} />
        <GrassTuft x={60} y={362} /><GrassTuft x={110} y={370} />
        <GrassTuft x={300} y={368} /><GrassTuft x={350} y={362} />
      </g>
      {/* 散布的小花 */}
      <TinyFlower x={84} y={326} color="#ff9bb3" />
      <TinyFlower x={132} y={330} color="#a678e8" />
      <TinyFlower x={104} y={358} color="#ff7a59" />
      <TinyFlower x={278} y={330} color="#ff9bb3" />
      <TinyFlower x={326} y={328} color="#a678e8" />
      <TinyFlower x={306} y={356} color="#ff7a59" />
      <TinyFlower x={156} y={344} color="#ffd23d" />
      <TinyFlower x={246} y={346} color="#fff3d6" />
    </svg>
  )
}

/** 果园顶部树冠，果子从树冠下方持续掉落 */
export function TreeArt() {
  return (
    <svg className="tree-art" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M196 120h8V70h-8z" fill="#a86c34" />
      <ellipse cx="118" cy="62" rx="72" ry="50" fill="#67b45c" />
      <ellipse cx="282" cy="62" rx="72" ry="50" fill="#67b45c" />
      <ellipse cx="200" cy="44" rx="86" ry="56" fill="#78c267" />
      <ellipse cx="150" cy="78" rx="56" ry="38" fill="#5fa854" />
      <ellipse cx="252" cy="78" rx="56" ry="38" fill="#5fa854" />
      <circle cx="96" cy="54" r="7" fill="#ff7a59" />
      <circle cx="146" cy="34" r="6" fill="#ffc23d" />
      <circle cx="214" cy="28" r="7" fill="#ff9bb3" />
      <circle cx="288" cy="50" r="6" fill="#ff7a59" />
      <circle cx="330" cy="70" r="7" fill="#ffc23d" />
      <circle cx="62" cy="76" r="6" fill="#a678e8" />
    </svg>
  )
}
