import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net05 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02','net03','net04'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net05-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})



it('checks DNS keys against the time values and the host in the exercise',()=>{
 const get=(key:string)=>tasks.find(t=>t.id==='net05-v2-'+key)!
 const times=(key:string)=>Array.from(get(key).learning!.input.matchAll(/(\d+) с(?=[ .,])/g),m=>Number(m[1]))
 const [start,ttl,forward,now]=times('ttl')
 expect(get('ttl').correct).toEqual([(ttl-(forward-start)-(now-forward))+' с'])
 const [received,soa,minimum,,checked]=times('negative')
 expect(get('negative').correct).toEqual([(Math.min(soa,minimum)-(checked-received))+' секунд'])
 const url=get('query').learning!.input.split(' ').find(x=>x.startsWith('https://'))!
 expect(get('query').correct).toEqual([new URL(url).hostname+'. AAAA'])
})
