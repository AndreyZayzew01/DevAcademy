import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../index'
import {lessonLearningSchema} from '../../learning-schema'
import {boundaryLearning} from './l02'
import {designLearning,designExpansionTasks,designExpansionQuestions} from './module'
it('extends fourteen topics and retains the completed BVA topic with stable links and usable checkpoints',()=>{
 expect(lessons.filter(lesson=>lesson.moduleId==='m02')).toHaveLength(15)
 expect(Object.keys(designLearning)).toHaveLength(14)
 expect(designLearning).not.toHaveProperty('l02')
 expect(lessons.find(lesson=>lesson.id==='l02')?.learning).toBe(boundaryLearning)
 expect(designExpansionTasks).toHaveLength(140);expect(designExpansionQuestions).toHaveLength(70)
 for(const [id,learning] of Object.entries(designLearning)){
  expect(lessons.find(lesson=>lesson.id===id)?.learning).toBe(learning)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  expect(tasks.filter(task=>task.lessonId===id).length,id).toBeGreaterThanOrEqual(16)
  expect(questions.filter(question=>question.lessonId===id).length,id).toBeGreaterThanOrEqual(10)
  for(const key of learning.checkpointTaskIds){
   const task=tasks.find(task=>task.id===key)
   expect(task?.lessonId,key).toBe(id)
   expect(task?.kind==='single'||!task?.options&&!task?.fields,key).toBe(true)
  }
 }
})
