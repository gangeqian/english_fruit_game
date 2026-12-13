import { useState } from 'react'
import type { StoryBook } from '../types'
import type { QuizGrade } from '../logic/progress'

interface Props {
  book: StoryBook
  onSubmit: (answers: number[]) => { grade: QuizGrade }
  onRetry: () => void
  onExplore: () => void
  onBack: () => void
  canExplore: boolean
}

/** 每本恰好 3 道理解题，答后展示正误、正确答案与解释 */
export default function StoryQuiz({ book, onSubmit, onRetry, onExplore, onBack, canExplore }: Props) {
  const [answers, setAnswers] = useState<number[]>(Array(book.questions.length).fill(-1))
  const [submitted, setSubmitted] = useState(false)
  const [grade, setGrade] = useState<QuizGrade | null>(null)

  const allAnswered = answers.every((a) => a >= 0)

  const submit = () => {
    if (!allAnswered || submitted) return
    const res = onSubmit(answers)
    setGrade(res.grade)
    setSubmitted(true)
  }

  return (
    <div className="app-shell story-quiz">
      <div className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回">‹</button>
        <h2>读完测一测</h2>
        <span className="level-tag">{book.level}</span>
      </div>
      <p className="quiz-intro">《{book.title}》· 共 3 题，全对拿 3 星</p>

      <div className="quiz-list">
        {book.questions.map((q, qi) => (
          <div className="quiz-card" key={q.id}>
            <h3>{qi + 1}. {q.prompt}</h3>
            <div className="quiz-options">
              {q.options.map((opt, oi) => {
                const picked = answers[qi] === oi
                const isAnswer = oi === q.answer
                const state = submitted ? (isAnswer ? 'correct' : picked ? 'wrong' : '') : picked ? 'picked' : ''
                return (
                  <button
                    key={oi}
                    className={`quiz-option ${state}`}
                    disabled={submitted}
                    onClick={() => setAnswers((a) => a.map((v, i) => i === qi ? oi : v))}
                  >
                    <span className="quiz-opt-letter">{'ABCD'[oi]}</span>
                    <span>{opt}</span>
                    {submitted && isAnswer && <span className="quiz-mark">✓</span>}
                    {submitted && picked && !isAnswer && <span className="quiz-mark">✗</span>}
                  </button>
                )
              })}
            </div>
            {submitted && <p className="quiz-explain">{q.explanation}</p>}
          </div>
        ))}
      </div>

      {!submitted ? (
        <button className="primary-btn big" disabled={!allAnswered} onClick={submit}>
          {allAnswered ? '交卷看结果' : '请完成全部 3 题'}
        </button>
      ) : (
        <div className="quiz-result">
          <div className="quiz-stars">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < (grade?.stars ?? 0) ? 'on' : ''}>★</span>
            ))}
          </div>
          <p>
            答对 {grade?.correctCount}/3 题{grade && grade.coinsEarned > 0 ? `，获得 ${grade.coinsEarned} 金币` : ''}
            {grade?.explorationTokenGranted ? '，首次通关额外获得 1 次探索机会！' : ''}
          </p>
          <div className="quiz-actions">
            <button className="soft-btn" onClick={onRetry}>再学一遍</button>
            {canExplore && <button className="primary-btn" onClick={onExplore}>去探索奖励</button>}
            {!canExplore && <button className="soft-btn" onClick={onBack}>返回绘本</button>}
          </div>
        </div>
      )}
    </div>
  )
}
