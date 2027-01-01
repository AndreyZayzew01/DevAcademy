import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net06 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net06-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})




it('derives the three formal answers from the published inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net06-v2-'+key)!
 const numbers=(key:string)=>Array.from(get(key).learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 const [syn]=numbers('syn')
 expect(get('syn').correct).toEqual([String(syn+1)])
 const [start,a,b,c,d]=numbers('gap')
 let ack=start
 while((ack>=a&&ack<=b)||(ack>=c&&ack<=d))ack++
 expect(get('gap').correct).toEqual([String(ack)])
 const [rwnd,cwnd,f]=numbers('window')
 expect(get('window').correct).toEqual([Math.max(0,Math.min(rwnd-f,cwnd-f))+' байт'])
})
