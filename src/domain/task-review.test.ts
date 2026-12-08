import {it,expect} from 'vitest'
import {buildTaskReview} from './task-review'
import {emptyData} from './model'
import {recordLearningHelp,submitLearningAttempt} from './learning-progress'
const at='2026-12-08T00:00:00.000Z',tasks=[{id:'task',lessonId:'net17',title:'CORS',level:'Middle'}]
it('uses explicit results, assistance and confidence without treating a saved draft as a pass',()=>{
 const data=emptyData()
 data.learningProgress=recordLearningHelp(data.learningProgress,'task',3,at)
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:'task',lessonId:'net17',answer:['A'],result:'correct',confidence:1,at,feedback:'Ключ'})
 const rows=buildTaskReview(tasks,data,'2026-12-09T01:00:00.000Z')
 expect(rows[0]).toMatchObject({taskId:'task',due:true,dueAt:'2026-12-09T00:00:00.000Z',intervalDays:1})
 expect(rows[0].reasons.join(' ')).toContain('помощь');expect(rows[0].reasons.join(' ')).toContain('Уверенность 1/5')
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:'task',lessonId:'net17',answer:['draft'],result:'saved',at,feedback:'Черновик'})
 expect(buildTaskReview(tasks,data,at)[0]).toMatchObject({due:true,intervalDays:0})
})
it('does not invent task schedules or assistance for legacy answers and never mutates history',()=>{
 const data=emptyData();data.tasks.task={answer:['A'],result:'correct'}
 expect(buildTaskReview(tasks,data,at)).toEqual([])
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:'task',lessonId:'net17',answer:['A'],result:'correct',at,feedback:'Ключ'})
 const before=structuredClone(data)
 expect(buildTaskReview(tasks,data,at)[0]).toMatchObject({due:false,intervalDays:7})
 expect(data).toEqual(before)
})
