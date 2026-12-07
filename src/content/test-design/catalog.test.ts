import { expect, it } from 'vitest'
import { lessons, questions, tasks } from '../index'

it('публикует пятнадцать тем в порядке программы и сохраняет урок l02', () => {
  const course = lessons.filter((lesson) => lesson.moduleId === 'm02')
  expect(course.map((lesson) => lesson.id)).toEqual([
    'td01', 'td02', 'l02', 'td04', 'td05', 'td06', 'td07', 'td08',
    'td09', 'td10', 'td11', 'td12', 'td13', 'td14', 'td15',
  ])
  expect(new Set(course.map((lesson) => lesson.topicId)).size).toBe(15)
  expect(tasks.some((task) => task.id === 't02-1' && task.lessonId === 'l02')).toBe(true)
  expect(questions.some((question) => question.id === 'q02-1' && question.lessonId === 'l02')).toBe(true)
})

it('даёт по шесть практических заданий и пять интервью-вопросов на каждую тему модуля', () => {
  const course = lessons.filter((lesson) => lesson.moduleId === 'm02')
  const moduleIds = new Set(course.map((lesson) => lesson.id))
  expect(tasks.filter((task) => moduleIds.has(task.lessonId)).length).toBeGreaterThanOrEqual(90)
  expect(questions.filter((question) => moduleIds.has(question.lessonId)).length).toBeGreaterThanOrEqual(75)
  const deficits = course.flatMap((lesson) => {
    const lessonTasks = tasks.filter((task) => task.lessonId === lesson.id)
    const lessonQuestions = questions.filter((question) => question.lessonId === lesson.id)
    return [
      ...(lessonTasks.length < 6 ? [`${lesson.id}: задания ${lessonTasks.length}/6`] : []),
      ...(lessonQuestions.length < 5 ? [`${lesson.id}: вопросы ${lessonQuestions.length}/5`] : []),
    ]
  })

  expect(deficits).toEqual([])
})

it('включает учебные кейсы семи требуемых предметных областей', () => {
  const courseIds = new Set(lessons.filter((lesson) => lesson.moduleId === 'm02').map((lesson) => lesson.id))
  const material = tasks.filter((task) => courseIds.has(task.lessonId)).map((task) => `${task.title} ${task.prompt} ${task.solution}`).join('\n')
  for (const domain of [/авторизац|двухфактор|парол|токен/i, /банковск.*перевод|перевод.*сч[её]т/i, /интернет-магазин|корзин|промокод|доставк/i, /загрузк.*файл|файл.*загрузк/i, /кредитн.*заявк|заявк.*кредит/i, /управлени.*задач|исполнител.*задач/i, /REST API|JSON.*API|API.*JSON/i]) {
    expect(material).toMatch(domain)
  }
})
