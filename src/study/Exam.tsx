import './study.css'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { lessons } from '../content'
import { caseBank, drawExam, theoryBank } from '../content/foundations/exam'
import { useProgress } from '../domain'
import { sumPoints, type ExamAttempt, type ExamItem } from '../domain/assessment'
import { Rubric } from './Rubric'
import { Markdown } from './Markdown'
const partLabel = { theory: 'Теория', practice: 'Практика', interview: 'Собеседование', design: 'Проектирование', automation: 'Автоматизация' }
export function Result({ exam }: { exam: ExamAttempt }) {
  const score = useProgress((s) => s.scoreExam),
    theory = exam.items.filter((i) => i.part === 'theory'),
    open = exam.items.filter((i) => i.part !== 'theory'),
    rated = open.filter((i) => i.points)
  const parts = [...new Set(exam.items.map((item) => item.part))]
  const unscoredCriteria = open.flatMap((item) => item.points?.flatMap((value, index) => value === 0 && item.criteria[index] ? [`${item.prompt}: ${item.criteria[index]}`] : []) ?? [])
  return (
    <div className="study-stack">
      <section className="study-card study-section">
        <h2>Результаты попытки</h2>
        <p>
          Объективные ответы ·{' '}
          <strong>
            {theory.filter((i) => i.correct).length} / {theory.length}
          </strong>
          {theory.length > 0 && ` · ${Math.round((theory.filter((i) => i.correct).length / theory.length) * 100)}%`}
        </p>
        <p>
          Самооценка открытых ответов ·{' '}
          {rated.length
            ? rated.reduce((s, i) => s + sumPoints(i.points!), 0) + ' / ' + rated.length * 10
            : 'оценки пока не выставлены'}{' '}
          (оценено {rated.length} из {open.length})
        </p>
      </section>
      <section className="study-card study-section">
        <h2>Результаты по частям</h2>
        <div className="result-topics">
          {parts.map((part) => {
            const items = exam.items.filter((item) => item.part === part)
            const objective = items.filter((item) => item.part === 'theory')
            const selfRated = items.filter((item) => item.part !== 'theory' && item.points)
            const points = selfRated.flatMap((item) => item.points ?? [])
            const possible = selfRated.reduce((total, item) => total + 10, 0)
            return <div key={part}><strong>{partLabel[part]}</strong><span>{objective.length ? `Объективно ${objective.filter((item) => item.correct).length}/${objective.length} · ${Math.round(objective.filter((item) => item.correct).length / objective.length * 100)}%` : `${items.length} заданий · самооценка ${selfRated.length}/${items.length}${selfRated.length ? ` · ${points.reduce((sum, value) => sum + value, 0)}/${possible}` : ''}`}</span></div>
          })}
        </div>
        {unscoredCriteria.length > 0 && <details><summary>Критерии, которым вы поставили 0 ({unscoredCriteria.length})</summary><ul>{unscoredCriteria.map((criterion, index) => <li key={index}>{criterion}</li>)}</ul><p className="study-muted">Это ваша самооценка открытых ответов, а не автоматическая классификация качества текста.</p></details>}
      </section>
      <section className="study-card study-section">
        <h2>Результаты по темам</h2>
        <div className="result-topics">
          {lessons
            .filter((l) => l.moduleId === exam.moduleId)
            .map((l) => {
              const items = exam.items.filter((i) => i.lessonId === l.id),
                obj = items.filter((i) => i.part === 'theory'),
                ratedOpen = items.filter((i) => i.part !== 'theory' && i.points),
                weak = items.some((i) => i.correct === false || (i.points && sumPoints(i.points) < 6))
              return (
                <div key={l.id}>
                  <Link to={'/lessons/' + l.id}>{l.title}</Link>
                  <span>
                    {obj.length ? `Теория ${obj.filter((i) => i.correct).length}/${obj.length}` : 'Теория не попала в билет'}
                    {ratedOpen.length > 0 && ` · Самооценка ${ratedOpen.reduce((sum, item) => sum + sumPoints(item.points!), 0)}/${ratedOpen.length * 10}`}
                    {weak ? ' · Повторить тему' : ''}
                  </span>
                </div>
              )
            })}
        </div>
      </section>
      <section className="study-card study-section">
        <h2>Разбор ответов</h2>
        {exam.items.map((i, n) => (
          <details key={i.id} className="exam-detail">
            <summary>
              {n + 1}. {i.part === 'theory' ? (i.correct ? 'Верно' : 'Ошибка') : partLabel[i.part]} ·{' '}
              {i.prompt}
            </summary>
            <p>
              <b>Ваш ответ</b> — {i.answer}
            </p>
            {i.key && (
              <p>
                <b>Правильный вариант</b> — {i.key}
              </p>
            )}
            <Markdown value={i.reference} />
            <Link className="study-link" to={'/lessons/' + i.lessonId}>
              Разобрать тему в уроке
            </Link>
            {i.part !== 'theory' && (
              <Rubric
                criteria={i.criteria}
                saved={i.points ?? undefined}
                onSave={(p) => score(exam.id, i.id, p)}
              />
            )}
          </details>
        ))}
      </section>
    </div>
  )
}
export function Attempt({ exam }: { exam: ExamAttempt }) {
  const [index, setIndex] = useState(() => {
    const first = exam.items.findIndex((i) => !i.answer)
    return Math.max(0, first)
  })
  const { answerExam, submitExam } = useProgress()
  if (exam.submitted) return <Result exam={exam} />
  const item: ExamItem = exam.items[index],
    total = exam.items.length
  return (
    <section className="study-card study-section">
      <div className="study-meta">
        <span className="study-tag">{partLabel[item.part]}</span>
        <span>
          Вопрос {index + 1} из {total}
        </span>
      </div>
      <h2 className="exam-prompt">{item.prompt}</h2>
      {item.followups.length > 0 && (
        <div className="study-strip">
          <h4>Уточнения интервьюера</h4>
          <ul>
            {item.followups.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}
      {item.part === 'theory' ? (
        <fieldset className="study-options">
          <legend>Выберите один ответ</legend>
          {item.options.map((opt) => (
            <label key={opt}>
              <input
                type="radio"
                name={item.id}
                checked={item.answer === opt}
                onChange={() => answerExam(exam.id, item.id, opt)}
              />
              {opt}
            </label>
          ))}
        </fieldset>
      ) : (
        <label className="study-field">
          Ваш ответ
          <textarea
            rows={7}
            value={item.answer}
            onChange={(e) => answerExam(exam.id, item.id, e.target.value)}
          />
        </label>
      )}
      <div className="study-actions">
        <button className="study-button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Назад
        </button>
        {index < total - 1 ? (
          <button
            className="study-button study-primary"
            disabled={!item.answer.trim()}
            onClick={() => setIndex(index + 1)}
          >
            Далее
          </button>
        ) : (
          <button
            className="study-button study-primary"
            disabled={exam.items.some((i) => !i.answer.trim())}
            onClick={() => submitExam(exam.id)}
          >
            Завершить экзамен
          </button>
        )}
      </div>
    </section>
  )
}
export function ExamPage() {
  const { data, startExam } = useProgress(),
    [params, setParams] = useSearchParams()
  const history = data.exams.filter((e) => e.moduleId === 'm01'),
    current = history.find((e) => e.id === params.get('attempt')),
    draft = history.find((e) => !e.submitted)
  return (
    <div className="study study-stack">
      <Link to="/modules/m01" className="study-link">
        ← Основы тестирования ПО
      </Link>
      <header className="study-page-head">
        <h1>Итоговый экзамен</h1>
        <p>Теория, практические решения и собеседование Middle QA / AQA.</p>
      </header>
      {current ? (
        <>
          <Attempt key={current.id} exam={current} />
          <button className="study-button" onClick={() => setParams({})}>
            К списку попыток
          </button>
        </>
      ) : (
        <>
          <section className="study-card study-section">
            <h2>Состав экзамена</h2>
            <ol className="study-strip">
              <li>20 вопросов из банка на {theoryBank.length}. Каждая из 18 тем представлена.</li>
              <li>{caseBank.length} практических кейсов с письменным обоснованием.</li>
              <li>3 вопроса собеседования по разным темам с уточнениями.</li>
            </ol>
            <p className="study-muted">
              Ответы сохраняются по ходу работы. После сдачи откроются объяснения и шкала самооценки от 0
              до 10.
            </p>
            <button
              className="study-button study-primary"
              onClick={() => setParams({ attempt: draft?.id ?? startExam('m01', drawExam()) })}
            >
              {draft ? 'Продолжить экзамен' : 'Начать новую попытку'}
            </button>
          </section>
          <section className="study-card study-section">
            <h2>История попыток</h2>
            {history.length ? (
              history.map((e) => (
                <button key={e.id} className="exam-history" onClick={() => setParams({ attempt: e.id })}>
                  {new Date(e.at).toLocaleString('ru-RU')}
                  <span>
                    {e.submitted
                      ? 'Сдан · ' + e.items.filter((i) => i.correct).length + '/20'
                      : 'В процессе'}
                  </span>
                </button>
              ))
            ) : (
              <p className="study-muted">Попыток пока нет.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
