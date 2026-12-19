/** 果园主题：默认一套，其余可用熟悉的词解锁，或用星星提前解锁，可在果园场景左右滑动切换 */
export type OrchardSignature =
  | 'butterfly' | 'petals' | 'sunflowers' | 'leaves' | 'snow' | 'stars' | 'rainbow'
  | 'mist' | 'candy' | 'seaside' | 'dusk' | 'aurora'
  | 'bamboo' | 'desert' | 'pasture' | 'blossom'

export interface OrchardTheme {
  id: number
  name: string
  badge: string
  /** 需要熟悉的词达到多少才解锁，0 表示默认可用 */
  unlockAt: number
  /** 用星星提前解锁的价格，0 表示只能用熟悉词解锁 */
  starPrice: number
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
    id: 0, name: '阳光果园', badge: '☀️', unlockAt: 0, starPrice: 0,
    skyTop: '#bfe8ff', skyBottom: '#eaf8df',
    grassTop: '#a9dc86', grassBottom: '#7cc45e',
    hill: '#bcd9a8', hillNear: '#a5cd8e',
    forest: ['#9cc98c', '#93c483', '#8cbd7c'],
    sun: '#ffe08a', sunGlow: '#ffe08a', cloud: '#ffffff',
    canopy: ['#5faa52', '#6bbb5c', '#7cc86a'],
    signature: 'butterfly',
  },
  {
    id: 1, name: '春日果园', badge: '🌸', unlockAt: 10, starPrice: 20,
    skyTop: '#ffdcec', skyBottom: '#fff5e2',
    grassTop: '#b9e892', grassBottom: '#92d36d',
    hill: '#d3e3ac', hillNear: '#bcd99b',
    forest: ['#b3e0a2', '#a4d894', '#95cd85'],
    sun: '#fff1b0', sunGlow: '#ffe6a0', cloud: '#fff9fc',
    canopy: ['#f3a2c0', '#f8b6d0', '#facbdd'],
    signature: 'petals',
  },
  {
    id: 2, name: '夏日果园', badge: '🌻', unlockAt: 25, starPrice: 40,
    skyTop: '#79d2ff', skyBottom: '#d9f5ff',
    grassTop: '#7ed65b', grassBottom: '#5cbb45',
    hill: '#9fd27f', hillNear: '#86c16b',
    forest: ['#7fbe6c', '#74b560', '#68a954'],
    sun: '#fff59a', sunGlow: '#ffef7a', cloud: '#ffffff',
    canopy: ['#4fa848', '#62bb52', '#74cd62'],
    signature: 'sunflowers',
  },
  {
    id: 3, name: '秋日果园', badge: '🍂', unlockAt: 50, starPrice: 70,
    skyTop: '#ffddb0', skyBottom: '#fff0d8',
    grassTop: '#dbc76f', grassBottom: '#c2a950',
    hill: '#e2ba7a', hillNear: '#d6a660',
    forest: ['#d99a5b', '#c98a4c', '#b8793c'],
    sun: '#ffd07a', sunGlow: '#ffc266', cloud: '#fff4e6',
    canopy: ['#d98f4b', '#e0a65a', '#e8bd6e'],
    signature: 'leaves',
  },
  {
    id: 4, name: '雪日果园', badge: '❄️', unlockAt: 100, starPrice: 120,
    skyTop: '#dcefff', skyBottom: '#f7fcff',
    grassTop: '#eaf5f8', grassBottom: '#d8ebf0',
    hill: '#eef6f8', hillNear: '#e3eef2',
    forest: ['#cfe0e4', '#c2d6dc', '#b4cbd2'],
    sun: '#fff8e0', sunGlow: '#fff3cf', cloud: '#ffffff',
    canopy: ['#bcd2c8', '#cbe0d6', '#daebe2'],
    signature: 'snow',
  },
  {
    id: 5, name: '星夜果园', badge: '🌙', unlockAt: 200, starPrice: 180,
    skyTop: '#1b2a5e', skyBottom: '#4a3f82',
    grassTop: '#3a5a5c', grassBottom: '#28413f',
    hill: '#3d4c70', hillNear: '#344260',
    forest: ['#33524f', '#2c4744', '#253e3a'],
    sun: '#fff6c8', sunGlow: '#fff2b0', cloud: '#b9c4e8',
    canopy: ['#33564f', '#3d635a', '#477066'],
    signature: 'stars',
  },
  {
    id: 6, name: '彩虹果园', badge: '🌈', unlockAt: 300, starPrice: 240,
    skyTop: '#cfe8ff', skyBottom: '#f6e6ff',
    grassTop: '#a9dc86', grassBottom: '#7cc45e',
    hill: '#bcd9a8', hillNear: '#a5cd8e',
    forest: ['#9cc98c', '#93c483', '#8cbd7c'],
    sun: '#ffe08a', sunGlow: '#ffe08a', cloud: '#ffffff',
    canopy: ['#5faa52', '#6bbb5c', '#7cc86a'],
    signature: 'rainbow',
  },
  {
    id: 7, name: '晨雾果园', badge: '🌫️', unlockAt: 400, starPrice: 200,
    skyTop: '#dfe8e4', skyBottom: '#f4f7f0',
    grassTop: '#a8c9a0', grassBottom: '#88ad82',
    hill: '#c3d2c2', hillNear: '#afc2ad',
    forest: ['#a9c0a5', '#9db79a', '#90ad8e'],
    sun: '#fff3d0', sunGlow: '#fff0c0', cloud: '#f4faf6',
    canopy: ['#6b9e63', '#7cae72', '#8dbf82'],
    signature: 'mist',
  },
  {
    id: 8, name: '糖果果园', badge: '🍭', unlockAt: 500, starPrice: 260,
    skyTop: '#ffe3f1', skyBottom: '#fff6e6',
    grassTop: '#f7c9dc', grassBottom: '#e8a9c8',
    hill: '#f5d4b8', hillNear: '#edc2a4',
    forest: ['#f0b8d2', '#e8a9c8', '#dd9abd'],
    sun: '#fff0a8', sunGlow: '#ffe8a0', cloud: '#fffafc',
    canopy: ['#f29ac0', '#f7b2d2', '#facbe0'],
    signature: 'candy',
  },
  {
    id: 9, name: '海边果园', badge: '🐚', unlockAt: 650, starPrice: 300,
    skyTop: '#a8e6ff', skyBottom: '#e8fbf5',
    grassTop: '#bfe3b4', grassBottom: '#9ccf90',
    hill: '#a9dcd2', hillNear: '#8ecdc0',
    forest: ['#8fce9f', '#82c394', '#74b787'],
    sun: '#fff2a0', sunGlow: '#ffec88', cloud: '#ffffff',
    canopy: ['#57ad7e', '#69bd8c', '#7ccd9a'],
    signature: 'seaside',
  },
  {
    id: 10, name: '黄昏果园', badge: '🌇', unlockAt: 800, starPrice: 340,
    skyTop: '#ff9e7a', skyBottom: '#ffd9a0',
    grassTop: '#c8a86a', grassBottom: '#ac8b52',
    hill: '#d98f6a', hillNear: '#c98058',
    forest: ['#b8794c', '#a86c42', '#985c38'],
    sun: '#fff0b0', sunGlow: '#ffd98a', cloud: '#ffe8d0',
    canopy: ['#c97a4e', '#d98e5e', '#e8a870'],
    signature: 'dusk',
  },
  {
    id: 11, name: '极光果园', badge: '🌌', unlockAt: 1000, starPrice: 400,
    skyTop: '#0e1b3d', skyBottom: '#2b3a6b',
    grassTop: '#2e4a52', grassBottom: '#1f363c',
    hill: '#2a3a5c', hillNear: '#243252',
    forest: ['#274440', '#213a37', '#1b322f'],
    sun: '#e8fff4', sunGlow: '#c8f5e0', cloud: '#9fb8dc',
    canopy: ['#2b5048', '#356052', '#407060'],
    signature: 'aurora',
  },
  {
    id: 12, name: '竹林果园', badge: '🎋', unlockAt: 1200, starPrice: 440,
    skyTop: '#d7efd9', skyBottom: '#f0f8dc',
    grassTop: '#9ed17a', grassBottom: '#79b45e',
    hill: '#b3d49a', hillNear: '#9ac684',
    forest: ['#6fae5e', '#639f54', '#578f4a'],
    sun: '#fff3b8', sunGlow: '#ffec9e', cloud: '#f7fdf2',
    canopy: ['#4f9e46', '#5fae52', '#6fbe60'],
    signature: 'bamboo',
  },
  {
    id: 13, name: '沙漠绿洲', badge: '🏜️', unlockAt: 1400, starPrice: 480,
    skyTop: '#ffe0a8', skyBottom: '#fff2d4',
    grassTop: '#e8cf8e', grassBottom: '#d9b96d',
    hill: '#e7c184', hillNear: '#d9ac6c',
    forest: ['#9fbf72', '#8fae64', '#7f9e56'],
    sun: '#fff6c0', sunGlow: '#ffec9a', cloud: '#fff8e8',
    canopy: ['#5f9e52', '#6fae5e', '#7fbe6e'],
    signature: 'desert',
  },
  {
    id: 14, name: '星空牧场', badge: '🌠', unlockAt: 1600, starPrice: 520,
    skyTop: '#241a4d', skyBottom: '#5a3a7a',
    grassTop: '#4a6b6a', grassBottom: '#35504f',
    hill: '#4a3f70', hillNear: '#3e3560',
    forest: ['#3a5a56', '#324e4a', '#2a423e'],
    sun: '#fff4d8', sunGlow: '#ffe9b8', cloud: '#c0b0e0',
    canopy: ['#3a6058', '#457064', '#50806e'],
    signature: 'pasture',
  },
  {
    id: 15, name: '花海果园', badge: '🌷', unlockAt: 1800, starPrice: 560,
    skyTop: '#ffe0ef', skyBottom: '#fff6e0',
    grassTop: '#b6e59a', grassBottom: '#92d074',
    hill: '#d6e6ac', hillNear: '#c0d99d',
    forest: ['#a9d894', '#9bcd86', '#8cbd78'],
    sun: '#fff0b0', sunGlow: '#ffe49e', cloud: '#fffafc',
    canopy: ['#f2a0c2', '#f7b6d2', '#facde0'],
    signature: 'blossom',
  },
]

export const ORCHARD_BY_ID: Record<number, OrchardTheme> = Object.fromEntries(
  ORCHARD_THEMES.map((t) => [t.id, t]),
)

/** 按熟悉的词数判断某主题是否已解锁 */
export function isOrchardUnlocked(theme: OrchardTheme, familiar: number): boolean {
  return familiar >= theme.unlockAt
}
