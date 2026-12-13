/** 果园主题：默认一套，其余按熟悉的词解锁，可在果园场景左右滑动切换 */
export type OrchardSignature = 'butterfly' | 'petals' | 'sunflowers' | 'leaves' | 'snow' | 'stars' | 'rainbow'

export interface OrchardTheme {
  id: number
  name: string
  badge: string
  /** 需要熟悉的词达到多少才解锁，0 表示默认可用 */
  unlockAt: number
  skyTop: string
  skyBottom: string
  grassTop: string
  grassBottom: string
  hill: string
  hillNear: string
  forest: string[]
  sun: string
  sunGlow: string
  cloud: string
  /** 果树枝叶的三种绿（秋、冬、夜会有各自色调） */
  canopy: [string, string, string]
  signature: OrchardSignature
}

export const ORCHARD_THEMES: OrchardTheme[] = [
  {
    id: 0, name: '阳光果园', badge: '☀️', unlockAt: 0,
    skyTop: '#bfe8ff', skyBottom: '#eaf8df',
    grassTop: '#a9dc86', grassBottom: '#7cc45e',
    hill: '#bcd9a8', hillNear: '#a5cd8e',
    forest: ['#9cc98c', '#93c483', '#8cbd7c'],
    sun: '#ffe08a', sunGlow: '#ffe08a', cloud: '#ffffff',
    canopy: ['#5faa52', '#6bbb5c', '#7cc86a'],
    signature: 'butterfly',
  },
  {
    id: 1, name: '春日果园', badge: '🌸', unlockAt: 10,
    skyTop: '#ffdcec', skyBottom: '#fff5e2',
    grassTop: '#b9e892', grassBottom: '#92d36d',
    hill: '#d3e3ac', hillNear: '#bcd99b',
    forest: ['#b3e0a2', '#a4d894', '#95cd85'],
    sun: '#fff1b0', sunGlow: '#ffe6a0', cloud: '#fff9fc',
    canopy: ['#f3a2c0', '#f8b6d0', '#facbdd'],
    signature: 'petals',
  },
  {
    id: 2, name: '夏日果园', badge: '🌻', unlockAt: 25,
    skyTop: '#79d2ff', skyBottom: '#d9f5ff',
    grassTop: '#7ed65b', grassBottom: '#5cbb45',
    hill: '#9fd27f', hillNear: '#86c16b',
    forest: ['#7fbe6c', '#74b560', '#68a954'],
    sun: '#fff59a', sunGlow: '#ffef7a', cloud: '#ffffff',
    canopy: ['#4fa848', '#62bb52', '#74cd62'],
    signature: 'sunflowers',
  },
  {
    id: 3, name: '秋日果园', badge: '🍂', unlockAt: 50,
    skyTop: '#ffddb0', skyBottom: '#fff0d8',
    grassTop: '#dbc76f', grassBottom: '#c2a950',
    hill: '#e2ba7a', hillNear: '#d6a660',
    forest: ['#d99a5b', '#c98a4c', '#b8793c'],
    sun: '#ffd07a', sunGlow: '#ffc266', cloud: '#fff4e6',
    canopy: ['#d98f4b', '#e0a65a', '#e8bd6e'],
    signature: 'leaves',
  },
  {
    id: 4, name: '雪日果园', badge: '❄️', unlockAt: 100,
    skyTop: '#dcefff', skyBottom: '#f7fcff',
    grassTop: '#eaf5f8', grassBottom: '#d8ebf0',
    hill: '#eef6f8', hillNear: '#e3eef2',
    forest: ['#cfe0e4', '#c2d6dc', '#b4cbd2'],
    sun: '#fff8e0', sunGlow: '#fff3cf', cloud: '#ffffff',
    canopy: ['#bcd2c8', '#cbe0d6', '#daebe2'],
    signature: 'snow',
  },
  {
    id: 5, name: '星夜果园', badge: '🌙', unlockAt: 200,
    skyTop: '#1b2a5e', skyBottom: '#4a3f82',
    grassTop: '#3a5a5c', grassBottom: '#28413f',
    hill: '#3d4c70', hillNear: '#344260',
    forest: ['#33524f', '#2c4744', '#253e3a'],
    sun: '#fff6c8', sunGlow: '#fff2b0', cloud: '#b9c4e8',
    canopy: ['#33564f', '#3d635a', '#477066'],
    signature: 'stars',
  },
  {
    id: 6, name: '彩虹果园', badge: '🌈', unlockAt: 300,
    skyTop: '#cfe8ff', skyBottom: '#f6e6ff',
    grassTop: '#a9dc86', grassBottom: '#7cc45e',
    hill: '#bcd9a8', hillNear: '#a5cd8e',
    forest: ['#9cc98c', '#93c483', '#8cbd7c'],
    sun: '#ffe08a', sunGlow: '#ffe08a', cloud: '#ffffff',
    canopy: ['#5faa52', '#6bbb5c', '#7cc86a'],
    signature: 'rainbow',
  },
]

export const ORCHARD_BY_ID: Record<number, OrchardTheme> = Object.fromEntries(
  ORCHARD_THEMES.map((t) => [t.id, t]),
)

/** 按熟悉的词数判断某主题是否已解锁 */
export function isOrchardUnlocked(theme: OrchardTheme, familiar: number): boolean {
  return familiar >= theme.unlockAt
}
