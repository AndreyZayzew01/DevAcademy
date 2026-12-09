import {expect,it} from 'vitest'
import {queryPractice} from './practice-query'
import {boundaryTasks} from '../content/expanded/m02/l02'
import {emptyData} from './model'
import {beginLearningAttempt,recordLearningHelp,submitLearningAttempt} from './learning-progress'
it('combines mode, skill, hint, error and date filters using actual attempt evidence',()=>{
 const data=emptyData(),task=boundaryTasks[0],at='2026-12-08T01:00:00.000Z'
 data.learningProgress=beginLearningAttempt(data.learningProgress,task.id,at)
 data.learningProgress=recordLearningHelp(data.learningProgress,task.id,2,at)
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:task.id,lessonId:task.lessonId,answer:['wrong'],result:'incorrect',at,feedback:'Расхождение'})
 const params=new URLSearchParams({mode:'guided',skill:task.learning!.skills[0],help:'used',errors:'yes',after:'2026-12-08',sort:'recent'})
 expect(queryPractice(boundaryTasks,data,params).map(task=>task.id)).toEqual([task.id])
 params.set('help','none');expect(queryPractice(boundaryTasks,data,params)).toEqual([])
 params.delete('help');params.set('after','2026-12-09');expect(queryPractice(boundaryTasks,data,params)).toEqual([])
})
it('does not invent help information for old tasks and uses legacy incorrect evidence',()=>{
 const data=emptyData(),task=boundaryTasks[0]
 data.tasks[task.id]={answer:['x'],result:'incorrect'}
 expect(queryPractice([task],data,new URLSearchParams({errors:'yes'}))).toEqual([task])
 expect(queryPractice([task],data,new URLSearchParams({help:'none'}))).toEqual([])
})
it('includes a journal entry containing a comment without a category',()=>{
 const data=emptyData(),task=boundaryTasks[0],at='2026-12-08T01:00:00.000Z'
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:task.id,lessonId:task.lessonId,answer:['A'],result:'correct',at,feedback:'Да'})
 const id=data.learningProgress.attempts[task.id][0].id
 data.learningProgress.mistakeNotes[id]={category:'',comment:'Повторить аргументацию',updatedAt:at}
 expect(queryPractice([task],data,new URLSearchParams({errors:'yes'}))).toEqual([task])
})

it('selects new, retry, errors and assisted from real legacy and learning evidence',()=>{
 const data=emptyData(),pool=boundaryTasks.slice(0,4),at='2026-12-08T01:00:00.000Z'
 data.tasks[pool[0].id]={answer:['draft'],result:'saved'}
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:pool[1].id,lessonId:pool[1].lessonId,answer:['x'],result:'incorrect',at,feedback:'Нет'})
 data.learningProgress=beginLearningAttempt(data.learningProgress,pool[2].id,at)
 data.learningProgress=recordLearningHelp(data.learningProgress,pool[2].id,1,at)
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:pool[2].id,lessonId:pool[2].lessonId,answer:['x'],result:'correct',at,feedback:'Да'})
 const ids=(session:string)=>queryPractice(pool,data,new URLSearchParams({session})).map(t=>t.id)
 expect(ids('new')).toEqual([pool[3].id])
 expect(ids('retry')).toEqual(pool.slice(0,3).map(t=>t.id))
 expect(ids('errors')).toEqual([pool[1].id])
 expect(ids('assisted')).toEqual([pool[2].id])
})
it('weak topics require evidence, propagate to the same lesson and clear after an independent success',()=>{
 const data=emptyData(),pool=boundaryTasks.slice(0,3),at='2026-12-08T01:00:00.000Z'
 const params=new URLSearchParams({session:'weak'})
 expect(queryPractice(pool,data,params)).toEqual([])
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:pool[0].id,lessonId:pool[0].lessonId,answer:['x'],result:'incorrect',at,feedback:'Нет'})
 expect(queryPractice(pool,data,params)).toEqual(pool)
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:pool[0].id,lessonId:pool[0].lessonId,answer:['x'],result:'correct',at,feedback:'Да'})
 expect(queryPractice(pool,data,params)).toEqual([])
})
it('random ordering is stable and refreshable while live and cumulative retain catalog metadata',()=>{
 const pool=boundaryTasks,data=emptyData(),params=new URLSearchParams({session:'random',seed:'first'})
 const first=queryPractice(pool,data,params).map(t=>t.id)
 expect(queryPractice(pool,data,params).map(t=>t.id)).toEqual(first)
 expect(new Set(first)).toEqual(new Set(pool.map(t=>t.id)))
 params.set('seed','second');expect(queryPractice(pool,data,params).map(t=>t.id)).not.toEqual(first)
 expect(queryPractice(pool,data,new URLSearchParams({session:'live'}))).toEqual(pool.filter(t=>t.learning?.mode==='live-coding'))
 expect(queryPractice(pool,data,new URLSearchParams({session:'cumulative'}))).toEqual(pool.filter(t=>t.learning?.mode==='cumulative'))
})

it('weak topics use low confidence without treating saved or unattempted work as failure',()=>{
 const data=emptyData(),first=boundaryTasks[0],other={...boundaryTasks[1],lessonId:'other-lesson'},at='2026-12-08T01:00:00.000Z'
 data.tasks[other.id]={answer:['draft'],result:'saved'}
 data.learningProgress=submitLearningAttempt(data.learningProgress,{taskId:first.id,lessonId:first.lessonId,answer:['x'],result:'correct',at,feedback:'Да',confidence:2})
 const snapshot=JSON.stringify(data)
 expect(queryPractice([first,other],data,new URLSearchParams({session:'weak'}))).toEqual([first])
 expect(JSON.stringify(data)).toBe(snapshot)
})
it('session selection combines with existing topic and format filters',()=>{
 const data=emptyData(),pool=boundaryTasks,task=pool[0]
 const params=new URLSearchParams({session:'random',topic:task.lessonId,format:task.kind,mode:task.learning!.mode})
 expect(queryPractice(pool,data,params).map(t=>t.id).sort()).toEqual(pool.filter(t=>t.lessonId===task.lessonId&&t.kind===task.kind&&t.learning?.mode===task.learning?.mode).map(t=>t.id).sort())
})
it('assisted includes help in a current draft without inventing a submitted result',()=>{
 const data=emptyData(),task=boundaryTasks[0],at='2026-12-08T01:00:00.000Z'
 data.learningProgress=beginLearningAttempt(data.learningProgress,task.id,at)
 data.learningProgress=recordLearningHelp(data.learningProgress,task.id,1,at)
 expect(queryPractice([task],data,new URLSearchParams({session:'assisted'}))).toEqual([task])
 expect(data.tasks[task.id]).toBeUndefined()
 expect(data.learningProgress.attempts[task.id]).toBeUndefined()
})
it('an explicitly begun empty session counts as started without page-view progress',()=>{
 const data=emptyData(),task=boundaryTasks[0],at='2026-12-08T01:00:00.000Z'
 expect(queryPractice([task],data,new URLSearchParams({session:'new'}))).toEqual([task])
 data.learningProgress=beginLearningAttempt(data.learningProgress,task.id,at)
 expect(queryPractice([task],data,new URLSearchParams({session:'new'}))).toEqual([])
 expect(queryPractice([task],data,new URLSearchParams({session:'retry'}))).toEqual([task])
})
