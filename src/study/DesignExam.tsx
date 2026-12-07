import './study.css'
import { Link, useSearchParams } from 'react-router-dom'
import { useProgress } from '../domain'
import { designCases, designTheoryBank, drawDesignExam } from '../content/test-design/exam'
import { Attempt } from './Exam'

export function DesignExam() {
  const { data, startExam } = useProgress()
  const [params, setParams] = useSearchParams()
  const history = data.exams.filter((entry) => entry.moduleId === 'm02')
  const current = history.find((entry) => entry.id === params.get('attempt'))
  const draft = history.find((entry) => !entry.submitted)
  return <div className="study study-stack"><Link to="/modules/m02" className="study-link">← Техники тест-дизайна</Link>
    <header className="study-page-head"><h1>Итоговый экзамен</h1><p>Проверка теории, применение техник, проектирование и автоматизация.</p></header>
    {current ? <><Attempt key={current.id} exam={current}/><button className="study-button" onClick={() => setParams({})}>К списку попыток</button></> : <>
      <section className="study-card study-section"><h2>Состав экзамена</h2><ol className="study-strip">
        <li>20 вопросов из банка на {designTheoryBank.length}, с охватом всех 15 тем.</li>
        <li>Шесть заданий на применение техник.</li><li>Шесть комплексных ситуаций без подсказки о выборе техники.</li><li>Три задания на Jest, API и Playwright.</li>
      </ol><p className="study-muted">Письменные и кодовые решения оцениваются самостоятельно после завершения. Ответы сохраняются по ходу работы.</p>
        <button className="study-button study-primary" onClick={() => setParams({ attempt: draft?.id ?? startExam('m02', drawDesignExam()) })}>{draft ? 'Продолжить экзамен' : 'Начать новую попытку'}</button>
        <p className="study-small">Практических и открытых заданий: {designCases.length}.</p>
      </section>
      <section className="study-card study-section"><h2>История попыток</h2>{history.length ? history.map((entry) => <button key={entry.id} className="exam-history" onClick={() => setParams({ attempt: entry.id })}>{new Date(entry.at).toLocaleString('ru-RU')}<span>{entry.submitted ? 'Сдан · ' + entry.items.filter((item) => item.correct).length + ' / ' + entry.items.filter((item) => item.part === 'theory').length : 'В процессе'}</span></button>) : <p className="study-muted">Попыток пока нет.</p>}</section>
    </>}
  </div>
}
