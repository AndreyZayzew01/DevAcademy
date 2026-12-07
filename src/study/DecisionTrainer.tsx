import { useState } from 'react'
import { assessDecisionTable, type DecisionCase, type DecisionRule } from '../domain/decision-table'
import { useProgress } from '../domain'
import { AttemptHistory } from './AttemptHistory'

const storageId = 'td-decision-promo'
interface DecisionDraft { conditions: string[]; actions: string[]; impossible: boolean[][]; model: DecisionCase[]; rules: DecisionRule[] }
const baseConditions = ['Авторизован', 'Код действует']
const baseActions = ['Вход', 'Отклонить', 'Применить']
const combinations = (count: number): boolean[][] => Array.from({ length: 2 ** count }, (_, index) => Array.from({ length: count }, (_unused, bit) => Boolean(index & (1 << (count - bit - 1)))))
const exampleActions = ([authorized, active]: boolean[]): string[] => !authorized ? ['Вход'] : !active ? ['Отклонить'] : ['Применить']
const initialModel = (): DecisionCase[] => combinations(2).map((conditions) => ({ conditions, actions: exampleActions(conditions) }))
const emptyRule = (count = 2): DecisionRule => ({ conditions: Array.from({ length: count }, () => null), actions: [] })
const initialDraft = (): DecisionDraft => ({ conditions: baseConditions, actions: baseActions, impossible: [], model: initialModel(), rules: [emptyRule()] })

function readDraft(answer?: string[]): DecisionDraft {
  try {
    const input: unknown = JSON.parse(answer?.[0] ?? '')
    if (Array.isArray(input)) {
      const oldRules = input as DecisionRule[]
      if (!oldRules.every((rule) => Array.isArray(rule.conditions) && rule.conditions.length === 2 && rule.conditions.every((value) => value === null || typeof value === 'boolean') && Array.isArray(rule.actions) && rule.actions.every((value) => typeof value === 'string'))) throw new Error()
      return { ...initialDraft(), rules: oldRules.length ? oldRules : [emptyRule()] }
    }
    if (!input || typeof input !== 'object') throw new Error()
    const draft = input as DecisionDraft
    if (!Array.isArray(draft.conditions) || draft.conditions.length < 2 || draft.conditions.length > 5 || !draft.conditions.every((value) => typeof value === 'string') ||
      !Array.isArray(draft.actions) || !draft.actions.length || !draft.actions.every((value) => typeof value === 'string') ||
      !Array.isArray(draft.model) || !Array.isArray(draft.impossible) || !Array.isArray(draft.rules) ||
      !draft.model.every((row) => Array.isArray(row.conditions) && row.conditions.length === draft.conditions.length && row.conditions.every((value) => typeof value === 'boolean') && Array.isArray(row.actions) && row.actions.every((value) => draft.actions.includes(value))) ||
      !draft.rules.every((rule) => Array.isArray(rule.conditions) && rule.conditions.length === draft.conditions.length && rule.conditions.every((value) => value === null || typeof value === 'boolean') && Array.isArray(rule.actions) && rule.actions.every((value) => draft.actions.includes(value)))) throw new Error()
    return { ...draft, rules: draft.rules.length ? draft.rules : [emptyRule(draft.conditions.length)] }
  } catch { return initialDraft() }
}
const conditionKey = (conditions: boolean[]) => JSON.stringify(conditions)
const printConditions = (conditions: boolean[], labels: string[]) => conditions.map((value, index) => `${labels[index]}: ${value ? 'да' : 'нет'}`).join(' · ')

export function DecisionTrainer() {
  const saved = useProgress((s) => s.data.tasks[storageId])
  const saveTask = useProgress((s) => s.saveTask)
  const [draft, setDraft] = useState<DecisionDraft>(() => readDraft(saved?.answer))
  const [newCondition, setNewCondition] = useState('')
  const [newAction, setNewAction] = useState('')
  const [result, setResult] = useState<ReturnType<typeof assessDecisionTable> | null>(null)
  const [error, setError] = useState('')
  const update = (change: Partial<DecisionDraft>) => { setDraft({ ...draft, ...change }); setResult(null) }
  function check() {
    try {
      if (new Set(draft.conditions).size !== draft.conditions.length || draft.conditions.some((value) => !value.trim())) throw new Error('Условия должны иметь уникальные непустые названия.')
      if (new Set(draft.actions).size !== draft.actions.length || draft.actions.some((value) => !value.trim())) throw new Error('Действия должны иметь уникальные непустые названия.')
      const impossible = new Set(draft.impossible.map(conditionKey))
      const model = draft.model.filter((row) => !impossible.has(conditionKey(row.conditions)))
      const next = assessDecisionTable(model, draft.rules)
      const answer = JSON.stringify(draft)
      const correct = !next.missing.length && !next.wrong.length && !next.conflicts.length
      saveTask(storageId, [answer], correct ? 'correct' : 'incorrect')
      setResult(next); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Проверьте модель и правила.') }
  }
  function addCondition() {
    const label = newCondition.trim()
    if (!label || draft.conditions.includes(label)) { setError('Введите новое уникальное название условия.'); return }
    if (draft.conditions.length >= 5) { setError('В учебной модели допускается не более пяти условий.'); return }
    const conditions = [...draft.conditions, label]
    const previous = new Map(draft.model.map((row) => [conditionKey(row.conditions), row.actions]))
    const previousImpossible = new Set(draft.impossible.map(conditionKey))
    const model = combinations(conditions.length).map((values) => ({ conditions: values, actions: previous.get(conditionKey(values.slice(0, -1))) ?? exampleActions(values) }))
    const impossible = model.filter((row) => previousImpossible.has(conditionKey(row.conditions.slice(0, -1)))).map((row) => row.conditions)
    setDraft({ ...draft, conditions, model, impossible, rules: [...draft.rules.map((rule) => ({ ...rule, conditions: [...rule.conditions, null] })), emptyRule(conditions.length)] })
    setNewCondition(''); setResult(null); setError('')
  }
  function addAction() {
    const label = newAction.trim()
    if (!label || draft.actions.includes(label)) { setError('Введите новое уникальное название действия.'); return }
    setDraft({ ...draft, actions: [...draft.actions, label] }); setNewAction(''); setResult(null); setError('')
  }
  function updateRule(index: number, rule: DecisionRule) { update({ rules: draft.rules.map((row, i) => i === index ? rule : row) }) }
  function toggleAction(current: string[], action: string) { return current.includes(action) ? current.filter((value) => value !== action) : [...current, action] }
  const impossible = new Set(draft.impossible.map(conditionKey))
  const checkedModel = draft.model.filter((row) => !impossible.has(conditionKey(row.conditions)))
  return <section className="study-card study-section"><h2>Редактор таблицы решений</h2>
    <p>По умолчанию описан пример магазина: без авторизации запрашивается вход; действующий код применяется, истёкший отклоняется. Сначала при необходимости настройте формальную модель, затем создайте покрывающие правила. При добавлении условия для примера создаются оба его значения, а ожидаемые действия можно изменить в модели.</p>
    <h3>Условия и действия</h3>
    <ul>{draft.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul>
    <div className="study-actions"><label className="study-field">Новое условие<input value={newCondition} onChange={(event) => setNewCondition(event.target.value)} placeholder="Например, корзина выше порога" /></label><button className="study-button" onClick={addCondition}>Добавить условие</button></div>
    <ul>{draft.actions.map((action) => <li key={action}>{action}</li>)}</ul>
    <div className="study-actions"><label className="study-field">Новое действие<input value={newAction} onChange={(event) => setNewAction(event.target.value)} placeholder="Например, записать аудит" /></label><button className="study-button" onClick={addAction}>Добавить действие</button></div>
    <h3>Формальная модель условий и действий</h3>
    <p>Для каждого возможного сочетания настройте ожидаемые действия или отметьте его невозможным согласно спецификации. Невозможные строки исключаются из покрытия; правило, которое включает такую строку, будет отклонено.</p>
    <p>Формально допустимых сочетаний: {checkedModel.length} из {draft.model.length}</p>
    {draft.model.map((row) => { const key = conditionKey(row.conditions); const disabled = impossible.has(key); return <fieldset className="study-strip" key={key}><legend>{printConditions(row.conditions, draft.conditions)}</legend>
      <label className="study-field"><input type="checkbox" checked={disabled} onChange={() => update({ impossible: disabled ? draft.impossible.filter((value) => conditionKey(value) !== key) : [...draft.impossible, row.conditions] })} /> Эта комбинация невозможна</label>
      {!disabled && draft.actions.map((action) => <label key={action}><input type="checkbox" checked={row.actions.includes(action)} onChange={() => update({ model: draft.model.map((entry) => conditionKey(entry.conditions) === key ? { ...entry, actions: toggleAction(entry.actions, action) } : entry) })} /> Ожидаемое действие: {action}</label>)}
    </fieldset> })}
    <h3>Правила тестовой таблицы</h3>
    <p>В значениях условия символ «—» покрывает оба его состояния. Несколько действий в правиле задаются отдельными флажками.</p>
    {draft.rules.map((rule, index) => <fieldset className="study-strip" key={index}><legend>Правило {index + 1}</legend>
      {draft.conditions.map((label, i) => <label className="study-field" key={label}>{label}<select aria-label={`${label}, правило ${index + 1}`} value={rule.conditions[i] === null ? 'any' : String(rule.conditions[i])} onChange={(event) => updateRule(index, { ...rule, conditions: rule.conditions.map((value, n) => n === i ? event.target.value === 'any' ? null : event.target.value === 'true' : value) })}><option value="any">—</option><option value="true">Да</option><option value="false">Нет</option></select></label>)}
      {draft.actions.map((action) => <label key={action}><input type="checkbox" aria-label={`${action}, правило ${index + 1}`} checked={rule.actions.includes(action)} onChange={() => updateRule(index, { ...rule, actions: toggleAction(rule.actions, action) })} /> Действие: {action}</label>)}
      <button className="study-button" disabled={draft.rules.length === 1} onClick={() => update({ rules: draft.rules.filter((_, n) => n !== index) })}>Удалить правило {index + 1}</button>
    </fieldset>)}
    <div className="study-actions"><button className="study-button" onClick={() => update({ rules: [...draft.rules, emptyRule(draft.conditions.length)] })}>Добавить правило</button><button className="study-button study-primary" onClick={check}>Проверить таблицу</button></div>
    {error && <p role="alert">{error}</p>}
    {result && <div className="study-reference" role="status"><p>Проверено сочетаний: {checkedModel.length}</p><p>Не покрыто сочетаний: {result.missing.length}</p><p>Ошибочных сочетаний: {result.wrong.length}</p><p>Противоречий: {result.conflicts.length}</p>{result.missing.length > 0 && <p>Пропущены: {result.missing.map((row) => printConditions(row, draft.conditions)).join('; ')}</p>}{result.wrong.length > 0 && <p>Проверьте действия для: {result.wrong.map((row) => printConditions(row, draft.conditions)).join('; ')}</p>}
      <details><summary>Показать формальную модель</summary><ul>{checkedModel.map((row) => <li key={conditionKey(row.conditions)}>{printConditions(row.conditions, draft.conditions)} → {row.actions.join(', ') || 'нет действия'}</li>)}</ul>{draft.impossible.map((row) => <p key={conditionKey(row)}>Невозможно: {printConditions(row, draft.conditions)}</p>)}</details></div>}
    <AttemptHistory id={storageId} />
  </section>
}
