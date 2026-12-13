import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../index'
import {lessonLearningSchema} from '../../learning-schema'
import {documentationLearning,documentationExpansionTasks,documentationExpansionQuestions} from './module'

it('publishes eighteen reviewed documentation topics without reassigning legacy IDs',()=>{
 expect(lessons.filter(lesson=>lesson.moduleId==='m03')).toHaveLength(18)
 expect(Object.keys(documentationLearning)).toEqual(Array.from({length:18},(_,index)=>'doc'+String(index+1).padStart(2,'0')))
 expect(documentationExpansionTasks).toHaveLength(180)
 expect(documentationExpansionQuestions).toHaveLength(90)
 for(const [id,learning] of Object.entries(documentationLearning)){
  expect(lessons.find(lesson=>lesson.id===id)?.learning).toBe(learning)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  expect(learning.review.status).toBe('reviewed')
  expect(tasks.filter(task=>task.lessonId===id),id).toHaveLength(16)
  expect(questions.filter(question=>question.lessonId===id),id).toHaveLength(11)
  expect(tasks.find(task=>task.id===id+'-task-01')?.lessonId).toBe(id)
  expect(questions.find(question=>question.id===id+'-question-01')?.lessonId).toBe(id)
  for(const check of learning.checkpointTaskIds){
   const task=tasks.find(task=>task.id===check)
   expect(task?.lessonId,check).toBe(id)
   expect(task?.kind==='single'||!task?.options&&!task?.fields,check).toBe(true)
  }
 }
})
