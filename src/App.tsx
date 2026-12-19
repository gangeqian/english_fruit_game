import { useCallback, useState } from 'react'
import type { GameDefinition, Level, RoundResult, RoundSnapshot, SaveData, Settlement, WordEntry } from './types'
import { loadSave, writeSave } from './platform/storage'
import { claimEgg, settleRound } from './platform/rewards'
import { pickWords } from './learning/question'
import { today } from './utils/date'
import { getGame, DEFAULT_GAME_ID } from './platform/registry'
import Home from './pages/Home'
import Result from './pages/Result'
import MyOrchard from './pages/MyOrchard'
import MyFarm from './pages/MyFarm'
import MyZoo from './pages/MyZoo'
import WordBook from './pages/WordBook'
import StorybookApp from './storybook/StorybookApp'
import './styles.css'

type View = 'home' | 'game' | 'result' | 'orchard' | 'farm' | 'zoo' | 'book' | 'storybook'

function makeRoundId(): string {
  return `r_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave())
  const [view, setView] = useState<View>('home')
  const [round, setRound] = useState<RoundSnapshot | null>(null)
  const [roundWords, setRoundWords] = useState<WordEntry[]>([])
  const [settlement, setSettlement] = useState<Settlement | null>(null)
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null)

  const persist = useCallback((next: SaveData) => {
    setSave(next)
    writeSave(next)
  }, [])

  const startGame = useCallback((level: Level, forceDefault: boolean, gameId: string = DEFAULT_GAME_ID) => {
    // 每次开局读取最新存档，兼容多标签页
    const fresh = loadSave()
    const game = getGame(gameId) ?? getGame(DEFAULT_GAME_ID)!
    const isListen = game.id === 'listen'
    // 听音辨词：10 个果子、无需中文唯一；果园配对：4 对、严格冲突校验
    const count = isListen ? 10 : 4
    const picked = pickWords(fresh, {
      level,
      date: today(),
      count,
      strict: !isListen,
      preferBasic: isListen,
      forceDefault,
      lastRoundWordIds: fresh.lastRoundWordIds,
    })
    if (picked.words.length !== count) return
    const practiceType = isListen ? 'audio-to-word' : 'en-to-zh'
    const snapshot: RoundSnapshot = {
      roundId: makeRoundId(),
      wordIds: picked.words.map((w) => w.id),
      level,
      containsNewWord: picked.containsNewWord,
      containsDueReview: picked.containsDueReview,
      createdAt: new Date().toISOString(),
      settled: false,
      isDefault: picked.isDefault,
      practiceType,
      gameId: game.id,
    }
    setRound(snapshot)
    setRoundWords(picked.words)
    setActiveGame(game)
    setView('game')
  }, [])

  const handleSettled = useCallback((result: RoundResult) => {
    // 结算前重新读取，避免多标签页重复计星
    const fresh = loadSave()
    const settled = settleRound(fresh, result, today())
    persist(settled.save)
    setSettlement(settled.settlement)
    setView('result')
  }, [persist])

  const handleDemoSeen = useCallback(() => {
    const fresh = loadSave()
    if (!fresh.demoSeen) persist({ ...fresh, demoSeen: true })
  }, [persist])

  if (view === 'game' && round) {
    const game = activeGame ?? getGame(DEFAULT_GAME_ID)
    if (!game) return null
    const Component = game.Component
    return (
      <Component
        key={round.roundId}
        round={round}
        words={roundWords}
        demoSeen={save.demoSeen}
        onDemoSeen={handleDemoSeen}
        onExit={() => setView('home')}
        onSettled={handleSettled}
      />
    )
  }

  if (view === 'result' && settlement && round) {
    return (
      <Result
        save={save}
        round={round}
        settlement={settlement}
        onAgain={() => startGame(round.level, false, round.gameId ?? DEFAULT_GAME_ID)}
        onOrchard={() => setView('orchard')}
        onFarm={() => setView('farm')}
        onHome={() => setView('home')}
        onEgg={() => persist(claimEgg(loadSave(), round.roundId))}
        onSave={persist}
      />
    )
  }

  if (view === 'orchard') {
    return <MyOrchard save={save} onSave={persist} onBack={() => setView('home')} />
  }

  if (view === 'farm') {
    return <MyFarm save={save} onSave={persist} onBack={() => setView('home')} />
  }

  if (view === 'zoo') {
    return <MyZoo save={save} onSave={persist} onBack={() => setView('home')} />
  }

  if (view === 'book') {
    return <WordBook save={save} onSave={persist} onBack={() => setView('home')} />
  }

  if (view === 'storybook') {
    return <StorybookApp save={save} onSave={persist} onBack={() => setView('home')} />
  }

  return (
    <Home
      save={save}
      onStart={startGame}
      onOrchard={() => setView('orchard')}
      onFarm={() => setView('farm')}
      onZoo={() => setView('zoo')}
      onBook={() => setView('book')}
      onStorybook={() => setView('storybook')}
    />
  )
}
