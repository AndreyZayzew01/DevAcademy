import {expect,it} from 'vitest'
import {tasks,learning,questions} from './index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {links} from '../../../knowledge/links'
import {loadLearningSection} from '../../../load-material'

it('keeps net03 links and the checkpoint aligned with the lesson',async()=>{
 lessonLearningSchema.parse(learning)
 expect(tasks).toHaveLength(10)
 expect(questions).toHaveLength(5)
 for(const task of tasks){
  taskLearningSchema.parse(task.learning)
  expect(task.learning?.prerequisites).toEqual(['net01','net02'])
  expect(task.learning!.solutionSteps.length).toBeGreaterThan(1)
  expect(new Set(task.learning!.hints).size).toBe(4)
  expect(links[task.id].length).toBeGreaterThan(0)
  if(task.correct)expect(task.options).toContain(task.correct[0])
 }
 for(const q of questions)questionLearningSchema.parse(q.learning)
 expect(tasks.filter(t=>t.learning?.mode==='checkpoint').map(t=>t.id)).toEqual(learning.checkpointTaskIds)
 for(let i=1;i<=5;i++)expect(links['net03-task-'+i]).toBeDefined()
 const examples=await loadLearningSection(learning.sectionFiles.examples!)
 for(const e of learning.workedExamples)expect(examples).toContain(e.title)
})

it('checks the subnet answers and IPv6 examples independently',()=>{
 const answer=(key:string)=>tasks.find(t=>t.id==='net03-v2-'+key)?.correct
 const size=2**(32-27)
 expect(answer('prefix')).toEqual(['10.6.9.'+Math.floor(205/size)*size+'/27'])
 const privateValues=tasks.find(t=>t.id==='net03-v2-private')!.options!.filter(a=>{
  const [first,second]=a.split('.').map(Number)
  return first===172&&second>=16&&second<=31
 })
 expect(privateValues).toEqual(answer('private'))
 const canonical=(s:string)=>new URL('http://['+s+']/').hostname
 expect(canonical('2001:0DB8:0000:0000:0000:0000:0000:00B0')).toBe('[2001:db8::b0]')
 expect(canonical('2001:db8::b1')).not.toBe(canonical('2001:db8::b0'))
 expect(canonical('2001:0db8:0000:0000:0001:0000:0000:000a')).toBe('[2001:db8::1:0:0:a]')
})
