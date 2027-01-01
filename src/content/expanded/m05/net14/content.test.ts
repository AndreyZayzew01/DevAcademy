import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net14 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04','net05','net06','net07','net08','net09','l05','net11','net12','net13'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net14-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('checks the example names and timestamps from the published tasks',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net14-v2-'+key)!
 const input=(key:string)=>get(key).learning!.input
 const suffix=input('name').split('*.')[1].split('. ')[0]
 const matches=get('name').options!.filter(s=>s.split('.').slice(1).join('.')===suffix)
 expect(matches).toHaveLength(1)
 expect(get('name').correct).toEqual(matches)
 const dates=(key:string)=>Array.from(input(key).matchAll(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+]\d{2}:\d{2})/g),m=>Date.parse(m[0]))
 const [a,b,t]=dates('time')
 expect(t).toBe(b)
 expect(get('time').correct).toEqual([t<a?'Ещё не действует':t>b?'Истёк':'В пределах срока'])
 const [l1,l2,i1,i2,at]=dates('both')
 expect(l1<=at&&at<=l2).toBe(true)
 expect(i1<=at&&at<=i2).toBe(false)
 expect(get('both').correct).toEqual(['Только промежуточный'])
})
