import {it,expect} from 'vitest'
import {lessons,tasks,questions} from './index'
import {loadLessonBundle,type LessonBundle} from './lesson-bundles'
const files=import.meta.glob('./generated/lessons/*.json',{eager:true,import:'default'}) as Record<string,LessonBundle>
it('delivers exactly the canonical selected lesson, its tasks and questions without dropping optional metadata',async()=>{
 expect(Object.keys(files)).toHaveLength(lessons.length)
 for(const lesson of lessons){
  const expected=JSON.parse(JSON.stringify({lesson,tasks:tasks.filter(task=>task.lessonId===lesson.id),questions:questions.filter(question=>question.lessonId===lesson.id)}))
  expect(await loadLessonBundle(lesson.id),lesson.id).toEqual(expected)
 }
})
it('rejects unknown identifiers and traversal instead of returning empty course data',async()=>{
 await expect(loadLessonBundle('not-published')).rejects.toThrow('Урок не найден')
 await expect(loadLessonBundle('../../index')).rejects.toThrow('Урок не найден')
})
