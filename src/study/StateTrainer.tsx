import { useState } from 'react'
import { assessTransitionSequences, assessTransitions } from '../domain/transitions'
import { useProgress } from '../domain'
import { AttemptHistory } from './AttemptHistory'

const transitions = [
  { from: 'Создан', event: 'Отправить', to: 'Ожидает' },
  { from: 'Ожидает', event: 'Начать обработку', to: 'Обрабатывается' },
  { from: 'Ожидает', event: 'Отменить', to: 'Отменён' },
  { from: 'Обрабатывается', event: 'Подтвердить', to: 'Завершён' },
  { from: 'Обрабатывается', event: 'Ошибка', to: 'Ошибка' },
  { from: 'Завершён', event: 'Сторнировать', to: 'Сторнирован' },
]
const events = [...new Set(transitions.map((edge) => edge.event))]
const storageId = 'td-state-transfer'

export function StateTrainer() {
  const saved = useProgress((state) => state.data.tasks[storageId])
  const saveTask = useProgress((state) => state.saveTask)
  const [sequence, setSequence] = useState<string[]>(saved?.answer ?? [])
  const [savedMessage, setSavedMessage] = useState(false)
  const result = assessTransitions(transitions, 'Создан', sequence)
  const unique = new Set(result.visited.map((edge) => JSON.stringify([edge.from, edge.event])))
  const previousSequences = (saved?.attempts ?? []).map((attempt) => attempt.answer).filter((events) => events.every((event) => typeof event === 'string'))
  const cumulative = assessTransitionSequences(transitions, 'Создан', [...previousSequences, sequence].filter((events) => events.length > 0))
  return <section className="study-card study-section">
    <h2>Тренажёр переходов состояний</h2>
    <p>Исследуйте учебный перевод. Выберите события по порядку. Запрещённое событие оставляет состояние прежним.</p>
    <ol className="study-diagram" aria-label="Основной путь перевода"><li>Создан → Ожидает → Обрабатывается → Завершён</li><li>Ожидает → Отменён</li><li>Обрабатывается → Ошибка</li><li>Завершён → Сторнирован</li></ol>
    <p><strong>Текущее состояние: {result.state}</strong></p>
    <div className="study-actions">{events.map((event) => <button className="study-button" key={event} onClick={() => { setSequence([...sequence, event]); setSavedMessage(false) }}>{event}</button>)}</div>
    <p>Покрыто переходов: {unique.size} из {transitions.length}</p>
    <p>Покрыто переходов во всех сохранённых последовательностях и текущем пути: {cumulative.visited.length} из {transitions.length}</p>
    <p>Осталось в наборе последовательностей: {cumulative.missing.map((edge) => `${edge.from} — ${edge.event} → ${edge.to}`).join('; ') || 'нет'}</p>
    <p>Не пройдены: {result.missing.map((edge) => `${edge.from} — ${edge.event} → ${edge.to}`).join('; ') || 'нет'}</p>
    {result.rejected.length > 0 && <p role="status">Запрещено: {result.rejected.map((entry) => `${entry.event} из состояния ${entry.state}`).join('; ')}</p>}
    <p>Последовательность: {sequence.join(' → ') || 'нет событий'}</p>
    <div className="study-actions"><button className="study-button study-primary" disabled={!sequence.length} onClick={() => { saveTask(storageId, sequence, 'saved'); setSavedMessage(true) }}>Сохранить последовательность</button><button className="study-button" onClick={() => { setSequence([]); setSavedMessage(false) }}>Начать заново</button>{savedMessage && <span role="status">Последовательность сохранена</span>}</div>
    <AttemptHistory id={storageId} />
  </section>
}
