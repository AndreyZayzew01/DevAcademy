import {expect,it} from 'vitest'
import {tasks as legacyTasks,questions as legacyQuestions} from '../../documentation'
import {taskKindLabels} from '../../tasks'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {documentationMiddleLearning,documentationMiddleTasks,documentationMiddleQuestions} from './documentation-middle'

it('preserves published six-plus-six identities and separates objective choices from authored document practice',()=>{
 expect(documentationMiddleTasks).toHaveLength(60);expect(documentationMiddleQuestions).toHaveLength(30)
 for(const [id,learning]of Object.entries(documentationMiddleLearning)){
  const oldTasks=legacyTasks.filter(t=>t.lessonId===id),oldQuestions=legacyQuestions.filter(q=>q.lessonId===id)
  expect(oldTasks.map(t=>t.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-task-${String(i+1).padStart(2,'0')}`))
  expect(oldQuestions.map(q=>q.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-question-${String(i+1).padStart(2,'0')}`))
  const tasks=documentationMiddleTasks.filter(t=>t.lessonId===id),questions=documentationMiddleQuestions.filter(q=>q.lessonId===id)
  expect(tasks,id).toHaveLength(10);expect(questions,id).toHaveLength(5)
  expect(new Set([...oldTasks,...tasks].map(t=>t.id)).size,id).toBe(16)
  expect(new Set([...oldQuestions,...questions].map(q=>q.id)).size,id).toBe(11)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  for(const prerequisite of learning.prerequisites)if(prerequisite.startsWith('doc'))expect(Number(prerequisite.slice(3)),id).toBeLessThan(Number(id.slice(3)))
  for(const mode of ['guided','independent','advanced','cumulative','checkpoint'])expect(tasks.some(t=>t.learning?.mode===mode),id+mode).toBe(true)
  for(const t of tasks){
   expect(taskKindLabels[t.kind],t.id).toBeTruthy();expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true)
   expect(t.expected?.trim(),t.id).toBeTruthy();expect(t.criteria,t.id).toHaveLength(5)
   expect(new Set(t.criteria).size,t.id).toBe(5);expect(new Set(t.learning!.hints).size,t.id).toBe(4)
   expect(t.learning!.alternatives[0].when.trim(),t.id).toBeTruthy()
   if(t.kind==='single'){
    expect(t.correct,t.id).toHaveLength(1);expect(t.options,t.id).toContain(t.correct![0]);expect(t.prompt,t.id).toContain('Выбор проверяется');expect(t.prompt,t.id).not.toContain('Открытый ответ сохраняется')
   }else{expect(t.options,t.id).toBeUndefined();expect(t.correct,t.id).toBeUndefined();expect(t.prompt,t.id).toContain('Открытый ответ сохраняется')}
  }
  for(const q of questions){expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true);expect(q.criteria,q.id).toHaveLength(5);expect(q.rubric,q.id).toHaveLength(5);expect(new Set(q.rubric).size,q.id).toBe(5);expect(q.rubric!.some(r=>r.includes(q.example!)),q.id).toBe(true);expect(q.mistakes?.length,q.id).toBeGreaterThan(0);expect(q.followups?.length,q.id).toBeGreaterThan(0);for(const followup of q.followups??[]){expect(q.criteria![4],q.id).not.toContain(followup);expect(q.rubric![4],q.id).not.toContain(followup)};expect(q.criteria![4].length,q.id).toBeGreaterThan(70)}
  expect(learning.checkpointTaskIds,id).toHaveLength(3)
  for(const checkpoint of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===checkpoint)?.learning?.mode,checkpoint).toBe('checkpoint')
 }
 expect(new Set(documentationMiddleTasks.map(t=>t.prompt)).size).toBe(60)
 expect(new Set(documentationMiddleQuestions.map(q=>q.title)).size).toBe(30)
})
import {loadLearningSection} from '../../load-material'
it('loads four authored sections per topic, retains the legacy core and corrects current Workspace overclaims',async()=>{
 for(const [id,learning]of Object.entries(documentationMiddleLearning)){
  expect(Object.keys(learning.sectionFiles),id).toEqual(['lecture','advanced','examples','summary'])
  const texts=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  const original=await loadLearningSection(`documentation/${id}.md`)
  expect(texts[0],id).toContain(original.split(/\r?\n\r?\n/)[1])
  expect(texts[2].match(/^## Разбор /gm),id).toHaveLength(5)
  expect(learning.workedExamples,id).toHaveLength(5)
  for(const text of texts){expect(text.trim().length,id).toBeGreaterThan(700);expect(text.match(/^# /gm),id).toBeNull();expect(text,id).not.toContain('TODO')}
  expect(texts.join('\n'),id).toContain('https://istqb.org/')
  expect(texts.join('\n'),id).toMatch(/синтетическ|учебн/)
 }
 const data=await loadLearningSection('expanded/m03/doc07/lecture.md')
 expect(data).toContain('relatedEntities остаются в JSON')
 expect(data).toContain('не является полным переносом всего связанного графа')
 const rtm=await loadLearningSection('expanded/m03/doc12/lecture.md')
 expect(rtm).toContain('Прогон для результатов')
 expect(rtm).toContain('Экспортировать матрицу в CSV')
 expect(rtm).toContain('requirementIds из снимков кейсов')
 expect(rtm).not.toContain('Отдельных CSV export RTM и coverage filter в UI нет')
 expect(rtm).not.toContain('фильтровать покрытие, видеть результаты последнего run')
})
