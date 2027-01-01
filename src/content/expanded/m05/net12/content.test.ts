import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net12 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09','l05','net11'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net12-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('checks the two offered formats and remaining freshness from the published inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net12-v2-'+key)!
 for(const key of ['weight','specific']){
  const header=get(key).learning!.input.split('Accept: ')[1].split('. Стенд')[0]
  const weights=new Map(header.split(', ').map(entry=>{
   const [type,q='1']=entry.split(';q=')
   return [type,Number(q)] as const
  }))
  const csv=weights.get('text/csv')??weights.get('text/*')!
  const json=weights.get('application/json')!
  expect(csv).not.toBe(json)
  expect(get(key).correct).toEqual([csv>json?'text/csv':'application/json'])
 }
 const [ttl,age,elapsed]=Array.from(get('fresh').learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 expect(get('fresh').correct).toEqual([String(Math.max(0,ttl-age-elapsed))])
})
