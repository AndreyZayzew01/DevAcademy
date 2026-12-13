import { useEffect,useRef,useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, ListChecks, Mic, Play } from 'lucide-react'
import { lessons, modules, questions, tracks } from '../content/catalog-summary'
import type {Question} from '../content/types'
import {loadLessonBundle} from '../content/lesson-bundles'
import { useProgress } from '../domain'
import { QuestionReference } from './QuestionWork'
import { RatingSelect } from './shared'
import { Rubric } from './Rubric'
import { sumPoints, type Points } from '../domain/assessment'
import {interviewScenarios,type InterviewScenario} from '../content/interview-scenarios'

interface ResponseEntry {
  id: string
  answer: string
  level: number | ''
  points?: Points
}

type QuestionPreview=(typeof questions)[number]
async function resolveQuestions(selected:QuestionPreview[]):Promise<Question[]>{
 const bundles=await Promise.all([...new Set(selected.map(item=>item.lessonId))].map(loadLessonBundle))
 const loaded=new Map(bundles.flatMap(bundle=>bundle.questions).map(item=>[item.id,item]))
 return selected.map(item=>{const question=loaded.get(item.id);if(!question||question.lessonId!==item.lessonId)throw new Error('Вопрос не найден');return question})
}
function InterviewSetup({ onStart, moduleId,busy }: { onStart: (pool: QuestionPreview[]) => void; moduleId?: string;busy:boolean }) {
  const availableTracks = tracks.filter((track) => track.available)
  const [track, setTrack] = useState(availableTracks[0]?.id ?? '')
  const [level, setLevel] = useState('')
  const [topics, setTopics] = useState<string[]>([])
  const [length, setLength] = useState<number | ''>(3)
  const trackModules = modules.filter((module) => module.trackId === track)
  const trackLessons = lessons.filter((lesson) =>
    trackModules.some((module) => module.id === lesson.moduleId),
  )
  const scopedLessons = trackLessons.filter(lesson=>!moduleId||lesson.moduleId===moduleId)
  const topicList = [...new Map(scopedLessons.map((lesson) => [lesson.topicId, lesson.topic])).entries()]
  const eligibleLessons = scopedLessons.filter(
    (lesson) => !topics.length || topics.includes(lesson.topicId),
  )
  const pool = questions.filter(
    (item) =>
      (!level || item.level === level) && eligibleLessons.some((lesson) => lesson.id === item.lessonId),
  )
  const count = length === '' ? '' : Math.min(length, pool.length)

  function start() {
    if (!count || count < 1 || !Number.isInteger(count)) return
    const shuffled = [...pool]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[other]] = [shuffled[other], shuffled[i]]
    }
    onStart(shuffled.slice(0, count))
  }
  return (
    <section className="study-card study-section">
      <div className="study-work-head">
        <div>
          <h2>Пробное собеседование</h2>
          <p className="study-muted">
            {moduleId?'Подборка ограничена текущим учебным модулем. ':''}Ответьте на вопросы по очереди. После последнего ответа вы сможете свериться с эталонами и оценить результат.
          </p>
        </div>
        <Mic size={24} aria-hidden="true" />
      </div>
      <div className="study-filter-grid">
        {!moduleId&&<label className="study-field">
          Направление
          <select
            value={track}
            onChange={(event) => {
              setTrack(event.target.value)
              setTopics([])
            }}
          >
            {availableTracks.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>}
        <label className="study-field">
          Уровень сложности
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="">Все уровни</option>
            {['Junior', 'Middle', 'Middle+', 'Senior'].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="study-checks study-topic-picks">
        <legend>Темы собеседования</legend>
        <span className="study-small">Без отметок в подборку входят все темы направления.</span>
        {topicList.map(([id, title]) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={topics.includes(id)}
              onChange={(event) =>
                setTopics(
                  event.target.checked ? [...topics, id] : topics.filter((value) => value !== id),
                )
              }
            />
            {title}
          </label>
        ))}
      </fieldset>
      {pool.length > 0 ? (
        <label className="study-field study-count">
          Количество вопросов
          <input
            aria-label="Количество вопросов"
            type="number"
            min={1}
            max={pool.length}
            value={count}
            onChange={(event) => setLength(event.target.value === '' ? '' : event.target.valueAsNumber)}
          />
          <small>Доступно в подборке — {pool.length}</small>
        </label>
      ) : (
        <p role="status" className="study-muted">
          По выбранным темам и уровню вопросов пока нет.
        </p>
      )}
      <button
        type="button"
        className="study-button study-primary"
        disabled={busy || !count || count < 1 || !Number.isInteger(count)}
        onClick={start}
      >
        <Play size={15} />
        Начать собеседование
      </button>
    </section>
  )
}

function InterviewHistory() {
  const history = useProgress((state) => state.data.interviews)
  const sorted = [...history].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <section className="study-card study-section">
      <h2>История собеседований</h2>
      {sorted.length ? (
        <div className="study-history">
          {sorted.map((attempt, index) => (
            <details key={attempt.at + index}>
              <summary>
                <ListChecks size={17} />
                <strong>
                  {new Date(attempt.at).toLocaleString('ru-RU', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>
                <span>Вопросов — {attempt.entries.length}</span>
                <ChevronDown size={16} />
              </summary>
              <ol>
                {attempt.entries.map((entry) => (
                  <li key={entry.id}>
                    <strong>
                      {questions.find((item) => item.id === entry.id)?.title ?? 'Вопрос из архива'}
                    </strong>
                    <p className="study-plaintext">{entry.answer}</p>
                    <span className="study-tag">Владение темой {entry.level} / 5</span>
                    {entry.points && <p>Самооценка ответа · {sumPoints(entry.points)} / 10</p>}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      ) : (
        <p className="study-muted">Здесь появятся ваши ответы и оценки после первой тренировки.</p>
      )}
    </section>
  )
}

export function Interview({moduleId}: {moduleId?:string}={}) {
  const saveInterview = useProgress((state) => state.saveInterview)
  const [pool, setPool] = useState<Question[]>([])
  const [records, setRecords] = useState<ResponseEntry[]>([])
  const [index, setIndex] = useState(0)
  const [review, setReview] = useState(false)
  const [saved, setSaved] = useState(false)
  const [scenario,setScenario]=useState<InterviewScenario|null>(null)
  const [loading,setLoading]=useState(false),[loadError,setLoadError]=useState(false)
  const mounted=useRef(true),request=useRef(0),busy=useRef(false)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current++}},[])
  async function withQuestions(selected:QuestionPreview[],apply:(items:Question[])=>void){
    if(busy.current)return
    busy.current=true;setLoading(true);setLoadError(false)
    const current=++request.current
    try{const items=await resolveQuestions(selected);if(mounted.current&&current===request.current)apply(items)}
    catch{if(mounted.current&&current===request.current)setLoadError(true)}
    finally{if(mounted.current&&current===request.current){busy.current=false;setLoading(false)}}
  }
  const loadingNotice=<>{loading&&<p role="status">Загружаем вопросы…</p>}{loadError&&<section><p role="alert">Не удалось загрузить вопросы. Обновите страницу и попробуйте снова.</p><button className="study-button" onClick={()=>window.location.reload()}>Обновить страницу</button></section>}</>
  const question = pool[index]
  function start(items: Question[]) {
    setScenario(null)
    setPool(items)
    setRecords(items.map((item) => ({ id: item.id, answer: '', level: '' })))
    setIndex(0)
    setReview(false)
    setSaved(false)
  }
  function startScenario(next:InterviewScenario){
    const root=questions.find(question=>question.id===next.rootQuestionId)
    if(!root)return
    void withQuestions([root],items=>{start(items);setScenario(next)})
  }
  function advanceScenario(nextId:string|null){
    if(!nextId){setReview(true);return}
    const next=questions.find(question=>question.id===nextId)
    if(!next||pool.some(question=>question.id===next.id))return
    void withQuestions([next],items=>{setPool(current=>[...current,items[0]]);setRecords(current=>[...current,{id:next.id,answer:'',level:''}]);setIndex(current=>current+1)})
  }
  function update(recordIndex: number, change: Partial<ResponseEntry>) {
    setRecords((previous) =>
      previous.map((item, i) => (i === recordIndex ? { ...item, ...change } : item)),
    )
  }
  function finish() {
    if (records.some((item) => item.level === '' || !item.answer.trim())) return
    saveInterview(records.map((entry,recordIndex) => ({ ...entry, answer:scenario&&recordIndex===0?`Подготовленный сценарий: ${scenario.title}. Ветви выбраны пользователем; оценки самостоятельные.\n\n${entry.answer}`:entry.answer, level: Number(entry.level) })))
    setPool([])
    setRecords([])
    setReview(false)
    setSaved(true)
    setScenario(null)
  }
  if (!pool.length)
    return (
      <div className="study-stack">
        {saved && (
          <p role="status" className="study-success">
            Результат собеседования сохранён в истории.
          </p>
        )}
        {loadingNotice}
        <InterviewSetup onStart={items=>void withQuestions(items,start)} moduleId={moduleId} busy={loading} />
        {interviewScenarios.filter(item=>!moduleId||item.moduleId===moduleId).map(item=><section className="study-card study-section" key={item.id}><h2>Подготовленное интервью: {item.shortTitle}</h2><p>{item.title}. Маршрут выбираете вы; это заранее подготовленные ветвления без автоматической оценки текста. Эталоны откроются в разборе.</p><button className="study-button" disabled={loading} onClick={()=>startScenario(item)}>Начать подготовленный сценарий {item.shortTitle}</button></section>)}
        <InterviewHistory />
      </div>
    )
  if (review)
    return (
      <section className="study-stack">
        <div className="study-section-head">
          <h2>Разбор собеседования</h2>
          <p>Сравните ответы с критериями и оцените каждый ответ по шкале от 0 до 5.</p>
        </div>
        {pool.map((item, recordIndex) => (
          <article key={item.id} className="study-card study-work">
            <span className="study-tag">{item.level}</span>
            <h3>{item.title}</h3>
            <h4>Ваш ответ</h4>
            <p className="study-plaintext">{records[recordIndex].answer}</p>
            <QuestionReference question={item} />
            <Rubric
              criteria={item.rubric ?? item.criteria}
              saved={records[recordIndex].points}
              onSave={(points) => update(recordIndex, { points })}
            />
            <RatingSelect
              label="Самооценка ответа"
              value={records[recordIndex].level}
              onChange={(level) => update(recordIndex, { level })}
            />
          </article>
        ))}
        <div className="study-actions">
          <button
            type="button"
            className="study-button study-primary"
            disabled={records.some((item) => item.level === '')}
            onClick={finish}
          >
            Сохранить результат
          </button>
        </div>
      </section>
    )
  return (
    <article className="study-card study-work">
      <div className="study-meta">
        <span className="study-tag">
          Вопрос {index + 1} из {pool.length}
        </span>
        <span>{question.level}</span>
      </div>
      <h2>{question.title}</h2>
      {loadingNotice}
      {scenario&&<p>Подготовленный сценарий «{scenario.title}». Выберите следующую ветвь после ответа; программа не оценивает его содержание.</p>}
      <label className="study-field">
        Ваш ответ
        <textarea
          rows={6}
          value={records[index].answer}
          placeholder="Сформулируйте ответ своими словами…"
          onChange={(event) => update(index, { answer: event.target.value })}
        />
      </label>
      <div className="study-actions">
        {index > 0 && !scenario && (
          <button type="button" className="study-button" onClick={() => setIndex(index - 1)}>
            <ArrowLeft size={15} />
            Назад
          </button>
        )}
        {scenario?scenario.steps[question.id].map(choice=><button key={choice.label} className="study-button study-primary" disabled={loading||!records[index].answer.trim()} onClick={()=>advanceScenario(choice.nextId)}>{choice.label}</button>):<button
          type="button"
          className="study-button study-primary"
          disabled={!records[index].answer.trim()}
          onClick={() => (index + 1 === pool.length ? setReview(true) : setIndex(index + 1))}
        >
          {index + 1 === pool.length ? 'Завершить ответы' : 'Следующий вопрос'}
          <ArrowRight size={15} />
        </button>}
      </div>
    </article>
  )
}
