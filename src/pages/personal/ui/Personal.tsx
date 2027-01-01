import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, CalendarClock, FilePenLine, RotateCcw, Star, X } from 'lucide-react'
import { lessons, tasks, questions } from '@/content/catalog-summary'
import { useProgress } from '@/domain'
import { Button, Select, Empty, PageTitle } from '@/shared/ui'
import { dateText, dayKey, weaknesses } from '@/entities/course'
import {TaskReviews} from './TaskReviews'

export function Notes() {
  const data = useProgress((s) => s.data)
  const items = lessons.filter((l) => data.lessons[l.id]?.note.trim())
  return (
    <>
      <PageTitle
        title="Личные конспекты"
        description="Ваши записи из уроков. Откройте конспект, чтобы продолжить редактирование."
      />
      {items.length ? (
        <div className="notes-grid">
          {items.map((l) => (
            <Link key={l.id} className="panel note-card" to={'/lessons/' + l.id + '?tab=notes'}>
              <span className="icon-tile sand">
                <FilePenLine size={20} />
              </span>
              <h2>{l.title}</h2>
              <p>{data.lessons[l.id].note}</p>
              <span className="text-link">
                Открыть конспект
                <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="panel">
          <Empty icon={FilePenLine} title="Первый конспект можно создать в уроке">
            Во вкладке личных заметок запишите пример или вопрос, к которому хотите вернуться.
          </Empty>
          <Link className="empty-link text-link" to="/modules">
            К учебным модулям
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </>
  )
}

export function Favorites() {
  const { data, toggleFavorite } = useProgress()
  const catalog = [
    ...lessons.map((i) => ({ id: i.id, title: i.title, type: 'Урок', to: '/lessons/' + i.id })),
    ...questions.map((i) => ({ id: i.id, title: i.title, type: 'Вопрос', to: '/questions?id=' + i.id })),
    ...tasks.map((i) => ({ id: i.id, title: i.title, type: 'Задание', to: '/practice?id=' + i.id })),
  ]
  const items = catalog.filter((i) => data.favorites.includes(i.id))
  return (
    <>
      <PageTitle title="Избранное" description="Сохранённые материалы для быстрого доступа." />
      <Link className="study-link" to="/knowledge?filter=bookmark">Избранные карточки знаний</Link>
      {items.length ? (
        <section className="panel list-panel">
          {items.map((i) => (
            <div className="saved-row" key={i.id}>
              <Star size={18} />
              <Link to={i.to}>
                <small>{i.type}</small>
                <strong>{i.title}</strong>
              </Link>
              <Button variant="icon"
                aria-label={'Убрать из избранного: ' + i.title}
                onClick={() => toggleFavorite(i.id)}
              >
                <X size={16} />
              </Button>
            </div>
          ))}
        </section>
      ) : (
        <div className="panel">
          <Empty icon={Bookmark} title="Пока нет избранных материалов">
            Добавляйте вопросы из базы в избранное, чтобы повторить их позднее.
          </Empty>
          <Link className="text-link empty-link" to="/questions">
            В банк вопросов
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </>
  )
}

const sections = [
  ['overdue', 'Просроченные'],
  ['today', 'Сегодня'],
  ['weak', 'Слабые темы'],
  ['future', 'Запланированные'],
] as const
export function Reviews() {
  const { data, rateLesson } = useProgress(),
    today = dayKey(new Date()),
    [editing, setEditing] = useState<string | null>(null),
    [score, setScore] = useState(3),
    [message, setMessage] = useState('')
  const repeatQuestions=questions.filter(q=>data.guides?.[q.id]?.review)
  const weak = new Set(weaknesses(data).map((l) => l.id))
  return (
    <>
      <PageTitle
        title="Повторение материала"
        description="Вернитесь к теме и оцените понимание, чтобы назначить следующее повторение."
      />
      <Link className="study-link" to="/knowledge?filter=review">Повторить карточки знаний</Link>
      {repeatQuestions.length>0 && <section className="study-card">
        <h2>Повторить вопросы · Модуль 01</h2>
        {repeatQuestions.map(q=><p key={q.id}><Link className="study-link" to={'/lessons/'+q.lessonId+'?tab=questions&guide='+q.id}>{q.title}</Link></p>)}
      </section>}
      <TaskReviews/>
      <p className="sr-only" role="status">
        {message}
      </p>
      <div className="review-grid">
        {sections.map(([id, title]) => {
          const items = lessons.filter((l) => {
            const due = data.lessons[l.id]?.nextReview,
              k = due ? dayKey(new Date(due)) : ''
            return id === 'weak'
              ? weak.has(l.id)
              : k && (id === 'today' ? k === today : id === 'overdue' ? k < today : k > today)
          })
          return (
            <section className="panel" key={id}>
              <div className="panel-title">
                <h2>{title}</h2>
                <span className="counter">{items.length}</span>
              </div>
              {items.length ? (
                items.map((l) => {
                  const p = data.lessons[l.id],
                    key = id + l.id
                  return (
                    <div className="review-row" key={l.id}>
                      <Link to={'/lessons/' + l.id}>{l.title}</Link>
                      <small>
                        Следующее повторение · {p?.nextReview ? dateText(p.nextReview) : 'не назначено'}
                      </small>
                      <small>
                        Последнее повторение · {p?.lastReview ? dateText(p.lastReview) : 'ещё не было'}
                      </small>
                      {editing === key ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            rateLesson(l.id, score)
                            setEditing(null)
                            setMessage('Оценка сохранена, дата повторения обновлена.')
                          }}
                        >
                          <label>
                            Уровень знаний
                            <Select value={score} onChange={(e) => setScore(Number(e.target.value))}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n}>{n}</option>
                              ))}
                            </Select>
                          </label>
                          <Button variant="primary">Сохранить оценку</Button>
                        </form>
                      ) : (
                        <Button variant="plain"
                          className="text-link"
                          onClick={() => {
                            setScore(p?.rating || 3)
                            setEditing(key)
                          }}
                        >
                          <RotateCcw size={15} />
                          Оценить после повторения
                        </Button>
                      )}
                    </div>
                  )
                })
              ) : (
                <Empty
                  icon={CalendarClock}
                  title={
                    id === 'today'
                      ? 'На сегодня повторений нет'
                      : id === 'weak'
                        ? 'Слабых тем пока нет'
                        : id === 'overdue'
                          ? 'Просроченных повторений нет'
                          : 'Повторения ещё не запланированы'
                  }
                >
                  {id === 'future' ? 'Оцените понимание материала в уроке.' : undefined}
                </Empty>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}
