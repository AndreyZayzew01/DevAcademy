import {expect, it} from 'vitest'
import {taskLearningSchema, lessonLearningSchema, questionLearningSchema} from '../../../learning-schema'
import {taskKindLabels} from '../../../tasks'
import {loadLearningSection} from '../../../load-material'
import type {Task, Question} from '../../../types'
import type {LessonLearning} from '../../../learning-types'
const modules=import.meta.glob('../td1[2-5]/index.ts')
it('authors four design topics with stable separate practice, specific criteria and scoped sources', async()=>{
 expect(Object.keys(modules)).toHaveLength(4)
 for(const load of Object.values(modules)){
  const data=await load() as Record<string, unknown>
  const id=Object.keys(data).find(key=>/^td1[2-5]Learning$/.test(key))!.replace('Learning','')
  const tasks=data[`${id}Tasks`] as Task[], questions=data[`${id}Questions`] as Question[], learning=data[`${id}Learning`] as LessonLearning
  expect(tasks).toHaveLength(10); expect(questions).toHaveLength(5)
  expect(new Set(tasks.map(t=>t.id)).size).toBe(10)
  expect(new Set(tasks.map(t=>t.learning!.mode)).size).toBe(6)
  expect(lessonLearningSchema.safeParse(learning).success, id).toBe(true)
  for(const task of tasks){expect(taskLearningSchema.safeParse(task.learning).success, task.id).toBe(true); expect(taskKindLabels[task.kind], task.id).toBeTruthy(); expect(task.expected?.trim()).toBeTruthy(); expect(task.criteria).toHaveLength(5); for(const answer of task.correct??[])expect(task.options).toContain(answer)}
  for(const question of questions){expect(questionLearningSchema.safeParse(question.learning).success, question.id).toBe(true); expect(question.rubric).toHaveLength(5)}
  expect(learning.checkpointTaskIds).toHaveLength(3)
  for(const check of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===check)?.learning?.mode).toBe('checkpoint')
  const texts=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(texts).toHaveLength(4); expect(texts[2].match(/^## Пример /gm)).toHaveLength(5)
  expect(texts.join('\n')).toContain('синтетич')
 }
})
it('computes the pair denominator and missing triple used by the combined-technique case',()=>{
 const rows=['000','011','101','110']
 const pairs=new Set<string>()
 for(const row of rows)for(const [a,b] of [[0,1],[0,2],[1,2]])pairs.add(`${a}/${b}:${row[a]}${row[b]}`)
 expect(pairs.size).toBe(12)
 expect(rows).not.toContain('111')
 expect(new Set([...rows,'111']).size).toBe(5)
 expect(2**3).toBe(8)
})
