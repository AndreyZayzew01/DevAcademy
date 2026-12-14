import { useId, useState } from 'react'
import { Check, ChevronDown, Lightbulb, RotateCcw, Save } from 'lucide-react'
import type { Task } from '@/content'
import { checkAnswer, useProgress } from '@/domain'
import { Markdown } from '@/shared/markdown'
import { AnswerScore } from '@/features/assessment'
import { Favorite } from '@/features/favorites'
import { isCodeTask, resultNames, taskLabel, practiceModeLabels,skillLabels } from '@/entities/task'
import {learningAttemptLabel} from '@/domain/learning-progress'
import type {TaskResult} from '@/domain'
import {CodeDraftTools} from './CodeDraftTools'

import { ActionMenu, HistorySection } from '@/shared/ui'
import './task-panel.css'

export function TaskWork({ task }: { task: Task }) {
  const entry = useProgress((state) => state.data.tasks[task.id])
  const scores = useProgress((state) => state.data.scores[task.id])
  const legacySave = useProgress((state) => state.saveTask)
  const learningSave = useProgress((state) => state.saveLearningTask)
  const draft = useProgress((state) => state.saveLearningDraft)
  const help = useProgress((state) => state.recordLearningHelp)
  const begin = useProgress((state) => state.beginLearningTask)
  const active = useProgress((state) => state.data.learningProgress.active[task.id])
  const attempts = useProgress((state) => state.data.learningProgress.attempts[task.id])
  const recordHint = useProgress((state) => state.recordHint)
  const [answer, setAnswer] = useState<string[]>(() => (task.learning ? active?.answer : undefined) ?? entry?.answer ?? [])
  const [openHints,setOpenHints]=useState<number[]>([])
  const [newAttempt,setNewAttempt]=useState(()=>!!task.learning&&!!active&&!active.closed&&active.id!==attempts?.[0]?.sessionId)
  const [showSolution, setShowSolution] = useState(false)
  const [checked, setChecked] = useState<string[]>([])
  const [confidence,setConfidence]=useState<number|undefined>(undefined)
  const id = useId()
  const objective = task.kind === 'single' || task.kind === 'multiple' || task.kind === 'classification'
  const current =
    !newAttempt && entry &&
    entry.answer.length === answer.length &&
    entry.answer.every((item, index) => answer[index] === item)
  const hasAnswer = task.fields
    ? task.fields.every((_, i) => answer[i]?.trim())
    : answer.some((item) => item.trim())
  const scored = !objective && !!task.expected
  const noHints=!!active?.noHints
  function save(id:string,value:string[],result:TaskResult) {
    if(task.learning)learningSave(id,task.lessonId,value,result,result==='self-checked'?'Самооценка по критериям; код не запускался':result==='saved'?'Ответ сохранён; выполнение не подтверждено':'Сверка с формальным ключом',confidence)
    else legacySave(id,value,result)
    setNewAttempt(false)
  }
  function restart(withoutHints:boolean) {
    begin(task.id,withoutHints)
    setNewAttempt(true);setShowSolution(false);setOpenHints([]);setChecked([])
    setConfidence(undefined)
  }

  function edit(next: string[]) {
    setAnswer(next)
    setShowSolution(false)
    setChecked([])
    if(task.learning)draft(task.id,next)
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
      {task.learning&&<div className="study-muted"><p>Режим: {practiceModeLabels[task.learning.mode]}</p><p>Проверяемые навыки: {task.learning.skills.map(skill=>skillLabels[skill]??skill).join(' · ')}</p>{task.learning.technologies.length>0&&<p>Технологии: {task.learning.technologies.join(' · ')}</p>}</div>}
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
            maxLength={task.learning?50000:undefined}
            value={answer[0] ?? ''}
            spellCheck={!isCodeTask(task.kind)}
            placeholder={
              isCodeTask(task.kind) ? 'Введите код решения…' : 'Опишите решение и ход рассуждений…'
            }
            onChange={(event) => edit([event.target.value])}
          />
        </label>
      )}
      {task.learning&&isCodeTask(task.kind)&&<CodeDraftTools id={task.id} text={answer.join('\n')} onReset={()=>{restart(false);edit([])}}/>}
      {task.learning && (
        <section className="task-help" aria-label="Помощь в учебной попытке">
          <p className="study-small">
            Черновик сохраняется автоматически. {isCodeTask(task.kind) && 'Код не выполняется. '}
            {noHints ? 'Текущая попытка без подсказок.' : 'Помощь учитывается в истории попыток.'}
          </p>
          <div className="task-tools">
            <div className="task-hints">
              <span><Lightbulb size={16} aria-hidden="true" />Подсказки</span>
              {task.learning.hints.map((_, index) => {
                const number = index + 1
                const used = active?.hintLevels.includes(number)
                const open = openHints.includes(index)
                return (
                  <button
                    key={index}
                    type="button"
                    className="study-button"
                    disabled={noHints}
                    aria-label={`Подсказка ${number}`}
                    aria-expanded={open}
                    aria-controls={`${id}-hint-${index}`}
                    data-used={used}
                    onClick={() => {
                      if (!open) help(task.id, number as 1 | 2 | 3 | 4)
                      setOpenHints(open ? openHints.filter(i => i !== index) : [...openHints, index])
                    }}
                  >
                    {number}
                    {used && <Check size={11} aria-label="Использована" />}
                  </button>
                )
              })}
            </div>
            <ActionMenu label="Новая попытка" icon={RotateCcw} actions={[
              { label: 'Новая учебная попытка', run: () => restart(false) },
              { label: 'Новая попытка без подсказок', run: () => restart(true) },
            ]} />
          </div>
          {task.learning.hints.map((hint, index) => (
            <div key={index} id={`${id}-hint-${index}`} hidden={noHints || !openHints.includes(index)} className="task-hint-body">
              {openHints.includes(index) && !noHints && (
                <>
                  <strong>Подсказка {index + 1}</strong>
                  <Markdown value={hint} />
                </>
              )}
            </div>
          ))}
        </section>
      )}
      {!task.learning && task.hint && (
        <details className="study-hint" onToggle={(event) => { if (event.currentTarget.open) recordHint(task.id) }}>
          <summary>
            <Lightbulb size={16} />
            Подсказка
            <ChevronDown size={14} />
          </summary>
          <Markdown value={task.hint} />
        </details>
      )}
      <div className={task.learning ? 'task-submit' : 'study-actions'}>
        {task.learning && (
          <label className="study-field">
            Уверенность в решении
            <select
              className="study-rating-select"
              aria-label="Уверенность перед сохранением (самооценка)"
              value={confidence ?? ''}
              onChange={event => setConfidence(event.target.value === '' ? undefined : Number(event.target.value))}
            >
              <option value="">Не указывать</option>
              {[0, 1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value}/5</option>)}
            </select>
          </label>
        )}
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
            disabled={!!task.learning&&noHints}
            onClick={() => {if(task.learning&&!showSolution)help(task.id,'solution');setShowSolution(!showSolution)}}
          >
            {showSolution ? 'Скрыть эталон' : 'Сверить с эталоном'}
          </button>
        )}
        <button
          type="button"
          className="study-button study-primary"
          disabled={!hasAnswer || (!objective && !!current)}
          onClick={submit}
        >
          {!objective && <Save size={16} aria-hidden="true" />}
          {objective ? 'Проверить ответ' : 'Сохранить решение'}
        </button>
        {current && (
          <span role="status" className={'study-result study-result-' + entry.result}>
            {entry.result !== 'incorrect' && <Check size={14} />}
            {task.learning&&attempts?.[0]?learningAttemptLabel(attempts[0]):resultNames[entry.result]}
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
      {task.learning&&attempts?.length ? <HistorySection title="История учебных попыток" count={attempts.length}><ol>{attempts.map(attempt=><li key={attempt.id}><strong>{learningAttemptLabel(attempt)}</strong> · {new Date(attempt.at).toLocaleString('ru-RU')}<p className="study-plaintext">{attempt.answer.join('\n')}</p></li>)}</ol></HistorySection>:null}
      {entry?.attempts && entry.attempts.length > 0 && <HistorySection title="История сохранений" count={entry.attempts.length}><ol>{entry.attempts.map((attempt, index) => <li key={index}><strong>{resultNames[attempt.result]}</strong> · {attempt.at ? new Date(attempt.at).toLocaleString('ru-RU') : 'дата не сохранена'}<p className="study-plaintext">{attempt.answer.join('\n')}</p></li>)}</ol></HistorySection>}
    </article>
  )
}
