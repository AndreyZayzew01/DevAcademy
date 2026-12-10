import {expect,it} from 'vitest'
import {designMiddleLearning,designMiddleTasks,designMiddleQuestions} from './design-middle'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {loadLearningSection} from '../../load-material'
it('adds fifty distinct tasks and twenty-five multilevel questions to five stable lessons',()=>{
 const ids=['td07','td08','td09','td10','td11'] as const
 expect(Object.keys(designMiddleLearning).sort()).toEqual([...ids])
 expect(designMiddleTasks).toHaveLength(50);expect(designMiddleQuestions).toHaveLength(25)
 expect(new Set(designMiddleTasks.map(t=>t.id)).size).toBe(50)
 for(const id of ids){
  const tasks=designMiddleTasks.filter(t=>t.lessonId===id),learning=designMiddleLearning[id]
  expect(tasks).toHaveLength(10);expect(designMiddleQuestions.filter(q=>q.lessonId===id)).toHaveLength(5)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  expect(learning.checkpointTaskIds).toHaveLength(3)
  for(const key of learning.checkpointTaskIds){const task=tasks.find(t=>t.id===key)!;expect(task.learning?.mode).toBe('checkpoint');if(task.correct)expect(task.kind).toBe('single')}
 }
 for(const task of designMiddleTasks){expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true);expect(task.criteria.length,task.id).toBeGreaterThanOrEqual(5);expect(task.expected?.trim()).toBeTruthy()}
 for(const question of designMiddleQuestions){expect(questionLearningSchema.safeParse(question.learning).success,question.id).toBe(true);expect(question.rubric).toHaveLength(5)}
})
it('loads four separate sections and five worked cases per topic without H1 headings',async()=>{
 expect(Object.keys(designMiddleLearning)).toHaveLength(5)
 for(const [id,learning] of Object.entries(designMiddleLearning)){
  const texts=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(texts).toHaveLength(4);expect(texts[2].match(/^## Пример /gm),id).toHaveLength(5)
  expect(texts.join('\n')).not.toMatch(/^# /m)
 }
})
