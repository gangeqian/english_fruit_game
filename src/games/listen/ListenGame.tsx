import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameProps, WordAttempt, WordEntry } from '../../types'
import { shuffle } from '../../learning/question'
import { playExample, playSfx, playWord, stop } from '../../learning/speech'
import { BasketArt, FruitArt, TreeArt } from '../../components/Art'

interface TraceState {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** 读完一个词后，隔多久再读同一个词；给足听清和出手的时间 */
const SPEAK_GAP = 2600
/** 同一个词反复读这么多次仍没点对，就自动跳过，保证一局总能走完 */
const MAX_REPEATS = 5

/**
 * 听音消消乐：果园上方有树，10 个英文果子持续从树冠下往下掉。
 * 系统自动连续朗读，读到哪个就在它落出画面前点一下或划一刀消掉它。
 * 果子落到底部会循环回到树冠重新掉落，所以漏掉的词仍有机会补消。
 * 反复读若干遍仍没点对会自动跳过，也可以主动跳过，保证一局不会卡死。
 * 消错只轻晃、重读，不扣星。练习类型为 audio-to-word。
 */
export function ListenGame({
  round,
  words,
  onExit,
  onSettled,
}: GameProps) {
  const total = words.length
  const [fruits] = useState<WordEntry[]>(() => [...words])
  const [speakOrder] = useState<string[]>(() => shuffle(words.map((w) => w.id)))
  const [targetIndex, setTargetIndex] = useState(0)
  const [matched, setMatched] = useState<string[]>([])
  const [slicing, setSlicing] = useState<Record<string, { x: number; y: number }>>({})
  const [wrongFruit, setWrongFruit] = useState<string | null>(null)
  const [started, setStarted] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [trace, setTrace] = useState<TraceState | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [speechNotice, setSpeechNotice] = useState<string | null>(null)
  const [hintUsed, setHintUsed] = useState<Record<string, boolean>>({})

  const attemptsRef = useRef<Record<string, WordAttempt>>({})
  const pendingRef = useRef<Set<string>>(new Set())
  const settledRef = useRef(false)
  const activePointerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; fruitId: string } | null>(null)
  const movedRef = useRef(false)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const toastTimer = useRef<number | null>(null)
  const noticeTimer = useRef<number | null>(null)
  const speakTimer = useRef<number | null>(null)
  const speakLoopRef = useRef<number | null>(null)
  const targetRef = useRef(0)
  /** 当前目标已被朗读的次数，超过上限自动跳过 */
  const repeatRef = useRef(0)
  /** 保存最新的跳过函数，供定时器回调调用，避免闭包过期 */
  const skipRef = useRef<() => void>(() => {})

  const targetId = speakOrder[targetIndex]

  const flash = (text: string) => {
    setToast(text)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 1600)
  }

  const reportSpeech = (ok: boolean, message?: string) => {
    if (ok || !message) return
    setSpeechNotice(message)
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setSpeechNotice(null), 2600)
  }

  const finish = () => {
    if (settledRef.current) return
    settledRef.current = true
    stop()
    if (speakTimer.current) window.clearTimeout(speakTimer.current)
    if (speakLoopRef.current) window.clearTimeout(speakLoopRef.current)
    onSettled({
      roundId: round.roundId,
      wordIds: round.wordIds,
      level: round.level,
      attempts: Object.values(attemptsRef.current),
      containsNewWord: round.containsNewWord,
      containsDueReview: round.containsDueReview,
      isDefault: round.isDefault,
      practiceType: 'audio-to-word',
      gameId: 'listen',
    })
  }

  /** 朗读当前目标词，并标记「正在朗读」状态 */
  const speakCurrent = useCallback(() => {
    if (settledRef.current) return
    const word = fruits.find((w) => w.id === speakOrder[targetRef.current])
    if (!word) return
    setSpeaking(true)
    reportSpeech(playWord(word).ok, '这台设备暂时不能发音，可以看单词卡片继续玩')
    if (speakTimer.current) window.clearTimeout(speakTimer.current)
    speakTimer.current = window.setTimeout(() => setSpeaking(false), 1100)
  }, [fruits, speakOrder])

  /**
   * 单链调度：读完当前目标 → 停一会儿 → 再读它，直到孩子点对或自动跳过。
   * 续链不再依赖消除动画的临时状态，保证读词循环稳定；
   * 反复读若干遍仍没点对时自动跳过，避免整局卡在同一个词上。
   */
  const scheduleNextSpeak = useCallback((delay: number) => {
    if (speakLoopRef.current) window.clearTimeout(speakLoopRef.current)
    speakLoopRef.current = window.setTimeout(() => {
      if (settledRef.current) return
      speakCurrent()
      if (speakLoopRef.current) window.clearTimeout(speakLoopRef.current)
      speakLoopRef.current = window.setTimeout(() => {
        if (settledRef.current) return
        repeatRef.current += 1
        // 读了很多遍还没点对，自动跳过这个目标，避免整局卡死
        if (repeatRef.current > MAX_REPEATS) {
          skipRef.current()
          return
        }
        // 无条件续链，读词循环不受消除动画状态影响
        scheduleNextSpeak(0)
      }, SPEAK_GAP)
    }, delay)
  }, [speakCurrent])

  /** 推进到下一个目标；已经是最后一个就结算 */
  const advanceTarget = () => {
    if (settledRef.current) return
    repeatRef.current = 0
    if (targetRef.current + 1 >= speakOrder.length) {
      window.setTimeout(finish, 260)
      return
    }
    targetRef.current += 1
    setTargetIndex(targetRef.current)
    speakCurrent()
    scheduleNextSpeak(SPEAK_GAP)
  }

  /** 跳过当前目标：记为未掌握放进复习，把它从画面消除，再推进 */
  const skipCurrent = () => {
    if (settledRef.current) return
    const id = speakOrder[targetRef.current]
    repeatRef.current = 0
    if (id && !attemptsRef.current[id]) {
      attemptsRef.current[id] = {
        wordId: id,
        firstSubmitCorrect: false,
        usedHint: false,
        candidateCountAtSubmit: fruits.length,
        practiceType: 'audio-to-word',
      }
    }
    if (id) {
      setMatched((prev) => (prev.includes(id) ? prev : [...prev, id]))
      pendingRef.current.delete(id)
      setSlicing((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
    flash('这个先跳过，接着听下一个')
    advanceTarget()
  }
  skipRef.current = skipCurrent

  // 短暂延迟后启动朗读链，让果子先出现在画面里
  useEffect(() => {
    const t = window.setTimeout(() => setStarted(true), 400)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!started || settledRef.current) return
    scheduleNextSpeak(0)
    return () => {
      if (speakLoopRef.current) window.clearTimeout(speakLoopRef.current)
    }
  }, [started, scheduleNextSpeak])

  // 卸载时清理所有计时器与语音
  useEffect(() => {
    return () => {
      stop()
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
      if (speakTimer.current) window.clearTimeout(speakTimer.current)
      if (speakLoopRef.current) window.clearTimeout(speakLoopRef.current)
    }
  }, [])

  const hitFruit = (fruitId: string, dir: { x: number; y: number } | null) => {
    if (settledRef.current) return
    if (matched.includes(fruitId) || pendingRef.current.has(fruitId)) return
    const target = speakOrder[targetRef.current]
    const correct = fruitId === target
    const remaining = fruits.filter((w) => !matched.includes(w.id)).length
    const usedHint = !!hintUsed[fruitId]

    // 每个词只记录第一次提交的表现
    if (!attemptsRef.current[fruitId]) {
      attemptsRef.current[fruitId] = {
        wordId: fruitId,
        firstSubmitCorrect: correct,
        usedHint,
        candidateCountAtSubmit: remaining,
        practiceType: 'audio-to-word',
      }
    } else if (usedHint) {
      attemptsRef.current[fruitId].usedHint = true
    }

    if (correct) {
      pendingRef.current.add(fruitId)
      playSfx('success')
      playSfx('slice')
      setSlicing((prev) => ({ ...prev, [fruitId]: dir ?? { x: 70, y: 40 } }))
      window.setTimeout(() => {
        setMatched((prev) => (prev.includes(fruitId) ? prev : [...prev, fruitId]))
        pendingRef.current.delete(fruitId)
        setSlicing((prev) => {
          const next = { ...prev }
          delete next[fruitId]
          return next
        })
        advanceTarget()
      }, 460)
    } else {
      playSfx('wrong')
      setWrongFruit(fruitId)
      window.setTimeout(() => setWrongFruit((cur) => (cur === fruitId ? null : cur)), 420)
      flash('再听一听，点刚才读到的那个')
      speakCurrent()
      scheduleNextSpeak(SPEAK_GAP)
    }
  }

  // ===== 指针：点一下或划一刀都能消除 =====
  /**
   * 统一结算一次指针操作。抬起事件可能因为果子下落、手指滑出而没回到果子元素，
   * 所以结算逻辑抽出来，由元素自身和 window 兜底共同调用，且只结算一次。
   */
  const finishPointerRef = useRef<(clientX: number, clientY: number, pointerId: number) => void>(() => {})
  finishPointerRef.current = (clientX, clientY, pointerId) => {
    if (activePointerRef.current !== pointerId) return
    const start = dragStartRef.current
    const moved = movedRef.current
    activePointerRef.current = null
    dragStartRef.current = null
    movedRef.current = false
    setTrace(null)
    if (!start) return
    if (moved) {
      hitFruit(start.fruitId, { x: clientX - start.x, y: clientY - start.y })
    } else {
      hitFruit(start.fruitId, null)
    }
  }

  const onFruitDown = (e: React.PointerEvent<HTMLDivElement>, word: WordEntry) => {
    if (matched.includes(word.id) || pendingRef.current.has(word.id)) return
    // 新的一次按下直接接管旧状态，避免上一次抬起丢失后永久锁死后续点击
    activePointerRef.current = e.pointerId
    dragStartRef.current = { x: e.clientX, y: e.clientY, fruitId: word.id }
    movedRef.current = false
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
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
      })
    }
  }

  const onFruitUp = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    finishPointerRef.current(e.clientX, e.clientY, e.pointerId)
  }

  const onFruitCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return
    activePointerRef.current = null
    dragStartRef.current = null
    movedRef.current = false
    setTrace(null)
  }

  // window 级兜底：无论手指在哪里抬起，都能结算并释放状态，避免锁死
  useEffect(() => {
    const onUp = (e: PointerEvent) => finishPointerRef.current(e.clientX, e.clientY, e.pointerId)
    const onCancel = () => {
      activePointerRef.current = null
      dragStartRef.current = null
      movedRef.current = false
      setTrace(null)
    }
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [])

  const onFruitKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, word: WordEntry) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      hitFruit(word.id, null)
    }
  }

  const handleReplay = () => {
    if (settledRef.current) return
    speakCurrent()
    scheduleNextSpeak(SPEAK_GAP)
    flash('再听一次，点到刚才读的那个')
  }

  const handleHint = () => {
    if (settledRef.current) return
    const word = fruits.find((w) => w.id === speakOrder[targetRef.current])
    if (!word) return
    setHintUsed((prev) => ({ ...prev, [word.id]: true }))
    if (attemptsRef.current[word.id]) attemptsRef.current[word.id].usedHint = true
    reportSpeech(playExample(word).ok, '这台设备暂时不能朗读例句，可以再听一次单词')
    if (speakTimer.current) window.clearTimeout(speakTimer.current)
    speakTimer.current = window.setTimeout(() => setSpeaking(false), 1600)
    // 例句读完后回到单词朗读链
    scheduleNextSpeak(2200)
    flash('听听例句，想想是哪个词')
  }

  const activeTarget = fruits.find((w) => w.id === targetId)

  return (
    <div className="app-shell game-page listen-page">
      <header className="game-topbar">
        <button className="icon-btn" onClick={onExit} aria-label="返回乐园首页">‹</button>
        <BasketArt count={matched.length} total={total} />
        <div className="level-tag">听音辨词</div>
      </header>

      <div className="listen-head">
        <div className={`speaker-badge ${speaking ? 'speaking' : ''}`} aria-hidden="true">🔊</div>
        <div>
          <strong>听一听，点到刚读的那个</strong>
          <small>果子会一直往下掉，读到哪个就消掉哪个</small>
        </div>
      </div>

      <div
        className="board listen-board"
        ref={boardRef}
        style={{ touchAction: 'none' }}
      >
        {trace && (
          <svg className="trace-layer" aria-hidden="true">
            <path
              d={`M ${trace.x1} ${trace.y1} L ${trace.x2} ${trace.y2}`}
              fill="none"
              stroke="#ff7a59"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="9 7"
            />
            <circle cx={trace.x2} cy={trace.y2} r="7" fill="#ff7a59" />
          </svg>
        )}

        <div className="listen-tree" aria-hidden="true"><TreeArt /></div>

        <div className="listen-fall-field">
          {fruits.map((w, i) => {
            const done = matched.includes(w.id)
            // 4 列分布，果子更小；不同列 + 错开时长，避免同一时刻重叠
            const col = i % 4
            const wordSize = w.en.length <= 5 ? 16 : w.en.length <= 7 ? 14 : 12
            const laneStyle: React.CSSProperties = {
              ['--lane' as string]: `${3 + col * 24}%`,
              ['--dur' as string]: `${7600 + (i % 4) * 550}ms`,
              ['--delay' as string]: `${-(i / total) * 9500}ms`,
              ['--word-size' as string]: `${wordSize}px`,
            }
            return (
              <div
                key={w.id}
                className={`fall-fruit ${done ? 'cleared' : ''}`}
                style={laneStyle}
              >
                <FruitArt
                  id={w.id}
                  index={i}
                  word={w.en}
                  selected={false}
                  hinted={false}
                  slicing={!!slicing[w.id]}
                  sliceDir={slicing[w.id] ?? { x: 70, y: 40 }}
                  hidden={done}
                  shaking={wrongFruit === w.id}
                  onPointerDown={(e) => onFruitDown(e, w)}
                  onPointerMove={onFruitMove}
                  onPointerUp={onFruitUp}
                  onPointerCancel={onFruitCancel}
                  onKeyDown={(e) => onFruitKeyDown(e, w)}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="hint-bar listen-hint-bar">
        {toast && <div className="toast" role="status">{toast}</div>}
        {speechNotice && <div className="toast notice" role="status">{speechNotice}</div>}
        {activeTarget && <p className="listen-now">正在读第 {targetIndex + 1} 个，共 {total} 个</p>}
        <div className="hint-actions">
          <button className="soft-btn" onClick={handleReplay}>
            <span aria-hidden="true">🔊</span> 重听
          </button>
          <button className="soft-btn" onClick={handleHint}>
            <span aria-hidden="true">✦</span> 给个提示
          </button>
          <button className="soft-btn" onClick={skipCurrent}>
            跳过这个
          </button>
        </div>
      </div>
    </div>
  )
}
