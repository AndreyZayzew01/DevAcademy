import { create } from 'zustand'
import { finishExam, scoreSchema, type ExamItem, type Points } from './assessment'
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
import { decodeData, localProgressRepository, type ProgressRepository } from './storage'
import { qaWorkspaceSchema, validateWorkspace, type QaWorkspace } from './qa-workspace'
import { architectureLabSchema, validateArchitectureLab, type ArchitectureLabData } from './architecture-lab'
import { addNetworkExperiment, type NetworkingProgress } from './networking-progress'
import {apiWorkspaceSchema,type ApiWorkspace} from './api-workspace'

export interface ProgressState {
  data: UserData
  error: string | null
  openLesson(id: string): void
  setFlag(id: string, flag: Flag, checked: boolean): void
  rateLesson(id: string, score: number): void
  saveNote(id: string, text: string): void
  toggleFavorite(id: string): void
  saveTask(id: string, answer: string[], result: TaskResult): void
  recordHint(id: string): void
  saveQuestion(id: string, answer: string, level: number): void
  markQuestion(id: string, studied: boolean): void
  saveInterview(entries: InterviewEntry[]): void
  setTheme(theme: UserData['theme']): void
  importData(raw: string): void
  scheduleReview(id: string): void
  saveScore(id: string, answer: string, points: Points): void
  startExam(moduleId: string, items: ExamItem[]): string
  answerExam(examId: string, itemId: string, answer: string): void
  submitExam(examId: string): void
  scoreExam(examId: string, itemId: string, points: Points): void
  saveQaWorkspace(workspace: QaWorkspace, eventId?: string, kind?: string): void
  saveArchitectureLab(lab: ArchitectureLabData, eventId?: string, kind?: string): void
  saveNetworkExperiment(record: Omit<NetworkingProgress['experiments'][number], 'id' | 'at'> & {id?:string;at?:string}):void
  reset(): void
  saveApiWorkspace(workspace:ApiWorkspace):void
}

type Change = (data: UserData) => UserData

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
  let cachedRaw: string | null = null
  let cachedData = emptyData()

  function read(): UserData {
    const raw = repository.read()
    if (raw !== cachedRaw) {
      cachedData = raw === null ? emptyData() : decodeData(raw)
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
      return
    }
    const next = pending.reduce((snapshot, change) => change(snapshot), data)
    try {
      if (next !== data || replaceSnapshot) {
        const raw = JSON.stringify(next)
        repository.write(raw)
        cachedRaw = raw
        cachedData = next
      }
      pending = []
      replaceSnapshot = false
      store.setState({ data: next, error: null })
    } catch {
      store.setState({ data: next, error: writeError })
    }
  }

  function change(update: Change, replace = false) {
    const next = update(store.getState().data)
    if (replace) {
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
    saveQuestion(id, answer, level) {
      const at = new Date().toISOString()
      change((data) =>
        log(
          {
            ...data,
            questions: { ...data.questions, [id]: { ...data.questions[id], answer, level } },
          },
          id,
          'question-saved',
          at,
        ),
      )
    },
    saveInterview(entries) {
      if (!entries.length) return
      const at = new Date().toISOString()
      const interview = { at, entries: entries.map((entry) => ({ ...entry })) }
      change((data) => {
        const questions = { ...data.questions }
        for (const { id, answer, level } of interview.entries)
          questions[id] = { ...questions[id], answer, level }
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
    saveScore(id, answer, points) {
      const at = new Date().toISOString(),
        assessed = { at, answer, points: scoreSchema.parse(points) }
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
    saveNetworkExperiment(record) {
      const safeRecord={...record,id:record.id??crypto.randomUUID(),at:record.at??new Date().toISOString()}
      change(data=>({...data,networkingLab:addNetworkExperiment(data.networkingLab,safeRecord)}))
    },
    setTheme(theme) {
      change((data) => (data.theme === theme ? data : { ...data, theme }))
    },
    importData(raw) {
      const parsed = decodeData(raw)
      change(() => parsed, true)
    },
    reset() {
      change(emptyData, true)
    },
    saveApiWorkspace(workspace){const parsed=apiWorkspaceSchema.parse(workspace);change(data=>({...data,apiWorkspace:parsed}))},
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
