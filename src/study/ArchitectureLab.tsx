import { useState } from 'react'
import { ArrowRight, RotateCcw, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { advanceRequest, createRequestSimulation, diagnoseRequestFailure, requestComponents, requestSteps, type RequestComponent } from '../domain/architecture'

export function ArchitectureLab() {
  const [failureAt, setFailureAt] = useState<RequestComponent | null>(null)
  const [simulation, setSimulation] = useState(() => createRequestSimulation())
  const reset = (component: RequestComponent | null = failureAt) => {
    setFailureAt(component)
    setSimulation(createRequestSimulation(component))
  }
  const currentStep = requestSteps[simulation.step]
  const faultInjected = simulation.outcome === 'failed'
  return (
    <div className="study study-stack">
      <Link to="/modules/m04" className="study-link">← Архитектура программных систем</Link>
      <header className="study-page-head">
        <span className="study-kicker">Architecture Lab · учебная симуляция</span>
        <h1>Путь HTTP-запроса</h1>
        <p>Проследите запрос авторизации от браузера до учебного хранилища и обратно. Все переходы выполняются локально; реальные учётные записи, сеть и база данных не используются.</p>
      </header>
      <section className="study-card study-section">
        <h2>Где произойдёт сбой?</h2>
        <p>Укажите одну границу до запуска. Модель остановит процесс, когда запрос дойдёт до выбранного компонента.</p>
        <div className="arch-fault-options">
          <label><input type="radio" name="request-fault" checked={failureAt === null} onChange={() => reset(null)} /> Без сбоя</label>
          {requestComponents.map((component) => (
            <label key={component}>
              <input type="radio" name="request-fault" checked={failureAt === component} onChange={() => reset(component)} />
              {component}
            </label>
          ))}
        </div>
      </section>
      <section className="study-card study-section" aria-label="Схема движения запроса">
        <h2>Компоненты пути</h2>
        <div className="arch-flow" aria-live="polite">
          {requestComponents.map((component, index) => {
            const reached = simulation.events.some((event) => event.includes(component))
            const failed = faultInjected && failureAt === component
            return <div className={`arch-flow-node${reached ? ' reached' : ''}${failed ? ' failed' : ''}`} key={component}>
              <strong>{component}</strong>
              <small>{failed ? 'Сбой' : reached ? 'Пройдено' : 'Ожидание'}</small>
              {index < requestComponents.length - 1 && <ArrowRight size={17} aria-hidden="true" />}
            </div>
          })}
        </div>
        <div className="arch-lab-controls">
          <p role="status">{simulation.outcome === 'ready' ? 'Готово к запуску.' : simulation.outcome === 'completed' ? 'Учебный путь завершён: интерфейс получил результат.' : simulation.outcome === 'failed' ? `Симуляция остановлена в компоненте «${failureAt}».` : `Обработано шагов: ${simulation.events.length}.`}</p>
          <div>
            <button className="study-button study-primary" disabled={!currentStep || faultInjected} onClick={() => setSimulation((state) => advanceRequest(state))}>
              {simulation.step === 0 ? 'Начать / следующий шаг' : 'Следующий шаг'} <ArrowRight size={15} />
            </button>
            <button className="study-button" onClick={() => reset()}><RotateCcw size={15} /> Сбросить</button>
          </div>
        </div>
      </section>
      {currentStep && !faultInjected && <section className="study-card study-section"><h2>Следующее действие</h2><p><strong>{currentStep.component}:</strong> {currentStep.label}</p></section>}
      {faultInjected && failureAt && <section className="study-card study-section arch-diagnosis" role="alert">
        <h2><TriangleAlert size={19} /> Диагностика учебного сбоя</h2>
        <p><strong>Граница:</strong> {failureAt}. <strong>Подсказка:</strong> {diagnoseRequestFailure(failureAt)}</p>
        <p>Это место инъекции в модели, а не доказательство первопричины реальной ошибки. Подтвердите её свидетельствами соответствующего компонента.</p>
      </section>}
      <section className="study-card study-section">
        <h2>История событий</h2>
        {simulation.events.length ? <ol className="arch-event-list">{simulation.events.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol> : <p className="study-muted">Шаги появятся здесь после запуска.</p>}
      </section>
      <p className="study-small">Модель упрощает реальную авторизацию: конкретные компоненты и порядок вызовов зависят от реализации продукта.</p>
    </div>
  )
}
