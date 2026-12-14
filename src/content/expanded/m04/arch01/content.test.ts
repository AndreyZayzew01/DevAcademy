import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../../index'
import {loadLearningSection} from '../../../load-material'
import {lessonLearningSchema,taskLearningSchema} from '../../../learning-schema'

it('arch01 keeps the lecture and publishes five worked cases and a mixed checkpoint',async()=>{
 const lesson=lessons.find(l=>l.id==='arch01')!
 const meta=lessonLearningSchema.parse(lesson.learning)
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const practice=tasks.filter(t=>t.lessonId===lesson.id)
 expect(practice).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId===lesson.id)).toHaveLength(10)
 const added=practice.filter(t=>t.id.startsWith('arch01-v2-'))
 expect(added).toHaveLength(10)
 for(const task of added){
  expect(new Set(taskLearningSchema.parse(task.learning).hints).size).toBe(4)
  expect(task.criteria).toHaveLength(5)
  if(task.correct)expect(task.options).toEqual(expect.arrayContaining(task.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>added.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toEqual([String((500-4-2)*100/500).replace('.',',')+'%'])
})
