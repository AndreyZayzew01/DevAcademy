import {expect,it} from 'vitest'
import {foundationsFirstLearning,foundationsFirstTasks,foundationsFirstQuestions} from './index'
import {tasks as oldTasks,questions as oldQuestions} from '../../foundations/principles'
import {questions as publishedQuestions} from '../../index'
import {lessonLearningSchema,taskLearningSchema,questionLearningSchema} from '../../learning-schema'
import {loadLearningSection} from '../../load-material'
it('extends six topics with stable legacy IDs, distinct authored modes and complete rubrics',()=>{
 expect(foundationsFirstTasks).toHaveLength(60);expect(foundationsFirstQuestions).toHaveLength(30)
 for(const [id,learning] of Object.entries(foundationsFirstLearning)){
  const tasks=foundationsFirstTasks.filter(t=>t.lessonId===id),questions=foundationsFirstQuestions.filter(q=>q.lessonId===id)
  expect(tasks,id).toHaveLength(10);expect(questions,id).toHaveLength(5)
  const legacyCount=id==='f05'?7:5
  expect(oldTasks.filter(t=>t.lessonId===id),id).toHaveLength(legacyCount);expect(oldQuestions.filter(q=>q.lessonId===id),id).toHaveLength(legacyCount)
  expect(new Set([...oldTasks.filter(t=>t.lessonId===id),...tasks].map(t=>t.id)).size).toBe(legacyCount+10)
  expect(new Set([...oldQuestions.filter(q=>q.lessonId===id),...questions].map(q=>q.id)).size).toBe(legacyCount+5)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  for(const mode of ['guided','independent','advanced','cumulative','checkpoint'])expect(tasks.some(t=>t.learning?.mode===mode),id+mode).toBe(true)
  expect(learning.checkpointTaskIds).toHaveLength(3)
  for(const checkpoint of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===checkpoint)?.learning?.mode).toBe('checkpoint')
  for(const t of tasks){expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true);expect(t.expected?.trim(),t.id).toBeTruthy();expect(t.criteria,t.id).toHaveLength(5);expect(new Set(t.learning!.hints).size,t.id).toBe(4);for(const answer of t.correct??[])expect(t.options,t.id).toContain(answer)}
  for(const q of questions){expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true);expect(q.rubric,q.id).toHaveLength(5);expect(q.example?.trim(),q.id).toBeTruthy();expect(q.followups.length,q.id).toBeGreaterThan(0)}
 }
 const titles=[...publishedQuestions.filter(q=>!foundationsFirstQuestions.some(own=>own.id===q.id)),...foundationsFirstQuestions].map(q=>q.title.trim().toLowerCase())
 expect(new Set(titles).size).toBe(titles.length)
})
it('loads four substantial authored sections and five worked cases per topic',async()=>{
 for(const [id,learning] of Object.entries(foundationsFirstLearning)){
  const text=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(text,id).toHaveLength(4);expect(text[2].match(/^## Пример /gm),id).toHaveLength(5)
  expect(text.join(' ').split(/\s+/).length,id).toBeGreaterThan(1400)
  expect(text.join('\n'),id).toContain('https://istqb.org/')
  expect(text[2],id).toContain('Альтернатива')
 }
})
