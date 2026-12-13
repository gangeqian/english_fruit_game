import { useRef, useState } from 'react'
import type { GameProps, WordAttempt, WordEntry } from '../../types'
import { VOCAB_BY_ID } from '../../data/vocab'
import { areConflicting, shuffledAnswers } from '../../learning/question'
import { playExample, playSfx, playWord, stop } from '../../learning/speech'
import { BasketArt, FruitArt, WoodCard } from '../../components/Art'

interface TraceState {
  x1: number
  y1: number
  x2: number
  y2: number
  fromId: string
}
interface SliceState {
  x: number
  y: number
}

export function OrchardGame({
  round,
  words,
  demoSeen,
  onDemoSeen,
  onExit,
  onSettled,
}: GameProps) {
  const [leftWords] = useState<WordEntry[]>(() => [...words])
  const [rightWords] = useState<WordEntry[]>(() => shuffledAnswers(words))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [slicing, setSlicing] = useState<Record<string, SliceState>>({})
  const [wrongCard, setWrongCard] = useState<string | null>(null)
  const [hoverCard, setHoverCard] = useState<string | null>(null)
  const [hintLevels, setHintLevels] = useState<Record<string, number>>({})
  const [candidateHighlight, setCandidateHighlight] = useState<Record<string, string[]>>({})
  const [trace, setTrace] = useState<TraceState | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [speechNotice, setSpeechNotice] = useState<string | null>(null)
  const [showDemo, setShowDemo] = useState(!demoSeen)
  const [spinWindmill, setSpinWindmill] = useState(false)

  const attemptsRef = useRef<Record<string, WordAttempt>>({})
  const activePointerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; fruitId: string } | null>(null)
  const movedRef = useRef(false)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const settledRef = useRef(false)
  const pendingRef = useRef<Set<string>>(new Set())
  const toastTimer = useRef<number | null>(null)
  const noticeTimer = useRef<number | null>(null)

  const flash = (text: string) => {
    setToast(text)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 1800)
  }

  const reportSpeech = (ok: boolean, message?: string) => {
    if (ok || !message) return
    setSpeechNotice(message)
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setSpeechNotice(null), 2600)
  }

  const cancelDemo = () => {
    if (!showDemo) return
    setShowDemo(false)
    onDemoSeen()
  }

  const selectWord = (word: WordEntry) => {
    cancelDemo()
    stop()
    setSelectedId(word.id)
    reportSpeech(playWord(word).ok, '这台设备暂时不能发音，可以看着单词继续配对')
  }

  const finish = () => {
    if (settledRef.current) return
    settledRef.current = true
    stop()
    onSettled({
      roundId: round.roundId,
      wordIds: round.wordIds,
      level: round.level,
      attempts: Object.values(attemptsRef.current),
      containsNewWord: round.containsNewWord,
      containsDueReview: round.containsDueReview,
      isDefault: round.isDefault,
    })
  }

  const cardAt = (clientX: number, clientY: number): WordEntry | null => {
    const board = boardRef.current
    if (!board) return null
    for (const w of rightWords) {
      if (matched.includes(w.id)) continue
      const el = board.querySelector(`[data-card-id="${w.id}"]`) as HTMLElement | null
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return w
      }
    }
    return null
  }

  const submit = (fruitId: string, cardId: string, dir: { x: number; y: number } | null) => {
    if (settledRef.current) return
    if (matched.includes(fruitId) || matched.includes(cardId)) return
    if (pendingRef.current.has(fruitId)) return
    const correct = fruitId === cardId
    const isFirst = !attemptsRef.current[fruitId]
    const remaining = rightWords.filter((w) => !matched.includes(w.id)).length
    const usedHint = (hintLevels[fruitId] ?? 0) > 0
    if (isFirst) {
      attemptsRef.current[fruitId] = {
        wordId: fruitId,
        firstSubmitCorrect: correct,
        usedHint,
        candidateCountAtSubmit: remaining,
      }
    } else if (usedHint) {
      attemptsRef.current[fruitId].usedHint = true
    }

    if (correct) {
      pendingRef.current.add(fruitId)
      playSfx('success')
      playSfx('slice')
      const isLast = matched.length + 1 === 4
      setSlicing((prev) => ({
        ...prev,
        [fruitId]: dir ?? { x: 70, y: 35 },
      }))
      window.setTimeout(() => {
        setMatched((prev) => (prev.includes(fruitId) ? prev : [...prev, fruitId]))
        pendingRef.current.delete(fruitId)
        setSlicing((prev) => {
          const next = { ...prev }
          delete next[fruitId]
          return next
        })
        setSelectedId((cur) => (cur === fruitId ? null : cur))
        if (isLast) window.setTimeout(finish, 220)
      }, 440)
    } else {
      playSfx('wrong')
      setWrongCard(cardId)
      window.setTimeout(() => setWrongCard((cur) => (cur === cardId ? null : cur)), 420)
    }
  }

  // ===== 果子指针事件 =====
  const onFruitDown = (e: React.PointerEvent<HTMLDivElement>, word: WordEntry) => {
    if (activePointerRef.current !== null) return // 第二根手指误触
    if (matched.includes(word.id)) return
    activePointerRef.current = e.pointerId
    dragStartRef.current = { x: e.clientX, y: e.clientY, fruitId: word.id }
    movedRef.current = false
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* 忽略捕获失败 */
    }
    selectWord(word)
  }

  const onFruitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return
    const start = dragStartRef.current
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.hypot(dx, dy) > 8) {
      movedRef.current = true
      const board = boardRef.current
      const rect = board?.getBoundingClientRect()
      setTrace({
        x1: start.x - (rect?.left ?? 0),
        y1: start.y - (rect?.top ?? 0),
        x2: e.clientX - (rect?.left ?? 0),
        y2: e.clientY - (rect?.top ?? 0),
        fromId: start.fruitId,
      })
      // 途经的中文卡只高亮，不提交
      setHoverCard(cardAt(e.clientX, e.clientY)?.id ?? null)
    }
  }

  const onFruitUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return
    const start = dragStartRef.current
    activePointerRef.current = null
    dragStartRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    setTrace(null)
    setHoverCard(null)
    if (movedRef.current) {
      movedRef.current = false
      const card = cardAt(e.clientX, e.clientY)
      if (card && start) {
        submit(start.fruitId, card.id, { x: e.clientX - start.x, y: e.clientY - start.y })
      }
      // 松在空白处：清理轨迹，不记错
    }
  }

  const onFruitCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return
    activePointerRef.current = null
    dragStartRef.current = null
    movedRef.current = false
    setTrace(null)
    setHoverCard(null)
  }

  // ===== 中文卡片点选（与划线共用 submit） =====
  const onCardClick = (word: WordEntry) => {
    if (activePointerRef.current !== null) return
    if (matched.includes(word.id)) return
    cancelDemo()
    if (!selectedId) {
      flash('先碰一个英文果子')
      return
    }
    submit(selectedId, word.id, null)
  }

  const onCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, word: WordEntry) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onCardClick(word)
    }
  }

  const onFruitKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, word: WordEntry) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      selectWord(word)
      setSelectedId(word.id)
    }
  }

  // ===== 重听与提示 =====
  const handleReplay = () => {
    cancelDemo()
    if (!selectedId) {
      flash('先碰一个英文果子')
      return
    }
    stop()
    reportSpeech(playWord(VOCAB_BY_ID[selectedId]).ok, '这台设备暂时不能发音，可以看着单词继续配对')
  }

  const handleHint = () => {
    cancelDemo()
    if (!selectedId) {
      flash('先碰一个英文果子')
      return
    }
    const word = VOCAB_BY_ID[selectedId]
    const level = (hintLevels[selectedId] ?? 0) + 1
    setHintLevels((prev) => ({ ...prev, [selectedId]: level }))
    if (!attemptsRef.current[selectedId]) {
      attemptsRef.current[selectedId] = {
        wordId: selectedId,
        firstSubmitCorrect: false,
        usedHint: true,
        candidateCountAtSubmit: rightWords.filter((w) => !matched.includes(w.id)).length,
      }
    } else {
      attemptsRef.current[selectedId].usedHint = true
    }

    if (level === 1) {
      reportSpeech(playExample(word).ok, '这台设备暂时不能朗读例句，可以看看下面的提示')
    } else if (level === 2) {
      const remaining = rightWords.filter((w) => !matched.includes(w.id))
      if (remaining.length <= 2) {
        flash('还剩两个，再听一次，想想刚才的线索')
        reportSpeech(playExample(word).ok, undefined)
      } else {
        const distractors = remaining.filter(
          (w) => w.id !== word.id && !areConflicting(w, word),
        )
        const pick = distractors[Math.floor(Math.random() * distractors.length)]
        setCandidateHighlight((prev) => ({
          ...prev,
          [selectedId]: pick ? [selectedId, pick.id] : [selectedId],
        }))
        flash('看这两个木牌，再想想刚才的线索')
      }
    } else {
      reportSpeech(playExample(word).ok, undefined)
    }
  }

  const activeHighlights = selectedId ? (candidateHighlight[selectedId] ?? []) : []
  const hintLevel = selectedId ? (hintLevels[selectedId] ?? 0) : 0
  const selectedWord = selectedId ? VOCAB_BY_ID[selectedId] : null

  return (
    <div className="app-shell game-page">
      <header className="game-topbar">
        <button className="icon-btn" onClick={onExit} aria-label="返回乐园首页">‹</button>
        <BasketArt count={matched.length} />
        <div className="level-tag">
          {round.level === 'basic' ? '简单一点' : round.level === 'core' ? '日常核心' : '更有挑战'}
        </div>
      </header>

      <div
        className="board"
        ref={boardRef}
        onPointerDown={cancelDemo}
        style={{ touchAction: 'none' }}
      >
        <div className="board-labels">
          <span>英文果子</span>
          <span>中文木牌</span>
        </div>

        {trace && (
          <svg className="trace-layer" aria-hidden="true">
            <path
              d={`M ${trace.x1} ${trace.y1} Q ${(trace.x1 + trace.x2) / 2} ${trace.y1 - 30} ${trace.x2} ${trace.y2}`}
              fill="none"
              stroke="#ff7a59"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="9 7"
            />
            <circle cx={trace.x2} cy={trace.y2} r="7" fill="#ff7a59" />
          </svg>
        )}

        <div className="board-columns">
          <div className="column fruits-column">
            {leftWords.map((w, i) => (
              <FruitArt
                key={w.id}
                id={w.id}
                index={i}
                word={w.en}
                collocation={w.collocation}
                selected={selectedId === w.id}
                hinted={hintLevel > 0 && selectedId === w.id}
                slicing={!!slicing[w.id]}
                sliceDir={slicing[w.id] ?? { x: 70, y: 35 }}
                hidden={matched.includes(w.id)}
                onPointerDown={(e) => onFruitDown(e, w)}
                onPointerMove={onFruitMove}
                onPointerUp={onFruitUp}
                onPointerCancel={onFruitCancel}
                onClick={() => {
                  if (!movedRef.current && !matched.includes(w.id) && !pendingRef.current.has(w.id)) {
                    setSelectedId(w.id)
                  }
                }}
                onKeyDown={(e) => onFruitKeyDown(e, w)}
              />
            ))}
          </div>

          <div className="column cards-column">
            {rightWords.map((w) => (
              <WoodCard
                key={w.id}
                id={w.id}
                word={w.zh}
                highlighted={hoverCard === w.id || activeHighlights.includes(w.id)}
                eliminated={matched.includes(w.id)}
                shaking={wrongCard === w.id}
                candidateShown={activeHighlights.includes(w.id)}
                onClick={() => onCardClick(w)}
                onKeyDown={(e) => onCardKeyDown(e, w)}
              />
            ))}
          </div>
        </div>

        {showDemo && (
          <div className="demo-layer" aria-hidden="true">
            <svg viewBox="0 0 300 120" className="demo-svg">
              <path d="M30 60 Q150 10 270 60" fill="none" stroke="#ff7a59" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 8" />
              <circle r="9" fill="#ff7a59">
                <animateMotion dur="1.8s" repeatCount="indefinite" path="M30 60 Q150 10 270 60" />
              </circle>
            </svg>
            <p>碰一个果子，划到对应的木牌</p>
            <small>点一下就能跳过示范</small>
          </div>
        )}
      </div>

      <div className="hint-bar">
        {selectedWord && hintLevel > 0 && (
          <div className="hint-content">
            <strong>线索：</strong>
            <span>{selectedWord.hint}</span>
          </div>
        )}
        {toast && <div className="toast" role="status">{toast}</div>}
        {speechNotice && <div className="toast notice" role="status">{speechNotice}</div>}
        <div className="hint-actions">
          <button className="soft-btn" onClick={handleReplay}>
            <span aria-hidden="true">🔊</span> 重听
          </button>
          <button className="soft-btn" onClick={handleHint}>
            <span aria-hidden="true">✦</span> 给个提示
            {hintLevel > 0 && selectedId && <small>{hintLevels[selectedId]}</small>}
          </button>
          <button
            className="soft-btn quiet"
            onClick={() => {
              setSpinWindmill(true)
              window.setTimeout(() => setSpinWindmill(false), 1200)
            }}
          >
            <span className={spinWindmill ? 'spin-once' : ''} aria-hidden="true">↻</span> 吹吹风
          </button>
        </div>
      </div>
    </div>
  )
}
