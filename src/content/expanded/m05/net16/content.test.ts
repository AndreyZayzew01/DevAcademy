import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net16 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09','l05','net11','net12','net13','net14','net15'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net16-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('derives time bounds and shared refresh counts from the published inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net16-v2-'+key)!
 const numbers=(key:string)=>Array.from(get(key).learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 const [start,end]=numbers('time')
 expect(end-1).toBeGreaterThanOrEqual(start)
 expect(get('time').correct).toEqual([String(end-1)])
 const [nbf,exp,ms]=numbers('window')
 const t=ms/1000
 expect(get('window').correct).toEqual([t<nbf?'Ещё не действует':t>=exp?'Срок истёк':'Внутри интервала'])
 const [reads]=numbers('count')
 expect(get('count').correct).toEqual([String(reads+1+reads)])
})
