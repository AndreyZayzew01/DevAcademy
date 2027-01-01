import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net11 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09','l05'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net11-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('derives fallback, remaining delay and error share from task inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net11-v2-'+key)!
 const values=(key:string)=>Array.from(get(key).learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 const [unknown]=values('class')
 expect(get('class').correct).toEqual([String(Math.floor(unknown/100)*100)])
 const [,delay,elapsed]=values('delay')
 expect(get('delay').correct).toEqual([String(Math.max(0,delay-elapsed))])
 const final=values('share').filter(n=>n>=200&&n<=599)
 expect(get('share').correct).toEqual([String(100*final.filter(n=>n>=500).length/final.length)])
})
