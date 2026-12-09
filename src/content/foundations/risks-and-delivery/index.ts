import type { Lesson, Question, Task } from '../../types'
const exploration="foundations/risks-and-delivery/13-exploration.md"
const defectLife="foundations/risks-and-delivery/14-defect-life.md"
const triage="foundations/risks-and-delivery/15-triage.md"
const risk="foundations/risks-and-delivery/16-risk.md"
const automation="foundations/risks-and-delivery/17-automation.md"
const release="foundations/risks-and-delivery/18-release.md"
import { tasks13 } from './tasks13'
import { tasks14 } from './tasks14'
import { tasks15 } from './tasks15'
import { tasks16 } from './tasks16'
import { tasks17 } from './tasks17'
import { tasks18 } from './tasks18'
import { questions13 } from './questions13'
import { questions14 } from './questions14'
import { questions15 } from './questions15'
import { questions16 } from './questions16'
import { questions17 } from './questions17'
import { questions18 } from './questions18'

function foundationLesson(
  id: string,
  title: string,
  description: string,
  minutes: number,
  markdown: string,
): Lesson {
  return {
    id,
    title,
    description,
    minutes,
    markdown:'',
    markdownFile:markdown,
    moduleId: 'm01',
    topicId: 'topic-' + id,
    topic: title,
  }
}

export const lessons: Lesson[] = [
  foundationLesson(
    'f13',
    'Исследовательское тестирование',
    'Проведите сессию с ограниченным временем, проверьте гипотезы и подготовьте разбор наблюдений.',
    15,
    exploration,
  ),
  foundationLesson(
    'f14',
    'Жизненный цикл дефекта',
    'Выберите переход в карточке по свидетельствам о сборке, наблюдаемом поведении и решении команды.',
    15,
    defectLife,
  ),
  foundationLesson(
    'f15',
    'Severity и Priority',
    'Сопоставьте ущерб, срочность и риск исправления в неоднозначных ситуациях триажа.',
    17,
    triage,
  ),
  foundationLesson(
    'f16',
    'Риск-ориентированное тестирование',
    'Составьте матрицу банковских рисков и выберите проверки перед релизом при ограниченном времени.',
    17,
    risk,
  ),
  foundationLesson(
    'f17',
    'Ручное и автоматизированное тестирование',
    'Выберите проверки для автоматизации, оцените затраты и разберите неоднозначный сигнал теста.',
    17,
    automation,
  ),
  foundationLesson(
    'f18',
    'Критерии завершения тестирования и метрики',
    'Рассчитайте метрики с явными знаменателями и подготовьте аргументированное решение о выпуске.',
    19,
    release,
  ),
]

export const tasks: Task[] = [...tasks13, ...tasks14, ...tasks15, ...tasks16, ...tasks17, ...tasks18]
export const questions: Question[] = [
  ...questions13,
  ...questions14,
  ...questions15,
  ...questions16,
  ...questions17,
  ...questions18,
]
