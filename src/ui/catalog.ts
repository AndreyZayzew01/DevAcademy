import {
  BookOpen,
  Boxes,
  Braces,
  Cable,
  CircleGauge,
  ClipboardList,
  CodeXml,
  Database,
  FileJson2,
  FileText,
  FlaskConical,
  Gauge,
  GitBranch,
  Layers3,
  ListChecks,
  MonitorCheck,
  Network,
  PanelsTopLeft,
  ScanLine,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react'
import { modules, lessons, questions, tasks } from '../content/catalog-summary'
import { dueDay, lessonPercent } from '../domain'
import type { UserData } from '../domain'

const icons = [
  Layers3,
  ScanLine,
  ClipboardList,
  Boxes,
  Network,
  Cable,
  FileJson2,
  Terminal,
  Database,
  Braces,
  CodeXml,
  Workflow,
  FlaskConical,
  GitBranch,
  MonitorCheck,
  PanelsTopLeft,
  GitBranch,
  Gauge,
  CircleGauge,
  ShieldCheck,
  ListChecks,
  FileText,
]
const tones = [
  'mint',
  'lavender',
  'peach',
  'blue',
  'blue',
  'sand',
  'lavender',
  'peach',
  'blue',
  'mint',
  'blue',
  'lavender',
  'peach',
  'sand',
  'sand',
  'mint',
]
export const moduleIcon = (number: number) => icons[number - 1] ?? BookOpen
export const moduleTone = (number: number) => tones[(number - 1) % tones.length]
export const moduleLessons = (id: string) => lessons.filter((lesson) => lesson.moduleId === id)
export function modulePercent(data: UserData, id: string) {
  const items = moduleLessons(id)
  return items.length
    ? Math.round(items.reduce((sum, item) => sum + lessonPercent(data, item.id), 0) / items.length)
    : 0
}
export const completedModules = (data: UserData) =>
  modules.filter((item) => moduleLessons(item.id).length && modulePercent(data, item.id) === 100).length
export const completedTasks = (data: UserData) =>
  tasks.filter((task) => ['correct', 'self-checked'].includes(data.tasks[task.id]?.result)).length
export const answered = (data: UserData) =>
  questions.filter((q) => data.questions[q.id]?.answer.trim()).length
export const readLessons = (data: UserData) =>
  lessons.filter((l) => data.lessons[l.id]?.flags.theory).length
export function dayKey(date: Date) {
  return dueDay(date.toISOString())
}
export function shiftDay(date: Date, offset: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + offset)
  return next
}
export function dateText(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' },
) {
  return new Intl.DateTimeFormat('ru-RU', options).format(new Date(value))
}
export function weaknesses(data: UserData) {
  return lessons.filter((lesson) => {
    const rating = data.lessons[lesson.id]?.rating ?? 0
    return (
      (rating > 0 && rating <= 2) ||
      tasks.some((t) => t.lessonId === lesson.id && data.tasks[t.id]?.result === 'incorrect')
    )
  })
}
export function strengths(data: UserData) {
  const weak = new Set(weaknesses(data).map((l) => l.id))
  return lessons.filter((l) => !weak.has(l.id) && (data.lessons[l.id]?.rating ?? 0) >= 4)
}
export function identity(id: string) {
  return (
    lessons.find((l) => l.id === id)?.title ??
    tasks.find((t) => t.id === id)?.title ??
    questions.find((q) => q.id === id)?.title ??
    ''
  )
}
export function activityLabel(kind: string) {
  const labels: Record<string, string> = {
    'lesson-opened': 'Открыт урок',
    'lesson-rated': 'Оценка знаний',
    'note-saved': 'Сохранён конспект',
    'question-saved': 'Ответ на вопрос',
    'interview-finished': 'Завершено собеседование',
    'self-assessed': 'Самооценка ответа',
    'hint-opened': 'Открыта подсказка',
    'question-studied': 'Вопрос изучен',
    'question-unmarked': 'Снята отметка изучения',
    'review-requested': 'Назначено повторение',
    'exam-submitted': 'Сдан итоговый экзамен',
    'exam-self-assessed': 'Оценён ответ экзамена',
    'task-correct': 'Верный ответ',
    'task-incorrect': 'Попытка решения',
    'task-self-checked': 'Проверено решение',
    'task-saved': 'Сохранено решение',
  }
  if (kind.startsWith('flag-'))
    return kind.endsWith('-on') ? 'Отмечен этап урока' : 'Снята отметка урока'
  return labels[kind] ?? 'Учебная активность'
}
export const noun = (n: number, forms: [string, string, string]) =>
  forms[
    new Intl.PluralRules('ru').select(n) === 'one'
      ? 0
      : new Intl.PluralRules('ru').select(n) === 'few'
        ? 1
        : 2
  ]
