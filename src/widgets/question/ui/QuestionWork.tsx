import { Button, Input, AnswerField, RatingSelect, ratingText } from '@/shared/ui'
import { QuestionGuide } from './QuestionGuide'
import { guideFor } from '@/content/expanded/m01/adaptive'
import { useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Question } from '@/content'
import { useProgress } from '@/domain'
import { Favorite } from '@/features/favorites'
import { QuestionReference } from '@/entities/question'
import { AnswerScore } from '@/features/assessment'

export function QuestionWork({ question, allowGuide }: { question: Question, allowGuide?: boolean }) {
  const article = useRef<HTMLElement>(null)
  const guide = allowGuide && guideFor(question)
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
    <article ref={article} className="study-work study-card">
      <div className="study-work-head">
        <div>
          <span className="study-tag">{question.level}</span>
          <h3>{question.title}</h3>
        </div>
        <Favorite id={question.id} name={question.title} />
      </div>
      <AnswerField
        rows={4}
        value={answer}
        onValueChange={setAnswer}
        placeholder="Как бы вы ответили интервьюеру?"
      />
      <div className="study-actions">
        <Button
          type="button"
          aria-expanded={showReference}
          onClick={() => setShowReference(!showReference)}
        >
          {showReference ? 'Скрыть эталон' : 'Показать эталонный ответ'}
        </Button>
        {guide && <QuestionGuide id={question.id} guide={guide} onReturn={() => {
          setShowReference(false)
          article.current?.querySelector("textarea")?.focus()
        }} />}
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
          <Input
            type="checkbox"
            checked={!!entry?.studied}
            onChange={(e) => markQuestion(question.id, e.target.checked)}
          />
          Вопрос изучен
        </label>
      </div>
      <RatingSelect label="Уровень владения вопросом" value={level} onChange={setLevel} />
      <div className="study-actions">
        <Button
          type="button"
          variant="primary"
          disabled={!answer.trim() || saved}
          onClick={() => save(question.id, answer, level)}
        >
          Сохранить ответ
        </Button>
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
