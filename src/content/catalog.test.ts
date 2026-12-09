import {resolveLessonForAudit} from './load-material'
import { describe, expect, it } from 'vitest'
import { lessons, modules, questions, taskKindLabels, tasks, topics, tracks } from './index'

describe('Учебная программа', () => {
  it('содержит уникальные идентификаторы и существующие родительские записи', async () => {
    const ids = [...tracks, ...modules, ...topics, ...lessons, ...tasks, ...questions].map(
      (item) => item.id,
    )
    expect(new Set(ids).size).toBe(ids.length)
    const moduleIds = modules.map((module) => module.id)
    for (const module of modules) {
      expect(tracks.some((track) => track.id === module.trackId)).toBe(true)
      for (const reference of [...module.prerequisites, ...module.related]) {
        expect(moduleIds).toContain(reference)
        expect(reference).not.toBe(module.id)
      }
    }
    for (const topic of topics) expect(moduleIds).toContain(topic.moduleId)
    for (const lesson of await Promise.all(lessons.map(resolveLessonForAudit))) {
      expect(topics.find((topic) => topic.id === lesson.topicId)).toMatchObject({
        title: lesson.topic,
        moduleId: lesson.moduleId,
      })
      expect(lesson.markdown.trim().length).toBeGreaterThan(0)
    }
    for (const item of [...tasks, ...questions]) {
      expect(lessons.some((lesson) => lesson.id === item.lessonId)).toBe(true)
    }
  })

  it('связывает верные ответы с вариантами и задаёт критерии для самопроверки', () => {
    for (const task of tasks) {
      expect(taskKindLabels[task.kind]).toBeTruthy()
      expect(task.solution.trim()).not.toBe('')
      expect(task.criteria.length).toBeGreaterThan(0)
      if (task.kind !== 'single' && task.kind !== 'multiple') continue
      const options = task.options ?? []
      const correct = task.correct ?? []
      expect(options.length).toBeGreaterThan(1)
      expect(new Set(options).size).toBe(options.length)
      expect(new Set(correct).size).toBe(correct.length)
      expect(correct.length).toBeGreaterThan(0)
      if (task.kind === 'single') expect(correct).toHaveLength(1)
      for (const value of correct) expect(options).toContain(value)
    }
    for (const question of questions) {
      expect(question.answer.trim()).not.toBe('')
      expect(question.criteria.length).toBeGreaterThan(0)
    }
  })

  it.each(['l01', 'l02', 'l05', 'l15'])(
    'публикует практику и вопросы демонстрационного урока %s',
    (id) => {
      expect(lessons.some((lesson) => lesson.id === id)).toBe(true)
      const formats = new Set(tasks.filter((task) => task.lessonId === id).map((task) => task.kind))
      expect(formats.size).toBeGreaterThanOrEqual(3)
      expect(questions.filter((question) => question.lessonId === id).length).toBeGreaterThanOrEqual(3)
    },
  )
})
