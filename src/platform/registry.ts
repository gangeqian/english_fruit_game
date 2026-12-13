import type { GameDefinition } from '../types'
import { OrchardGame } from '../games/orchard/OrchardGame'
import { ListenGame } from '../games/listen/ListenGame'

/**
 * 游戏注册表：新增单元只需在这里追加一条，首页自动生成入口。
 * 发音、存档、结算与词库由各单元共享，无需改动果园组件。
 */
export const GAMES: GameDefinition[] = [
  {
    id: 'orchard',
    title: '果园削削乐',
    cover: 'orchard',
    description: '听发音，划果子，把英文果子送到对应的中文木牌上',
    Component: OrchardGame,
  },
  {
    id: 'listen',
    title: '听音消消乐',
    cover: 'listen',
    description: '果子往下掉，听到哪个就点掉哪个，练练小耳朵',
    Component: ListenGame,
  },
]

export const DEFAULT_GAME_ID = GAMES[0].id

export function getGame(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id)
}
