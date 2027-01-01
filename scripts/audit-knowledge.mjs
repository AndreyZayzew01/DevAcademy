import {createServer} from 'vite'
import {writeFileSync,existsSync} from 'node:fs'
const baseline=process.argv.includes('--baseline')
const path='docs/knowledge-'+(baseline?'baseline':'current')+'.json'
if(baseline&&existsSync(path))throw Error('Исходный срез сохранён')
const server=await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'error'})
try{
 const {lessons,tasks,questions}=await server.ssrLoadModule('/src/content/index.ts')
 const {resolveLessonForAudit,loadLearningSection}=await server.ssrLoadModule('/src/content/load-material.ts')
 const {cards}=await server.ssrLoadModule('/src/content/knowledge/foundations.ts')
 const {checkKnowledge,kinds}=await server.ssrLoadModule('/src/content/knowledge/model.ts')
 const {links,reasoningIds}=await server.ssrLoadModule('/src/content/knowledge/links.ts')
 const errors=checkKnowledge(cards,lessons.map(l=>l.id),links,Object.fromEntries(tasks.map(t=>[t.id,t.lessonId])))
 if(errors.length)throw Error(errors.join(', '))
 const byKind=Object.fromEntries(Object.keys(kinds).map(k=>[k,cards.filter(c=>c.type===k).length]))
 const seen=new Set(),rows=[]
 for(const lesson of lessons){
  const {id,moduleId,title,learning}=lesson
  const {markdown}=await resolveLessonForAudit(lesson)
  const theory=learning?.sectionFiles.lecture?await loadLearningSection(learning.sectionFiles.lecture):markdown
  const terms=[...new Set([...theory.matchAll(/\*\*([^*\n]{2,90})\*\*/g)].map(m=>m[1]))].filter(t=>!seen.has(t.toLowerCase()))
  terms.forEach(t=>seen.add(t.toLowerCase()))
  const list=tasks.filter(t=>t.lessonId===id).map(t=>{
   const reasoning=!['single','classification','multiple'].includes(t.kind)
   const candidates=[...new Set((t.prompt+' '+t.solution).match(/\b[A-Z][A-Za-z0-9-]{2,}\b/g)??[])].filter(x=>!theory.includes(x))
   const flags=[!t.solution?.trim()&&'solution',!t.criteria?.length&&'criteria',!t.learning?.alternatives?.length&&reasoning&&'alternative-review',candidates.length&&'term-review',reasoning&&!t.learning?.solutionSteps?.length&&'steps-review',!t.knowledgeIds?.length&&'knowledge-links'].filter(Boolean)
   return {id:t.id,title:t.title,mode:t.learning?.mode??t.kind,reasoning,candidates,flags,knowledge:t.knowledgeIds??[],priority:reasoning?'P1':'P2',action:'Сверить эталон и условие с предшествующей теорией, проверить применимость и альтернативы',status:reasoningIds.includes(t.id)?'reworked':'requires-review'}
  })
  rows.push({moduleId,id,title,terms,indicators:{definitions:/определени|называют|означает/i.test(theory),classification:/классификац|критерий разделения/i.test(theory),conditions:/услови|если/i.test(theory),exceptions:/исключени|ограничени/i.test(theory),algorithm:/алгоритм|^1\. /im.test(theory),examples:learning?.workedExamples.length??0},questions:questions.filter(q=>q.lessonId===id).map(q=>({id:q.id,answer:!!q.answer?.trim()})),checkpoints:learning?.checkpointTaskIds??[],tasks:list})
 }
 const all=rows.flatMap(l=>l.tasks)
 const counts={byKind,lessons:rows.length,tasks:all.length,questions:rows.flatMap(l=>l.questions).length,missingLinks:all.filter(t=>!t.knowledge.length).length,reviewSteps:all.filter(t=>t.flags.includes('steps-review')).length}
 writeFileSync(path,JSON.stringify({scope:'Структурные сигналы для ревью, не доказательство нехватки знаний. Термины-кандидаты определяются по выделению или написанию. Ручной анализ в docs/knowledge-review.md.',counts,rows},null,2)+'\n')
 console.log(counts)
}finally{await server.close()}
