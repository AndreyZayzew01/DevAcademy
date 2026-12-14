import { taskKindLabels } from '@/content/task-kinds'

export function taskLabel(kind: string) {
  return taskKindLabels[kind] ?? 'Практическое задание'
}

export function isCodeTask(kind: string) {
  return ['code', 'debug', 'api-test', 'unit-test', 'playwright', 'sql'].includes(kind)
}

export const resultNames = {
  correct: 'Решено верно',
  incorrect: 'Нужна доработка',
  saved: 'Решение сохранено',
  'self-checked': 'Самопроверка пройдена',
}
