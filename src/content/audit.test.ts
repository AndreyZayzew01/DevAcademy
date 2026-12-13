import {it,expect} from 'vitest'

it('recognizes numbered worked analyses without counting a generic solution heading or code text',()=>{
 const result=auditContent({modules:[{id:'m01',title:'Модуль'}],topics:[{id:'topic',moduleId:'m01',title:'Тема'}],lessons:[{...lesson,markdown:'## Разбор 1. Состояние после повтора\nУсловия и проверяемый вывод.\n\n## Разбор решения\nОбщее пояснение.\n\n```text\n## Разбор 2. Только строка кода\n```'}],tasks:[task],questions:[]})
 expect(result.lessons[0].exampleSections).toBe(1)
 expect(result.lessons[0].reviewStatus).toBe('manual-review-required')
})
import {auditContent} from './audit'
import type {Lesson,Task} from './types'
import {boundaryTasks,boundaryLearning} from './expanded/m02/l02'
const lesson:Lesson={id:'lesson',moduleId:'m01',topicId:'topic',topic:'Тема',title:'Тема',description:'Цель: различать факт и вывод',minutes:10,markdown:'## Лекция\n'+('длинный текст '.repeat(500))+'\n[Отсутствующий урок](/lessons/missing)'}
const task:Task={id:'task',lessonId:'lesson',title:'Задача',kind:'single',level:'Junior',prompt:'Выберите факт',hint:'Подумайте',solution:'Факт',criteria:['Точность'],options:['Факт','Вывод'],correct:['Факт']}
it('reports structural gaps and broken links without treating length or quantity as verified quality',()=>{const result=auditContent({modules:[{id:'m01',title:'Модуль'}],topics:[{id:'topic',moduleId:'m01',title:'Тема'}],lessons:[lesson],tasks:[task],questions:[]});expect(result.lessons[0]).toMatchObject({id:'lesson',taskCount:1,questionCount:0,exampleSections:0,reviewStatus:'manual-review-required'});expect(result.lessons[0].proseWords).toBeGreaterThan(800);expect(result.issues.some(issue=>issue.code==='broken-lesson-link')).toBe(true);expect(result.issues.some(issue=>issue.code==='missing-sources')).toBe(true);expect(result.issues.some(issue=>issue.code==='missing-examples')).toBe(true)})
it('finds duplicate IDs and missing parents and does not mutate source content',()=>{const orphan={...task,id:'orphan',lessonId:'absent',solution:''};const catalog={modules:[{id:'m01',title:'Модуль'}],topics:[{id:'topic',moduleId:'m01',title:'Тема'}],lessons:[lesson],tasks:[task,{...task},orphan],questions:[]};const before=JSON.stringify(catalog),result=auditContent(catalog);expect(result.issues.map(issue=>issue.code)).toEqual(expect.arrayContaining(['duplicate-id','missing-lesson','missing-solution']));expect(JSON.stringify(catalog)).toBe(before)})
it('rejects empty learning help and broken prerequisite/checkpoint references',()=>{
 const extended={...boundaryTasks[0],lessonId:lesson.id,learning:{...boundaryTasks[0].learning!,hints:['','','',''] as [string,string,string,string],prerequisites:['missing']}}
 const result=auditContent({modules:[{id:'m01',title:'Модуль'}],topics:[{id:'topic',moduleId:'m01',title:'Тема'}],lessons:[{...lesson,learning:{...boundaryLearning,checkpointTaskIds:['missing']}}],tasks:[extended],questions:[]})
 expect(result.issues.map(issue=>issue.code)).toEqual(expect.arrayContaining(['invalid-learning-metadata','broken-learning-reference','broken-checkpoint-reference']))
})
it('reports recorded subject review separately from automated structural observations',()=>{
 const reviewed={...lesson,learning:{...boundaryLearning,review:{status:'reviewed' as const,at:'2026-12-08T04:05:12.000Z',notes:'Предметная проверка зафиксирована'}}}
 const row=auditContent({modules:[{id:'m01',title:'Модуль'}],topics:[{id:'topic',moduleId:'m01',title:'Тема'}],lessons:[reviewed],tasks:[task],questions:[]}).lessons[0]
 expect(row).toMatchObject({declaredReviewStatus:'reviewed',declaredReviewAt:'2026-12-08T04:05:12.000Z',technicalReview:'not-performed-by-auditor'})
 expect(row.reviewStatus).toBe('manual-review-required')
})
