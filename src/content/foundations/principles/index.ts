import type { Lesson, Question, Task } from '../../types'
import * as introduction from './f01'
import * as quality from './f02'
import * as defects from './f03'
import * as validation from './f04'
import * as principles from './f05'
import * as lifecycle from './f06'
const introductionText="foundations/principles/f01.md"
const qualityText="foundations/principles/f02.md"
const defectsText="foundations/principles/f03.md"
const validationText="foundations/principles/f04.md"
const principlesText="foundations/principles/f05.md"
const lifecycleText="foundations/principles/f06.md"

const lessonEntries = [
  {
    id: 'f01',
    title: 'Введение в тестирование программного обеспечения',
    description:
      'Переведите риск продукта в проверяемый вопрос и определите роль QA и коллег в команде.',
    minutes: 18,
    markdown: introductionText,
  },
  {
    id: 'f02',
    title: 'QA, QC и Testing',
    description:
      'На примерах комиссии, ролей и возвратов разделите улучшение процесса и оценку продукта.',
    minutes: 15,
    markdown: qualityText,
  },
  {
    id: 'f03',
    title: 'Error, Defect, Bug, Failure',
    description:
      'Отделите наблюдаемый отказ от дефекта, проверьте гипотезу и найдите условие проявления.',
    minutes: 18,
    markdown: defectsText,
  },
  {
    id: 'f04',
    title: 'Verification и Validation',
    description:
      'Сравните соответствие требованиям с пригодностью решения для реальной работы пользователя.',
    minutes: 16,
    markdown: validationText,
  },
  {
    id: 'f05',
    title: 'Семь принципов тестирования',
    description:
      'Примените семь принципов к выбору проверок, оценке их результатов и диалогу о выпуске.',
    minutes: 24,
    markdown: principlesText,
  },
  {
    id: 'f06',
    title: 'SDLC и процессы разработки',
    description:
      'Распределите работу QA по жизненному циклу и сравните каскадный, итеративный и инкрементальный подходы.',
    minutes: 24,
    markdown: lifecycleText,
  },
]

export const lessons: Lesson[] = lessonEntries.map((entry) => ({
  ...entry,
  markdownFile:entry.markdown,
  markdown:'',
  moduleId: 'm01',
  topicId: 'topic-' + entry.id,
  topic: entry.title,
}))

const themes = [introduction, quality, defects, validation, principles, lifecycle]
export const tasks: Task[] = themes.flatMap((theme) => theme.tasks)
export const questions: Question[] = themes.flatMap((theme) => theme.questions)
