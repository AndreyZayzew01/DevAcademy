import { Button, Input } from '@/shared/ui'
import { useState } from 'react'
import { compareDeliveryCoverage } from '@/domain/coverage-model'
import { useProgress } from '@/domain'
import { AttemptHistory } from './AttemptHistory'

const id = 'td-coverage-delivery'
function parseInputs(input: string) {
  const pieces = input.split(',').map((value) => value.trim())
  if (!input.trim() || pieces.some((value) => !/^-?\d+$/.test(value))) throw new Error('Введите целые суммы через запятую.')
  return pieces.map(Number)
}

export function CoverageTrainer() {
  const saved = useProgress((state) => state.data.tasks[id])
  const saveTask = useProgress((state) => state.saveTask)
  const [first, setFirst] = useState(saved?.answer[0] ?? '2999')
  const [second, setSecond] = useState(saved?.answer[1] ?? '2999, 3000')
  const [result, setResult] = useState<ReturnType<typeof compareDeliveryCoverage> | null>(null)
  const [error, setError] = useState('')
  function calculate() {
    try {
      const next = compareDeliveryCoverage(parseInputs(first), parseInputs(second))
      saveTask(id, [first, second], next.first.branches === next.first.totalBranches && next.second.branches === next.second.totalBranches ? 'correct' : 'saved')
      setResult(next); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Проверьте значения.') }
  }
  return <section className="study-card study-section"><h2>Тренажёр покрытия кода</h2>
    <p>Сравните два набора для учебной функции. Модель не запускает произвольный код и не является отчётом Jest.</p>
    <pre className="coverage-code"><code><span className={result && (result.first.statements > 0 || result.second.statements > 0) ? 'covered' : ''}>1. if (sum &lt; 3000)</span>{'\n'}<span className={result && (result.first.low || result.second.low) ? 'covered' : ''}>2.   return 250</span>{'\n'}<span className={result && (result.first.high || result.second.high) ? 'covered' : ''}>3. return 0</span></code></pre>
    <label className="study-field">Набор A, суммы через запятую<Input value={first} onChange={(event) => { setFirst(event.target.value); setResult(null) }} placeholder="2999" /></label>
    <label className="study-field">Набор B, суммы через запятую<Input value={second} onChange={(event) => { setSecond(event.target.value); setResult(null) }} placeholder="2999, 3000" /></label>
    <Button variant="primary" onClick={calculate}>Сравнить покрытие</Button>
    {error && <p role="alert">{error}</p>}
    {result && <div className="study-reference" role="status"><h3>Набор A</h3><p>Покрытие инструкций: {result.first.statements} из {result.first.totalStatements}</p><p>Покрытие ветвей: {result.first.branches} из {result.first.totalBranches}</p><p>Не пройдены ветви: {(!result.first.low ? ['сумма меньше 3000'] : []).concat(!result.first.high ? ['сумма от 3000'] : []).join('; ') || 'нет'}</p><h3>Набор B</h3><p>Покрытие инструкций: {result.second.statements} из {result.second.totalStatements}</p><p>Покрытие ветвей: {result.second.branches} из {result.second.totalBranches}</p><p>Не пройдены ветви: {(!result.second.low ? ['сумма меньше 3000'] : []).concat(!result.second.high ? ['сумма от 3000'] : []).join('; ') || 'нет'}</p><p>Покрытие показывает выполненные элементы этой небольшой модели. Оно не подтверждает правильность требования или ожидаемой стоимости доставки.</p></div>}
    <AttemptHistory id={id} />
  </section>
}
