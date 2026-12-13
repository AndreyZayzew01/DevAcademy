import type {Lesson,Task,Question,Topic} from './types'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from './learning-schema.ts'

export interface AuditCatalog {
 modules: {id:string;title:string;prerequisites?:string[];related?:string[]}[]
 topics: Topic[]
 lessons: Lesson[]
 tasks: Task[]
 questions: Question[]
}
export interface AuditIssue {severity:'error'|'warning'|'review';code:string;id:string;message:string}
function distribution(values:string[]){return Object.fromEntries([...new Set(values)].sort().map(value=>[value,values.filter(item=>item===value).length]))}
const objectiveKinds=new Set(['single','multiple','classification'])
const writingKinds=new Set(['code','api-test','unit-test','playwright','sql'])
const prose=(text:string)=>text.replace(/```[\s\S]*?```/g,'').replace(/~~~[\s\S]*?~~~/g,'')
function paragraphKeys(markdown:string){return prose(markdown).split(/\r?\n\s*\r?\n/).map(part=>part.replace(/\s+/g,' ').trim().toLocaleLowerCase('ru')).filter(part=>part.length>=180&&!/^(первоисточники|источники|https?:)/i.test(part))}

/** Structural observations only. Neither word count nor a passing schema proves educational quality. */
export function auditContent(catalog:AuditCatalog){
 const issues:AuditIssue[]=[],ids=new Set<string>(),lessonIds=new Set(catalog.lessons.map(row=>row.id)),moduleIds=new Set(catalog.modules.map(row=>row.id)),topicIds=new Map(catalog.topics.map(row=>[row.id,row])),taskIds=new Set(catalog.tasks.map(row=>row.id)),questionIds=new Set(catalog.questions.map(row=>row.id))
 const add=(severity:AuditIssue['severity'],code:string,id:string,message:string)=>issues.push({severity,code,id,message})
 for(const row of [...catalog.modules,...catalog.topics,...catalog.lessons,...catalog.tasks,...catalog.questions]){
  if(typeof row.id!=='string'||!row.id.trim())add('error','missing-id',String(row.id),'Отсутствует стабильный ID')
  else if(ids.has(row.id))add('error','duplicate-id',row.id,'ID повторяется в каталоге')
  else ids.add(row.id)
 }
 for(const module of catalog.modules)for(const id of [...module.prerequisites??[],...module.related??[]])if(!moduleIds.has(id)||id===module.id)add('error','broken-module-reference',module.id,`Неверная связь с модулем ${id}`)
 for(const topic of catalog.topics)if(!moduleIds.has(topic.moduleId))add('error','missing-module',topic.id,`Модуль ${topic.moduleId} не существует`)
 for(const item of [...catalog.tasks,...catalog.questions])if(!lessonIds.has(item.lessonId))add('error','missing-lesson',item.id,`Урок ${item.lessonId} не существует`)
 for(const task of catalog.tasks){if(!task.solution?.trim())add('error','missing-solution',task.id,'Нет решения');if(!task.criteria?.length)add('error','missing-criteria',task.id,'Нет критериев');if(!task.prompt?.trim())add('error','missing-task-prompt',task.id,'Нет условия')}
 for(const question of catalog.questions){if(!question.answer?.trim())add('error','missing-interview-answer',question.id,'Нет ответа интервью');if(!question.criteria?.length)add('error','missing-criteria',question.id,'Нет критериев интервью')}
 for(const item of [...catalog.lessons,...catalog.tasks,...catalog.questions]){
  if(!item.learning)continue
  const schema='markdown' in item?lessonLearningSchema:'prompt' in item?taskLearningSchema:questionLearningSchema
  const parsed=schema.safeParse(item.learning)
  if(!parsed.success)add('error','invalid-learning-metadata',item.id,parsed.error.issues.map(issue=>`${issue.path.join('.')}: ${issue.message}`).join('; '))
  const refs=[...('prerequisites' in item.learning?item.learning.prerequisites:[]),...('relatedLessonIds' in item.learning?item.learning.relatedLessonIds:[])]
  for(const id of refs)if(!lessonIds.has(id))add('error','broken-learning-reference',item.id,`Урок ${id} отсутствует`)
  if('checkpointTaskIds' in item.learning){
   for(const id of item.learning.checkpointTaskIds){const task=catalog.tasks.find(task=>task.id===id);if(!task||task.lessonId!==item.id||task.learning?.mode!=='checkpoint')add('error','broken-checkpoint-reference',item.id,`Задача ${id} не принадлежит контрольной этой темы`)}
   const exampleIds=new Set<string>()
   for(const example of item.learning.workedExamples){if(exampleIds.has(example.id))add('error','duplicate-example-id',item.id,example.id);exampleIds.add(example.id);if(!Object.values(item.learning.sectionFiles).includes(example.sectionFile))add('error','broken-example-reference',item.id,example.sectionFile)}
  }
 }
 const paragraphs=new Map<string,Set<string>>()
 for(const lesson of catalog.lessons)for(const key of paragraphKeys(lesson.markdown)){const entries=paragraphs.get(key)??new Set<string>();entries.add(lesson.id);paragraphs.set(key,entries)}
 const lessons=catalog.lessons.map(lesson=>{
  const text=lesson.markdown??'',plain=prose(text),pool=catalog.tasks.filter(task=>task.lessonId===lesson.id),questions=catalog.questions.filter(question=>question.lessonId===lesson.id)
  const exampleSections=(plain.match(/^#{2,4}\s+(?:разбор\s+\d+\.|(?:(?:Разобранный|Практический)\s+)?(?:пример|сценарий|кейс)(?:\s|:|\d))/gim)??[]).length
  const sources=[...new Set(text.match(/https?:\/\/[^\s)<>"`]+/g)??[])]
  const repeated=paragraphKeys(text).filter(key=>(paragraphs.get(key)?.size??0)>1)
  if(!moduleIds.has(lesson.moduleId))add('error','missing-module',lesson.id,`Модуль ${lesson.moduleId} не существует`)
  if(topicIds.get(lesson.topicId)?.moduleId!==lesson.moduleId)add('error','missing-topic',lesson.id,`Тема ${lesson.topicId} отсутствует либо относится к другому модулю`)
  if(!lesson.description?.trim())add('warning','missing-learning-goal',lesson.id,'Нет описанной цели; требуется предметная проверка формулировки')
  if(!plain.replace(/^#+\s.*$/gm,'').trim())add('error','empty-lecture',lesson.id,'Нет текста лекции')
  if(!sources.length)add('warning','missing-sources',lesson.id,'Не найдены внешние источники; проверить необходимость первоисточников')
  if(!exampleSections)add('review','missing-examples',lesson.id,'Не распознаны разделы примеров; проверить вручную, это не доказательство отсутствия примеров')
  if(pool.length<15)add('review','practice-below-guideline',lesson.id,`${pool.length} заданий; проверить разные аспекты темы и применимость ориентира 15–25`)
  if(questions.length<10)add('review','interview-below-guideline',lesson.id,`${questions.length} вопросов; проверить применимость ориентира 10–15`)
  if(repeated.length)add('review','repeated-paragraph',lesson.id,`${repeated.length} дословных длинных абзацев встречаются в других уроках; повторы могут быть обоснованы контекстом`)
  if(/\b(?:TODO|TBD|FIXME)\b|\[заполнить\]|раздел\s+в\s+разработке/i.test(text))add('review','unfinished-marker',lesson.id,'Найден marker незавершённости; проверить в контексте')
  for(const match of text.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)){
   let link:string;try{link=decodeURIComponent(match[1]).split('#')[0]}catch{add('error','invalid-link',lesson.id,match[1]);continue}
   const path=link.split('?')[0],lessonMatch=path.match(/^\/lessons\/([^/]+)$/),moduleMatch=path.match(/^\/modules\/([^/]+)/)
   if(lessonMatch&&!lessonIds.has(lessonMatch[1]))add('error','broken-lesson-link',lesson.id,link)
   if(moduleMatch&&!moduleIds.has(moduleMatch[1]))add('error','broken-module-link',lesson.id,link)
   if(path==='/practice'||path==='/questions'){const id=new URLSearchParams(link.split('?')[1]??'').get('id');if(id&&!(path==='/practice'?taskIds:questionIds).has(id))add('error','broken-exercise-link',lesson.id,link)}
  }
  const extended=pool as (Task&{learning?:{mode?:string}})[]
  return {id:lesson.id,moduleId:lesson.moduleId,title:lesson.title,proseWords:(plain.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)??[]).length,exampleSections,codeBlocks:(text.match(/^```(?:javascript|typescript|js|ts|sql|http|json|ya?ml|sh|bash|powershell)\b/gim)??[]).length,diagrams:(text.match(/^```(?:diagram|mermaid)\b/gim)??[]).length,taskCount:pool.length,objectiveTasks:pool.filter(task=>objectiveKinds.has(task.kind)).length,codeWritingTasks:pool.filter(task=>writingKinds.has(task.kind)).length,explicitIndependentTasks:extended.filter(task=>task.learning?.mode==='independent').length,unclassifiedPracticeModes:extended.filter(task=>!task.learning?.mode).length,questionCount:questions.length,sourceCount:sources.length,hasAdvancedSection:/^#{2,4}\s+.*(?:advanced|углубл|технические детали)/im.test(plain),hasTopicCheck:/^#{2,4}\s+.*(?:контрольная работа|контроль темы)/im.test(plain),hasSummary:/^#{2,4}\s+.*(?:конспект|шпаргалка|итог)/im.test(plain),taskLevels:distribution(pool.map(task=>task.level)),taskFormats:distribution(pool.map(task=>task.kind)),repeatedParagraphs:repeated.length,reviewStatus:'manual-review-required' as const,declaredReviewStatus:lesson.learning?.review.status??'unrecorded',declaredReviewAt:lesson.learning?.review.at??null,technicalReview:'not-performed-by-auditor' as const}
 })
 return {summary:{modulesWithLessons:new Set(lessons.map(lesson=>lesson.moduleId)).size,lessons:lessons.length,tasks:catalog.tasks.length,questions:catalog.questions.length,proseWords:lessons.reduce((sum,lesson)=>sum+lesson.proseWords,0),exampleSections:lessons.reduce((sum,lesson)=>sum+lesson.exampleSections,0),errors:issues.filter(issue=>issue.severity==='error').length,warnings:issues.filter(issue=>issue.severity==='warning').length,reviewItems:issues.filter(issue=>issue.severity==='review').length,taskLevels:distribution(catalog.tasks.map(task=>task.level)),taskFormats:distribution(catalog.tasks.map(task=>task.kind)),qualityAssessment:'not-automated; subject review required'},lessons,issues}
}
