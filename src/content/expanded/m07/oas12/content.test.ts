import {expect,it} from 'vitest'
import {schemaLearning,schemaTasks,schemaQuestions} from './index'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
it('authors twenty distinct exercises, twelve interviews and six modes without legacy ID reuse',()=>{
 expect(schemaTasks).toHaveLength(20);expect(schemaQuestions).toHaveLength(12)
 expect(new Set(schemaTasks.map(task=>task.id)).size).toBe(20)
 expect(new Set(schemaTasks.map(task=>task.learning!.mode)).size).toBe(6)
 expect(lessonLearningSchema.safeParse(schemaLearning).success).toBe(true)
 for(const task of schemaTasks){expect(task.id).toMatch(/^oas12-v2-/);expect(task.lessonId).toBe('oas12');expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true)}
 for(const question of schemaQuestions)expect(questionLearningSchema.safeParse(question.learning).success,question.id).toBe(true)
 expect(schemaLearning.checkpointTaskIds).toHaveLength(3)
 for(const id of schemaLearning.checkpointTaskIds)expect(schemaTasks.find(task=>task.id===id)?.learning?.mode).toBe('checkpoint')
})
it('loads separate theory, advanced, eight worked cases and summary with honest execution scope',async()=>{
 const texts=await Promise.all(Object.values(schemaLearning.sectionFiles).map(loadLearningSection))
 expect(texts).toHaveLength(4)
 expect(texts[2].match(/^## Пример /gm)).toHaveLength(8)
 expect(texts.join('\n')).toContain('examples/learning/schema.node.ts')
 expect(texts.join('\n')).toContain('не проверяет весь документ OpenAPI')
})
it('publishes the branch checkpoint as one complete objective answer for TopicCheckpoint',()=>{
 const task=schemaTasks.find(task=>task.id==='oas12-v2-check-oneof')!
 expect(task.kind).toBe('single')
 expect(task.correct).toEqual(['Только {"kind":"card"} и {"kind":"cash","amount":10}'])
 expect(task.options).toContain(task.correct![0])
 expect(task.prompt).toContain('{"kind":"wire"}')
})
