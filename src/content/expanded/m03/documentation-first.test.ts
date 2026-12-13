import {expect,it} from 'vitest'
import {tasks as legacyTasks,questions as legacyQuestions} from '../../documentation'
import {taskKindLabels} from '../../tasks'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {loadLearningSection} from '../../load-material'
import {documentationFirstLearning,documentationFirstTasks,documentationFirstQuestions} from './documentation-first'

it('keeps the six published tasks and questions per topic while adding independent authored records',()=>{
 expect(documentationFirstTasks).toHaveLength(60)
 expect(documentationFirstQuestions).toHaveLength(30)
 for(const [id,learning]of Object.entries(documentationFirstLearning)){
  const oldTasks=legacyTasks.filter(t=>t.lessonId===id),oldQuestions=legacyQuestions.filter(q=>q.lessonId===id)
  expect(oldTasks.map(t=>t.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-task-${String(i+1).padStart(2,'0')}`))
  expect(oldQuestions.map(q=>q.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-question-${String(i+1).padStart(2,'0')}`))
  const tasks=documentationFirstTasks.filter(t=>t.lessonId===id),questions=documentationFirstQuestions.filter(q=>q.lessonId===id)
  expect(tasks,id).toHaveLength(10);expect(questions,id).toHaveLength(5)
  expect(new Set([...oldTasks,...tasks].map(t=>t.id)).size,id).toBe(16)
  expect(new Set([...oldQuestions,...questions].map(q=>q.id)).size,id).toBe(11)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  for(const prerequisite of learning.prerequisites)if(prerequisite.startsWith('doc'))expect(Number(prerequisite.slice(3)),id).toBeLessThan(Number(id.slice(3)))
  for(const mode of ['guided','independent','advanced','cumulative','checkpoint'])expect(tasks.some(t=>t.learning?.mode===mode),id+mode).toBe(true)
  for(const t of tasks){
   expect(taskKindLabels[t.kind],t.id).toBeTruthy()
   expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true)
   expect(t.expected?.trim(),t.id).toBeTruthy();expect(t.criteria,t.id).toHaveLength(5)
   expect(new Set(t.criteria).size,t.id).toBe(5)
   expect(new Set(t.learning!.hints).size,t.id).toBe(4)
   expect(t.learning!.alternatives[0].when.trim(),t.id).toBeTruthy()
   if(t.kind==='single'){
    expect(t.correct,t.id).toHaveLength(1)
    expect(new Set(t.options).size,t.id).toBe(t.options!.length)
    expect(t.options,t.id).toContain(t.correct![0])
    expect(t.prompt,t.id).toContain('Выбор проверяется')
    expect(t.prompt,t.id).not.toContain('Открытый ответ сохраняется')
   }else{
    expect(t.options,t.id).toBeUndefined();expect(t.correct,t.id).toBeUndefined()
    expect(t.prompt,t.id).toContain('Открытый ответ сохраняется')
   }
  }
  for(const q of questions){
   expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true)
   expect(q.rubric,q.id).toHaveLength(5);expect(new Set(q.rubric).size,q.id).toBe(5)
   expect(q.rubric!.some(r=>r.includes(q.example!)),q.id).toBe(true)
   expect(q.criteria,q.id).toHaveLength(5)
   expect(q.keywords?.length,q.id).toBeGreaterThan(0)
   expect(q.mistakes?.length,q.id).toBeGreaterThan(0)
   expect(q.followups?.length,q.id).toBeGreaterThan(0)
   expect(q.rubric![4],q.id).not.toContain(q.followups![0])
   expect(q.criteria[4],q.id).not.toContain(q.followups![0])
  }
  expect(learning.checkpointTaskIds,id).toHaveLength(3)
  for(const checkpoint of learning.checkpointTaskIds){const t=tasks.find(t=>t.id===checkpoint);expect(t?.learning?.mode,checkpoint).toBe('checkpoint');expect(['single','theory','debug','strategy'],checkpoint).toContain(t!.kind)}
 }
 expect(new Set(documentationFirstTasks.map(t=>t.prompt)).size).toBe(60)
 expect(new Set(documentationFirstQuestions.map(q=>q.title)).size).toBe(30)
})

it('loads complete split sections, retains the legacy teaching core and labels model/tool limits',async()=>{
 for(const [id,learning]of Object.entries(documentationFirstLearning)){
  expect(Object.keys(learning.sectionFiles),id).toEqual(['lecture','advanced','examples','summary'])
  const [lecture,advanced,examples,summary]=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  const legacy=await loadLearningSection(`documentation/${id}.md`)
  // Preserve the original introductory explanation and practical core; inaccurate tool claims are clarified in the expansion.
  expect(lecture,id).toContain(legacy.split(/\r?\n\r?\n/)[1])
  expect(examples.match(/^## Разбор /gm),id).toHaveLength(5)
  expect(learning.workedExamples,id).toHaveLength(5)
  for(const text of [lecture,advanced,examples,summary]){expect(text.trim().length,id).toBeGreaterThan(700);expect(text.match(/^# /gm),id).toBeNull();expect(text,id).not.toContain('TODO')}
  expect([lecture,advanced].join('\n'),id).toContain('https://istqb.org/')
  expect(lecture,id).toMatch(/синтетическ|учебн/)
 }
 const doc04=await loadLearningSection('expanded/m03/doc04/lecture.md')
 const doc06=await loadLearningSection('expanded/m03/doc06/lecture.md')
 expect(doc04).toContain('нет отдельных полей postconditions и test level')
 expect(doc06).toContain('группы набора плоские')
 expect(doc06).not.toContain('Конструктор использует ссылки на тест-кейсы и вложенные группы')
})
