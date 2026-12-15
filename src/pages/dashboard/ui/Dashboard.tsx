import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  CodeXml,
  GraduationCap,
  Layers3,
  MessagesSquare,
  Route,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { lessons, modules, questions, tasks } from '@/content/catalog-summary'
import { totalPercent, useProgress } from '@/domain'
import { ActivityGrid, ActivityList } from '@/widgets/activity'
import { ModuleRow } from '@/entities/course'
import { Bar, Empty, Metric, PageTitle, PanelTitle, Blueprint } from '@/shared/ui'
import {
  answered,
  completedModules,
  completedTasks,
  dateText,
  moduleLessons,
  readLessons,
  dayKey,
  weaknesses,
  strengths,
} from '@/entities/course'

export function Dashboard() {
  const data = useProgress((s) => s.data)
  const next = lessons.find((l) => l.id === data.lastLesson) ?? lessons[0]
  const pct = totalPercent(
    data,
    lessons.map((l) => l.id),
  )
  const ready = modules.filter((m) => moduleLessons(m.id).length)
  const due = lessons.filter((l) => {
    const when = data.lessons[l.id]?.nextReview
    return when && dayKey(new Date(when)) <= dayKey(new Date())
  })
  return (
    <>
      <PageTitle
        title="Обзор обучения"
        description="Ваш прогресс и учебные материалы в одном месте."
        aside={
          <span className="today">
            <CalendarDays size={16} />
            {dateText(new Date(), { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')}
          </span>
        }
      />
      <section className="track-hero">
        <div className="hero-copy">
          <span className="track-caption">
            <i />
            Текущее направление
          </span>
          <h2>QA / AQA Engineer</h2>
          <p>
            От основ тестирования до автоматизации
            <br className="desktop-break" /> на JavaScript и TypeScript.
          </p>
          <div className="hero-actions">
            {next && (
              <Link className="hero-cta" to={'/lessons/' + next.id}>
                {data.lastLesson ? 'Продолжить обучение' : 'Начать обучение'}
                <ArrowRight size={17} />
              </Link>
            )}
            <Link className="hero-map" to="/roadmap">
              <Route size={16} />
              Карта обучения
            </Link>
          </div>
        </div>
        <Blueprint />
      </section>
      <div className="section-line">
        <h2>Мой прогресс</h2>
        <Link className="text-link" to="/statistics">
          Статистика
          <ArrowRight size={15} />
        </Link>
      </div>
      <div className="metrics">
        <Metric label="Общий прогресс" icon={ChartNoAxesCombined} tone="mint" foot={<Bar value={pct} />}>
          {pct}
          <span className="unit">%</span>
        </Metric>
        <Metric label="Изучено уроков" icon={BookOpen} tone="blue" foot="Теория изучена">
          {readLessons(data)}
          <small> / {lessons.length}</small>
        </Metric>
        <Metric label="Решено задач" icon={CodeXml} tone="sand" foot="Практические задания">
          {completedTasks(data)}
          <small> / {tasks.length}</small>
        </Metric>
        <Metric
          label="Дано ответов"
          icon={MessagesSquare}
          tone="lavender"
          foot="Вопросы с собеседований"
        >
          {answered(data)}
          <small> / {questions.length}</small>
        </Metric>
      </div>
      <div className="dashboard-grid">
        <section className="panel module-panel">
          <PanelTitle title="Учебные модули" link="Все модули" to="/modules" />
          <p className="panel-sub">Доступны для изучения</p>
          <div className="module-rows">
            {ready.map((m) => (
              <ModuleRow key={m.id} module={m} />
            ))}
          </div>
        </section>
        <ActivityGrid />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <PanelTitle title="План обучения" link="К повторению" to="/review" />
          <div className="summary-items">
            <span>
              <Layers3 size={18} />
              Завершено модулей
              <strong>
                {completedModules(data)} / {ready.length}
              </strong>
            </span>
            <span>
              <CalendarDays size={18} />
              Тем к повторению<strong>{due.length}</strong>
            </span>
            {data.lastLesson && next && (
              <span>
                <BookOpen size={18} />
                Последний урок<Link to={'/lessons/' + next.id}>{next.title}</Link>
              </span>
            )}
          </div>
        </section>
        <section className="panel">
          <PanelTitle title="Владение темами" />
          {strengths(data).length + weaknesses(data).length === 0 ? (
            <Empty icon={GraduationCap} title="Пока недостаточно данных">
              Оцените знания в уроке или пройдите проверочное задание.
            </Empty>
          ) : (
            <div className="summary-items">
              <span>
                <TrendingUp size={18} />
                Сильные темы<strong>{strengths(data).length}</strong>
              </span>
              <span>
                <BookOpen size={18} />
                Слабые темы<strong>{weaknesses(data).length}</strong>
              </span>
              <Link className="text-link" to="/statistics">
                Посмотреть темы
                <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
      </div>
      <ActivityList limit={5} />
    </>
  )
}
