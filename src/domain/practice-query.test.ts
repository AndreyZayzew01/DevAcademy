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
