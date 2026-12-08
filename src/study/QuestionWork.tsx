import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Question } from '../content'
import { useProgress } from '../domain'
import { Favorite, RatingSelect, ratingText, StripList } from './shared'
import { Markdown } from './Markdown'
import { AnswerScore } from './Rubric'

export function QuestionReference({ question }: { question: Question }) {
  return (
    <div className="study-reference">
      <h4>Эталонный ответ</h4>
      <Markdown value={question.answer} />
      {question.expanded && (
        <>
          <h4>Подробное объяснение</h4>
          <Markdown value={question.expanded} />
        </>
      )}
      {question.example && (
        <>
          <h4>Практический пример</h4>
          <Markdown value={question.example} />
        </>
      )}
      {question.keywords && <StripList title="Что важно упомянуть" items={question.keywords} />}
      <StripList title="Критерии проверки" items={question.criteria} />
      <StripList title="Уточняющие вопросы" items={question.followups} />
      <StripList title="Типичные ошибки" items={question.mistakes} />
    </div>
  )
}

export function QuestionWork({ question }: { question: Question }) {
  const entry = useProgress((state) => state.data.questions[question.id])
  const save = useProgress((state) => state.saveQuestion)
  const markQuestion = useProgress((state) => state.markQuestion)
  const [answer, setAnswer] = useState(entry?.answer ?? '')
  const [level, setLevel] = useState(entry?.level ?? 0)
  const [showReference, setShowReference] = useState(false)
  const saved = !!entry?.answer.trim() && entry.answer === answer && entry.level === level
  const previousAnswers = entry?.previousAnswers ?? []
  const savedAnswers = entry?.answer.trim()
    ? [{ answer: entry.answer, level: entry.level, at: entry.savedAt ?? null }, ...previousAnswers]
    : previousAnswers
  return (
    <article className="study-work study-card">
      <div className="study-work-head">
        <div>
          <span className="study-tag">{question.level}</span>
          <h3>{question.title}</h3>
        </div>
        <Favorite id={question.id} name={question.title} />
      </div>
      <label className="study-field">
        Ваш ответ
        <textarea
          rows={4}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Как бы вы ответили интервьюеру?"
        />
      </label>
      <div className="study-actions">
        <button
          type="button"
          className="study-button"
          aria-expanded={showReference}
          onClick={() => setShowReference(!showReference)}
        >
          {showReference ? 'Скрыть эталон' : 'Показать эталонный ответ'}
        </button>
      </div>
      {showReference && (
        <>
          <QuestionReference question={question} />
          {saved && (
            <AnswerScore
              id={question.id}
              answer={answer}
              criteria={question.rubric ?? question.criteria}
            />
          )}
        </>
      )}
      <div className="study-checks">
        <label>
          <input
            type="checkbox"
            checked={!!entry?.studied}
            onChange={(e) => markQuestion(question.id, e.target.checked)}
          />
          Вопрос изучен
        </label>
      </div>
      <RatingSelect label="Уровень владения вопросом" value={level} onChange={setLevel} />
      <div className="study-actions">
        <button
          type="button"
          className="study-button study-primary"
          disabled={!answer.trim() || saved}
          onClick={() => save(question.id, answer, level)}
        >
          Сохранить ответ
        </button>
      </div>
      {savedAnswers.length > 0 && (
        <details className="study-reference study-answer-history">
          <summary>
            {saved ? 'Ответ сохранён' : 'Сохранённые ответы'}
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <h4>История ответов</h4>
          <ol>
            {savedAnswers.map(({ answer: text, level: rating, at }, index) => (
              <li key={index}>
                <strong>{index === 0 ? 'Последний ответ' : 'Предыдущий ответ'}</strong>
                <small>
                  {at ? <time dateTime={at}>{new Date(at).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}</time> : 'Дата не записана'}
                  {' · '}{rating} — {ratingText[rating]}
                </small>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  )
}
