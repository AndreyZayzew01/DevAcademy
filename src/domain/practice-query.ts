import type {Task} from '../content/types'
import type {UserData} from './model'

/** Missing legacy provenance stays unknown: an old correct answer is not evidence of no help. */
export function queryPractice(tasks:Task[],data:UserData,params:URLSearchParams):Task[]{
 const latest=(id:string)=>data.learningProgress.attempts[id]?.[0]
 const lastAt=(id:string)=>latest(id)?.at??data.tasks[id]?.attempts?.[0]?.at??''
 const filtered=tasks.filter(task=>{
  const meta=task.learning,attempts=data.learningProgress.attempts[task.id]??[],entry=latest(task.id)
  const mode=params.get('mode'),skill=params.get('skill'),tech=params.get('technology'),format=params.get('format'),topic=params.get('topic'),help=params.get('help'),after=params.get('after')
  return (!mode||meta?.mode===mode)&&(!skill||meta?.skills.includes(skill))&&(!tech||meta?.technologies.includes(tech))&&(!format||task.kind===format)&&(!topic||task.lessonId===topic)
   &&(!params.get('errors')||data.tasks[task.id]?.result==='incorrect'||attempts.some(item=>item.result==='incorrect')||attempts.some(item=>!!data.learningProgress.mistakeNotes[item.id]?.category||!!data.learningProgress.mistakeNotes[item.id]?.comment))
   &&(!help||(help==='used'?attempts.some(item=>item.assistance!=='none'):help==='reference'?!!data.learningProgress.referenceViews[task.id]:help==='unknown'?!entry:!!entry&&entry.assistance==='none'&&!entry.referencePreviouslyViewed))
   &&(!after||lastAt(task.id).slice(0,10)>=after)
 })
 return params.get('sort')==='recent'?[...filtered].sort((a,b)=>lastAt(b.id).localeCompare(lastAt(a.id))):filtered
}
