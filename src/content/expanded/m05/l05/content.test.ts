import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps l05 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net10-task-'+i]).toBeDefined()
 for(let i=1;i<=3;i++)expect(links['t05-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('checks repeated array updates and the protected debit',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='l05-v2-'+key)!
 const values=(key:string)=>Array.from(get(key).learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 const tags=Array(values('append')[0]).fill('qa')
 for(let i=0;i<2;i++)tags.push('web')
 expect(get('append').correct).toEqual([String(tags.length)])
 const [before,after]=values('merge')
 let profile={phones:Array(before)}
 for(let i=0;i<2;i++)profile={...profile,phones:Array(after)}
 expect(get('merge').correct).toEqual([String(profile.phones.length)])
 const [initial,amount]=values('ledger')
 expect(get('ledger').correct).toEqual([String(initial-amount)])
})
