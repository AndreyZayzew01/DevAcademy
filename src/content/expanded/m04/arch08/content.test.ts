import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch08 keeps its original records and checks protocol recovery boundaries',async()=>{
 const lesson=lessons.find(l=>l.id==='arch08')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('Server-Sent Events')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch08')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch08')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch08-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch08-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['Запросить событие 42'])
})

it('reserves time for rendering and checks the inclusive recovery point',()=>{
 const interval=tasks.find(t=>t.id==='arch08-v2-limit')!
 expect(interval.correct).toEqual([(2000-200)+' мс'])
 expect(tasks.find(t=>t.id==='arch08-v2-gap')?.correct).toEqual(['Запросить событие '+(41+1)])
})
