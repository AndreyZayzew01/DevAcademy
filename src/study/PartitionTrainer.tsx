import { useState } from 'react'
import { assessPartitions, type Interval, type ProposedInterval, type Span } from '../domain/partitions'
import { useProgress } from '../domain'
import { AttemptHistory } from './AttemptHistory'

interface Draft { from: string; to: string; valid: boolean; representative: string; expected: string }
interface Scenario { id: string; title: string; requirement: string; model: Interval[] }
const scenarios: Scenario[] = [
  { id: 'td-partition-age', title: 'Возраст участника', requirement: 'Возраст — целое число от 0 до 120. Участие разрешено с 18 до 65 включительно. Разделите всю заданную область.', model: [{ from: 0, to: 17, valid: false }, { from: 18, to: 65, valid: true }, { from: 66, to: 120, valid: false }] },
  { id: 'td-partition-days', title: 'Срок хранения', requirement: 'Срок — целое число от 0 до 60 дней. Допустимый срок от 7 до 30 дней включительно. Разделите всю заданную область.', model: [{ from: 0, to: 6, valid: false }, { from: 7, to: 30, valid: true }, { from: 31, to: 60, valid: false }] },
]
const empty = (): Draft => ({ from: '', to: '', valid: true, representative: '', expected: '' })
const display = (ranges: Span[]) => ranges.length ? ranges.map(({ from, to }) => from === to ? String(from) : `${from}–${to}`).join('; ') : 'нет'
function readDraft(answer?: string[]) {
  try {
    const parsed: unknown = JSON.parse(answer?.[0] ?? '[]')
    if (!Array.isArray(parsed) || !parsed.length) return [empty()]
    if (!parsed.every((row) => typeof row === 'object' && row !== null && typeof row.from === 'string' && typeof row.to === 'string' && typeof row.valid === 'boolean' && typeof row.representative === 'string' && typeof row.expected === 'string')) throw new Error()
    return parsed as Draft[]
  } catch { return [empty()] }
}

export function PartitionTrainer() {
  const data = useProgress((state) => state.data)
  const saveTask = useProgress((state) => state.saveTask)
  const [index, setIndex] = useState(0)
  const scenario = scenarios[index]
  const [rows, setRows] = useState<Draft[]>(() => readDraft(data.tasks[scenarios[0].id]?.answer))
  const [result, setResult] = useState<ReturnType<typeof assessPartitions> | null>(null)
  const [error, setError] = useState('')
  function update(index: number, value: Partial<Draft>) { setRows(rows.map((row, i) => i === index ? { ...row, ...value } : row)); setResult(null) }
  function check() {
    try {
      const integer = (value: string) => { if (!/^-?\d+$/.test(value)) throw new Error('Укажите целые границы каждого класса.'); return Number(value) }
      const proposed: ProposedInterval[] = rows.map((row) => ({ from: integer(row.from), to: integer(row.to), valid: row.valid, representative: row.representative ? integer(row.representative) : null }))
      const next = assessPartitions(scenario.model, proposed)
      setResult(next); setError('')
      saveTask(scenario.id, [JSON.stringify(rows)], 'saved')
    } catch (e) { setError(e instanceof Error ? e.message : 'Проверьте данные.') }
  }
  function changeScenario(value: number) { setIndex(value); setRows(readDraft(data.tasks[scenarios[value].id]?.answer)); setResult(null); setError('') }
  return <section className="study-card study-section"><h2>Тренажёр классов эквивалентности</h2>
    <label className="study-field">Учебная ситуация<select value={index} onChange={(event) => changeScenario(Number(event.target.value))}>{scenarios.map((item, i) => <option value={i} key={item.id}>{item.title}</option>)}</select></label>
    <p>{scenario.requirement}</p><p>Укажите целочисленные включительные границы, категорию, представителя и ожидаемый результат каждого класса.</p>
    {rows.map((row, i) => <fieldset className="study-strip" key={i}><legend>Класс {i + 1}</legend>
      <label className="study-field">От<input type="number" aria-label={`От, класс ${i + 1}`} value={row.from} onChange={(event) => update(i, { from: event.target.value })} /></label>
      <label className="study-field">До<input type="number" aria-label={`До, класс ${i + 1}`} value={row.to} onChange={(event) => update(i, { to: event.target.value })} /></label>
      <label className="study-field">Категория<select aria-label={`Категория, класс ${i + 1}`} value={String(row.valid)} onChange={(event) => update(i, { valid: event.target.value === 'true' })}><option value="true">Допустимый</option><option value="false">Недопустимый</option></select></label>
      <label className="study-field">Представитель<input type="number" aria-label={`Представитель, класс ${i + 1}`} value={row.representative} onChange={(event) => update(i, { representative: event.target.value })} /></label>
      <label className="study-field">Ожидаемый результат<input aria-label={`Ожидаемый результат, класс ${i + 1}`} value={row.expected} onChange={(event) => update(i, { expected: event.target.value })} /></label>
      <button className="study-button" disabled={rows.length === 1} onClick={() => { setRows(rows.filter((_, n) => n !== i)); setResult(null) }}>Удалить класс {i + 1}</button>
    </fieldset>)}
    <div className="study-actions"><button className="study-button" onClick={() => { setRows([...rows, empty()]); setResult(null) }}>Добавить класс</button><button className="study-button study-primary" onClick={check}>Проверить классы</button></div>
    {error && <p role="alert">{error}</p>}
    {result && <div className="study-reference" role="status"><p>Не покрыто: {display(result.gaps)}</p><p>Пересечения: {display(result.overlaps)}</p><p>Неверная категория: {display(result.wrong)}</p><p>Представитель вне класса или отсутствует: {result.missingRepresentatives.map((i) => i + 1).join(', ') || 'нет'}</p><p>Ожидаемый результат сверяется самостоятельно по требованию. Дополнительное корректное деление класса допускается.</p><details><summary>Показать эталон</summary><ul>{scenario.model.map((row) => <li key={row.from}>{row.from}–{row.to}: {row.valid ? 'допустимый' : 'недопустимый'}</li>)}</ul></details><button className="study-button" disabled={!!result.gaps.length || !!result.overlaps.length || !!result.wrong.length || !!result.missingRepresentatives.length || rows.some((row) => !row.expected.trim())} onClick={() => saveTask(scenario.id, [JSON.stringify(rows)], 'self-checked')}>Отметить самопроверку выполненной</button></div>}
    <AttemptHistory id={scenario.id} />
  </section>
}
