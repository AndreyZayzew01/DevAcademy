import { Input, Select } from '@/shared/ui'
import {lessons,tasks} from '@/content/catalog-summary'
import { taskLabel, practiceModeLabels as practiceModes,skillLabels } from '@/entities/task'
export {practiceModeLabels as practiceModes} from '@/entities/task'

export function PracticeFilters({params,change}:{params:URLSearchParams;change:(key:string,value:string)=>void}){
 const skills=[...new Set(tasks.flatMap(task=>task.learning?.skills??[]))].sort()
 const technologies=[...new Set(tasks.flatMap(task=>task.learning?.technologies??[]))].sort()
 const select=(key:string,label:string,options:[string,string][]) => <label className="study-field" key={key}>{label}<Select value={params.get(key)??''} onChange={event=>change(key,event.target.value)}><option value="">Все</option>{options.map(([value,title])=><option key={value} value={value}>{title}</option>)}</Select></label>
 return <div className="study-filter-grid">
  {select('topic','Тема',lessons.filter(lesson=>tasks.some(task=>task.lessonId===lesson.id)&&(!params.get('module')||lesson.moduleId===params.get('module'))).map(lesson=>[lesson.id,lesson.title]))}
  {select('mode','Режим практики',Object.entries(practiceModes))}
  {select('format','Формат задания',[...new Set(tasks.map(task=>task.kind))].map(kind=>[kind,taskLabel(kind)]))}
  {select('skill','Навык',skills.map(skill=>[skill,skillLabels[skill]??skill]))}
  {select('technology','Технология',technologies.map(tech=>[tech,tech]))}
  {select('help','Использование помощи',[['used','С подсказками'],['reference','Эталон просмотрен'],['none','Без помощи, по новой истории'],['unknown','Происхождение неизвестно']])}
  {select('errors','Ошибки',[['yes','Есть ошибки или записи в журнале']])}
  {select('sort','Порядок',[['recent','Последние попытки сначала']])}
  <label className="study-field">Попытка начиная с даты (UTC)<Input type="date" value={params.get('after')??''} onChange={event=>change('after',event.target.value)}/></label>
 </div>
}
