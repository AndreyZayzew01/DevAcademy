import { Button, Input, Select } from '@/shared/ui'
import { useState } from 'react'
import { boundaryValues,partitionBoundaryValues } from '@/domain/boundaries'
import { useProgress } from '@/domain'
import { AttemptHistory } from './AttemptHistory'

const cases = [
  { id: 'td-boundary-money', title: 'Банковский перевод', description: 'Сумма перевода от 100 до 150 000 ₽ включительно. Минимальный шаг — 0,01 ₽.', min: '100.00', max: '150000.00', step: '0.01', includeMin: true, includeMax: true },
  { id: 'td-boundary-age', title: 'Возраст участника', description: 'Возраст — целое число строго больше 18 и строго меньше 65 лет.', min: '18', max: '65', step: '1', includeMin: false, includeMax: false },
]

export function BoundaryTrainer() {
  const [index, setIndex] = useState(0)
  const [model,setModel]=useState<'thresholds'|'all-partitions'>('thresholds')
  const data = useProgress((s) => s.data)
  const saveTask = useProgress((s) => s.saveTask)
  const item = cases[index]
  const taskId=model==='all-partitions'?`${item.id}-partitions-v1`:item.id
  const saved = data.tasks[taskId]
  const [answer, setAnswer] = useState(saved?.answer[0] ?? '')
  const [points, setPoints] = useState<2 | 3>(saved?.answer[1] === '3' ? 3 : 2)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const expected = model==='all-partitions'?partitionBoundaryValues(item,points):boundaryValues(item, points)
  const values = answer.split(',').map((value) => value.trim()).filter(Boolean)
  const normalize = (value: string) => {
    if (!/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error('Введите числа через запятую, используя точку для дробной части.')
    const [integer, fraction = ''] = value.split('.')
    if (fraction.length > (item.step.split('.')[1]?.length ?? 0)) throw new Error('Точность значения превышает шаг в условии.')
    const signed = integer.startsWith('-')
    const digits = (signed ? integer.slice(1) : integer).replace(/^0+(?=\d)/, '')
    const decimal = fraction.padEnd(item.step.split('.')[1]?.length ?? 0, '0')
    return (signed && (digits !== '0' || /[1-9]/.test(decimal)) ? '-' : '') + digits + (decimal ? '.' + decimal : '')
  }
  let normalized: string[] = []
  try { normalized = values.map(normalize) } catch { /* Validation is displayed on submission. */ }
  const numericMin = Number(item.min), numericMax = Number(item.max), numericStep = Number(item.step)
  const axisMin = numericMin - numericStep * 2, axisMax = numericMax + numericStep * 2
  const axisX = (value: string) => Math.max(24, Math.min(336, 24 + (Number(value) - axisMin) / (axisMax - axisMin) * 312))
  const missing = expected.filter((value) => !normalized.includes(value))
  const extra = normalized.filter((value) => !expected.includes(value))
  function submit() {
    try {
      const input = values.map(normalize)
      if (!input.length) throw new Error('Введите хотя бы одно значение.')
      setError('')
      saveTask(taskId, [answer, String(points)], expected.every((value) => input.includes(value)) && input.every((value) => expected.includes(value)) ? 'correct' : 'incorrect')
      setSubmitted(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Проверьте ввод.') }
  }
  function selectCase(value: number) {
    setIndex(value)
    const previous = data.tasks[model==='all-partitions'?`${cases[value].id}-partitions-v1`:cases[value].id]
    setAnswer(previous?.answer[0] ?? '')
    setPoints(previous?.answer[1] === '3' ? 3 : 2)
    setSubmitted(false)
    setError('')
  }
  return <section className="study-card study-section">
    <h2>Тренажёр граничных значений</h2>
    <label className="study-field">Модель покрытия<Select value={model} onChange={event=>{const next=event.target.value as typeof model;setModel(next);const previous=data.tasks[next==='all-partitions'?`${item.id}-partitions-v1`:item.id];setAnswer(previous?.answer[0]??'');setPoints(previous?.answer[1]==='3'?3:2);setSubmitted(false);setError('')}}><option value="thresholds">Учебная модель: соседи двух порогов</option><option value="all-partitions">CTFL: границы всех трёх классов</option></Select></label>
    <p className="study-small">Область этих задач — числа на указанной сетке без дополнительного ограничения снизу/сверху. Учебная модель порогов сохраняет прежние попытки; она не означает полное 3-value BVA всех классов. Режим CTFL имеет отдельные ID и не переоценивает старые ответы.</p>
    <label className="study-field">Учебная ситуация<Select value={index} onChange={(event) => selectCase(Number(event.target.value))}>{cases.map((entry, i) => <option value={i} key={entry.id}>{entry.title}</option>)}</Select></label>
    <p>{item.description}</p>
    <label className="study-field">Метод<Select value={points} onChange={(event) => { setPoints(Number(event.target.value) as 2 | 3); setSubmitted(false) }}><option value={2}>{model==='all-partitions'?'2-value BVA всех классов':'Две стороны переходов'}</option><option value={3}>{model==='all-partitions'?'3-value BVA всех классов':'Три точки около каждого порога'}</option></Select></label>
    <div className="study-diagram boundary-axis-wrap"><svg className="boundary-axis" viewBox="0 0 360 76" role="img" aria-label={`Числовая ось: допустимая область от ${item.min} до ${item.max}, шаг ${item.step}; ${item.includeMin ? 'минимум включён' : 'минимум исключён'}, ${item.includeMax ? 'максимум включён' : 'максимум исключён'}`}>
      <line className="boundary-axis-base" x1="24" y1="35" x2="336" y2="35" />
      <line className="boundary-axis-valid" x1={axisX(item.min)} y1="35" x2={axisX(item.max)} y2="35" />
      <circle className={item.includeMin ? 'boundary-axis-edge boundary-axis-edge-closed' : 'boundary-axis-edge'} cx={axisX(item.min)} cy="35" r="6" />
      <circle className={item.includeMax ? 'boundary-axis-edge boundary-axis-edge-closed' : 'boundary-axis-edge'} cx={axisX(item.max)} cy="35" r="6" />
      {normalized.map((value, i) => <circle className="boundary-axis-input" key={`${value}-${i}`} cx={axisX(value)} cy="35" r="4" />)}
      <text className="boundary-axis-label" x="24" y="65">{axisMin}</text><text className="boundary-axis-label" x="336" y="65" textAnchor="end">{axisMax}</text>
      <text className="boundary-axis-label" x={axisX(item.min)} y="17" textAnchor="middle">{item.includeMin ? '●' : '○'} {item.min}</text><text className="boundary-axis-label" x={axisX(item.max)} y="17" textAnchor="middle">{item.includeMax ? '●' : '○'} {item.max}</text>
    </svg><p className="study-small">Цветной участок — допустимый диапазон; ○ — исключённая граница; ● — включённая граница; точки на оси — введённые значения.</p></div>
    <label className="study-field">Значения через запятую<Input value={answer} onChange={(event) => { setAnswer(event.target.value); setSubmitted(false) }} placeholder="Например, 99.99, 100.00" /></label>
    <Button variant="primary" onClick={submit}>Проверить значения</Button>
    {error && <p role="alert">{error}</p>}
    {submitted && <div className="study-reference" role="status"><strong>Покрыто {expected.length - missing.length} из {expected.length} значений</strong><p>Верные значения: {expected.filter((value) => normalized.includes(value)).join(', ') || 'нет'}</p><p>Пропущено: {missing.join(', ') || 'нет'}</p><p>Дополнительные значения: {extra.join(', ') || 'нет'}</p><p>{model==='all-partitions'?'Покрываются конечные границы всех выбранных классов; для 3-value также оба допустимых по области соседа каждой границы. Дубликаты объединяются.':'Учебная модель выбирает две стороны переходов либо три точки около каждого указанного в требовании порога. Это не полное 3-value покрытие всех классов.'}</p><ul>{expected.map((value) => {
      const integer = BigInt(value.replace('.', ''))
      const min = BigInt(item.min.replace('.', ''))
      const max = BigInt(item.max.replace('.', ''))
      const accepted = (integer > min || integer === min && item.includeMin) && (integer < max || integer === max && item.includeMax)
      return <li key={value}>{value} — {accepted ? 'допустимо' : 'отклонить'}</li>
    })}</ul></div>}
    <AttemptHistory id={taskId} />
  </section>
}
