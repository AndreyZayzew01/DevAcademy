import {evaluateTopology} from '../../../../domain/architecture-topology'
import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch04 keeps its original records and checks rolling release compatibility',async()=>{
 const lesson=lessons.find(l=>l.id==='arch04')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('Modular Monolith')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch04')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch04')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch04-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch04-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['Сначала расширить схему'])
})

it('checks connection deficit at peak and the scope of the simulated outage',async()=>{
 const capacity=tasks.find(t=>t.id==='arch04-v2-capacity')!
 const peak=(4+1)*20+16
 expect(capacity.correct).toEqual([String(peak-100)])
 const examples=await loadLearningSection('expanded/m04/arch04/examples.md')
 expect(examples).toContain('отказ уведомлений и чтение каталога')
 expect(evaluateTopology('monolith','notification','catalog-read').status).toBe('failed')
 expect(evaluateTopology('services','notification','catalog-read').status).toBe('completed')
})
