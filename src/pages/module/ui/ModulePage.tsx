import { ArrowRight, BookOpen, Check, ChevronRight, Clock3, Flag, Layers3 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { lessons, modules, questions, tasks } from '@/content/catalog-summary'
import { lessonPercent, useProgress } from '@/domain'
import { moduleIcon, moduleTone, noun, modulePercent, dayKey, weaknesses } from '@/entities/course'
import { Crumbs, StudyEmpty as Empty, ProgressBar } from '@/shared/ui'

function ModuleLinks({ ids }: { ids: string[] }) {
  return (
    <ul className="study-module-links">
      {ids.map((id) => {
        const item = modules.find((module) => module.id === id)
        return (
          <li key={id}>
            {item ? (
              <Link to={'/modules/' + id}>
                <span>{String(item.number).padStart(2, '0')}</span>
                {item.title}
                <ChevronRight size={14} />
              </Link>
            ) : (
              id
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function ModulePage() {
  const { id } = useParams()
  const data = useProgress((state) => state.data)
  const module = modules.find((item) => item.id === id)
  if (!module)
    return (
      <div className="study">
        <Empty title="Модуль не найден">
          <Link to="/modules">К учебным разделам</Link>
        </Empty>
      </div>
    )
  const items = lessons.filter((item) => item.moduleId === id)
  const ids = new Set(items.map((item) => item.id))
  const practice = tasks.filter((item) => ids.has(item.lessonId))
  const interview = questions.filter((item) => ids.has(item.lessonId))
  const topics = [...new Map(items.map((lesson) => [lesson.topicId, lesson.topic])).entries()]
  const latest = [...items]
    .filter((item) => data.lessons[item.id]?.openedAt)
    .sort((a, b) => data.lessons[b.id].openedAt.localeCompare(data.lessons[a.id].openedAt))[0]
  const next = latest ?? items[0]
  const lastExam = data.exams.find((e) => e.moduleId === module.id && e.submitted)
  const weak = weaknesses(data),
    today = dayKey(new Date())
  const due = items.filter((l) => {
    const next = data.lessons[l.id]?.nextReview
    return weak.some((w) => w.id === l.id) || (next && dayKey(new Date(next)) <= today)
  })
  const Icon = moduleIcon(module.number)
  return (
    <div className="study">
      <Crumbs
        items={[
          { label: 'Учебные разделы', href: '/modules' },
          { label: 'Модуль ' + String(module.number).padStart(2, '0') },
        ]}
      />
      <header className="study-page-head">
        <div className="study-module-heading">
          <span className={'icon-tile ' + moduleTone(module.number)}>
            <Icon size={24} />
          </span>
          <span className="study-kicker">Модуль {String(module.number).padStart(2, '0')}</span>
        </div>
        <h1>{module.title}</h1>
        <p>{module.description}</p>
        <div className="study-meta">
          <span className="study-tag">{module.level}</span>
          <span>
            <BookOpen size={15} />
            {items.length} {noun(items.length, ['урок', 'урока', 'уроков'])}
          </span>
          <span>
            <Layers3 size={15} />
            {practice.length} {noun(practice.length, ['задание', 'задания', 'заданий'])}
          </span>
        </div>
      </header>
      {module.id === 'm01' && (
        <div className="module-destinations">
          {[
            ['workshop', 'Тренажёры', '6 практикумов'],
            ['reference', 'Справочник', 'Термины и шпаргалки'],
            ['exam', 'Итоговый экзамен', 'Три части'],
          ].map(([path, title, sub]) => (
            <Link to={'/modules/m01/' + path} key={path}>
              <small>{sub}</small>
              <strong>
                {title}
                <ChevronRight size={16} />
              </strong>
            </Link>
          ))}
        </div>
      )}
      {module.id === 'm02' && <div className="module-destinations"><Link to="/modules/m02/workshop"><small>Практические инструменты</small><strong>Тренажёры<ChevronRight size={16} /></strong></Link><Link to="/modules/m02/reference"><small>Термины и выбор техники</small><strong>Справочник<ChevronRight size={16} /></strong></Link><Link to="/modules/m02/exam"><small>Четыре части</small><strong>Итоговый экзамен<ChevronRight size={16} /></strong></Link></div>}
      {module.id === 'm03' && <div className="module-destinations"><Link to="/modules/m03/workspace"><small>Практическая лаборатория</small><strong>Открыть QA Workspace<ChevronRight size={16} /></strong></Link><Link to="/modules/m03/exam"><small>Пять частей</small><strong>Итоговый экзамен<ChevronRight size={16} /></strong></Link></div>}
      {module.id === 'm04' && <div className="module-destinations"><Link to="/modules/m04/lab"><small>Пошаговая учебная модель</small><strong>Путь HTTP-запроса<ChevronRight size={16} /></strong></Link><Link to="/modules/m04/architecture"><small>Architecture Lab · этап E</small><strong>Конструктор архитектуры<ChevronRight size={16} /></strong></Link><Link to="/modules/m04/simulators"><small>Учебные модели распределённых систем</small><strong>Тренажёры инфраструктуры<ChevronRight size={16} /></strong></Link><Link to="/modules/m04/interview"><small>Вопросы по 24 темам</small><strong>Пробное собеседование<ChevronRight size={16} /></strong></Link><Link to="/modules/m04/exam"><small>12 заданий · теория и кейсы</small><strong>Итоговый экзамен<ChevronRight size={16} /></strong></Link></div>}
      {module.id === 'm05' && <div className="module-destinations"><Link to="/modules/m05/network-lab"><small>25 локальных симуляторов и диагностических инструментов</small><strong>Открыть Network Lab<ChevronRight size={16} /></strong></Link><Link to="/modules/m05/tools"><small>HTTP, статусы, заголовки, DevTools и Playwright</small><strong>Открыть сетевой справочник<ChevronRight size={16} /></strong></Link><Link to="/modules/m05/exam"><small>Сценарная проверка сетевых знаний</small><strong>Итоговый экзамен<ChevronRight size={16} /></strong></Link><Link to="/modules/m05/interview"><small>Сценарные вопросы по всему модулю</small><strong>Подготовка к собеседованию<ChevronRight size={16} /></strong></Link></div>}
      {module.id==='m06'&&<div className="module-destinations"><Link to="/modules/m06/api-lab"><small>Реальный локальный HTTP API · первый сценарий</small><strong>Testing Bank API Lab<ChevronRight size={16}/></strong></Link><Link to="/modules/m06/project"><small>Задание, навыки и эталонные автотесты</small><strong>Банковский проект</strong></Link><Link to="/modules/m06/exam"><small>30 вопросов и 8 кейсов</small><strong>Итоговый экзамен</strong></Link><Link to="/modules/m06/interview"><small>180 вопросов модуля</small><strong>Собеседование</strong></Link></div>}
      {module.id==='m07'&&<div className="module-destinations"><Link to="/modules/m07/openapi-lab"><small>Editor, Explorer, runtime contracts и типы</small><strong>OpenAPI Lab</strong></Link><Link to="/modules/m07/exam"><small>Теория и шесть частей практики</small><strong>Итоговый экзамен</strong></Link><Link to="/modules/m07/interview"><small>Вопросы текущего курса</small><strong>Собеседование</strong></Link></div>}
      {module.id==='m08'&&<div className="module-destinations"><Link to="/modules/m08/postman-lab"><small>Коллекции, Runner, scripts и отчёты</small><strong>Postman Lab</strong></Link><Link to="/modules/m08/project"><small>Банковский сценарий и доказательства</small><strong>Проект и навыки</strong></Link><Link to="/modules/m08/reference"><small>API и snippets</small><strong>Справочник</strong></Link><Link to="/modules/m08/exam"><small>Теория и практические кейсы</small><strong>Итоговый экзамен</strong></Link><Link to="/modules/m08/interview"><small>Вопросы текущего курса</small><strong>Собеседование</strong></Link></div>}
      <div className="study-columns">
        <div className="study-stack">
          <section className="study-goal">
            <Flag size={19} />
            <div>
              <h2>Цель модуля</h2>
              <p>{module.goal}</p>
            </div>
          </section>
          <section className="study-card study-section">
            <h2>Темы и уроки</h2>
            {topics.length ? (
              topics.map(([topicId, title], order) => (
                <section key={topicId} className="study-topic">
                  <h3>
                    Тема {String(order + 1).padStart(2, '0')}
                    {items.some((l) => l.topicId === topicId && l.title !== title) ? ' · ' + title : ''}
                  </h3>
                  {items
                    .filter((item) => item.topicId === topicId)
                    .map((lesson) => {
                      const percent = lessonPercent(data, lesson.id)
                      const started = Boolean(data.lessons[lesson.id])
                      return (
                        <Link className="study-lesson-row" to={'/lessons/' + lesson.id} key={lesson.id}>
                          <span className="study-lesson-icon">
                            {percent === 100 ? <Check size={17} /> : <BookOpen size={17} />}
                          </span>
                          <div>
                            <strong>{lesson.title}</strong>
                            <small>
                              <Clock3 size={13} />
                              {lesson.minutes} мин ·{' '}
                              {percent === 100 ? 'Пройден' : started ? 'В процессе' : 'Не начат'}
                            </small>
                          </div>
                          <ChevronRight size={17} />
                        </Link>
                      )
                    })}
                </section>
              ))
            ) : (
              <div className="study-unpublished">
                <BookOpen size={24} />
                <p>Уроки этого модуля готовятся к публикации.</p>
              </div>
            )}
          </section>
          {module.related.length > 0 && (
            <section className="study-card study-section">
              <h2>Связанные модули</h2>
              <ModuleLinks ids={module.related} />
            </section>
          )}
        </div>
        <aside className="study-stack">
          {next && (
            <section className="study-card study-section">
              <h2>Ваш прогресс</h2>
              <ProgressBar
                percentage
                label="Общий прогресс"
                done={modulePercent(data, module.id)}
                total={100}
              />
              <ProgressBar
                label="Теория изучена"
                done={items.filter((item) => data.lessons[item.id]?.flags.theory).length}
                total={items.length}
              />
              <ProgressBar
                label="Задачи решены"
                done={
                  practice.filter((item) =>
                    ['correct', 'self-checked'].includes(data.tasks[item.id]?.result),
                  ).length
                }
                total={practice.length}
              />
              <ProgressBar
                label="Ответы на вопросы"
                done={interview.filter((item) => data.questions[item.id]?.answer.trim()).length}
                total={interview.length}
              />
              <ProgressBar
                label="Вопросы изучены"
                done={interview.filter((item) => data.questions[item.id]?.studied).length}
                total={interview.length}
              />
              <Link className="study-button study-primary" to={'/lessons/' + next.id}>
                {latest ? 'Продолжить обучение' : 'Начать обучение'}
                <ArrowRight size={16} />
              </Link>
            </section>
          )}
          {(module.id === 'm01' || module.id === 'm02') && (
            <section className="study-card study-section">
              <h2>Результат экзамена</h2>
              {lastExam ? (
                <Link className="study-link" to={'/modules/' + module.id + '/exam?attempt=' + lastExam.id}>
                  Последняя попытка · {lastExam.items.filter((i) => i.correct).length} / {lastExam.items.filter((i) => i.part === 'theory').length}
                </Link>
              ) : (
                <p className="study-muted">Экзамен ещё не сдан.</p>
              )}
            </section>
          )}
          {items.length > 0 && (
            <section className="study-card study-section">
              <h2>Темы к повторению</h2>
              {due.length ? (
                due.map((l) => (
                  <Link className="study-link" key={l.id} to={'/lessons/' + l.id}>
                    {l.title}
                  </Link>
                ))
              ) : (
                <p className="study-muted">Пока нет тем к повторению.</p>
              )}
            </section>
          )}
          <section className="study-card study-section">
            <h2>Предварительные знания</h2>
            {module.prerequisites.length ? (
              <>
                <p className="study-muted">Рекомендуется познакомиться с модулями</p>
                <ModuleLinks ids={module.prerequisites} />
              </>
            ) : (
              <p className="study-muted">Можно начинать без предварительной подготовки.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
