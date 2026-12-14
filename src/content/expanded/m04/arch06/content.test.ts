import {calculateLatency} from '../../../../domain/architecture'
import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch06 keeps its original records and checks deadline arithmetic',async()=>{
 const lesson=lessons.find(l=>l.id==='arch06')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('Synchronous Communication')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch06')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch06')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch06-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch06-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['260 мс'])
})

it('matches the workshop model and uses completion times for staggered starts',async()=>{
 const {sequentialMs,parallelMs}=calculateLatency([35,80,115],[[35],[80,115]])
 const examples=await loadLearningSection('expanded/m04/arch06/examples.md')
 for(const ms of [sequentialMs,parallelMs,sequentialMs-parallelMs]) expect(examples).toContain(ms+' мс')
 expect(tasks.find(t=>t.id==='arch06-v2-join')?.correct).toEqual([Math.max(30+180,100+140)+20+' мс'])
})
