import {expect,it} from 'vitest'
import {processExpansionLearning,processExpansionTasks,processExpansionQuestions} from './process-expansion'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {loadLearningSection} from '../../load-material'
import {tasks as legacyTasks,questions as legacyQuestions} from '../../foundations/process-and-design'
it('adds ten authored tasks and five questions to each stable published lesson',()=>{
 const ids=['f07','f08','l01','f10','f11','f12'] as const
 expect(Object.keys(processExpansionLearning).sort()).toEqual([...ids].sort())
 expect(processExpansionTasks).toHaveLength(60);expect(processExpansionQuestions).toHaveLength(30)
 expect(new Set(processExpansionTasks.map(t=>t.id)).size).toBe(60)
 for(const id of ids){
  const tasks=processExpansionTasks.filter(t=>t.lessonId===id)
  expect(tasks).toHaveLength(10)
  expect(processExpansionQuestions.filter(q=>q.lessonId===id)).toHaveLength(5)
  expect(new Set(tasks.map(t=>t.learning!.mode)).size).toBeGreaterThanOrEqual(5)
  const learning=processExpansionLearning[id]
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  expect(learning.checkpointTaskIds).toHaveLength(3)
  for(const check of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===check)?.learning?.mode).toBe('checkpoint')
 }
 for(const task of processExpansionTasks){
  expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true)
  expect(task.expected?.trim(),task.id).toBeTruthy()
  if(!task.correct)expect(task.criteria.length,task.id).toBeGreaterThanOrEqual(5)
  if(task.learning?.mode==='checkpoint'&&task.correct)expect(task.kind,task.id).toBe('single')
 }
 for(const question of processExpansionQuestions){expect(questionLearningSchema.safeParse(question.learning).success,question.id).toBe(true);expect(question.keywords?.length).toBeGreaterThan(0);expect(question.rubric).toHaveLength(5)}
 const merged=[...legacyTasks,...legacyQuestions,...processExpansionTasks,...processExpansionQuestions]
 expect(new Set(merged.map(item=>item.id)).size).toBe(merged.length)
 const questionTitles=[...legacyQuestions,...processExpansionQuestions].map(question=>question.title.trim().toLowerCase())
 expect(new Set(questionTitles).size).toBe(questionTitles.length)
})
it('loads six distinct four-section lessons with five worked cases each',async()=>{
 expect(Object.keys(processExpansionLearning)).toHaveLength(6)
 for(const [id,learning] of Object.entries(processExpansionLearning)){
  const text=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(text).toHaveLength(4)
  expect(text[2].match(/^## Пример /gm),id).toHaveLength(5)
  expect(learning.workedExamples).toHaveLength(5)
  expect(text.join('\n')).toContain('ISTQB')
 }
})
