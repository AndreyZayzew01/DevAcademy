import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net09 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net09-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('derives the request target, encoded size and missing row count',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net09-v2-'+key)!
 const url=new URL(get('line').learning!.input)
 expect(get('line').correct).toEqual(['GET '+url.pathname+url.search+' HTTP/1.1'])
 const object=get('size').learning!.input.split(' — ')[1]
 expect(get('size').correct).toEqual([String(new TextEncoder().encode(object).length)])
 const [total,headers,expected]=Array.from(get('count').learning!.input.matchAll(/\d+/g),m=>Number(m[0]))
 expect(get('count').correct).toEqual([String(expected-(total-headers))])
})
