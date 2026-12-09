import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../index'
import {lessonLearningSchema} from '../../learning-schema'
import {foundationsLearning,foundationsExpansionTasks,foundationsExpansionQuestions} from './module'
it('publishes all eighteen reviewed topics with valid checkpoints while extending the existing catalog',()=>{
 const course=lessons.filter(lesson=>lesson.moduleId==='m01')
 expect(course).toHaveLength(18)
 expect(foundationsExpansionTasks).toHaveLength(180)
 expect(foundationsExpansionQuestions).toHaveLength(90)
 for(const lesson of course){
  expect(lesson.learning,lesson.id).toBe(foundationsLearning[lesson.id])
  expect(lessonLearningSchema.safeParse(lesson.learning).success,lesson.id).toBe(true)
  expect(tasks.filter(task=>task.lessonId===lesson.id).length,lesson.id).toBeGreaterThanOrEqual(15)
  expect(questions.filter(question=>question.lessonId===lesson.id).length,lesson.id).toBeGreaterThanOrEqual(10)
  for(const id of lesson.learning!.checkpointTaskIds){
   const task=tasks.find(task=>task.id===id)
   expect(task?.lessonId,id).toBe(lesson.id)
   expect(task?.kind,id).not.toBe('multiple')
  }
 }
})
