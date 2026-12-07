import { useState } from 'react'
import { enumerateCombinations, generatePairwise, pairCoverage, type Combination, type Parameter } from '../domain/combinations'
import { useProgress } from '../domain'
import { AttemptHistory } from './AttemptHistory'

const id = 'td-pairwise-builder'
const initialParameters = 'Браузер: Chrome, Firefox\nОС: Windows, Linux\nРоль: гость, администратор'
const initialRestrictions = 'ОС=Linux; Роль=администратор'

function parseModel(text: string, restrictions: string) {
  const parameters: Parameter[] = text.split('\n').filter((line) => line.trim()).map((line) => {
    const separator = line.indexOf(':')
    if (separator < 0) throw new Error('Укажите параметр и его значения через двоеточие.')
    return { name: line.slice(0, separator).trim(), values: line.slice(separator + 1).split(',').map((value) => value.trim()) }
  })
  if (parameters.length < 2 || parameters.length > 8 || parameters.some((p) => p.values.some((v) => !v))) throw new Error('Укажите от двух до восьми параметров с непустыми значениями.')
  if (parameters.reduce((size, p) => size * p.values.length, 1) > 5000) throw new Error('Для интерактивного расчёта допустимо не более 5000 полных комбинаций.')
  const prohibited = restrictions.split('\n').filter((line) => line.trim()).map((line) => line.split(';').map((term) => {
    const equals = term.indexOf('=')
    const name = term.slice(0, equals).trim(), value = term.slice(equals + 1).trim()
    if (equals < 1 || !parameters.find((p) => p.name === name)?.values.includes(value)) throw new Error('Ограничение должно ссылаться на существующий параметр и значение.')
    return { name, value }
  }))
  const valid = (row: Combination) => !prohibited.some((group) => group.every(({ name, value }) => row[name] === value))
  return { parameters, valid }
}

export function PairwiseTrainer() {
  const saved = useProgress((state) => state.data.tasks[id])
  const saveTask = useProgress((state) => state.saveTask)
  const [parameters, setParameters] = useState(saved?.answer[0] ?? initialParameters)
  const [restrictions, setRestrictions] = useState(saved?.answer[1] ?? initialRestrictions)
  const [selected, setSelected] = useState(saved?.answer.slice(2) ?? [])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  let rows: Combination[] = [], coverage: ReturnType<typeof pairCoverage> | null = null, names: string[] = []
  try {
    const model = parseModel(parameters, restrictions)
    names = model.parameters.map((p) => p.name)
    rows = enumerateCombinations(model.parameters, model.valid)
    const picked = rows.filter((row) => selected.includes(JSON.stringify(row)))
    coverage = pairCoverage(model.parameters, picked, model.valid)
  } catch { /* The error appears when the user requests calculation. */ }
  function calculate(generate: boolean) {
    try {
      const model = parseModel(parameters, restrictions)
      const candidates = enumerateCombinations(model.parameters, model.valid)
      if (!candidates.length) throw new Error('Ограничения исключают все комбинации.')
      if (generate) setSelected(generatePairwise(model.parameters, model.valid).map((row) => JSON.stringify(row)))
      setError(''); setMessage('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Проверьте модель.') }
  }
  function exportRows(format: 'json' | 'csv') {
    const content = rows.filter((row) => selected.includes(JSON.stringify(row)))
    const csv = (value: string) => '"' + value.replaceAll('"', '""') + '"'
    const output = format === 'json' ? JSON.stringify(content, null, 2) : '\ufeff' + [names, ...content.map((row) => names.map((name) => row[name]))].map((line) => line.map(csv).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([output], { type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'pairwise.' + format; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="study-card study-section"><h2>Тренажёр Pairwise</h2>
    <p>Измените параметры и ограничения, затем составьте набор вручную или сгенерируйте его. Каждое ограничение запрещает совместное присутствие указанных значений.</p>
    <label className="study-field">Параметры<textarea rows={4} value={parameters} onChange={(event) => { setParameters(event.target.value); setSelected([]); setMessage('') }} /></label>
    <label className="study-field">Запрещённые сочетания<textarea rows={3} value={restrictions} onChange={(event) => { setRestrictions(event.target.value); setSelected([]); setMessage('') }} /></label>
    <p className="study-small">Формат параметра: имя: значение 1, значение 2. Формат ограничения: параметр=значение; параметр=значение. Каждое правило вводится с новой строки.</p>
    <div className="study-actions"><button className="study-button" onClick={() => calculate(false)}>Проверить модель</button><button className="study-button study-primary" onClick={() => calculate(true)}>Сгенерировать набор</button><button className="study-button" disabled={!coverage || !rows.length} onClick={() => { saveTask(id, [parameters, restrictions, ...selected], coverage?.missing.length === 0 ? 'correct' : 'saved'); setMessage('Набор сохранён.') }}>Сохранить набор</button><button className="study-button" disabled={!selected.length} onClick={() => exportRows('json')}>Экспорт JSON</button><button className="study-button" disabled={!selected.length} onClick={() => exportRows('csv')}>Экспорт CSV</button></div>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {coverage && <><p><strong>Покрыто пар: {coverage.covered} из {coverage.total}</strong></p><p>Допустимых полных комбинаций: {rows.length}. Выбрано: {selected.length}.</p>
      {coverage.missing.length > 0 && <details><summary>Пропущенные пары ({coverage.missing.length})</summary><ul>{coverage.missing.map((pair, i) => <li key={i}>{pair.first.parameter} = {pair.first.value}; {pair.second.parameter} = {pair.second.value}</li>)}</ul></details>}
      <div className="study-table-wrap"><table><thead><tr><th>Выбрать</th>{names.map((name) => <th key={name}>{name}</th>)}</tr></thead><tbody>{rows.map((row) => { const key = JSON.stringify(row); return <tr key={key}><td><input type="checkbox" aria-label={'Выбрать ' + names.map((name) => row[name]).join(', ')} checked={selected.includes(key)} onChange={(event) => { setSelected(event.target.checked ? [...selected, key] : selected.filter((entry) => entry !== key)); setMessage('') }} /></td>{names.map((name) => <td key={name}>{row[name]}</td>)}</tr> })}</tbody></table></div>
      <p className="study-small">Генератор выбирает строки жадным алгоритмом. Покрытие пар проверяется отдельно; минимальное число строк не гарантируется.</p></>}
    <AttemptHistory id={id} />
  </section>
}
