import {it,expect} from 'vitest'
import {tasks as publishedTasks,questions as publishedQuestions,taskKindLabels} from '../../index'
import {designFirstLearning,designFirstTasks,designFirstQuestions} from './design-first'
import {loadLearningSection} from '../../load-material'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {pairCoverage,enumerateCombinations} from '../../../domain/combinations'
import {binaryParameters,binaryRows,noLinuxAdmin,deletedRows,repairedRows,extensionParameters,extensionConstraint} from './td06/models'
it('preserves actual six-task/five-question legacy scopes and adds five varied authored groups',()=>{
 expect(designFirstTasks).toHaveLength(50);expect(designFirstQuestions).toHaveLength(25)
 for(const [id,learning]of Object.entries(designFirstLearning)){
  const originalTasks=publishedTasks.filter(t=>t.lessonId===id&&!t.id.startsWith(`${id}-v2-`)),originalQuestions=publishedQuestions.filter(q=>q.lessonId===id&&!q.id.startsWith(`${id}-v2-`))
  expect(originalTasks,id).toHaveLength(6);expect(originalQuestions,id).toHaveLength(5)
  const tasks=designFirstTasks.filter(t=>t.lessonId===id),questions=designFirstQuestions.filter(q=>q.lessonId===id)
  expect(tasks,id).toHaveLength(10);expect(questions,id).toHaveLength(5)
  expect(new Set([...originalTasks,...tasks].map(t=>t.id)).size,id).toBe(16)
  expect(new Set([...originalQuestions,...questions].map(q=>q.id)).size,id).toBe(10)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  for(const mode of ['guided','independent','advanced','cumulative','checkpoint'])expect(tasks.some(t=>t.learning?.mode===mode),id+mode).toBe(true)
  for(const t of tasks){expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true);expect(taskKindLabels[t.kind],t.id).toBeTruthy();expect(t.expected?.trim(),t.id).toBeTruthy();expect(t.criteria,t.id).toHaveLength(5);expect(new Set(t.learning!.hints).size,t.id).toBe(4);for(const answer of t.correct??[])expect(t.options,t.id).toContain(answer)}
  for(const q of questions){expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true);expect(q.rubric,q.id).toHaveLength(5);expect(q.rubric!.some(r=>r.includes(q.example!)),q.id).toBe(true)}
  expect(learning.checkpointTaskIds,id).toHaveLength(3);for(const check of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===check)?.learning?.mode).toBe('checkpoint')
 }
 const questions=[...new Map([...publishedQuestions,...designFirstQuestions].map(q=>[q.id,q])).values()]
 expect(new Set(questions.map(q=>q.title.trim().toLowerCase())).size).toBe(questions.length)
 expect(publishedTasks.some(t=>t.id==='t02-1'&&t.lessonId==='l02')).toBe(true)
})
it('loads four sections, retains original good lecture passages and five worked cases per topic',async()=>{
 for(const [id,learning]of Object.entries(designFirstLearning)){
  const texts=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  expect(texts,id).toHaveLength(4);expect(texts[2].match(/^## Пример /gm),id).toHaveLength(5)
  expect(texts.join(' ').split(/\s+/).length,id).toBeGreaterThan(1400)
  for(const text of texts)expect(text.match(/^# /gm),id).toBeNull()
  expect(texts.join('\n'),id).toContain('https://istqb.org/')
 }
})
it('computes authored pairwise fixture coverage rather than trusting generated labels',()=>{
 expect(enumerateCombinations(binaryParameters)).toHaveLength(8)
 expect(pairCoverage(binaryParameters,binaryRows)).toMatchObject({total:12,covered:12,missing:[]})
 expect(enumerateCombinations(binaryParameters,noLinuxAdmin)).toHaveLength(6)
 const removed=pairCoverage(binaryParameters,deletedRows,noLinuxAdmin)
 expect(removed.total).toBe(11);expect(removed.covered).toBe(9);expect(removed.missing).toHaveLength(2)
 expect(removed.missing.every(p=>p.first.value==='Chrome'&&['Linux','admin'].includes(p.second.value))).toBe(true)
 expect(pairCoverage(binaryParameters,repairedRows,noLinuxAdmin)).toMatchObject({total:11,covered:11,missing:[]})
 expect(binaryRows.some(r=>r.browser==='Chrome'&&r.os==='Windows'&&r.role==='admin')).toBe(false)
 const rows=enumerateCombinations(extensionParameters,extensionConstraint)
 expect(rows).toHaveLength(4);expect(rows.some(r=>r.a==='1'&&r.b==='1')).toBe(false)
 expect(pairCoverage(extensionParameters,rows,extensionConstraint)).toMatchObject({total:9,covered:9})
 expect(pairCoverage(binaryParameters,[binaryRows[0],binaryRows[3]])).toMatchObject({total:12,covered:6})
})
