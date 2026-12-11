import type {Task} from '../content/types'
import type {UserData} from './model'

export const practiceSelections:Record<string,string>={new:'Новые задачи',retry:'Повторить начатое',errors:'Работа над ошибками',assisted:'После помощи',weak:'Слабые темы',random:'Случайный порядок',interview:'Собеседование',live:'Live Coding — написание кода',cumulative:'Накопительная практика'}
export const weakPracticeExplanation='Учебная эвристика: тема попадает в подборку, если последняя попытка хотя бы одной задачи ошибочна, использовала помощь, опиралась на ранее изученный эталон или имеет самооценку уверенности 0–2 из 5. У старых записей учитывается только явная ошибка. Новые темы без попыток не считаются слабыми; это не прогноз забывания.'

function rank(value:string){let hash=2166136261;for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}return hash>>>0}
/** Missing legacy provenance stays unknown: an old correct answer is not evidence of no help. */
export type PracticePreview=Pick<Task,'id'|'lessonId'> & {kind:string;learning?:{mode:string;skills:string[];technologies:string[]}}
export function queryPractice<T extends PracticePreview>(tasks:T[],data:UserData,params:URLSearchParams):T[]{
 const latest=(id:string)=>data.learningProgress.attempts[id]?.[0]
 const lastAt=(id:string)=>latest(id)?.at??data.tasks[id]?.attempts?.[0]?.at??''
 const hasErrors=(id:string)=>data.tasks[id]?.result==='incorrect'||(data.learningProgress.attempts[id]??[]).some(item=>item.result==='incorrect'||!!data.learningProgress.mistakeNotes[item.id]?.category||!!data.learningProgress.mistakeNotes[item.id]?.comment)
 const assisted=(id:string)=>!!data.learningProgress.referenceViews[id]||!!data.learningProgress.active[id]?.hintLevels.length||!!data.learningProgress.active[id]?.solutionViewed||(data.learningProgress.attempts[id]??[]).some(item=>item.assistance!=='none'||item.referencePreviouslyViewed)
 const started=(id:string)=>!!data.tasks[id]||!!latest(id)||!!data.learningProgress.active[id]
 const weakLessons=new Set(tasks.filter(task=>{const entry=latest(task.id);return entry?entry.result==='incorrect'||entry.assistance!=='none'||entry.referencePreviouslyViewed||(entry.confidence!==undefined&&entry.confidence<=2):data.tasks[task.id]?.result==='incorrect'}).map(task=>task.lessonId))
 const session=params.get('session')
 const filtered=tasks.filter(task=>{
  const meta=task.learning,entry=latest(task.id)
  const mode=params.get('mode'),skill=params.get('skill'),tech=params.get('technology'),format=params.get('format'),topic=params.get('topic'),help=params.get('help'),after=params.get('after')
  const matchesSession=!session||session==='random'||session==='interview'||(session==='new'?!started(task.id):session==='retry'?started(task.id):session==='errors'?hasErrors(task.id):session==='assisted'?assisted(task.id):session==='weak'?weakLessons.has(task.lessonId):session==='live'?meta?.mode==='live-coding':session==='cumulative'?meta?.mode==='cumulative':true)
  return matchesSession&&(!mode||meta?.mode===mode)&&(!skill||meta?.skills.includes(skill))&&(!tech||meta?.technologies.includes(tech))&&(!format||task.kind===format)&&(!topic||task.lessonId===topic)
   &&(!params.get('errors')||hasErrors(task.id))
   &&(!help||(help==='used'?(data.learningProgress.attempts[task.id]??[]).some(item=>item.assistance!=='none'):help==='reference'?!!data.learningProgress.referenceViews[task.id]:help==='unknown'?!entry:!!entry&&entry.assistance==='none'&&!entry.referencePreviouslyViewed))
   &&(!after||lastAt(task.id).slice(0,10)>=after)
 })
 if(session==='random'){const seed=params.get('seed')??'0';return [...filtered].sort((a,b)=>rank(seed+':'+a.id)-rank(seed+':'+b.id)||a.id.localeCompare(b.id))}
 return params.get('sort')==='recent'?[...filtered].sort((a,b)=>lastAt(b.id).localeCompare(lastAt(a.id))):filtered
}
