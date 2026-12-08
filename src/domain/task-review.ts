import type {UserData} from './model'
export interface ReviewTask {id:string;lessonId:string;title:string;level:string}
/** Explicit educational policy, not a model of forgetting or a prediction of interview performance. */
export function buildTaskReview(tasks:ReviewTask[],data:UserData,now=new Date().toISOString()){
 const result=tasks.flatMap(task=>{
  const attempt=data.learningProgress.attempts[task.id]?.[0]
  if(!attempt)return []
  const reasons:string[]=[];let intervalDays=7,priority=0
  if(attempt.result==='saved'){intervalDays=0;priority=5;reasons.push('Черновик: выполнение не подтверждено')}
  else if(attempt.result==='incorrect'){intervalDays=1;priority=4;reasons.push('Есть расхождение с формальным ключом')}
  else if(attempt.assistance==='reference-studied'||attempt.assistance==='major-help'){intervalDays=1;priority=3;reasons.push('Использована существенная помощь или эталон')}
  else if(attempt.source==='self-assessment'){intervalDays=3;priority=2;reasons.push('Открытый ответ оценён самостоятельно')}
  else if(attempt.assistance==='minor-help'){intervalDays=3;priority=2;reasons.push('Использована небольшая помощь')}
  else if(attempt.referencePreviouslyViewed){intervalDays=3;priority=2;reasons.push('Эталон изучался ранее')}
  else reasons.push('Последний ответ сверён с ключом без зарегистрированной помощи')
  if(attempt.confidence!==undefined){reasons.push(`Уверенность ${attempt.confidence}/5 — собственная оценка`);if(attempt.confidence<=2){intervalDays=Math.min(intervalDays,1);priority=Math.max(priority,3)}}
  if(task.level==='Middle+'||task.level==='Senior / Advanced'){intervalDays=Math.min(intervalDays,3);reasons.push('Сложная задача: интервал ограничен тремя днями')}
  const dueAt=new Date(Date.parse(attempt.at)+intervalDays*86400000).toISOString()
  return [{taskId:task.id,lessonId:task.lessonId,title:task.title,level:task.level,attempt,dueAt,intervalDays,due:Date.parse(dueAt)<=Date.parse(now),reasons,priority}]
 })
 return result.sort((a,b)=>Number(b.due)-Number(a.due)||b.priority-a.priority||a.dueAt.localeCompare(b.dueAt)||a.taskId.localeCompare(b.taskId))
}
