import type { AnimalId, CropId } from '../types'

/** 小鸡、小鸭、小鹅；grown 表示长大，anim 用于点击时的轻微跳动 */
export function AnimalArt({ type, grown = false, anim = false }: { type: AnimalId; grown?: boolean; anim?: boolean }) {
  const s = grown ? 1.18 : 1
  const body = type === 'chicken' ? '#fff6e0' : type === 'duck' ? '#ffe08a' : '#fdfdf6'
  const beak = type === 'goose' ? '#f08a2e' : '#f5a623'
  return (
    <svg className={`animal-art ${anim ? 'animal-anim' : ''} animal-${type}`} viewBox="0 0 120 120" style={{ transform: `scale(${s})` }} aria-hidden="true">
      <ellipse cx="60" cy="104" rx="34" ry="7" fill="rgba(0,0,0,.12)" />
      <ellipse cx="60" cy="70" rx="32" ry="30" fill={body} stroke="#d9c9a8" strokeWidth="1.5" />
      {type === 'goose' && (
        <path d="M78 40c14-6 20 4 16 14-3 8-12 10-18 6" fill="none" stroke={body} strokeWidth="14" strokeLinecap="round" />
      )}
      <circle cx="60" cy="42" r="22" fill={body} stroke="#d9c9a8" strokeWidth="1.5" />
      <circle cx="52" cy="40" r="3" fill="#3b3026" />
      <circle cx="68" cy="40" r="3" fill="#3b3026" />
      <path d={`M60 46l${type === 'duck' ? '10 3-10 4' : '8 3-8 4'}z`} fill={beak} />
      {type === 'chicken' && <path d="M60 22c-4-6 4-9 6-3 3-6 11-2 6 4" fill="#e8503a" />}
      <path d="M40 92l-6 8M76 92l6 8" stroke="#e0a52e" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="60" cy="70" rx="18" ry="14" fill="rgba(255,255,255,.35)" />
    </svg>
  )
}

/** 作物：stage 0 种子、1 幼苗、2 成长、3 成熟。apple 为苹果树 */
export function CropArt({ crop, stage }: { crop: CropId; stage: number }) {
  if (stage <= 0) {
    return (
      <svg className="crop-art" viewBox="0 0 100 100" aria-hidden="true">
        <ellipse cx="50" cy="80" rx="30" ry="10" fill="#8b5e3c" />
        <ellipse cx="50" cy="76" rx="30" ry="9" fill="#a9744e" />
        <circle cx="50" cy="72" r="3" fill="#6b4423" />
      </svg>
    )
  }
  const sprout = stage === 1
  const grown = stage >= 3
  if (crop === 'apple') {
    return (
      <svg className="crop-art" viewBox="0 0 100 100" aria-hidden="true">
        <ellipse cx="50" cy="88" rx="30" ry="7" fill="rgba(0,0,0,.12)" />
        <path d="M46 88V52h8v36z" fill="#8b5e3c" />
        <circle cx="50" cy="40" r={grown ? 26 : 18} fill="#5fa854" />
        <circle cx="36" cy="46" r={grown ? 18 : 12} fill="#6fbf61" />
        <circle cx="64" cy="46" r={grown ? 18 : 12} fill="#6fbf61" />
        {grown && (
          <>
            <circle cx="40" cy="38" r="5" fill="#e8503a" />
            <circle cx="60" cy="34" r="5" fill="#e8503a" />
            <circle cx="52" cy="52" r="5" fill="#f2634a" />
          </>
        )}
      </svg>
    )
  }
  const leaf = crop === 'carrot' ? '#4f9e4a' : crop === 'corn' ? '#5aa84d' : '#3f9142'
  const fruitColor = crop === 'carrot' ? '#ef8a2b' : crop === 'corn' ? '#f4c734' : '#e85068'
  return (
    <svg className="crop-art" viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="88" rx="26" ry="6" fill="rgba(0,0,0,.12)" />
      <path d="M50 86V56" stroke="#5aa84d" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 68c-14-2-18-12-16-18 10 0 16 6 16 18M50 62c14-2 18-12 16-18-10 0-16 6-16 18" fill={leaf} />
      {crop === 'carrot' ? (
        <path d="M50 54c-10 8-8 26 0 32 8-6 10-24 0-32z" fill={grown ? fruitColor : '#d9b98f'} />
      ) : crop === 'corn' ? (
        <ellipse cx="50" cy="52" rx="9" ry="18" fill={grown ? fruitColor : '#d9c98f'} />
      ) : (
        <>
          <circle cx="42" cy="52" r="8" fill={grown ? fruitColor : '#d9c9b0'} />
          <circle cx="58" cy="52" r="8" fill={grown ? fruitColor : '#d9c9b0'} />
        </>
      )}
      {!sprout && !grown && <circle cx="50" cy="30" r="4" fill="#8fd0e8" opacity=".7" />}
    </svg>
  )
}

/** 牧场场景：草地、棚屋、栅栏 */
export function PastureSceneArt() {
  return (
    <svg className="farm-scene-svg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="200" fill="#bfe6f7" />
      <circle cx="330" cy="42" r="26" fill="#ffe07a" />
      <ellipse cx="80" cy="34" rx="30" ry="12" fill="#fff" opacity=".85" />
      <ellipse cx="150" cy="28" rx="22" ry="9" fill="#fff" opacity=".8" />
      <path d="M0 130Q100 96 200 126T400 120V200H0z" fill="#8fd06a" />
      <path d="M0 150Q120 132 240 152T400 146V200H0z" fill="#79c45c" />
      <rect x="250" y="70" width="110" height="70" rx="6" fill="#b9793f" />
      <path d="M244 72l61-40 61 40z" fill="#d1583f" />
      <rect x="292" y="102" width="28" height="38" rx="3" fill="#7c4a26" />
      <circle cx="270" cy="104" r="8" fill="#ffe08a" />
      <g stroke="#c98d52" strokeWidth="6" strokeLinecap="round">
        <path d="M20 150v30M60 148v32M100 150v30M140 148v32" />
        <path d="M14 158h132M14 174h132" />
      </g>
      <g fill="#f7f2d8">
        <circle cx="180" cy="170" r="3" /><circle cx="200" cy="180" r="2.5" /><circle cx="220" cy="168" r="3" />
      </g>
    </svg>
  )
}

/** 农田场景：天空、泥土垄 */
export function FieldSceneArt() {
  return (
    <svg className="farm-scene-svg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="200" fill="#cfeaf7" />
      <circle cx="60" cy="40" r="22" fill="#ffe07a" />
      <path d="M0 120h400v80H0z" fill="#9b6b45" />
      <g stroke="#7d5233" strokeWidth="3" opacity=".6">
        <path d="M0 138h400M0 160h400M0 182h400" />
      </g>
      <path d="M0 118q100-16 200 0t200 0v10q-100 16-200 0T0 128z" fill="#6faa52" />
    </svg>
  )
}

/** 蛋图形：普通蛋与金蛋 */
export function EggIcon({ golden = false }: { golden?: boolean }) {
  return (
    <svg className={`egg-icon ${golden ? 'golden' : ''}`} viewBox="0 0 40 48" aria-hidden="true">
      <path d="M20 3C10 3 5 20 5 30a15 15 0 0030 0C35 20 30 3 20 3z" fill={golden ? '#ffd23d' : '#fff6e8'} stroke={golden ? '#d9a400' : '#e0d4c0'} strokeWidth="1.5" />
      {golden && <path d="M20 10l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#fff2a8" />}
    </svg>
  )
}
