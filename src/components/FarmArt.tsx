import type { AnimalId, CropId } from '../types'

/** 五种动物头像；grown 表示长大。游走由外层容器动画控制 */
export function AnimalArt({ type, grown = false }: { type: AnimalId; grown?: boolean }) {
  const s = grown ? 1.15 : 1
  const map: Record<AnimalId, { body: string; head: string; beak?: string }> = {
    chicken: { body: '#fff6e0', head: '#fff6e0', beak: '#f5a623' },
    duck: { body: '#ffe08a', head: '#ffe08a', beak: '#f5a623' },
    goose: { body: '#fdfdf6', head: '#fdfdf6', beak: '#f08a2e' },
    sheep: { body: '#f4f0e6', head: '#5a5048' },
    pig: { body: '#f7b8bd', head: '#f7b8bd' },
  }
  const c = map[type]
  return (
    <svg className={`animal-art animal-${type}`} viewBox="0 0 120 120" style={{ transform: `scale(${s})` }} aria-hidden="true">
      <ellipse cx="60" cy="108" rx="30" ry="6" fill="rgba(0,0,0,.12)" />
      {type === 'sheep' ? (
        <>
          <ellipse cx="60" cy="72" rx="30" ry="26" fill={c.body} stroke="#d8d0bd" strokeWidth="1.5" />
          <circle cx="42" cy="58" r="12" fill="#fffdf7" /><circle cx="60" cy="50" r="13" fill="#fffdf7" />
          <circle cx="78" cy="58" r="12" fill="#fffdf7" /><circle cx="50" cy="82" r="12" fill="#fffdf7" /><circle cx="72" cy="82" r="12" fill="#fffdf7" />
          <ellipse cx="60" cy="44" rx="15" ry="14" fill={c.head} />
          <circle cx="54" cy="42" r="2.6" fill="#fff" /><circle cx="67" cy="42" r="2.6" fill="#fff" />
          <circle cx="54" cy="42" r="1.3" fill="#333" /><circle cx="67" cy="42" r="1.3" fill="#333" />
        </>
      ) : type === 'pig' ? (
        <>
          <ellipse cx="60" cy="72" rx="32" ry="27" fill={c.body} stroke="#e79aa1" strokeWidth="1.5" />
          <circle cx="60" cy="46" r="21" fill={c.head} stroke="#e79aa1" strokeWidth="1.5" />
          <ellipse cx="60" cy="52" rx="10" ry="7" fill="#ef9ea6" />
          <circle cx="57" cy="52" r="1.8" fill="#b06b73" /><circle cx="63" cy="52" r="1.8" fill="#b06b73" />
          <circle cx="52" cy="42" r="2.6" fill="#3b3026" /><circle cx="68" cy="42" r="2.6" fill="#3b3026" />
          <path d="M44 26l6-10 4 12z" fill="#ef9ea6" />
        </>
      ) : (
        <>
          <ellipse cx="60" cy="72" rx="31" ry="29" fill={c.body} stroke="#d9c9a8" strokeWidth="1.5" />
          {type === 'goose' && <path d="M80 40c14-6 20 4 16 14-3 8-12 10-18 6" fill="none" stroke={c.body} strokeWidth="14" strokeLinecap="round" />}
          <circle cx="60" cy="43" r="22" fill={c.head} stroke="#d9c9a8" strokeWidth="1.5" />
          <circle cx="52" cy="41" r="3" fill="#3b3026" /><circle cx="68" cy="41" r="3" fill="#3b3026" />
          <path d={`M60 47l${type === 'duck' ? '10 3-10 4' : '8 3-8 4'}z`} fill={c.beak} />
          {type === 'chicken' && <path d="M60 23c-4-6 4-9 6-3 3-6 11-2 6 4" fill="#e8503a" />}
          <path d="M42 94l-6 8M76 94l6 8" stroke="#e0a52e" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

/** 翻好的土垄：空地翻土后显示，几道松软的沟垄 */
export function TilledSoilArt() {
  return (
    <svg className="crop-art tilled-soil" viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="84" rx="34" ry="11" fill="#7d5233" />
      <ellipse cx="50" cy="79" rx="34" ry="10" fill="#a9744e" />
      <path d="M22 78q9-5 18 0M42 76q9-5 18 0M62 78q9-5 18 0" fill="none" stroke="#8b5e3c" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="36" cy="82" r="1.6" fill="#6b4423" /><circle cx="58" cy="83" r="1.6" fill="#6b4423" />
    </svg>
  )
}

/** 未翻的荒地：草和小石子，提示需要先翻土 */
export function WildSoilArt() {
  return (
    <svg className="crop-art wild-soil" viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="84" rx="33" ry="10" fill="#c9b48c" />
      <path d="M30 80l-2-9M32 80l2-8M68 80l-2-9M70 80l3-7M50 79l-1-7" stroke="#7fa654" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="44" cy="82" rx="3" ry="2" fill="#a89878" />
      <circle cx="60" cy="83" r="2" fill="#a89878" />
    </svg>
  )
}

/** 果篮：收获的作物存这里，可集中卖出 */
export function BasketArt({ count = 0 }: { count?: number }) {
  return (
    <svg className="basket-art" viewBox="0 0 64 56" aria-hidden="true">
      <path d="M14 22h36l-4 28a4 4 0 01-4 3H22a4 4 0 01-4-3z" fill="#d9a86a" stroke="#b9824a" strokeWidth="2" />
      <path d="M18 30h28M19 38h26M22 46h20" stroke="#b9824a" strokeWidth="1.6" />
      <path d="M22 22a10 10 0 0120 0" fill="none" stroke="#b9824a" strokeWidth="2.5" />
      <circle cx="26" cy="20" r="5" fill="#e8503a" /><circle cx="36" cy="19" r="5" fill="#ef8a2b" />
      <circle cx="31" cy="14" r="4.5" fill="#f4c734" />
      {count > 0 && <text x="52" y="16" fontSize="15" fontWeight="800" fill="#c1583f" textAnchor="middle">{count}</text>}
    </svg>
  )
}

/**
 * 作物分阶段：stage 0 埋土，1 破土小芽，2 长叶，3 开花，4 结果。
 * maxStage 为成熟所需浇水次数，用于把浇水进度映射到阶段。
 */
export function CropArt({ crop, stage, maxStage }: { crop: CropId; stage: number; maxStage: number }) {
  const soil = (
    <>
      <ellipse cx="50" cy="84" rx="32" ry="10" fill="#8b5e3c" />
      <ellipse cx="50" cy="79" rx="32" ry="9" fill="#a9744e" />
    </>
  )
  if (stage <= 0) {
    return (
      <svg className="crop-art" viewBox="0 0 100 100" aria-hidden="true">
        {soil}
        <circle cx="50" cy="74" r="3.5" fill="#6b4423" />
        <circle cx="44" cy="76" r="2" fill="#7d5233" /><circle cx="56" cy="76" r="2" fill="#7d5233" />
      </svg>
    )
  }
  const leaf = ['#4f9e4a', '#5aa84d', '#e85068', '#3f9142'][['carrot', 'corn', 'strawberry', 'apple'].indexOf(crop)]
  const fruitColor = ['#ef8a2b', '#f4c734', '#e85068', '#e8503a'][['carrot', 'corn', 'strawberry', 'apple'].indexOf(crop)]
  const sprout = stage === 1
  const flowering = stage < maxStage && stage >= Math.min(3, maxStage - 1)
  const ripe = stage >= maxStage
  return (
    <svg className="crop-art" viewBox="0 0 100 100" aria-hidden="true">
      {soil}
      {crop === 'apple' ? (
        <>
          <path d="M48 78V50h4v28z" fill="#8b5e3c" />
          {stage >= 2 && <><circle cx="50" cy="42" r={ripe ? 24 : 15} fill="#5fa854" /><circle cx="37" cy="48" r={ripe ? 16 : 10} fill="#6fbf61" /><circle cx="63" cy="48" r={ripe ? 16 : 10} fill="#6fbf61" /></>}
          {sprout && <path d="M50 74c-8-2-10-8-8-12 6 0 8 5 8 12" fill={leaf} />}
          {flowering && <g fill="#fff4f6"><circle cx="42" cy="40" r="3" /><circle cx="58" cy="38" r="3" /><circle cx="50" cy="34" r="3" /></g>}
          {ripe && <><circle cx="40" cy="40" r="5" fill={fruitColor} /><circle cx="60" cy="36" r="5" fill={fruitColor} /><circle cx="52" cy="54" r="5" fill={fruitColor} /></>}
        </>
      ) : (
        <>
          <path d="M50 78V54" stroke="#5aa84d" strokeWidth="4" strokeLinecap="round" />
          <path d="M50 66c-14-2-18-12-16-18 10 0 16 6 16 18M50 60c14-2 18-12 16-18-10 0-16 6-16 18" fill={leaf} />
          {sprout && <path d="M50 72c-6-1-8-6-7-9 5 0 7 4 7 9" fill={leaf} />}
          {flowering && <g fill="#fff"><circle cx="43" cy="50" r="4" /><circle cx="57" cy="50" r="4" /><circle cx="50" cy="45" r="4" /></g>}
          {ripe && (
            crop === 'carrot'
              ? <path d="M50 50c-10 8-8 26 0 30 8-4 10-22 0-30z" fill={fruitColor} />
              : crop === 'corn'
                ? <ellipse cx="50" cy="50" rx="9" ry="17" fill={fruitColor} />
                : <><circle cx="42" cy="52" r="8" fill={fruitColor} /><circle cx="58" cy="52" r="8" fill={fruitColor} /></>
          )}
        </>
      )}
    </svg>
  )
}

/** 整片农场全景：天空、远山、树林、草地、小路 */
export function FarmWorldArt() {
  return (
    <svg className="farm-world-svg" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="220" fill="#cdeaf7" />
      <circle cx="340" cy="40" r="26" fill="#ffe07a" />
      <ellipse cx="70" cy="34" rx="34" ry="12" fill="#fff" opacity=".9" />
      <ellipse cx="130" cy="28" rx="24" ry="9" fill="#fff" opacity=".8" />
      <ellipse cx="250" cy="30" rx="30" ry="10" fill="#fff" opacity=".75" />
      <path d="M0 108l60-40 50 34 70-52 60 46 60-38 100 60v46H0z" fill="#a8cf94" />
      <path d="M0 140q80-24 160-6t240-10v96H0z" fill="#8ccb6a" />
      <path d="M0 168q120-20 240 0t160-6v64H0z" fill="#7cc25e" />
      <circle cx="30" cy="120" r="18" fill="#5fa854" /><rect x="27" y="120" width="6" height="20" fill="#8b5e3c" />
      <circle cx="372" cy="124" r="20" fill="#5fa854" /><rect x="369" y="124" width="6" height="22" fill="#8b5e3c" />
      <path d="M170 220q30-40 60-70" fill="none" stroke="#d8c08a" strokeWidth="16" strokeLinecap="round" opacity=".8" />
    </svg>
  )
}

/** 圈舍底座：木栅栏 + 草地地面，动物在其中游走 */
export function PenArt({ type }: { type: AnimalId }) {
  const ground = type === 'pig' ? '#d9b98f' : type === 'sheep' ? '#cfe0a8' : '#cfe8a0'
  const hutX = type === 'pig' ? 140 : 12
  return (
    <svg className="pen-svg" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="78" width="200" height="42" fill={ground} />
      <rect x={hutX} y="44" width="46" height="34" rx="4" fill="#d9a86a" />
      <path d={`M${hutX - 4} 46l27-22 27 22z`} fill="#c1583f" />
      <g stroke="#b9824a" strokeWidth="7" strokeLinecap="round">
        <path d="M10 78v34M50 78v34M90 78v34M130 78v34M170 78v34" />
        <path d="M4 86h192M4 102h192" />
      </g>
    </svg>
  )
}

/** 蛋图形 */
export function EggIcon({ golden = false }: { golden?: boolean }) {
  return (
    <svg className={`egg-icon ${golden ? 'golden' : ''}`} viewBox="0 0 40 48" aria-hidden="true">
      <path d="M20 3C10 3 5 20 5 30a15 15 0 0030 0C35 20 30 3 20 3z" fill={golden ? '#ffd23d' : '#fff6e8'} stroke={golden ? '#d9a400' : '#e0d4c0'} strokeWidth="1.5" />
      {golden && <path d="M20 10l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#fff2a8" />}
    </svg>
  )
}

export function WoolIcon() {
  return (
    <svg className="wool-icon" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="12" fill="#fffdf7" stroke="#ddd5c4" strokeWidth="1.5" />
      <circle cx="13" cy="14" r="7" fill="#fffdf7" /><circle cx="27" cy="14" r="7" fill="#fffdf7" />
      <circle cx="13" cy="27" r="7" fill="#fffdf7" /><circle cx="27" cy="27" r="7" fill="#fffdf7" />
    </svg>
  )
}
