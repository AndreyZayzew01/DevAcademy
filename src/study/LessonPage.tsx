import { useEffect, useState } from 'react'
import {
  BookmarkCheck,
  ChevronDown,
  BookOpen,
  Check,
  Clock3,
  FilePenLine,
  ListChecks,
  MessagesSquare,
} from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {lessons,modules} from '../content/catalog-summary'
import {loadLessonBundle,type LessonBundle} from '../content/lesson-bundles'
import {LoadingSkeleton} from '../ui/LoadingSkeleton'
import { lessonPercent, useProgress, type Flag } from '../domain'
import { Markdown } from './Markdown'
import { BoundaryTrainer } from './BoundaryTrainer'
import { StateTrainer } from './StateTrainer'
import { DecisionTrainer } from './DecisionTrainer'
import { PairwiseTrainer } from './PairwiseTrainer'
import { CoverageTrainer } from './CoverageTrainer'
import { PartitionTrainer } from './PartitionTrainer'
import { QuestionWork } from './QuestionWork'
import { TaskWork } from './TaskWork'
import {ReadingPosition} from './ReadingPosition'
import {LearningSection} from './LearningSection'
import {TopicCheckpoint} from './TopicCheckpoint'
import { Crumbs, Empty, Favorite, RatingSelect } from './shared'

const flags: [Flag, string][] = [
  ['theory', 'Теория изучена'],
  ['examples', 'Примеры разобраны'],
  ['quiz', 'Проверочные вопросы пройдены'],
  ['practice', 'Практические задания выполнены'],
  ['explain', 'Могу объяснить материал'],
]
const tabs = [
  { id: 'theory', label: 'Теория', icon: BookOpen },
  { id: 'practice', label: 'Практика', icon: ListChecks },
  { id: 'questions', label: 'Вопросы', icon: MessagesSquare },
  { id: 'notes', label: 'Личные заметки', icon: FilePenLine },
]

function LessonProgressPanel({ id }: { id: string }) {
  const [expanded, setExpanded] = useState(false)
  const { data, rateLesson, setFlag, scheduleReview } = useProgress()
  const entry = data.lessons[id]
  const percent = lessonPercent(data, id)
  return (
    <aside className="study-card study-section study-lesson-progress">
      <h2>
        <BookmarkCheck size={18} />
        Мой прогресс
      </h2>
      <button
        type="button"
        className="lesson-progress-toggle"
        aria-expanded={expanded}
        aria-controls="lesson-progress-content"
        onClick={() => setExpanded(!expanded)}
      >
        <BookmarkCheck size={18} aria-hidden="true" />
        Мой прогресс
        <strong>{percent}%</strong>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id="lesson-progress-content">
        <div className="study-progress">
          <div>
            <span>Пройдено этапов</span>
            <strong>{percent}%</strong>
          </div>
          <progress aria-label="Завершение урока" max={100} value={percent} />
        </div>
        <fieldset className="study-checks">
          <legend className="study-sr">Отметки урока</legend>
          {flags.map(([key, text]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={entry?.flags[key] ?? false}
                onChange={(event) => setFlag(id, key, event.target.checked)}
              />
              {text}
            </label>
          ))}
        </fieldset>
        <RatingSelect
          label="Самооценка знаний"
          value={entry?.rating ?? 0}
          onChange={(score) => rateLesson(id, score)}
        />
        <button className="study-button" onClick={() => scheduleReview(id)}>
          Отметить для повторения
        </button>
        {entry?.nextReview && (
          <p className="study-small">
            Следующее повторение —{' '}
            {new Date(entry.nextReview).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            .
          </p>
        )}
      </div>
    </aside>
  )
}

function LessonNotes({ id }: { id: string }) {
  const note = useProgress((state) => state.data.lessons[id]?.note ?? '')
  const save = useProgress((state) => state.saveNote)
  const [draft, setDraft] = useState(note)
  const [saved, setSaved] = useState(false)
  return (
    <section className="study-card study-section">
      <h2>Личные заметки</h2>
      <label className="study-field">
        Ваш конспект
        <textarea
          rows={10}
          value={draft}
          placeholder="Запишите выводы, примеры или вопросы по уроку…"
          onChange={(event) => {
            setDraft(event.target.value)
            setSaved(false)
          }}
        />
      </label>
      <div className="study-actions">
        <button
          type="button"
          className="study-button study-primary"
          disabled={draft === note}
          onClick={() => {
            save(id, draft)
            setSaved(true)
          }}
        >
          Сохранить заметку
        </button>
        {saved && (
          <span className="study-result" role="status">
            <Check size={15} />
            Заметка сохранена
          </span>
        )}
      </div>
    </section>
  )
}

function LessonContent({ lesson,tasks,questions }: LessonBundle) {
  const [params, setParams] = useSearchParams()
  const sectionTabs=[
    tabs[0],
    ...(lesson.learning?.sectionFiles.advanced?[{id:'advanced',label:'Углублённая теория',icon:BookOpen}]:[]),
    ...(lesson.learning?.sectionFiles.examples?[{id:'examples',label:'Разобранные примеры',icon:BookOpen}]:[]),
    ...tabs.slice(1),
    ...(tasks.some(task=>task.lessonId===lesson.id&&task.learning?.mode==='advanced')?[{id:'advanced-practice',label:'Продвинутая практика',icon:ListChecks}]:[]),
    ...(tasks.some(task=>task.lessonId===lesson.id&&task.learning?.mode==='live-coding')?[{id:'live',label:'Live Coding',icon:FilePenLine}]:[]),
    ...(lesson.learning?.checkpointTaskIds.length?[{id:'checkpoint',label:'Контрольная работа',icon:Check}]:[]),
    ...(lesson.learning?.sectionFiles.summary?[{id:'summary',label:'Конспект',icon:BookOpen}]:[]),
  ]
  const tab = sectionTabs.find((item) => item.id === params.get('tab'))?.id ?? 'theory'
  const openLesson = useProgress((state) => state.openLesson)
  useEffect(() => {
    openLesson(lesson.id)
  }, [lesson.id, openLesson])
  const siblings = lessons.filter((l) => l.moduleId === lesson.moduleId)
  const index = siblings.findIndex((l) => l.id === lesson.id)
  const module = modules.find((item) => item.id === lesson.moduleId)
  const practice = tasks.filter((item) => item.lessonId === lesson.id)
  const interview = questions.filter((item) => item.lessonId === lesson.id)
  const counts: Record<string, number> = { practice: practice.length, questions: interview.length }
  return (
    <div className="study">
      <Crumbs
        items={[
          { label: 'Учебные разделы', href: '/modules' },
          ...(module
            ? [
                {
                  label: 'Модуль ' + String(module.number).padStart(2, '0'),
                  href: '/modules/' + module.id,
                },
              ]
            : []),
          { label: 'Урок' },
        ]}
      />
      <header className="study-page-head">
        <div className="study-work-head">
          <div>
            <div className="study-meta">
              <span className="study-kicker">{lesson.topic}</span>
              <span>
                <Clock3 size={14} />
                {lesson.minutes} мин
              </span>
            </div>
            <h1>{lesson.title}</h1>
            <p>{lesson.description}</p>
          </div>
          <Favorite name={lesson.title} id={lesson.id} />
        </div>
      </header>
      <nav className="study-tabs" aria-label="Разделы урока">
        {sectionTabs.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            aria-current={id === tab ? 'page' : undefined}
            onClick={() => setParams(id === 'theory' ? {} : { tab: id })}
          >
            <Icon size={16} />
            {label}
            {counts[id] !== undefined && <small>{counts[id]}</small>}
          </button>
        ))}
      </nav>
      <div className="study-columns study-lesson-columns">
        <div className="study-stack">
          {tab==='theory'&&lesson.learning?.sectionFiles.lecture&&<LearningSection key={lesson.learning.sectionFiles.lecture} file={lesson.learning.sectionFiles.lecture} lessonId={lesson.id} section="theory"/>}
          {tab==='theory'&&!lesson.learning?.sectionFiles.lecture&&lesson.markdownFile&&<LearningSection key={lesson.markdownFile.toString()} file={lesson.markdownFile} lessonId={lesson.id} section="theory"/>}
          {tab === 'theory' && !lesson.learning?.sectionFiles.lecture && !lesson.markdownFile && (
            <article className="study-card study-reading">
              <ReadingPosition key={`${lesson.id}:theory`} lessonId={lesson.id} section="theory"/>
              <Markdown value={lesson.markdown} contents />
            </article>
          )}
          {(['advanced','examples','summary'] as const).map(section=>tab===section&&lesson.learning?.sectionFiles[section]?<LearningSection key={lesson.learning.sectionFiles[section]} file={lesson.learning.sectionFiles[section]!} lessonId={lesson.id} section={section}/>:null)}
          {tab==='advanced-practice'&&practice.filter(task=>task.learning?.mode==='advanced').map(task=><TaskWork key={task.id} task={task}/>)}
          {tab==='live'&&practice.filter(task=>task.learning?.mode==='live-coding').map(task=><TaskWork key={task.id} task={task}/>)}
          {tab==='checkpoint'&&<TopicCheckpoint lesson={lesson} tasks={practice}/>}
          {tab === 'practice' && lesson.id === 'l02' && <BoundaryTrainer />}
          {tab === 'practice' && lesson.id === 'td05' && <StateTrainer />}
          {tab === 'practice' && lesson.id === 'td04' && <DecisionTrainer />}
          {tab === 'practice' && lesson.id === 'td06' && <PairwiseTrainer />}
          {tab === 'practice' && lesson.id === 'td12' && <CoverageTrainer />}
          {tab === 'practice' && lesson.id === 'td02' && <PartitionTrainer />}
          {tab === 'practice' &&
            (practice.length ? (
              practice.map((item) => <TaskWork key={item.id} task={item} />)
            ) : lesson.id === 'td04' || lesson.id === 'td05' || lesson.id === 'td06' || lesson.id === 'td12' || lesson.id === 'l02' ? null : (
              <Empty title="Для этого урока пока нет задач" />
            ))}
          {tab === 'questions' &&
            (interview.length ? (
              interview.map((item) => <QuestionWork key={item.id} question={item} />)
            ) : (
              <Empty title="Для этого урока пока нет вопросов" />
            ))}
          {tab === 'notes' && <LessonNotes key={lesson.id} id={lesson.id} />}
          {(siblings[index - 1] || siblings[index + 1]) && (
            <nav className="lesson-neighbors" aria-label="Соседние уроки">
              {siblings[index - 1] && (
                <Link to={'/lessons/' + siblings[index - 1].id}>← {siblings[index - 1].title}</Link>
              )}
              {siblings[index + 1] && (
                <Link className="lesson-next" to={'/lessons/' + siblings[index + 1].id}>
                  {siblings[index + 1].title} →
                </Link>
              )}
            </nav>
          )}
        </div>
        <LessonProgressPanel id={lesson.id} />
      </div>
    </div>
  )
}

export function LessonPage() {
  const { id } = useParams()
  const [state,setState]=useState<{id?:string;bundle?:LessonBundle;error?:boolean}>({})
  useEffect(()=>{
    let active=true
    if(id&&lessons.some(lesson=>lesson.id===id))void loadLessonBundle(id).then(bundle=>{if(active)setState({id,bundle})}).catch(()=>{if(active)setState({id,error:true})})
    return()=>{active=false}
  },[id])
  const lesson = lessons.find((item) => item.id === id)
  if (!lesson)
    return (
      <div className="study">
        <Empty title="Урок не найден">
          <Link to="/modules">К учебным разделам</Link>
        </Empty>
      </div>
    )
  if(state.id!==id)return <div className="study"><LoadingSkeleton section/></div>
  if(state.error)return <div className="study"><p role="alert">Не удалось загрузить урок. Обновите страницу и попробуйте снова.</p><button className="study-button" onClick={()=>window.location.reload()}>Обновить страницу</button></div>
  if(!state.bundle)return <div className="study"><LoadingSkeleton section/></div>
  return <LessonContent key={lesson.id} {...state.bundle} />
}
