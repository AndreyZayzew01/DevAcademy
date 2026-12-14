import { ArrowLeft, ChevronRight, CodeXml, MessageSquareText, Mic, Search, Shuffle } from 'lucide-react'
import {lazy,Suspense} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { lessons, modules, questions, tasks } from '@/content/catalog-summary'
import type {Task} from '@/content/types'
import { useProgress } from '@/domain'
import {LibraryWork} from './LibraryWork'
import { LoadingSkeleton, StudyEmpty as Empty } from '@/shared/ui'
import { Favorite } from '@/features/favorites'
import { resultNames, taskLabel } from '@/entities/task'
import {practiceSelections,queryPractice,weakPracticeExplanation} from '@/domain/practice-query'
import {PracticeFilters} from './PracticeFilters'
import {MistakesJournal} from './MistakesJournal'

type Mode = 'practice' | 'questions'
type LibraryItem=(typeof tasks)[number]|(typeof questions)[number]
const Interview=lazy(()=>import('@/widgets/interview').then(module=>({default:module.Interview})))
const questionStatus: Record<string, string> = {
  new: 'Не начат',
  studied: 'Изучен',
  reviewed: 'Требует практики',
  mastered: 'Освоен',
}
const taskStatus: Record<string, string> = { new: 'Не начато', ...resultNames }
const lessonModules=new Map(lessons.map(lesson=>[lesson.id,lesson.moduleId]))

function Library({ mode }: { mode: Mode }) {
  const [params, setParams] = useSearchParams()
  const data = useProgress((state) => state.data)
  const practice = mode === 'practice'
  const items: LibraryItem[] = practice ? tasks : questions
  const statusNames = practice ? taskStatus : questionStatus
  const id = params.get('id')
  const interview = practice ? params.get('session') === 'interview' : params.get('view') === 'interview'
  const search = params.get('search') ?? ''
  const level = params.get('level') ?? ''
  const status = params.get('status') ?? ''
  const moduleId = params.get('module') ?? ''
  const selected = items.find((item) => item.id === id)
  const moduleFor = (item: Pick<Task,'lessonId'>) => lessonModules.get(item.lessonId)
  const availableModules = new Set(items.map(moduleFor))

  function statusFor(itemId: string) {
    if (practice) return data.tasks[itemId]?.result ?? 'new'
    const entry = data.questions[itemId]
    if (entry?.studied) return 'studied'
    return !entry?.answer.trim() ? 'new' : entry.level >= 4 ? 'mastered' : 'reviewed'
  }
  function urlWith(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    return next
  }
  function changeFilter(key: string, value: string) {
    const next=urlWith(key,value);next.delete('visible');if(key==='session'){next.delete('id');next.delete('view')}setParams(next, { replace: true })
  }
  function hrefFor(itemId: string) {
    const next = urlWith('id', itemId)
    return { pathname: '/' + mode, search: next.toString() }
  }
  const filtered = (practice?queryPractice(tasks,data,params):items).filter(
    (item) =>
      item.title.toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru').trim()) &&
      (!level || item.level === level) &&
      (!moduleId || moduleFor(item) === moduleId) &&
      (!status || statusFor(item.id) === status),
  )
  const selectedIndex=filtered.findIndex(item=>item.id===id)
  const previousTask=selectedIndex>0?filtered[selectedIndex-1]:undefined
  const nextTask=selectedIndex>=0?filtered[selectedIndex+1]:filtered[0]
  function random() {
    const pool = filtered.length > 1 && id ? filtered.filter((item) => item.id !== id) : filtered
    if (pool.length) setParams(urlWith('id', pool[Math.floor(Math.random() * pool.length)].id))
  }
  const title = practice ? 'Практические задачи' : 'База вопросов'
  const visible=Math.max(50,Math.min(items.length,Number(params.get('visible'))||50))
  const Icon = practice ? CodeXml : MessageSquareText
  const selectedLesson = selected ? lessons.find((item) => item.id === selected.lessonId) : null
  return (
    <div className="study">
      <header className="study-page-head">
        <h1>{title}</h1>
        <p>
          {practice
            ? 'Решайте задачи по учебным модулям, проверяйте ответы и разбирайте решения.'
            : 'Готовьте ответы на технические вопросы и тренируйтесь в формате собеседования.'}
        </p>
      </header>
      {!practice && (
        <nav className="study-tabs" aria-label="Режим подготовки">
          <button
            type="button"
            aria-current={!interview ? 'page' : undefined}
            onClick={() => setParams(urlWith('view', ''))}
          >
            <MessageSquareText size={16} />
            Банк вопросов
          </button>
          <button
            type="button"
            aria-current={interview ? 'page' : undefined}
            onClick={() => {
              const next = urlWith('view', 'interview')
              next.delete('id')
              setParams(next)
            }}
          >
            <Mic size={16} />
            Собеседование
          </button>
        </nav>
      )}
      {practice&&<nav className="study-tabs" aria-label="Центр практики"><Link className="study-link" to="/practice">Задачи и фильтры</Link><Link className="study-link" to="/practice?view=mistakes">Журнал ошибок</Link><Link className="study-link" to="/review">Повторение</Link></nav>}
      {practice&&<section className="study-card study-section">
        <label className="study-field">Подборка практики<select aria-label="Подборка практики" value={params.get('session')??''} onChange={event=>changeFilter('session',event.target.value)}><option value="">Все задачи</option>{Object.entries(practiceSelections).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        {params.get('session')==='weak'&&<p className="study-muted">{weakPracticeExplanation}</p>}
        {params.get('session')==='errors'&&<p className="study-muted">Все задачи с ошибкой в истории или записью в журнале, включая уже исправленные.</p>}
        {params.get('session')==='assisted'&&<p className="study-muted">Задачи с зарегистрированной помощью или просмотром эталона. Старым ответам происхождение не назначается.</p>}
        {params.get('session')==='random'&&<><p className="study-muted">Порядок сохраняется в ссылке и не меняется при открытии задачи или возвращении к списку. Остальные фильтры продолжают действовать.</p><button type="button" className="study-button" onClick={()=>changeFilter('seed',crypto.randomUUID())}><Shuffle size={15}/>Обновить случайный порядок</button></>}
        {params.get('session')==='live'&&<p className="study-muted">Live Coding: задачи написания кода из каталога. Код сохраняется как ответ; выполнение зависит от доступного предметного тренажёра. Режим без подсказок включается в задаче.</p>}
        {interview&&<p className="study-muted">Вопросы общего каталога. Темы, сложность и размер интервью выбираются ниже; фильтры списка задач к интервью не применяются.</p>}
      </section>}
      {practice&&params.get('view')==='mistakes'?<MistakesJournal/>:interview ? (
        <Suspense fallback={<LoadingSkeleton section/>}><Interview moduleId={moduleId||undefined}/></Suspense>
      ) : id ? (
        <div className="study-stack">
          <div className="study-toolbar">
            <Link to={hrefFor('')} className="study-link">
              <ArrowLeft size={15} />
              {practice ? 'К списку задач' : 'К списку вопросов'}
            </Link>
            {!practice && filtered.length > 1 && (
              <button type="button" className="study-button" onClick={random}>
                <Shuffle size={15} />
                Случайный вопрос
              </button>
            )}
          </div>
          {selected ? (
            <>
              {practice&&<section aria-label="Навигация по подборке задач">
                <nav className="study-toolbar" aria-label="Переход между задачами">
                  {previousTask&&<Link className="study-link" to={hrefFor(previousTask.id)}><ArrowLeft size={15}/>Предыдущая задача</Link>}
                  {nextTask&&<Link className="study-link" to={hrefFor(nextTask.id)}>Следующая задача<ChevronRight size={15}/></Link>}
                </nav>
                <div className="study-muted" role="status">
                  {selectedIndex<0&&<p>Эта задача не входит в текущую подборку.{nextTask?' Следующая ссылка откроет первую оставшуюся задачу.':''}</p>}
                  {!filtered.length?<p>В текущей подборке нет задач.</p>:selectedIndex>=0&&!nextTask?<p>Последняя задача текущей подборки.</p>:null}
                </div>
              </section>}
              <LibraryWork key={mode+':'+selected.id} id={selected.id} lessonId={selected.lessonId} mode={mode}/>
              {selectedLesson && (
                <Link className="study-link" to={'/lessons/' + selectedLesson.id}>
                  {'Урок «' + selectedLesson.title + '»'}
                  <ChevronRight size={14} />
                </Link>
              )}
            </>
          ) : (
            <Empty title={practice ? 'Задача не найдена' : 'Вопрос не найден'} />
          )}
        </div>
      ) : (
        <section className="study-card study-library">
          <div className="study-filters">
            {practice&&<PracticeFilters params={params} change={changeFilter}/>}
            <div className="study-toolbar">
              <label className="study-search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label={practice ? 'Поиск задач' : 'Поиск вопросов'}
                  placeholder={practice ? 'Найти задачу…' : 'Найти вопрос…'}
                  value={search}
                  onChange={(event) => changeFilter('search', event.target.value)}
                />
              </label>
              {!practice && (
                <button
                  type="button"
                  className="study-button"
                  disabled={!filtered.length}
                  onClick={random}
                >
                  <Shuffle size={15} />
                  Случайный вопрос
                </button>
              )}
            </div>
            <div className="study-filter-grid">
              <label className="study-field">
                Модуль
                <select
                  value={moduleId}
                  onChange={(event) => changeFilter('module', event.target.value)}
                >
                  <option value="">Все модули</option>
                  {modules
                    .filter((item) => availableModules.has(item.id))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </select>
              </label>
              <label className="study-field">
                Сложность
                <select value={level} onChange={(event) => changeFilter('level', event.target.value)}>
                  <option value="">Все уровни</option>
                  {[...new Set(items.map((item) => item.level))].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="study-field">
                Статус
                <select value={status} onChange={(event) => changeFilter('status', event.target.value)}>
                  <option value="">Любой статус</option>
                  {Object.entries(statusNames).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="study-result-count">
            <span aria-live="polite">
              Найдено {practice ? 'задач' : 'вопросов'} — {filtered.length}
            </span>
            {Boolean(params.size) && (
              <button type="button" onClick={() => setParams({}, { replace: true })}>
                Сбросить фильтры
              </button>
            )}
          </div>
          {filtered.length ? (
            <ul className="study-library-list">
              {filtered.slice(0,visible).map((item) => {
                const itemStatus = statusFor(item.id)
                const module = modules.find((entry) => entry.id === moduleFor(item))
                return (
                  <li key={item.id}>
                    <Link className="study-library-row" to={hrefFor(item.id)}>
                      <span className="study-bank-icon">
                        <Icon size={19} aria-hidden="true" />
                      </span>
                      <div className="study-row-text">
                        <strong>{item.title}</strong>
                        <small>
                          {module && 'Модуль ' + String(module.number).padStart(2, '0') + ' · '}
                          {'kind' in item ? taskLabel(item.kind) + ' · ' : ''}
                          {item.level}
                        </small>
                      </div>
                      <span className={'study-status s-' + itemStatus}>{statusNames[itemStatus]}</span>
                      <ChevronRight className="study-row-arrow" size={16} />
                    </Link>
                    <Favorite id={item.id} name={item.title} />
                  </li>
                )
              })}
            </ul>
          ) : (
            <Empty title="Совпадений нет">
              <p>Попробуйте изменить запрос или фильтры.</p>
            </Empty>
          )}
          {filtered.length>visible&&<button className="study-button" onClick={()=>setParams(urlWith('visible',String(visible+50)),{replace:true})}>Показать ещё 50 ({visible} из {filtered.length})</button>}
        </section>
      )}
    </div>
  )
}

export function PracticePage() {
  return <Library mode="practice" />
}
export function QuestionsPage() {
  return <Library mode="questions" />
}
