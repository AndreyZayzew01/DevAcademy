import './study.css'
import { useSearchParams, Link } from 'react-router-dom'
import { trainers, trainerTasks } from '../content/foundations/trainers'
import handbook from '../content/foundations/reference.md?raw'
import { Markdown } from './Markdown'
import { TaskWork } from './TaskWork'
export function Workshop() {
  const [params, setParams] = useSearchParams()
  const chosen = trainers.find((t) => t.id === params.get('lab'))
  return (
    <div className="study study-stack">
      <Link to="/modules/m01" className="study-link">
        ← Основы тестирования ПО
      </Link>
      <header className="study-page-head">
        <h1>{chosen?.title ?? 'Учебные тренажёры'}</h1>
        <p>
          {chosen?.description ?? 'Шесть практикумов на материалах банка, магазина и трекера задач.'}
        </p>
      </header>
      {chosen ? (
        <>
          <button className="study-button" onClick={() => setParams({})}>
            Все тренажёры
          </button>
          {trainerTasks
            .filter((t) => t.id.startsWith('lab-' + chosen.id + '-'))
            .map((t) => (
              <TaskWork key={t.id} task={t} />
            ))}
        </>
      ) : (
        <div className="review-grid">
          {trainers.map((t) => (
            <article className="study-card study-section" key={t.id}>
              <h2>{t.title}</h2>
              <p>{t.description}</p>
              <button className="study-button study-primary" onClick={() => setParams({ lab: t.id })}>
                Открыть тренажёр
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
export function Reference() {
  return (
    <div className="study study-stack">
      <Link to="/modules/m01" className="study-link">
        ← Основы тестирования ПО
      </Link>
      <header className="study-page-head">
        <h1>Справочник модуля</h1>
        <p>Термины, сравнения и шпаргалки для технического собеседования.</p>
      </header>
      <article className="study-card study-reading">
        <Markdown value={handbook} contents />
      </article>
    </div>
  )
}
