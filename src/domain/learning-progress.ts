import {z} from 'zod'
const safeId=z.string().min(1).max(240).refine(value=>!(value in Object.prototype)&&value!=='prototype')
const timestamp=z.iso.datetime({offset:true})
const answer=z.array(z.string().max(50000)).max(40)
const hintLevel=z.number().int().min(1).max(4)
const activeSchema=z.object({id:safeId,startedAt:timestamp,noHints:z.boolean(),hintLevels:z.array(hintLevel).max(4),solutionViewed:z.boolean(),referencePreviouslyViewed:z.boolean(),answer,closed:z.boolean()})
const attemptSchema=z.object({id:safeId,sessionId:safeId,taskId:safeId,lessonId:safeId,at:timestamp,startedAt:timestamp,answer,result:z.enum(['correct','incorrect','saved','self-checked']),source:z.enum(['objective','self-assessment','draft']),assistance:z.enum(['none','minor-help','major-help','reference-studied']),hintLevels:z.array(hintLevel).max(4),solutionViewed:z.boolean(),referencePreviouslyViewed:z.boolean(),noHints:z.boolean(),feedback:z.string().max(10000),expected:z.string().max(50000).optional(),confidence:z.number().int().min(0).max(5).optional()})
const step=z.object({
 id:safeId,rule:z.string().max(240),fact:z.string().max(10000),why:z.string().max(10000),
 result:z.string().max(10000),next:z.string().max(10000),question:z.string().max(10000)
})
export const knowledgeSchema=z.object({
 bookmark:z.array(safeId),review:z.array(safeId),studied:z.array(safeId),
 chains:z.record(safeId,z.array(step))
})
export type KnowledgeState=z.infer<typeof knowledgeSchema>
export const emptyKnowledge:KnowledgeState={bookmark:[],review:[],studied:[],chains:{}}
export const learningProgressSchema=z.object({knowledge:knowledgeSchema.optional(),active:z.record(safeId,activeSchema),attempts:z.record(safeId,z.array(attemptSchema)),referenceViews:z.record(safeId,timestamp),mistakeNotes:z.record(safeId,z.object({category:z.string().max(120),comment:z.string().max(10000),updatedAt:timestamp})),reading:z.record(safeId,z.object({section:z.string().max(80),scrollTop:z.number().finite().nonnegative(),updatedAt:timestamp}))})
export type LearningProgress=z.infer<typeof learningProgressSchema>
export type LearningAttempt=z.infer<typeof attemptSchema>
export function emptyLearningProgress():LearningProgress{return {active:{},attempts:{},referenceViews:{},mistakeNotes:{},reading:{}}}
export function beginLearningAttempt(data:LearningProgress,taskId:string,at:string,noHints=false,sessionId:string=crypto.randomUUID()):LearningProgress{
 safeId.parse(taskId);timestamp.parse(at)
 const active={id:sessionId,startedAt:at,noHints,hintLevels:[],solutionViewed:false,referencePreviouslyViewed:Boolean(data.referenceViews[taskId]),answer:[...(data.active[taskId]?.answer??[])],closed:false}
 return {...data,active:{...data.active,[taskId]:active}}
}
// Only an explicit new-session command resets assistance. Resubmission can retain visible hints.
function prepared(data:LearningProgress,taskId:string,at:string,sessionId?:string){return !data.active[taskId]?beginLearningAttempt(data,taskId,at,false,sessionId):data}
export function recordLearningDraft(data:LearningProgress,taskId:string,value:string[],at:string,sessionId?:string):LearningProgress{
 const next=prepared(data,taskId,at,sessionId);answer.parse(value)
 return {...next,active:{...next.active,[taskId]:{...next.active[taskId],answer:[...value]}}}
}
export function recordLearningHelp(data:LearningProgress,taskId:string,kind:1|2|3|4|'solution',at:string,sessionId?:string):LearningProgress{
 const next=prepared(data,taskId,at,sessionId),current=next.active[taskId]
 if(current.noHints)throw new Error('В режиме без подсказок помощь недоступна; начните отдельную учебную попытку')
 if(kind!=='solution')hintLevel.parse(kind)
 return {...next,referenceViews:kind==='solution'?{...next.referenceViews,[taskId]:at}:next.referenceViews,active:{...next.active,[taskId]:{...current,solutionViewed:current.solutionViewed||kind==='solution',hintLevels:kind==='solution'?current.hintLevels:[...new Set([...current.hintLevels,kind])].sort()}}}
}
export interface LearningSubmission {taskId:string;lessonId:string;answer:string[];result:LearningAttempt['result'];at:string;feedback:string;expected?:string;confidence?:number;id?:string;sessionId?:string}
export function submitLearningAttempt(data:LearningProgress,input:LearningSubmission):LearningProgress{
 const next=prepared(data,input.taskId,input.at,input.sessionId),active=next.active[input.taskId]
 const entry=attemptSchema.parse({...input,id:input.id??crypto.randomUUID(),sessionId:active.id,startedAt:active.startedAt,noHints:active.noHints,hintLevels:[...active.hintLevels],solutionViewed:active.solutionViewed,referencePreviouslyViewed:active.referencePreviouslyViewed,source:input.result==='correct'||input.result==='incorrect'?'objective':input.result==='self-checked'?'self-assessment':'draft',assistance:active.solutionViewed?'reference-studied':active.hintLevels.some(level=>level>=3)?'major-help':active.hintLevels.length?'minor-help':'none'})
 return {...next,active:{...next.active,[input.taskId]:{...active,answer:[...input.answer],closed:input.result!=='saved'}},attempts:{...next.attempts,[input.taskId]:[entry,...next.attempts[input.taskId]??[]]}}
}
export function learningAttemptLabel(attempt:LearningAttempt){
 if(attempt.result==='incorrect')return 'Не решено: есть расхождение с формальным ключом'
 if(attempt.result==='saved')return 'Ответ сохранён; выполнение не подтверждено'
 const help=attempt.assistance==='reference-studied'?'после изучения эталона':attempt.assistance==='major-help'?'с существенной помощью':attempt.assistance==='minor-help'?'с небольшой подсказкой':attempt.referencePreviouslyViewed?'без текущих подсказок; эталон изучался ранее':'без зарегистрированной помощи'
 return `${attempt.source==='self-assessment'?'Самооценка':'Объективно сверено'}: ${help}`
}
