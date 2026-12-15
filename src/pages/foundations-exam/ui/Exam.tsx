import { Button } from '@/shared/ui'
import { Link, useSearchParams } from 'react-router-dom'
import { caseBank, drawExam, theoryBank } from '@/content/foundations/exam'
import { useProgress } from '@/domain'
import { Attempt } from '@/widgets/exam-attempt'

export function ExamPage() {
  const { data, startExam } = useProgress(),
    [params, setParams] = useSearchParams()
  const history = data.exams.filter((e) => e.moduleId === 'm01'),
    current = history.find((e) => e.id === params.get('attempt')),
    draft = history.find((e) => !e.submitted)
  return (
    <div className="study study-stack">
      <Link to="/modules/m01" className="study-link">
        ← Основы тестирования ПО
      </Link>
      <header className="study-page-head">
        <h1>Итоговый экзамен</h1>
        <p>Теория, практические решения и собеседование Middle QA / AQA.</p>
      </header>
      {current ? (
        <>
          <Attempt key={current.id} exam={current} />
          <Button onClick={() => setParams({})}>
            К списку попыток
          </Button>
        </>
      ) : (
        <>
          <section className="study-card study-section">
            <h2>Состав экзамена</h2>
            <ol className="study-strip">
              <li>20 вопросов из банка на {theoryBank.length}. Каждая из 18 тем представлена.</li>
              <li>{caseBank.length} практических кейсов с письменным обоснованием.</li>
              <li>3 вопроса собеседования по разным темам с уточнениями.</li>
            </ol>
            <p className="study-muted">
              Ответы сохраняются по ходу работы. После сдачи откроются объяснения и шкала самооценки от 0
              до 10.
            </p>
            <Button
              variant="primary"
              onClick={() => setParams({ attempt: draft?.id ?? startExam('m01', drawExam()) })}
            >
              {draft ? 'Продолжить экзамен' : 'Начать новую попытку'}
            </Button>
          </section>
          <section className="study-card study-section">
            <h2>История попыток</h2>
            {history.length ? (
              history.map((e) => (
                <Button variant="plain" key={e.id} className="exam-history" onClick={() => setParams({ attempt: e.id })}>
                  {new Date(e.at).toLocaleString('ru-RU')}
                  <span>
                    {e.submitted
                      ? 'Сдан · ' + e.items.filter((i) => i.correct).length + '/20'
                      : 'В процессе'}
                  </span>
                </Button>
              ))
            ) : (
              <p className="study-muted">Попыток пока нет.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
