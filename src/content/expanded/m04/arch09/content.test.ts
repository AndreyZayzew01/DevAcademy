import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'

it('arch09 keeps its original records and checks gateway aggregation',async()=>{
 const lesson=lessons.find(l=>l.id==='arch09')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('API Gateway')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId==='arch09')
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId==='arch09')).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id==='arch09-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id==='arch09-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual(['История недоступна'])
})

it('checks branch duration and the release deadline for optional history',()=>{
 expect(tasks.find(t=>t.id==='arch09-v2-timing')?.correct).toEqual([30+Math.max(110,170)+20+' мс'])
 const solution=tasks.find(t=>t.id==='arch09-v2-deadline')!.solution
 for(const ms of [40+120,40+500,400-30])expect(solution).toContain(ms+' мс')
})
