import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net08 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net08-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('derives the intervals and join time from task inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net08-v2-'+key)!
 const values=(key:string)=>Array.from(get(key).learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 const [start,first]=values('wait')
 const [,begin,end]=values('body')
 const [price,currency,,paint]=values('critical')
 expect(get('wait').correct).toEqual([(first-start)+' мс'])
 expect(get('body').correct).toEqual([(end-begin)+' мс'])
 expect(get('critical').correct).toEqual([(Math.max(price,currency)+paint)+' мс'])
})
