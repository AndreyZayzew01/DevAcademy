import {it,expect} from 'vitest'
import {lessons as apiLessons} from './api'
import {lessons as schemaLessons} from './openapi'
import {lessons as postmanLessons} from './postman'
import {lessons as networkLessons} from './networking'
import {resolveLessonForAudit} from './load-material'
import {lessons} from './index'
it('keeps every published lecture outside the shared catalog, including the composed levels lesson',async()=>{
 for(const lesson of lessons){
  expect(lesson.markdown,lesson.id).toBe('')
  expect((await resolveLessonForAudit(lesson)).markdown.trim().length,lesson.id).toBeGreaterThan(0)
 }
 const levels=lessons.find(lesson=>lesson.id==='l01')!
 expect(levels.markdownFile).toEqual(['foundations/process-and-design/levels.md','lessons/levels.md'])
})
it('keeps legacy module lecture bodies outside their catalogs and resolves the original text for audit',async()=>{
 for(const lesson of [...apiLessons,...schemaLessons,...postmanLessons,...networkLessons]){
  expect(lesson.markdown,lesson.id).toBe('')
  expect(lesson.markdownFile,lesson.id).toMatch(/\.md$/)
  const resolved=await resolveLessonForAudit(lesson)
  expect(resolved.markdown.length,lesson.id).toBeGreaterThan(1500)
  expect(resolved.id).toBe(lesson.id)
 }
})
