import { useState } from 'react'
import { BookCheck, CheckCheck, CodeXml, Gauge } from 'lucide-react'
import { Link } from 'react-router-dom'
import { lessons, modules, tasks } from '@/content/catalog-summary'
import { useProgress } from '@/domain'
import { ActivityGrid, ActivityList } from '@/widgets/activity'
import { Button, Bar, Metric, PageTitle, PanelTitle } from '@/shared/ui'
import {
  completedTasks,
  dayKey,
  moduleLessons,
  modulePercent,
  shiftDay,
  strengths,
  weaknesses,
} from '@/entities/course'

export function Statistics() {
  const data = useProgress((s) => s.data),
    [period, setPeriod] = useState(7),
    today = new Date()
  const key = dayKey(shiftDay(today, 1 - period))
  const existing = new Set(lessons.map((l) => l.id)),
    objective = new Set(tasks.filter((t) => t.objective).map((t) => t.id))
  const studied = new Set(
    data.history
      .filter(
        (e) =>
          e.kind === 'flag-theory-on' &&
          existing.has(e.id) &&
          dayKey(new Date(e.at)) >= key &&
          dayKey(new Date(e.at)) <= dayKey(today),
      )
      .map((e) => e.id),
  ).size
  const attempts = data.history.filter(
      (e) => objective.has(e.id) && ['task-correct', 'task-incorrect'].includes(e.kind),
    ),
    correct = attempts.filter((e) => e.kind === 'task-correct').length
  const percent = attempts.length ? Math.round((correct * 100) / attempts.length) : null
  const ratings = [0, 1, 2, 3, 4, 5].map(
    (r) => lessons.filter((l) => (data.lessons[l.id]?.rating ?? 0) === r).length,
  )
  return (
    <>
      <PageTitle
        title="Статистика"
        description="Результаты практики, изученные материалы и ваша оценка знаний."
      />
      <div className="section-line">
        <h2>Результаты обучения</h2>
        <div className="segments">
          {[
            [1, 'День'],
            [7, 'Неделя'],
            [30, 'Месяц'],
          ].map(([n, label]) => (
            <Button variant="plain" key={n} onClick={() => setPeriod(Number(n))} aria-pressed={period === n}>
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div className="metrics">
        <Metric
          label="Изучено уроков"
          icon={BookCheck}
          tone="mint"
          foot={period === 1 ? 'За сегодня' : 'За последние ' + period + ' дней'}
        >
          {studied}
        </Metric>
        <Metric label="Решено задач" icon={CodeXml} tone="sand" foot="За всё время">
          {completedTasks(data)}
        </Metric>
        <Metric
          label="Верные ответы"
          icon={CheckCheck}
          tone="blue"
          foot={attempts.length ? 'По всем автопроверкам' : 'Попыток пока нет'}
        >
          {percent === null ? '—' : percent + '%'}
        </Metric>
        <Metric label="Собеседования" icon={Gauge} tone="lavender" foot="Завершённые тренировки">
          {data.interviews.length}
        </Metric>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <PanelTitle title="Прогресс по модулям" />
          <div className="chart-rows">
            {modules
              .filter((m) => moduleLessons(m.id).length)
              .map((m) => (
                <div key={m.id}>
                  <Link to={'/modules/' + m.id}>{m.title}</Link>
                  <small>{modulePercent(data, m.id)}%</small>
                  <Bar value={modulePercent(data, m.id)} />
                </div>
              ))}
          </div>
        </section>
        <ActivityGrid />
      </div>
      <div className="review-grid">
        <section className="panel">
          <PanelTitle title="Уверенность в знаниях" />
          <p className="panel-sub">Количество уроков по самооценке от 0 до 5</p>
          <div className="confidence">
            {ratings.map((count, i) => (
              <div key={i}>
                <span>{i === 0 ? 'Без оценки' : 'Уровень ' + i}</span>
                <Bar value={(count * 100) / (lessons.length || 1)} />
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <PanelTitle title="Сильные и слабые темы" />
          {[
            { name: 'Требуют внимания', items: weaknesses(data) },
            { name: 'Сильные темы', items: strengths(data) },
          ].map(({ name, items }) => (
            <div className="rank-group" key={name}>
              <h3>{name}</h3>
              {items.length ? (
                items.map((l) => (
                  <Link key={l.id} to={'/lessons/' + l.id}>
                    {l.title}
                  </Link>
                ))
              ) : (
                <small>Пока нет отмеченных тем</small>
              )}
            </div>
          ))}
        </section>
      </div>
      <ActivityList limit={100} />
    </>
  )
}
