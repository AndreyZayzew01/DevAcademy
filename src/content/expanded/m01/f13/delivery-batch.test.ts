import {expect, it} from 'vitest'
import {taskLearningSchema, questionLearningSchema, lessonLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
import type {Task, Question} from '../../../types'
import type {LessonLearning} from '../../../learning-types'
import {taskKindLabels} from '../../../tasks'
const modules=import.meta.glob('../f1[3-8]/index.ts')
it('publishes six delivery topics with distinct IDs, actionable practice and hidden reference data', async()=>{
 expect(Object.keys(modules)).toHaveLength(6)
 for(const [path, load] of Object.entries(modules)){
  const data=await load() as Record<string, unknown>
  const id=Object.keys(data).find(key=>/^f1[3-8]Learning$/.test(key))?.replace('Learning','')
  expect(id, path).toBeTruthy()
  const tasks=data[`${id}Tasks`] as Task[], questions=data[`${id}Questions`] as Question[], learning=data[`${id}Learning`] as LessonLearning
  expect(tasks).toHaveLength(10); expect(questions).toHaveLength(5)
  expect(new Set(tasks.map(t=>t.id)).size).toBe(10)
  expect(new Set(tasks.map(t=>t.learning!.mode)).size).toBe(6)
  expect(lessonLearningSchema.safeParse(learning).success, id).toBe(true)
  for(const task of tasks){expect(task.id).toMatch(new RegExp(`^${id}-v2-`)); expect(taskKindLabels[task.kind],task.id).toBeTruthy(); expect(taskLearningSchema.safeParse(task.learning).success, task.id).toBe(true); expect(task.expected?.trim()).toBeTruthy(); expect(task.criteria.length).toBeGreaterThanOrEqual(5); for(const answer of task.correct??[])expect(task.options).toContain(answer); for(const prior of task.learning!.prerequisites)expect(Number(prior.slice(1))).toBeLessThan(Number(id!.slice(1)))}
  for(const question of questions){expect(questionLearningSchema.safeParse(question.learning).success, question.id).toBe(true); expect(question.rubric).toHaveLength(5); expect(question.rubric!.some(item=>item.includes(question.example!))).toBe(true)}
  expect(learning.checkpointTaskIds).toHaveLength(3)
  for(const check of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===check)?.learning?.mode).toBe('checkpoint')
  const sections=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(sections).toHaveLength(4); expect(sections[2].match(/^## Пример /gm)).toHaveLength(5)
  for(const section of sections)expect(section.trim().length).toBeGreaterThan(500)
 }
})
