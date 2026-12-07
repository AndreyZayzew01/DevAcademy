import { flags, type UserData } from './model'

export function lessonPercent(data: UserData, id: string): number {
  const progress = data.lessons[id]
  if (!progress) return 0
  return (flags.filter((flag) => progress.flags[flag]).length * 100) / flags.length
}

export function totalPercent(data: UserData, lessonIds: string[]): number {
  const ids = [...new Set(lessonIds)]
  if (!ids.length) return 0
  return Math.round(ids.reduce((sum, id) => sum + lessonPercent(data, id), 0) / ids.length)
}

export function checkAnswer(correct: string[], answer: string[]): boolean {
  if (!correct.length || correct.length !== answer.length) return false
  const remaining = new Set(correct)
  return remaining.size === answer.length && answer.every((option) => remaining.delete(option))
}

export function dueDay(iso: string): string {
  const date = new Date(iso)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const intervals = [0, 1, 3, 7, 14, 30]

export function nextReviewAt(score: number, at: string): string | null {
  if (!Number.isInteger(score) || score < 0 || score > 5) {
    throw new RangeError('Оценка должна быть целым числом от 0 до 5.')
  }
  if (score === 0) return null
  const date = new Date(at)
  date.setDate(date.getDate() + intervals[score])
  return date.toISOString()
}
