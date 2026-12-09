import {resolveLessonForAudit} from '../load-material'
import { it, expect } from 'vitest'
import { lessons, tasks, questions, modules } from '../index'
import { trainers, trainerTasks } from './trainers'
import { theoryBank, caseBank } from './exam'
import reference from './reference.md?raw'

const foundation = lessons.filter((l) => l.moduleId === 'm01')
it('публикует 18 упорядоченных тем без дубликата прежнего урока', () => {
  expect(foundation.map((l) => l.id)).toEqual(
    Array.from({ length: 18 }, (_, i) => (i === 8 ? 'l01' : 'f' + String(i + 1).padStart(2, '0'))),
  )
  expect(new Set(foundation.map((l) => l.topicId)).size).toBe(18)
})
it('каждая тема имеет практику, интервью, обоснованные ответы и явные критерии', () => {
  for (const lesson of foundation) {
    const practice = tasks.filter((t) => t.lessonId === lesson.id && !t.id.startsWith('lab-')),
      interviews = questions.filter((q) => q.lessonId === lesson.id)
    expect(practice.length, lesson.title).toBeGreaterThanOrEqual(5)
    expect(interviews.length, lesson.title).toBeGreaterThanOrEqual(5)
    for (const task of practice) {
      for (const field of [task.title, task.prompt, task.expected, task.hint, task.solution])
        expect(field?.trim(), task.id).toBeTruthy()
      expect(task.mistakes?.length, task.id).toBeGreaterThan(0)
      if (!task.correct) expect(task.criteria.length, task.id).toBeGreaterThanOrEqual(5)
    }
    for (const q of interviews) {
      for (const field of [q.title, q.answer, q.expanded, q.example])
        expect(field?.trim(), q.id).toBeTruthy()
      for (const list of [q.keywords, q.mistakes, q.followups, q.criteria])
        expect(list?.length, q.id).toBeGreaterThan(0)
      expect(q.rubric?.length, q.id).toBe(5)
    }
  }
  expect(
    tasks.filter((t) => t.lessonId === 'f15' && !t.id.startsWith('lab-')).length,
  ).toBeGreaterThanOrEqual(10)
  expect(new Set(questions.map((q) => q.title.trim().toLowerCase())).size).toBe(questions.length)
})
it('проверяет связи схем тренажёров, экзамена и внутренних ссылок', async () => {
  expect(trainers).toHaveLength(6)
  for (const lab of trainers)
    expect(trainerTasks.filter((t) => t.id.startsWith('lab-' + lab.id + '-')).length).toBeGreaterThan(0)
  for (const task of trainerTasks.filter((t) => t.kind === 'classification')) {
    expect(task.fields).toHaveLength(5)
    task.fields?.forEach((f, i) => expect(f.choices).toContain(task.correct?.[i]))
  }
  expect(theoryBank.length).toBeGreaterThanOrEqual(40)
  const ids = new Set(foundation.map((l) => l.id))
  for (const t of [...caseBank, ...theoryBank]) expect(ids.has(t.lessonId)).toBe(true)
  for (const t of theoryBank) {
    expect(t.options).toContain(t.key)
    expect(new Set(t.options).size).toBe(t.options.length)
  }
  const all = [...lessons, ...tasks, ...questions, ...caseBank, ...theoryBank]
  expect(new Set(all.map((t) => t.id)).size).toBe(all.length)
  const documents = [
    reference,
    ...(await Promise.all(lessons.map(resolveLessonForAudit))).map((l) => l.markdown),
    ...tasks.flatMap((t) => [t.prompt, t.solution]),
  ]
  for (const doc of documents) {
    for (const match of doc.matchAll(/\]\(\/(lessons|modules)\/([\w-]+)/g)) {
      expect(
        (match[1] === 'lessons' ? lessons : modules).some((x) => x.id === match[2]),
        match[0],
      ).toBe(true)
    }
  }
})
