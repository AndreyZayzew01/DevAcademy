import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net13 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09','l05','net11','net12'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net13-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('checks encoded size, decoded form and upload excess using published inputs',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net13-v2-'+key)!
 const input=(key:string)=>get(key).learning!.input
 expect(get('bytes').correct).toEqual([String(new TextEncoder().encode(input('bytes')).length)])
 const form=new URLSearchParams(input('pairs'))
 expect(get('pairs').correct).toEqual([form.get('q')])
 expect(form.getAll('tag')).toEqual(['a','b'])
 const [a,b,title,overhead,limit]=Array.from(input('limit').matchAll(/\d+/g),m=>Number(m[0]))
 expect(get('limit').correct).toEqual([String(a+b+title+overhead-limit)])
})
