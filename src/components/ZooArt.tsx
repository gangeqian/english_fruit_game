import type { FruitTreeId, ZooAnimalId, ZooHabitat } from '../types'

/** 13 种野生动物头像，viewBox 统一 120x120，游走动画由外层容器控制 */
export function ZooAnimalArt({ type }: { type: ZooAnimalId }) {
  const eye = (x: number, y: number) => (
    <>
      <circle cx={x} cy={y} r="3" fill="#fff" />
      <circle cx={x} cy={y} r="1.5" fill="#2b241d" />
    </>
  )
  return (
    <svg className={`zoo-animal-art zoo-${type}`} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="110" rx="34" ry="6" fill="rgba(0,0,0,.12)" />
      {type === 'giraffe' && (
        <>
          <path d="M48 62h26v30H48z" fill="#f5c56a" />
          <path d="M50 70h22M50 80h22M50 90h22" stroke="#c98a34" strokeWidth="4" />
          <rect x="64" y="16" width="16" height="48" rx="8" fill="#f5c56a" />
          <path d="M66 24h12M66 34h12M66 44h12M66 54h12" stroke="#c98a34" strokeWidth="3" />
          <ellipse cx="74" cy="18" rx="13" ry="10" fill="#f7d083" />
          <path d="M66 10l2-7 4 7zM78 9l3-7 3 8z" fill="#c98a34" />
          {eye(70, 16)}{eye(80, 16)}
          <circle cx="84" cy="22" r="1.8" fill="#2b241d" />
        </>
      )}
      {type === 'elephant' && (
        <>
          <ellipse cx="58" cy="70" rx="34" ry="30" fill="#a9b6c2" />
          <circle cx="60" cy="46" r="25" fill="#b7c3ce" />
          <ellipse cx="34" cy="52" rx="13" ry="18" fill="#93a3b2" />
          <ellipse cx="86" cy="52" rx="13" ry="18" fill="#93a3b2" />
          <path d="M60 56c8 0 14 8 12 20-2 10-10 14-16 8" fill="none" stroke="#a9b6c2" strokeWidth="12" strokeLinecap="round" />
          {eye(52, 44)}{eye(70, 44)}
          <path d="M52 92v14M68 92v14" stroke="#a9b6c2" strokeWidth="12" strokeLinecap="round" />
        </>
      )}
      {type === 'zebra' && (
        <>
          <ellipse cx="58" cy="70" rx="34" ry="26" fill="#fdfcf8" />
          <path d="M40 50l8 6M56 48l8 8M72 50l8 6M38 68l9 6M58 66l9 6M76 68l6 5" stroke="#3b3630" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="78" cy="52" rx="18" ry="16" fill="#fdfcf8" />
          <path d="M66 42l4 6M78 38l3 6M88 44l3 6" stroke="#3b3630" strokeWidth="4" strokeLinecap="round" />
          <path d="M70 34l-3-12 10 8zM86 34l4-12 4 12z" fill="#3b3630" />
          <path d="M70 34l10 8 6-8z" fill="#fdfcf8" />
          {eye(76, 50)}{eye(88, 52)}
          <path d="M46 92v14M70 92v14" stroke="#3b3630" strokeWidth="7" strokeLinecap="round" />
        </>
      )}
      {type === 'lion' && (
        <>
          <circle cx="60" cy="56" r="34" fill="#d99a3c" />
          <circle cx="60" cy="56" r="26" fill="#f2c76b" />
          <circle cx="60" cy="60" r="19" fill="#fbe0a0" />
          {eye(52, 54)}{eye(68, 54)}
          <path d="M56 62l4 4 4-4z" fill="#8a5a2b" />
          <path d="M58 68q2 4 4 0" stroke="#8a5a2b" strokeWidth="2" fill="none" />
          <path d="M40 88h40v18H40z" fill="#f2c76b" />
          <circle cx="66" cy="100" r="5" fill="#b8792c" />
        </>
      )}
      {type === 'kangaroo' && (
        <>
          <ellipse cx="56" cy="72" rx="30" ry="28" fill="#d59a63" />
          <ellipse cx="72" cy="46" rx="17" ry="19" fill="#e0ab77" />
          <path d="M60 34l-4-12 10 9zM80 34l6-11 3 13z" fill="#d59a63" />
          {eye(68, 44)}{eye(80, 44)}
          <ellipse cx="46" cy="62" rx="12" ry="15" fill="#e8bd92" />
          <circle cx="46" cy="54" r="5" fill="#d59a63" />
          <path d="M40 92l-8 14M64 92l10 14" stroke="#c98a52" strokeWidth="9" strokeLinecap="round" />
          <path d="M84 66c14 4 16 16 6 20" fill="none" stroke="#d59a63" strokeWidth="8" strokeLinecap="round" />
        </>
      )}
      {type === 'panda' && (
        <>
          <circle cx="60" cy="62" r="34" fill="#fdfdfb" />
          <circle cx="36" cy="36" r="12" fill="#333" /><circle cx="84" cy="36" r="12" fill="#333" />
          <ellipse cx="47" cy="56" rx="10" ry="12" fill="#333" transform="rotate(-15 47 56)" />
          <ellipse cx="73" cy="56" rx="10" ry="12" fill="#333" transform="rotate(15 73 56)" />
          {eye(47, 56)}{eye(73, 56)}
          <ellipse cx="60" cy="72" rx="6" ry="4" fill="#333" />
          <path d="M54 80q6 6 12 0" stroke="#333" strokeWidth="2" fill="none" />
        </>
      )}
      {type === 'monkey' && (
        <>
          <circle cx="30" cy="60" r="12" fill="#a9713f" /><circle cx="90" cy="60" r="12" fill="#a9713f" />
          <ellipse cx="60" cy="66" rx="30" ry="30" fill="#b07c47" />
          <ellipse cx="60" cy="54" rx="22" ry="20" fill="#e6c49a" />
          <ellipse cx="60" cy="60" rx="16" ry="13" fill="#f0d9b8" />
          {eye(52, 50)}{eye(68, 50)}
          <circle cx="44" cy="52" r="5" fill="#c08c55" /><circle cx="76" cy="52" r="5" fill="#c08c55" />
          <path d="M54 64q6 5 12 0" stroke="#8a5a30" strokeWidth="2" fill="none" />
        </>
      )}
      {type === 'fox' && (
        <>
          <path d="M32 30l10 22 18-6zM88 30l-10 22-18-6z" fill="#e8763a" />
          <ellipse cx="60" cy="66" rx="30" ry="28" fill="#ef8c45" />
          <path d="M60 44l-20 24 20 22 20-22z" fill="#fdf3e6" />
          {eye(50, 60)}{eye(70, 60)}
          <path d="M54 72l6 6 6-6z" fill="#3b3026" />
          <path d="M60 78v6" stroke="#3b3026" strokeWidth="2" />
        </>
      )}
      {type === 'tiger' && (
        <>
          <circle cx="36" cy="34" r="10" fill="#f0a03c" /><circle cx="84" cy="34" r="10" fill="#f0a03c" />
          <circle cx="60" cy="62" r="34" fill="#f0a03c" />
          <path d="M60 32l-6 10M60 32l6 10M40 44l8 8M80 44l-8 8M32 64l10 2M88 64l-10 2" stroke="#5a3a1c" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="60" cy="72" rx="18" ry="14" fill="#fdf3e6" />
          {eye(50, 58)}{eye(70, 58)}
          <path d="M55 70l5 5 5-5z" fill="#5a3a1c" />
        </>
      )}
      {type === 'deer' && (
        <>
          <path d="M44 30l-6-16 10 10 6-14 4 16zM76 30l6-16-10 10-6-14-4 16z" fill="#9b6b3e" />
          <ellipse cx="60" cy="68" rx="28" ry="28" fill="#c98c52" />
          <ellipse cx="60" cy="78" rx="18" ry="14" fill="#f0d9b8" />
          <circle cx="48" cy="62" r="3" fill="#fff" /><circle cx="72" cy="62" r="3" fill="#fff" />
          {eye(48, 62)}{eye(72, 62)}
          <circle cx="60" cy="84" r="3" fill="#5a3a1c" />
          <circle cx="46" cy="70" r="3" fill="#fff" opacity=".7" /><circle cx="74" cy="70" r="3" fill="#fff" opacity=".7" />
        </>
      )}
      {type === 'penguin' && (
        <>
          <ellipse cx="60" cy="68" rx="30" ry="34" fill="#2e3a4a" />
          <ellipse cx="60" cy="74" rx="20" ry="27" fill="#fdfdfb" />
          <ellipse cx="60" cy="40" rx="22" ry="20" fill="#2e3a4a" />
          <circle cx="54" cy="40" r="3.2" fill="#fff" /><circle cx="66" cy="40" r="3.2" fill="#fff" />
          <circle cx="54" cy="40" r="1.5" fill="#222" /><circle cx="66" cy="40" r="1.5" fill="#222" />
          <path d="M60 47l8 4-8 4z" fill="#f5a623" />
          <path d="M32 66l-10 12M88 66l10 12" stroke="#2e3a4a" strokeWidth="9" strokeLinecap="round" />
          <path d="M50 100l-6 8M70 100l6 8" stroke="#f5a623" strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      {type === 'polarBear' && (
        <>
          <ellipse cx="60" cy="70" rx="34" ry="30" fill="#f4f7f8" stroke="#d6e2e6" strokeWidth="1.5" />
          <circle cx="60" cy="44" r="24" fill="#fbfdfd" />
          <circle cx="44" cy="26" r="8" fill="#fbfdfd" /><circle cx="76" cy="26" r="8" fill="#fbfdfd" />
          {eye(52, 42)}{eye(68, 42)}
          <ellipse cx="60" cy="54" rx="7" ry="5" fill="#3b3026" />
          <path d="M40 92v14M78 92v14" stroke="#f4f7f8" strokeWidth="14" strokeLinecap="round" />
        </>
      )}
      {type === 'peacock' && (
        <>
          <path d="M60 20c-26 0-42 20-42 46 0 18 10 34 24 42l6-10c-10-8-16-20-16-32 0-20 12-34 28-34z" fill="#3fa86a" />
          <path d="M60 20c26 0 42 20 42 46 0 18-10 34-24 42l-6-10c10-8 16-20 16-32 0-20-12-34-28-34z" fill="#4fbc78" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={22 + i * 4} cy={40 + i * 12} r="6" fill={i % 2 ? '#7ec8ff' : '#b48cff'} />
          ))}
          <ellipse cx="60" cy="72" rx="16" ry="18" fill="#3a86c9" />
          <circle cx="60" cy="48" r="11" fill="#4f9fd8" />
          <path d="M60 36l4-8 2 9z" fill="#f5c56a" />
          {eye(56, 46)}{eye(65, 46)}
          <path d="M56 52h8l-4 5z" fill="#f5a623" />
        </>
      )}
    </svg>
  )
}

/** 四个展区的背景插画 */
export function HabitatArt({ habitat }: { habitat: ZooHabitat }) {
  const sky: Record<ZooHabitat, [string, string]> = {
    grassland: ['#a8e2ff', '#eaf8d8'],
    forest: ['#c9ecd8', '#eaf6d8'],
    polar: ['#d6ecff', '#f2fbff'],
    wetland: ['#bfeaf5', '#e6f7e4'],
  }
  const ground: Record<ZooHabitat, string> = {
    grassland: '#a9d86f', forest: '#8dc46a', polar: '#e6f4f7', wetland: '#9ed0a0',
  }
  return (
    <svg className="habitat-art" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${habitat}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky[habitat][0]} />
          <stop offset="100%" stopColor={sky[habitat][1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill={`url(#sky-${habitat})`} />
      <circle cx="340" cy="40" r="20" fill={habitat === 'polar' ? '#fffbe0' : '#ffe08a'} />
      <g fill="#fff" opacity=".85">
        <ellipse cx="70" cy="40" rx="24" ry="9" /><ellipse cx="90" cy="35" rx="16" ry="6" />
        <ellipse cx="210" cy="30" rx="20" ry="7" />
      </g>
      {habitat === 'forest' && (
        <g fill="#5fa363">
          <path d="M40 150l20-60 20 60zM90 150l24-72 24 72zM310 150l22-66 22 66zM360 150l18-56 18 56z" />
          <path d="M150 148l18-52 18 52z" fill="#77b56f" />
        </g>
      )}
      {habitat === 'polar' && (
        <g>
          <path d="M0 140l50-30 60 26 70-34 80 32 60-24 80 30v60H0z" fill="#eaf6fb" />
          <path d="M0 150l70-20 80 18 90-22 80 20 80-16v70H0z" fill="#d8ecf4" />
        </g>
      )}
      {habitat === 'wetland' && (
        <g>
          <path d="M0 138q60-16 120 0t120 0 160 0v62H0z" fill="#8fd0de" />
          <path d="M20 128l6-30 6 30zM60 132l5-24 5 24zM340 130l6-28 6 28z" fill="#6fae7a" />
        </g>
      )}
      {habitat === 'grassland' && (
        <path d="M0 150q80-24 160 0t240 0v50H0z" fill="#8fc95e" />
      )}
      <path d="M0 156q100-18 200 0t200 0v44H0z" fill={ground[habitat]} />
    </svg>
  )
}

/** 果园里可种的果树：结不同果子，viewBox 100x100 */
export function FruitTreeArt({ tree }: { tree: FruitTreeId }) {
  const defs: Record<FruitTreeId, { fruit: string; alt: string; leaf: string }> = {
    appleTree: { fruit: '#ff5b47', alt: '#ff8a6a', leaf: '#5faa52' },
    orangeTree: { fruit: '#ffa32e', alt: '#ffc45e', leaf: '#4fa848' },
    pearTree: { fruit: '#d9d24a', alt: '#ece57a', leaf: '#62b052' },
    peachTree: { fruit: '#ff9bb3', alt: '#ffc0d0', leaf: '#5faa52' },
    cherryTree: { fruit: '#e8365d', alt: '#ff6f8d', leaf: '#4f9e46' },
    persimmonTree: { fruit: '#f5822a', alt: '#ffab5c', leaf: '#5a9e48' },
    pomegranateTree: { fruit: '#d8304f', alt: '#f2637a', leaf: '#4f9e46' },
    grapeTree: { fruit: '#8e4bc9', alt: '#b47ce0', leaf: '#4fa848' },
  }
  const c = defs[tree]
  const isGrape = tree === 'grapeTree'
  return (
    <svg className="fruit-tree-art" viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="90" rx="30" ry="7" fill="rgba(0,0,0,.12)" />
      {isGrape ? (
        <>
          <path d="M20 34h60M26 34v50M74 34v50" stroke="#9b6b3e" strokeWidth="4" fill="none" />
          <path d="M30 44q40-14 40 0M30 60q40-14 40 0M30 76q40-14 40 0" stroke={c.leaf} strokeWidth="6" fill="none" />
          {[36, 48, 60, 42, 54, 66].map((x, i) => (
            <circle key={i} cx={x} cy={50 + (i % 3) * 16} r="5" fill={i % 2 ? c.fruit : c.alt} />
          ))}
        </>
      ) : (
        <>
          <path d="M46 92h8V56h-8z" fill="#a86c34" />
          <circle cx="50" cy="42" r="24" fill={c.leaf} />
          <circle cx="34" cy="50" r="16" fill={c.leaf} />
          <circle cx="66" cy="50" r="16" fill={c.leaf} />
          <circle cx="50" cy="30" r="15" fill={c.alt} opacity=".5" />
          {[[38, 40], [62, 38], [50, 52], [70, 52], [30, 50]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill={i % 2 ? c.fruit : c.alt} />
          ))}
        </>
      )}
    </svg>
  )
}
