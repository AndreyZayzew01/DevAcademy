import {guideSchema,migrateGuides,type GuideState} from './questionGuide'
import {emptyKnowledge,knowledgeSchema,type KnowledgeState} from './learning-progress'
import { create } from 'zustand'
import { finishExam, scoreSchema, practiceScoreSchema, type ExamItem, type Points } from './assessment'
import {
  emptyData,
  initialLesson,
  type Flag,
  type InterviewEntry,
  type LessonProgress,
  type TaskResult,
  type UserData,
} from './model'
import { nextReviewAt } from './learning'
import {beginLearningAttempt,recordLearningDraft,recordLearningHelp,submitLearningAttempt,learningProgressSchema} from './learning-progress'
import { decodeData, localProgressRepository, type ProgressRepository } from './storage'
import { qaWorkspaceSchema, validateWorkspace, type QaWorkspace } from './qa-workspace'
import { architectureLabSchema, validateArchitectureLab, type ArchitectureLabData, type ArchitectureDiagram } from './architecture-lab'
import { addNetworkExperiment, type NetworkingProgress } from './networking-progress'
import {apiWorkspaceSchema,type ApiWorkspace} from './api-workspace'
import {openapiWorkspaceSchema,type OpenapiWorkspace} from './openapi-workspace'
import {postmanWorkspaceSchema,type PostmanWorkspace} from './postman-workspace'

export interface ProgressState {
  data: UserData
  error: string | null
  openLesson(id: string): void
  setFlag(id: string, flag: Flag, checked: boolean): void
  rateLesson(id: string, score: number): void
  saveNote(id: string, text: string): void
  updateKnowledge(fn:(prev:KnowledgeState)=>KnowledgeState):void
  toggleFavorite(id: string): void
  saveTask(id: string, answer: string[], result: TaskResult): void
  recordHint(id: string): void
  beginLearningTask(id:string,noHints:boolean):void
  saveLearningDraft(id:string,answer:string[]):void
  recordLearningHelp(id:string,kind:1|2|3|4|'solution'):void
  saveLearningTask(id:string,lessonId:string,answer:string[],result:TaskResult,feedback:string,confidence?:number):void
  saveMistakeNote(attemptId:string,category:string,comment:string):void
  saveReadingPosition(id:string,section:string,scrollTop:number):void
  saveGuide(id:string, value:GuideState):void
  saveQuestion(id: string, answer: string, level: number): void
  markQuestion(id: string, studied: boolean): void
  saveInterview(entries: InterviewEntry[]): void
  setTheme(theme: UserData['theme']): void
  importData(raw: string): void
  scheduleReview(id: string): void
  saveScore(id: string, answer: string, points: Points, balanced?: true): void
  startExam(moduleId: string, items: ExamItem[]): string
  answerExam(examId: string, itemId: string, answer: string): void
  submitExam(examId: string): void
  scoreExam(examId: string, itemId: string, points: Points): void
  saveQaWorkspace(workspace: QaWorkspace, eventId?: string, kind?: string): void
  saveArchitectureLab(lab: ArchitectureLabData, eventId?: string, kind?: string): void
  upsertArchitectureDiagram(diagram: ArchitectureDiagram): Promise<ArchitectureDiagramWriteResult>
  deleteArchitectureDiagram(id: string): Promise<ArchitectureDiagramWriteResult>
  saveNetworkExperiment(record: Omit<NetworkingProgress['experiments'][number], 'id' | 'at'> & {id?:string;at?:string}):void
  reset(): void
  saveApiWorkspace(workspace:ApiWorkspace):void
  saveOpenapiWorkspace(workspace:OpenapiWorkspace):void
  savePostmanWorkspace(workspace:PostmanWorkspace):void
}

export type ArchitectureDiagramWriteResult = {ok:true} | {ok:false;error:string}
type Change = ((data: UserData) => UserData) & {completeArchitectureWrite?:(result:ArchitectureDiagramWriteResult)=>void}
class ArchitectureMutationError extends Error {}
function finishArchitectureWrite(update:Change,result:ArchitectureDiagramWriteResult) {
  const complete=update.completeArchitectureWrite
  delete update.completeArchitectureWrite
  complete?.(result)
}

function recordQuestionAnswer(
  previous: UserData['questions'][string] | undefined,
  answer: string,
  level: number,
  at: string,
) {
  if (previous?.answer === answer && previous.level === level) return previous
  const history = previous?.previousAnswers ?? []
  const previousAnswers = previous?.answer.trim()
    ? [{ answer: previous.answer, level: previous.level, at: previous.savedAt ?? null }, ...history]
    : history
  return { ...previous, answer, level, savedAt: at, previousAnswers }
}

function log(data: UserData, id: string, kind: string, at: string): UserData {
  return { ...data, history: [{ kind, id, at }, ...data.history] }
}

function changeLesson(
  data: UserData,
  id: string,
  at: string,
  kind: string,
  update: (previous: LessonProgress) => LessonProgress,
): UserData {
  const previous = data.lessons[id] ?? initialLesson(at)
  const next = update(previous)
  if (next === previous) return data
  return log({ ...data, lessons: { ...data.lessons, [id]: next } }, id, kind, at)
}

const readError =
  'Не удалось прочитать локальные данные. Можно импортировать резервную копию или сбросить прогресс.'
const writeError = 'Не удалось сохранить изменения в браузере. Экспортируйте данные до закрытия вкладки.'

export function createProgressStore(repository: ProgressRepository) {
  let pending: Change[] = []
  let replaceSnapshot = false
  let writing = false
  let cachedRaw: string | null | undefined
  let cachedData = emptyData()

  function read(): UserData {
    const raw = repository.read()
    if (raw !== cachedRaw) {
      cachedData = raw === null ? emptyData() : decodeData(raw)
      if (!cachedData.guides && repository.readLegacyGuide) {
        const guides=migrateGuides(repository.readLegacyGuide)
        if(Object.keys(guides).length) cachedData={...cachedData,guides}
      }
      cachedRaw = raw
    }
    return cachedData
  }

  function flush() {
    if (!pending.length) return
    let data: UserData
    try {
      data = replaceSnapshot ? emptyData() : read()
    } catch {
      store.setState({ error: readError })
      pending.forEach(update=>finishArchitectureWrite(update,{ok:false,error:readError}))
      return
    }
    const batch=pending
    let next = data
    let rejectedArchitectureChange: string | null = null
    const rejected=new Map<Change,string>()
    for (const update of batch) {
      try { next = update(next) }
      catch (error) {
        if (!(error instanceof ArchitectureMutationError)) throw error
        rejectedArchitectureChange = error.message
        rejected.set(update,error.message)
      }
    }
    try {
      if (next !== data || replaceSnapshot) {
        const raw = JSON.stringify(next)
        repository.write(raw)
        cachedRaw = raw
        cachedData = next
      }
      pending = []
      replaceSnapshot = false
      store.setState({ data: next, error: rejectedArchitectureChange })
      batch.forEach(update=>finishArchitectureWrite(update,rejected.has(update)?{ok:false,error:rejected.get(update)!}:{ok:true}))
    } catch {
      store.setState({ data: next, error: writeError })
      batch.forEach(update=>finishArchitectureWrite(update,{ok:false,error:writeError}))
    }
  }

  function change(update: Change, replace = false) {
    const next = update(store.getState().data)
    if (replace) {
      pending.forEach(update=>finishArchitectureWrite(update,{ok:false,error:'Запись схемы отменена заменой профиля.'}))
      pending = []
      replaceSnapshot = true
    }
    pending.push(update)
    store.setState({ data: next })
    if (!repository.withWriteLock) {
      flush()
    } else if (!writing) {
      writing = true
      void repository
        .withWriteLock(() => {
          writing = false
          flush()
        })
        .catch(() => {
          writing = false
          flush()
        })
    }
  }

  // Replayed against freshly read storage under the write lock, not a component snapshot.
  function mutateArchitectureLab(update: (lab: ArchitectureLabData) => ArchitectureLabData, id: string, kind: string) {
    const at = new Date().toISOString()
    return new Promise<ArchitectureDiagramWriteResult>(resolve=>{
      const mutation:Change=data=>{
        try {
          const lab = update(data.architectureLab)
          if (lab.diagrams.length > 20) throw new Error('Достигнут предел в 20 схем. Удалите ненужную схему перед добавлением новой.')
          const parsed = architectureLabSchema.parse(lab)
          const errors = validateArchitectureLab(parsed, new Set(data.qaWorkspace.projects.map(project => project.id)), data.qaWorkspace)
          if (errors.length) throw new Error(errors.join('\n'))
          return log({ ...data, architectureLab: parsed }, id, kind, at)
        } catch (error) {
          throw new ArchitectureMutationError(error instanceof Error ? error.message : 'Не удалось изменить архитектурную схему.')
        }
      }
      mutation.completeArchitectureWrite=resolve
      try { change(mutation) }
      catch(error) { finishArchitectureWrite(mutation,{ok:false,error:error instanceof Error?error.message:'Не удалось изменить архитектурную схему.'}) }
    })
  }

  let initialError: string | null = null
  try {
    read()
  } catch {
    initialError = readError
  }
  const store = create<ProgressState>(() => ({
    data: cachedData,
    error: initialError,
    openLesson(id) {
      const at = new Date().toISOString()
      change((data) => {
        const last = data.history[0]
        // React Strict Mode can mount the same lesson twice in a single navigation.
        if (
          last?.kind === 'lesson-opened' &&
          last.id === id &&
          Date.parse(at) - Date.parse(last.at) >= 0 &&
          Date.parse(at) - Date.parse(last.at) < 1000
        )
          return data
        return changeLesson({ ...data, lastLesson: id }, id, at, 'lesson-opened', (previous) => ({
          ...previous,
          openedAt: at,
        }))
      })
    },
    setFlag(id, flag, checked) {
      const at = new Date().toISOString()
      const kind = `flag-${flag}-${checked ? 'on' : 'off'}`
      change((data) =>
        changeLesson(data, id, at, kind, (previous) =>
          previous.flags[flag] === checked
            ? previous
            : { ...previous, flags: { ...previous.flags, [flag]: checked } },
        ),
      )
    },
    rateLesson(id, score) {
      const at = new Date().toISOString()
      const nextReview = nextReviewAt(score, at)
      change((data) =>
        changeLesson(data, id, at, 'lesson-rated', (previous) => ({
          ...previous,
          rating: score,
          nextReview,
          lastReview: score ? at : null,
        })),
      )
    },
    saveNote(id, text) {
      const at = new Date().toISOString()
      change((data) =>
        changeLesson(data, id, at, 'note-saved', (previous) =>
          previous.note === text ? previous : { ...previous, note: text },
        ),
      )
    },
    updateKnowledge(fn){
      change(data=>({...data,learningProgress:{...data.learningProgress,
        knowledge:knowledgeSchema.parse(fn(data.learningProgress.knowledge??emptyKnowledge))}}))
    },
    toggleFavorite(id) {
      change((data) => ({
        ...data,
        favorites: data.favorites.includes(id)
          ? data.favorites.filter((item) => item !== id)
          : [...data.favorites, id],
      }))
    },
    recordHint(id) {
      const at = new Date().toISOString()
      change((data) => log(data, id, 'hint-opened', at))
    },
    beginLearningTask(id,noHints) {
      const at=new Date().toISOString()
      const sessionId=crypto.randomUUID()
      change(data=>({...data,learningProgress:beginLearningAttempt(data.learningProgress,id,at,noHints,sessionId)}))
    },
    saveReadingPosition(id,section,scrollTop) {
      const record=learningProgressSchema.shape.reading.parse({[id]:{section,scrollTop,updatedAt:new Date().toISOString()}})
      change(data=>({...data,learningProgress:{...data.learningProgress,reading:{...data.learningProgress.reading,...record}}}))
    },
    saveMistakeNote(attemptId,category,comment) {
      if(category.length>120||comment.length>10000)throw new Error('Превышена длина записи журнала')
      const updatedAt=new Date().toISOString()
      change(data=>{
        if(!Object.values(data.learningProgress.attempts).some(attempts=>attempts.some(attempt=>attempt.id===attemptId)))throw new Error('Попытка не найдена')
        return {...data,learningProgress:{...data.learningProgress,mistakeNotes:{...data.learningProgress.mistakeNotes,[attemptId]:{category,comment,updatedAt}}}}
      })
    },
    saveLearningDraft(id,answer) {
      const at=new Date().toISOString()
      const sessionId=crypto.randomUUID()
      change(data=>({...data,learningProgress:recordLearningDraft(data.learningProgress,id,answer,at,sessionId)}))
    },
    recordLearningHelp(id,kind) {
      const at=new Date().toISOString()
      const sessionId=crypto.randomUUID()
      change(data=>log({...data,learningProgress:recordLearningHelp(data.learningProgress,id,kind,at,sessionId)},id,kind==='solution'?'reference-opened':`hint-${kind}-opened`,at))
    },
    saveLearningTask(id,lessonId,answer,result,feedback,confidence) {
      const at=new Date().toISOString()
      const attemptId=crypto.randomUUID(),sessionId=crypto.randomUUID()
      change(data=>{
        const previous=data.tasks[id]
        const oldAttempts=previous?.attempts??(previous?[{answer:previous.answer,result:previous.result,at:null}]:[])
        return log({...data,learningProgress:submitLearningAttempt(data.learningProgress,{id:attemptId,sessionId,taskId:id,lessonId,answer,result,feedback,confidence,at}),tasks:{...data.tasks,[id]:{answer:[...answer],result,attempts:[{answer:[...answer],result,at},...oldAttempts]}}},id,`task-${result}`,at)
      })
    },
    saveTask(id, answer, result) {
      const at = new Date().toISOString()
      const attempt = { answer: [...answer], result, at }
      change((data) => {
        const previous = data.tasks[id]
        const previousTime = data.history.find((event) => event.id === id && event.kind === `task-${previous?.result}`)?.at ?? null
        const oldAttempts = previous?.attempts ?? (previous ? [{ answer: previous.answer, result: previous.result, at: previousTime }] : [])
        const task = { answer: [...answer], result, attempts: [attempt, ...oldAttempts] }
        return log({ ...data, tasks: { ...data.tasks, [id]: task } }, id, `task-${result}`, at)
      })
    },
    markQuestion(id, studied) {
      const at = new Date().toISOString()
      change((data) => {
        const entry = data.questions[id] ?? { answer: '', level: 0 }
        if (!!entry.studied === studied) return data
        return log(
          { ...data, questions: { ...data.questions, [id]: { ...entry, studied } } },
          id,
          studied ? 'question-studied' : 'question-unmarked',
          at,
        )
      })
    },
    saveGuide(id,value) {
      const entry=guideSchema.parse(value)
      change(data=>({...data,guides:{...data.guides,[id]:entry}}))
    },
    saveQuestion(id, answer, level) {
      const at = new Date().toISOString()
      change((data) => {
        const previous = data.questions[id]
        const entry = recordQuestionAnswer(previous, answer, level, at)
        if (entry === previous) return data
        return log(
          {
            ...data,
            questions: { ...data.questions, [id]: entry },
          },
          id,
          'question-saved',
          at,
        )
      })
    },
    saveInterview(entries) {
      if (!entries.length) return
      const at = new Date().toISOString()
      const interview = { at, entries: entries.map((entry) => ({ ...entry })) }
      change((data) => {
        const questions = { ...data.questions }
        for (const { id, answer, level } of interview.entries)
          questions[id] = recordQuestionAnswer(questions[id], answer, level, at)
        return log(
          { ...data, questions, interviews: [interview, ...data.interviews] },
          at,
          'interview-finished',
          at,
        )
      })
    },
    scheduleReview(id) {
      const at = new Date().toISOString()
      change((data) =>
        changeLesson(data, id, at, 'review-requested', (prev) => ({ ...prev, nextReview: at })),
      )
    },
    saveScore(id, answer, points, balanced) {
      const at = new Date().toISOString(),
        assessed = { at, answer, ...practiceScoreSchema.parse(balanced ? {points, balanced} : {points}) }
      change((data) =>
        log(
          { ...data, scores: { ...data.scores, [id]: [assessed, ...(data.scores[id] ?? [])] } },
          id,
          'self-assessed',
          at,
        ),
      )
    },
    startExam(moduleId, items) {
      const id = crypto.randomUUID(),
        at = new Date().toISOString()
      change((data) => ({
        ...data,
        exams: [{ id, moduleId, at, items, submitted: null }, ...data.exams],
      }))
      return id
    },
    answerExam(examId, itemId, answer) {
      change((data) => ({
        ...data,
        exams: data.exams.map((exam) =>
          exam.id === examId && !exam.submitted
            ? {
                ...exam,
                items: exam.items.map((item) => (item.id === itemId ? { ...item, answer } : item)),
              }
            : exam,
        ),
      }))
    },
    submitExam(examId) {
      const at = new Date().toISOString()
      change((data) => {
        const original = data.exams.find((exam) => exam.id === examId)
        if (!original) return data
        const updated = finishExam(original, at)
        if (updated === original) return data
        return log(
          { ...data, exams: data.exams.map((exam) => (exam.id === examId ? updated : exam)) },
          original.moduleId,
          'exam-submitted',
          at,
        )
      })
    },
    scoreExam(examId, itemId, points) {
      const checked = scoreSchema.parse(points),
        at = new Date().toISOString()
      change((data) => {
        const original = data.exams.find((exam) => exam.id === examId)
        const row = original?.items.find((item) => item.id === itemId)
        if (!original?.submitted || !row || row.part === 'theory' || row.points) return data
        return log(
          {
            ...data,
            exams: data.exams.map((exam) =>
              exam.id === examId
                ? {
                    ...exam,
                    items: exam.items.map((item) =>
                      item.id === itemId ? { ...item, points: checked } : item,
                    ),
                  }
                : exam,
            ),
          },
          row.id,
          'exam-self-assessed',
          at,
        )
      })
    },
    saveQaWorkspace(workspace, eventId = 'qa-workspace', kind = 'workspace-saved') {
      const parsed = qaWorkspaceSchema.parse(workspace)
      const errors = validateWorkspace(parsed)
      if (errors.length) throw new Error(errors.join('\n'))
      const architectureErrors = validateArchitectureLab(store.getState().data.architectureLab, new Set(parsed.projects.map(project=>project.id)), parsed)
      if (architectureErrors.length) throw new Error(architectureErrors.join('\n'))
      const at = new Date().toISOString()
      change((data) => log({ ...data, qaWorkspace: parsed }, eventId, kind, at))
    },
    saveArchitectureLab(lab, eventId = 'architecture-lab', kind = 'diagram-saved') {
      const parsed = architectureLabSchema.parse(lab)
      const errors = validateArchitectureLab(parsed, new Set(store.getState().data.qaWorkspace.projects.map(project=>project.id)), store.getState().data.qaWorkspace)
      if (errors.length) throw new Error(errors.join('\n'))
      const at = new Date().toISOString()
      change((data) => log({ ...data, architectureLab: parsed }, eventId, kind, at))
    },
    upsertArchitectureDiagram(diagram) {
      try {
        const record = structuredClone(diagram)
        return mutateArchitectureLab(lab => ({ ...lab, diagrams: [record, ...lab.diagrams.filter(row => row.id !== record.id)] }), record.id, 'architecture-diagram-saved')
      } catch(error) {
        return Promise.resolve<ArchitectureDiagramWriteResult>({ok:false,error:error instanceof Error?error.message:'Не удалось изменить архитектурную схему.'})
      }
    },
    deleteArchitectureDiagram(id) {
      return mutateArchitectureLab(lab => ({ ...lab, diagrams: lab.diagrams.filter(row => row.id !== id) }), id, 'architecture-diagram-deleted')
    },
    saveNetworkExperiment(record) {
      const safeRecord={...record,id:record.id??crypto.randomUUID(),at:record.at??new Date().toISOString()}
      change(data=>({...data,networkingLab:addNetworkExperiment(data.networkingLab,safeRecord)}))
    },
    setTheme(theme) {
      change((data) => (data.theme === theme ? data : { ...data, theme }))
    },
    importData(raw) {
      const parsed = decodeData(raw)
      change(() => repository.readLegacyGuide && !parsed.guides ? {...parsed,guides:{}} : parsed, true)
    },
    reset() {
      change(() => repository.readLegacyGuide ? {...emptyData(),guides:{}} : emptyData(), true)
    },
    saveApiWorkspace(workspace){const parsed=apiWorkspaceSchema.parse(workspace);change(data=>({...data,apiWorkspace:parsed}))},
    saveOpenapiWorkspace(workspace){const parsed=openapiWorkspaceSchema.parse(workspace);change(data=>({...data,openapiWorkspace:parsed}))},
    savePostmanWorkspace(workspace){const parsed=postmanWorkspaceSchema.parse(workspace);change(data=>({...data,postmanWorkspace:parsed}))},
  }))

  const unsubscribe = repository.subscribe(() => {
    try {
      const data = replaceSnapshot ? emptyData() : read()
      store.setState({
        data: pending.reduce((snapshot, update) => update(snapshot), data),
        error: pending.length ? store.getState().error : null,
      })
    } catch {
      store.setState({ error: readError })
    }
  })
  // Persist pending synchronous UI changes if the tab closes while waiting for its lock.
  if (typeof window !== 'undefined') window.addEventListener('pagehide', flush)
  return Object.assign(store, {
    dispose() {
      unsubscribe()
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', flush)
    },
  })
}

export const useProgress = createProgressStore(localProgressRepository())
if (import.meta.hot) import.meta.hot.dispose(useProgress.dispose)
