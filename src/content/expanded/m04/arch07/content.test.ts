import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch07 keeps its original records and checks asynchronous job outcomes',async()=>{
 const lesson=lessons.find(l=>l.id==='arch07')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('Asynchronous Communication')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch07')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch07')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch07-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch07-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['Завершить с ошибкой'])
})

it('balances the two phases of queue recovery and preserves the first checkpoint reason',()=>{
 const remaining=120+(8-5)*10+(8-15)*10
 expect(tasks.find(t=>t.id==='arch07-v2-drain')?.correct).toEqual([String(remaining)])
 expect(tasks.find(t=>t.id==='arch07-v2-terminal')?.solution).toContain('INVALID_DATE')
})
