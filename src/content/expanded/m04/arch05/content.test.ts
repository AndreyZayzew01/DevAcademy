import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch05 keeps its original records and checks partial failure boundaries',async()=>{
 const lesson=lessons.find(l=>l.id==='arch05')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('Bounded Context')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch05')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch05')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch05-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch05-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['Одна запись с версией 3'])
})
it('accounts for new messages while the consumer clears its backlog',()=>{
 const task=tasks.find(t=>t.id==='arch05-v2-drain')!
 const seconds=360/(30-12)
 expect(task.correct).toEqual([seconds+' секунд'])
 expect(task.solution).toContain(String(seconds*30))
 expect(task.solution).toContain(String(seconds*12))
})
