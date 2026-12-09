import type { Lesson } from '../../types'
const originalLevels="lessons/levels.md"
const stlc="foundations/process-and-design/stlc.md"
const requirements="foundations/process-and-design/requirements.md"
const levels="foundations/process-and-design/levels.md"
const quality="foundations/process-and-design/quality.md"
const changes="foundations/process-and-design/changes.md"
const boxes="foundations/process-and-design/boxes.md"

export { tasks } from './tasks'
export { questions } from './questions'

function lesson(
  id: string,
  topicId: string,
  title: string,
  description: string,
  minutes: number,
  markdown: string | string[],
): Lesson {
  return { id, topicId, title, description, minutes, markdown:'', markdownFile:markdown, moduleId: 'm01', topic: title }
}

export const lessons: Lesson[] = [
  lesson(
    'f07',
    'topic-f07',
    'STLC — жизненный цикл тестирования',
    'Спланируйте проверку отмены заказа и свяжите риск, тест и отчёт о результате.',
    15,
    stlc,
  ),
  lesson(
    'f08',
    'topic-f08',
    'Работа с требованиями',
    'Преобразуйте бизнес-цель и спорные формулировки в согласованные условия проверки.',
    17,
    requirements,
  ),
  {
    ...lesson(
      'l01',
      'topic-levels',
      'Уровни тестирования: Unit, Integration, E2E',
      'Сравните границы, зависимости и наблюдаемые результаты проверки перевода и оформления заказа.',
      26,
      [levels, originalLevels],
    ),
    topic: 'Уровни и границы проверок',
  },
  lesson(
    'f10',
    'topic-f10',
    'Функциональное и нефункциональное тестирование',
    'Выберите проверку скорости, доступности, надёжности или иной характеристики по риску продукта.',
    19,
    quality,
  ),
  lesson(
    'f11',
    'topic-f11',
    'Smoke, Sanity, Regression и Retesting',
    'Подберите проверки для новой сборки и определите, как подтвердить исправление купона.',
    14,
    changes,
  ),
  lesson(
    'f12',
    'topic-f12',
    'Black Box, White Box и Grey Box',
    'Спроектируйте разные проверки одного API по требованиям, структуре кода и знанию очереди.',
    14,
    boxes,
  ),
]
