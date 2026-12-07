import type { Lesson, Topic } from './types'
import boundaries from './lessons/boundaries.md?raw'
import idempotency from './lessons/idempotency.md?raw'
import waits from './lessons/waits.md?raw'

export const topics: Topic[] = [
  { id: 'topic-partitions', moduleId: 'm02', title: 'Выбор тестовых данных' },
  { id: 'topic-http-semantics', moduleId: 'm05', title: 'HTTP-методы и идемпотентность' },
  { id: 'topic-browser-sync', moduleId: 'm15', title: 'Синхронизация в браузере' },
]

// У урока один родитель. Отсюда берём также данные модуля и темы для навигации.
function lesson(topicId: string, fields: Omit<Lesson, 'topicId' | 'topic' | 'moduleId'>): Lesson {
  const topic = topics.find((item) => item.id === topicId)
  if (!topic) throw new Error(`Не найдена тема ${topicId} урока ${fields.id}`)
  return { ...fields, topicId, topic: topic.title, moduleId: topic.moduleId }
}

export const lessons: Lesson[] = [
  lesson('topic-partitions', {
    id: 'l02',
    title: 'Граничные значения и классы эквивалентности',
    description: 'Постройте набор тестовых данных и найдите ошибку на границе допустимого диапазона.',
    minutes: 14,
    markdown: boundaries,
  }),
  lesson('topic-http-semantics', {
    id: 'l05',
    title: 'HTTP-методы: семантика и идемпотентность',
    description:
      'Узнайте, как проверить повтор перевода после потери ответа и обнаружить двойное списание.',
    minutes: 16,
    markdown: idempotency,
  }),
  lesson('topic-browser-sync', {
    id: 'l15',
    title: 'Работа с ожиданиями в Playwright',
    description: 'Замените фиксированные паузы ожиданиями наблюдаемых изменений в интерфейсе.',
    minutes: 15,
    markdown: waits,
  }),
]
