import {expect,it} from 'vitest'
import {idempotencyLearning,idempotencyTasks,idempotencyQuestions} from './index'
import {tasks,questions,lessons} from '../../../index'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
it('publishes C4 without replacing existing IDs and validates all new metadata',()=>{
 expect(idempotencyTasks).toHaveLength(20);expect(idempotencyQuestions).toHaveLength(12)
 expect(new Set(idempotencyTasks.map(t=>t.learning!.mode)).size).toBe(6)
 expect(lessonLearningSchema.safeParse(idempotencyLearning).success).toBe(true)
 for(const t of idempotencyTasks)expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true)
 for(const q of idempotencyQuestions)expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true)
 expect(tasks.filter(t=>t.lessonId==='api19')).toHaveLength(26)
 expect(questions.filter(q=>q.lessonId==='api19')).toHaveLength(18)
 for(let n=1;n<=6;n++){expect(tasks.some(t=>t.id===`api19-task-${n}`)).toBe(true);expect(questions.some(q=>q.id===`api19-question-${n}`)).toBe(true)}
 for(const key of ['unknown','scope','rollback'])expect(questions.some(q=>q.id===`api19-v2-question-${key}`)).toBe(true)
 for(const id of idempotencyLearning.checkpointTaskIds)expect(tasks.find(t=>t.id===id)?.learning?.mode).toBe('checkpoint')
 expect(lessons.find(l=>l.id==='api19')?.learning).toBe(idempotencyLearning)
})
it('loads four authored sections, eight cases and honest component/HTTP boundaries',async()=>{
 const sections=await Promise.all(Object.values(idempotencyLearning.sectionFiles).map(loadLearningSection))
 expect(sections).toHaveLength(4);expect(sections[2].match(/^## Пример /gm)).toHaveLength(8)
 expect(sections.join('\n')).toContain('не отправляет HTTP')
 expect(sections.join('\n')).toContain('failAfterDebit')
 expect(sections.join('\n')).toContain('BEGIN IMMEDIATE')
 expect(idempotencyTasks.filter(t=>t.kind==='single').every(t=>t.correct?.every(a=>t.options?.includes(a)))).toBe(true)
})
