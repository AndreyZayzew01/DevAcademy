import { useId, useState } from 'react'
import { Check, ChevronDown, Lightbulb } from 'lucide-react'
import type { Task } from '../content'
import { checkAnswer, useProgress } from '../domain'
import { Markdown } from './Markdown'
import { AnswerScore } from './Rubric'
import { Favorite, isCodeTask, resultNames, taskLabel } from './shared'

export function TaskWork({ task }: { task: Task }) {
  const entry = useProgress((state) => state.data.tasks[task.id])
  const scores = useProgress((state) => state.data.scores[task.id])
  const save = useProgress((state) => state.saveTask)
  const recordHint = useProgress((state) => state.recordHint)
  const [answer, setAnswer] = useState<string[]>(() => entry?.answer ?? [])
  const [showSolution, setShowSolution] = useState(false)
  const [checked, setChecked] = useState<string[]>([])
  const id = useId()
  const objective = task.kind === 'single' || task.kind === 'multiple' || task.kind === 'classification'
  const current =
    entry &&
    entry.answer.length === answer.length &&
    entry.answer.every((item, index) => answer[index] === item)
  const hasAnswer = task.fields
    ? task.fields.every((_, i) => answer[i]?.trim())
    : answer.some((item) => item.trim())
  const scored = !objective && !!task.expected

  function edit(next: string[]) {
    setAnswer(next)
    setShowSolution(false)
    setChecked([])
  }
  function submit() {
    const matches =
      task.kind === 'classification'
        ? task.correct?.every((value, i) => value === answer[i])
        : checkAnswer(task.correct ?? [], answer)
    const result = objective ? (matches ? 'correct' : 'incorrect') : 'saved'
    save(task.id, answer, result)
  }
  return (
    <article className="study-work study-card">
      <div className="study-work-head">
        <div>
          <div className="study-meta">
            <span className="study-tag">{taskLabel(task.kind)}</span>
            <span>{task.level}</span>
          </div>
          <h3>{task.title}</h3>
        </div>
        <Favorite id={task.id} name={task.title} />
      </div>
      <Markdown value={task.prompt} />
      {task.expected && <p className="study-muted">Результат работы · {task.expected}</p>}
      {task.fields ? (
        <div className="study-stack">
          {task.fields.map((f, i) => {
            const update = (text: string) =>
              edit(task.fields!.map((_, j) => (i === j ? text : (answer[j] ?? ''))))
            return (
              <label key={f.label} className="study-field">
                {f.label}
                {f.choices ? (
                  <select value={answer[i] ?? ''} onChange={(e) => update(e.target.value)}>
                    <option value="" disabled>
                      Выберите вариант
                    </option>
                    {f.choices.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <textarea rows={3} value={answer[i] ?? ''} onChange={(e) => update(e.target.value)} />
                )}
              </label>
            )
          })}
        </div>
      ) : objective ? (
        <fieldset className="study-options">
          <legend>
            {task.kind === 'single' ? 'Выберите один ответ' : 'Выберите все подходящие ответы'}
          </legend>
          {(task.options ?? []).map((option) => (
            <label key={option}>
              <input
                type={task.kind === 'single' ? 'radio' : 'checkbox'}
                name={id}
                checked={answer.includes(option)}
                onChange={(event) => {
                  if (task.kind === 'single') edit([option])
                  else
                    edit(
                      event.target.checked
                        ? [...answer, option]
                        : answer.filter((item) => item !== option),
                    )
                }}
              />{' '}
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <label className="study-field">
          {isCodeTask(task.kind) ? 'Ваш код' : 'Ваше решение'}
          <textarea
            className={isCodeTask(task.kind) ? 'study-code-input' : ''}
            rows={6}
            value={answer[0] ?? ''}
            spellCheck={!isCodeTask(task.kind)}
            placeholder={
              isCodeTask(task.kind) ? 'Введите код решения…' : 'Опишите решение и ход рассуждений…'
            }
            onChange={(event) => edit([event.target.value])}
          />
        </label>
      )}
      {task.hint && (
        <details className="study-hint" onToggle={(event) => { if (event.currentTarget.open) recordHint(task.id) }}>
          <summary>
            <Lightbulb size={16} />
            Подсказка
            <ChevronDown size={14} />
          </summary>
          <Markdown value={task.hint} />
        </details>
      )}
      <div className="study-actions">
        <button
          type="button"
          className="study-button study-primary"
          disabled={!hasAnswer || (!objective && !!current)}
          onClick={submit}
        >
          {objective ? 'Проверить ответ' : 'Сохранить решение'}
        </button>
        {(objective || (task.fields && !hasAnswer)) && (
          <button
            type="button"
            className="study-button"
            disabled={!answer.length || !!current}
            onClick={() => save(task.id, answer, 'saved')}
          >
            Сохранить черновик
          </button>
        )}
        {current && hasAnswer && (!objective || entry.result !== 'saved') && (
          <button
            type="button"
            className="study-button"
            aria-expanded={showSolution}
            onClick={() => setShowSolution(!showSolution)}
          >
            {showSolution ? 'Скрыть эталон' : 'Сверить с эталоном'}
          </button>
        )}
        {current && (
          <span role="status" className={'study-result study-result-' + entry.result}>
            {entry.result !== 'incorrect' && <Check size={14} />}
            {resultNames[entry.result]}
          </span>
        )}
      </div>
      {current && showSolution && (
        <section className="study-reference">
          <h4>Эталонное решение</h4>
          <Markdown value={task.solution} />
          {task.mistakes && (
            <>
              <h4>Типичные ошибки</h4>
              <ul>
                {task.mistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </>
          )}
          {scored && <AnswerScore id={task.id} answer={answer.join('\n')} criteria={task.criteria} />}
          {scored && scores?.some((s) => s.answer === answer.join('\n')) && (
            <button
              type="button"
              className="study-button"
              onClick={() =>
                save(task.id, answer, entry.result === 'self-checked' ? 'saved' : 'self-checked')
              }
            >
              {entry.result === 'self-checked'
                ? 'Снять отметку выполнения'
                : 'Отметить задачу выполненной'}
            </button>
          )}
          {!scored && task.criteria.length > 0 && (
            <fieldset className="study-checks">
              <legend>Критерии самопроверки</legend>
              {task.criteria.map((item) =>
                objective ? (
                  <p key={item}>• {item}</p>
                ) : (
                  <label key={item}>
                    <input
                      type="checkbox"
                      checked={entry.result === 'self-checked' || checked.includes(item)}
                      disabled={entry.result === 'self-checked'}
                      onChange={(event) =>
                        setChecked(
                          event.target.checked
                            ? [...checked, item]
                            : checked.filter((value) => value !== item),
                        )
                      }
                    />
                    {item}
                  </label>
                ),
              )}
            </fieldset>
          )}
          {!objective && !scored && entry.result !== 'self-checked' && (
            <button
              type="button"
              className="study-button"
              disabled={checked.length !== task.criteria.length}
              onClick={() => save(task.id, answer, 'self-checked')}
            >
              Завершить самопроверку
            </button>
          )}
        </section>
      )}
      {entry?.attempts && entry.attempts.length > 0 && <details className="study-hint"><summary>История попыток ({entry.attempts.length})</summary><ol>{entry.attempts.map((attempt, index) => <li key={index}><strong>{resultNames[attempt.result]}</strong> · {attempt.at ? new Date(attempt.at).toLocaleString('ru-RU') : 'дата не сохранена'}<p className="study-plaintext">{attempt.answer.join('\n')}</p></li>)}</ol></details>}
    </article>
  )
}
