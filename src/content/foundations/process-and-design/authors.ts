import type { Question, Task } from '../../types'

type Level = 'Junior' | 'Middle' | 'Middle+'
type Rubric = [string, string, string, string, string]

function lessonId(id: string) {
  const code = id.split('-')[0]
  return code === 'f09' ? 'l01' : code
}

export function choice(
  id: string,
  level: Level,
  title: string,
  prompt: string,
  options: string[],
  right: number[],
  hint: string,
  solution: string,
  mistakes: string[],
): Task {
  const correct = right.map((index) => options[index])
  const multiple = right.length > 1
  return {
    id,
    lessonId: lessonId(id),
    level,
    kind: multiple ? 'multiple' : 'single',
    title,
    prompt,
    options,
    correct,
    hint,
    solution,
    mistakes,
    expected: multiple
      ? 'Отметьте все варианты, соответствующие указанным условиям.'
      : 'Выберите один вариант, который отвечает на поставленный вопрос.',
    criteria: correct.map((option) => 'Верно определено: ' + option),
  }
}

export function open(
  id: string,
  level: Level,
  kind: string,
  title: string,
  prompt: string,
  expected: string,
  hint: string,
  solution: string,
  criteria: Rubric,
  mistakes: string[],
): Task {
  return {
    id,
    lessonId: lessonId(id),
    kind,
    title,
    level,
    prompt,
    expected,
    hint,
    solution,
    criteria,
    mistakes,
  }
}

export function question(
  id: string,
  level: Level,
  title: string,
  answer: string,
  expanded: string,
  example: string,
  keywords: string[],
  followups: string[],
  mistakes: string[],
  rubric: Rubric,
): Question {
  return {
    id,
    lessonId: lessonId(id),
    title,
    level,
    answer,
    expanded,
    example,
    keywords,
    followups,
    mistakes,
    criteria: rubric,
    rubric,
  }
}
