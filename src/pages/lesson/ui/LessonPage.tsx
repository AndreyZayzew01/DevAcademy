import {LessonKnowledge} from '@/features/knowledge'
import { Activity, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  Clock3,
  FilePenLine,
  ListChecks,
  MessagesSquare,
} from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {lessons,modules} from '@/content/catalog-summary'
import {loadLessonBundle,type LessonBundle} from '@/content/lesson-bundles'
import { Button, LoadingSkeleton, Crumbs, StudyEmpty as Empty } from '@/shared/ui'
import { useProgress } from '@/domain'
import { Markdown } from '@/shared/markdown'
import { BoundaryTrainer, StateTrainer, DecisionTrainer, PairwiseTrainer, CoverageTrainer, PartitionTrainer } from '@/widgets/design-trainers'
import { QuestionWork } from '@/widgets/question'
import { TaskWork } from '@/widgets/task'
import { ReadingPosition, LearningSection } from '@/widgets/lesson-reader'
import {TopicCheckpoint} from './TopicCheckpoint'
import { Favorite } from '@/features/favorites'

import { LessonProgressPanel } from '@/widgets/lesson-progress'
import { LessonNotes } from '@/features/lesson-notes'

const tabs = [
  { id: 'theory', label: 'Теория', icon: BookOpen },
  { id: 'practice', label: 'Практика', icon: ListChecks },
  { id: 'questions', label: 'Вопросы', icon: MessagesSquare },
  { id: 'notes', label: 'Личные заметки', icon: FilePenLine },
]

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
  const navigation = useRef<HTMLElement>(null)
  const questionScroll = useRef<number | null>(null)
  useLayoutEffect(() => {
    const nav = navigation.current
    if (!nav) return
    const active = nav.querySelector<HTMLElement>('[aria-current]')
    if (active && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
    }
    if (tab === 'questions') {
      if (questionScroll.current !== null && questionScroll.current !== window.scrollY) {
        window.scrollTo(0, questionScroll.current)
      }
      const remember = () => { questionScroll.current = window.scrollY }
      remember()
      window.addEventListener('scroll', remember, { passive: true })
      return () => window.removeEventListener('scroll', remember)
    }
    if (tab === 'notes' && window.scrollY) window.scrollTo(0, 0)
  }, [tab])
  const openLesson = useProgress((state) => state.openLesson)
  useEffect(() => {
    openLesson(lesson.id)
  }, [lesson.id, openLesson])
  const siblings = lessons.filter((l) => l.moduleId === lesson.moduleId)
  const index = siblings.findIndex((l) => l.id === lesson.id)
  const module = modules.find((item) => item.id === lesson.moduleId)
  const practice = tasks.filter((item) => item.lessonId === lesson.id)
  const interview = questions.filter((item) => item.lessonId === lesson.id)
  const revised = practice.some(task => task.practice)
  const main = revised ? practice.filter(task => task.practice && task.learning?.mode !== 'advanced') : practice
  const revisedAdvanced = practice.some(task => task.practice && task.learning?.mode === 'advanced')
  const advanced = practice.filter(task => task.learning?.mode === 'advanced' && (!revisedAdvanced || task.practice))
  const archive = revised ? practice.filter(task => !task.practice && task.learning?.mode !== 'checkpoint' && !advanced.includes(task)) : []
  const counts: Record<string, number> = { practice: main.length, questions: interview.length }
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
      <nav ref={navigation} className="study-tabs lesson-tabs" aria-label="Разделы урока">
        {sectionTabs.map(({ id, label, icon: Icon }) => (
          <Button variant="plain"
            type="button"
            key={id}
            aria-current={id === tab ? 'page' : undefined}
            onClick={() => {
              if (tab === 'questions') questionScroll.current = window.scrollY
              setParams(id === 'theory' ? {} : { tab: id })
            }}
          >
            <Icon size={16} />
            {label}
            {counts[id] !== undefined && <small>{counts[id]}</small>}
          </Button>
        ))}
      </nav>
      <div className="study-columns study-lesson-columns">
        <div className="study-stack">
          {tab==='theory'&&lesson.learning?.sectionFiles.lecture&&<LearningSection key={lesson.learning.sectionFiles.lecture} file={lesson.learning.sectionFiles.lecture} lessonId={lesson.id} section="theory"/>}
          {tab==='theory'&&!lesson.learning?.sectionFiles.lecture&&lesson.markdownFile&&<LearningSection key={lesson.markdownFile.toString()} file={lesson.markdownFile} lessonId={lesson.id} section="theory"/>}
          {tab === 'theory' && !lesson.learning?.sectionFiles.lecture && !lesson.markdownFile && (
            <article className="study-card study-reading">
              <ReadingPosition key={`${lesson.id}:theory`} lessonId={lesson.id} section="theory" lecture={lesson.markdown}/>
              <Markdown value={lesson.markdown} contents />
            </article>
          )}
          {tab==='theory'&&<LessonKnowledge id={lesson.id}/>}
          {(['advanced','examples','summary'] as const).map(section=>tab===section&&lesson.learning?.sectionFiles[section]?<LearningSection key={lesson.learning.sectionFiles[section]} file={lesson.learning.sectionFiles[section]!} lessonId={lesson.id} section={section}/>:null)}
          {tab==='advanced-practice'&&lesson.id==='f10'&&<p>Эти пять заданий можно пройти по желанию. Для завершения основной практики они не нужны.</p>}
          {tab==='advanced-practice'&&advanced.map(task=><TaskWork key={task.id} task={task}/>)}
          {tab==='live'&&practice.filter(task=>task.learning?.mode==='live-coding').map(task=><TaskWork key={task.id} task={task}/>)}
          {tab==='checkpoint'&&<TopicCheckpoint lesson={lesson} tasks={practice}/>}
          {tab === 'practice' && lesson.id === 'l02' && <BoundaryTrainer />}
          {tab === 'practice' && lesson.id === 'td05' && <StateTrainer />}
          {tab === 'practice' && lesson.id === 'td04' && <DecisionTrainer />}
          {tab === 'practice' && lesson.id === 'td06' && <PairwiseTrainer />}
          {tab === 'practice' && lesson.id === 'td12' && <CoverageTrainer />}
          {tab === 'practice' && lesson.id === 'td02' && <PartitionTrainer />}
          {tab === 'practice' &&
            (main.length ? (
              <>
                {main.map((item) => <TaskWork key={item.id} task={item} />)}
                {!!archive.length && <details className="study-card">
                  <summary>Прежние задания и сохранённые решения ({archive.length})</summary>
                  {archive.map(item => <TaskWork key={item.id} task={item} />)}
                </details>}
              </>
            ) : lesson.id === 'td04' || lesson.id === 'td05' || lesson.id === 'td06' || lesson.id === 'td12' || lesson.id === 'l02' ? null : (
              <Empty title="Для этого урока пока нет задач" />
            ))}
          {(tab === 'questions' || tab === 'notes') && (
            <>
              <Activity mode={tab === 'questions' ? 'visible' : 'hidden'}>
                {interview.length ? (
                  interview.map((item) => <QuestionWork allowGuide={lesson.moduleId === 'm01'} key={item.id} question={item} />)
                ) : (
                  <Empty title="Для этого урока пока нет вопросов" />
                )}
              </Activity>
              <Activity mode={tab === 'notes' ? 'visible' : 'hidden'}>
                <LessonNotes id={lesson.id} />
              </Activity>
            </>
          )}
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
  if(state.error)return <div className="study"><p role="alert">Не удалось загрузить урок. Обновите страницу и попробуйте снова.</p><Button onClick={()=>window.location.reload()}>Обновить страницу</Button></div>
  if(!state.bundle)return <div className="study"><LoadingSkeleton section/></div>
  return <LessonContent key={lesson.id} {...state.bundle} />
}
