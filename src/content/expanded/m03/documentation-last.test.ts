import {expect,it} from 'vitest'
import {tasks as legacyTasks,questions as legacyQuestions} from '../../documentation'
import {taskKindLabels} from '../../tasks'
import {taskLearningSchema,questionLearningSchema,lessonLearningSchema} from '../../learning-schema'
import {documentationLastLearning,documentationLastTasks,documentationLastQuestions} from './documentation-last'

it('preserves published six-plus-six identities and separates objective choices from authored document practice',()=>{
 expect(documentationLastTasks).toHaveLength(60);expect(documentationLastQuestions).toHaveLength(30)
 for(const [id,learning]of Object.entries(documentationLastLearning)){
  const oldTasks=legacyTasks.filter(t=>t.lessonId===id),oldQuestions=legacyQuestions.filter(q=>q.lessonId===id)
  expect(oldTasks.map(t=>t.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-task-${String(i+1).padStart(2,'0')}`))
  expect(oldQuestions.map(q=>q.id),id).toEqual(Array.from({length:6},(_,i)=>`${id}-question-${String(i+1).padStart(2,'0')}`))
  const tasks=documentationLastTasks.filter(t=>t.lessonId===id),questions=documentationLastQuestions.filter(q=>q.lessonId===id)
  expect(tasks,id).toHaveLength(10);expect(questions,id).toHaveLength(5)
  expect(new Set([...oldTasks,...tasks].map(t=>t.id)).size,id).toBe(16)
  expect(new Set([...oldQuestions,...questions].map(q=>q.id)).size,id).toBe(11)
  expect(lessonLearningSchema.safeParse(learning).success,id).toBe(true)
  for(const prerequisite of learning.prerequisites)if(prerequisite.startsWith('doc'))expect(Number(prerequisite.slice(3)),id).toBeLessThan(Number(id.slice(3)))
  for(const mode of ['guided','independent','advanced','cumulative','checkpoint'])expect(tasks.some(t=>t.learning?.mode===mode),id+mode).toBe(true)
  for(const t of tasks){
   expect(taskKindLabels[t.kind],t.id).toBeTruthy();expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true)
   expect(t.expected?.trim(),t.id).toBeTruthy();expect(t.criteria,t.id).toHaveLength(5)
   expect(new Set(t.criteria).size,t.id).toBe(5);expect(new Set(t.learning!.hints).size,t.id).toBe(4)
   expect(t.learning!.alternatives[0].when.trim(),t.id).toBeTruthy()
   if(t.kind==='single'){
    expect(t.correct,t.id).toHaveLength(1);expect(t.options,t.id).toContain(t.correct![0]);expect(t.prompt,t.id).toContain('Выбор проверяется');expect(t.prompt,t.id).not.toContain('Открытый ответ сохраняется')
   }else{expect(t.options,t.id).toBeUndefined();expect(t.correct,t.id).toBeUndefined();expect(t.prompt,t.id).toContain('Открытый ответ сохраняется')}
  }
  for(const q of questions){expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true);expect(q.criteria,q.id).toHaveLength(5);expect(q.rubric,q.id).toHaveLength(5);expect(new Set(q.rubric).size,q.id).toBe(5);expect(q.rubric!.some(r=>r.includes(q.example!)),q.id).toBe(true);expect(q.mistakes?.length,q.id).toBeGreaterThan(0);expect(q.followups?.length,q.id).toBeGreaterThan(0);for(const followup of q.followups??[]){expect(q.criteria![4],q.id).not.toContain(followup);expect(q.rubric![4],q.id).not.toContain(followup)};expect(q.criteria![4].length,q.id).toBeGreaterThan(70)}
  expect(learning.checkpointTaskIds,id).toHaveLength(3)
  for(const checkpoint of learning.checkpointTaskIds)expect(tasks.find(t=>t.id===checkpoint)?.learning?.mode,checkpoint).toBe('checkpoint')
 }
 expect(new Set(documentationLastTasks.map(t=>t.prompt)).size).toBe(60)
 expect(new Set(documentationLastQuestions.map(q=>q.title)).size).toBe(30)
})
import {loadLearningSection} from '../../load-material'
import {runMetrics,type QaWorkspace} from '../../../domain/qa-workspace'
import * as ts from 'typescript'

it('varies objective answer positions without changing their answer identities',()=>{
 const singles=documentationLastTasks.filter(t=>t.kind==='single')
 expect(singles).toHaveLength(12)
 expect(new Set(singles.map(t=>t.options!.indexOf(t.correct![0])))).toEqual(new Set([0,1,2]))
})

it('grounds the documented 50/75/80/40 distinction in actual runMetrics while preserving retry attempts',()=>{
 const at='2026-12-13T00:00:00.000Z'
 const states:Array<'passed'|'failed'|'blocked'|'skipped'|undefined>=[...Array< 'passed'>(8).fill('passed'),...Array<'failed'>(2).fill('failed'),...Array<'blocked'>(2).fill('blocked'),...Array<'skipped'>(3).fill('skipped'),...Array<undefined>(5).fill(undefined)]
 const run:QaWorkspace['runs'][number]={id:'R',projectId:'P',title:'Учебный срез',updatedAt:at,suiteId:'S',environment:'E',build:'31',simulated:true,status:'running',archived:false,cases:states.map((status,i)=>{
  const caseId=`TC-${i}`
  const snapshot={id:caseId,projectId:'P',title:caseId,updatedAt:at,description:'',requirementIds:[],preconditions:'Синтетические данные',data:'',steps:[{id:'step',action:'Сравнить',expected:'По условию сцены'}],priority:'P1' as const,tags:[],automation:'manual' as const,automationRef:'',parameterSets:[]}
  const attempt=(value:'passed'|'failed'|'blocked'|'skipped')=>({at,status:value,actual:'Заданное наблюдение сцены',defectId:null})
  return {caseId,snapshot,attempts:status?(i===0?[attempt('failed'),attempt('failed'),attempt(status)]:[attempt(status)]):[]}
 })}
 const m=runMetrics(run)
 expect(m).toEqual({planned:20,executed:15,executionRate:.75,passed:8,failed:2,passRate:.8,blocked:2,skipped:3})
 expect((m.passed+m.failed)/m.planned).toBe(.5)
 expect(m.passed/m.planned).toBe(.4)
 expect(run.cases.flatMap(c=>c.attempts)).toHaveLength(17)
 expect(m.planned-m.executed).toBe(5)
 expect(runMetrics({...run,cases:[]})).toMatchObject({planned:0,executionRate:null,passRate:null})
})

it('loads four substantive sections, keeps the legacy core and distinguishes model/tool/real-server provenance',async()=>{
 for(const [id,learning]of Object.entries(documentationLastLearning)){
  expect(Object.keys(learning.sectionFiles),id).toEqual(['lecture','advanced','examples','summary'])
  const texts=await Promise.all(Object.values(learning.sectionFiles).map(loadLearningSection))
  const original=await loadLearningSection(`documentation/${id}.md`)
  expect(original.trim().length,id).toBeGreaterThan(500)
  expect(texts[2].match(/^## Разбор /gm),id).toHaveLength(5)
  expect(learning.workedExamples,id).toHaveLength(5)
  for(const text of texts){expect(text.trim().length,id).toBeGreaterThan(700);expect(text.match(/^# /gm),id).toBeNull();expect(text,id).not.toContain('TODO')}
  expect(learning.sources.some(source=>texts.join('\n').includes(source.url)),id).toBe(true)
 }
 const run=await loadLearningSection('expanded/m03/doc13/lecture.md')
 expect(run).toContain('Пользователь вводит actual и выбирает статус')
 expect(run).not.toContain('движок показывает заранее определённое наблюдение')
 const report=await loadLearningSection('expanded/m03/doc14/lecture.md')
 expect(report).toContain('введённый вручную summary заменяет этот текст')
 expect(report).toContain('(8+2+2+3)/20')
 const automation=await loadLearningSection('expanded/m03/doc17/lecture.md')
 expect(automation).toContain('https://playwright.dev/docs/api/class-testinfo#test-info-attach')
 expect(automation).not.toContain('[attachments](https://playwright.dev/docs/api/class-teststepinfo)')
 const code=await loadLearningSection('expanded/m03/doc17/examples.md')
 const blocks=[...code.matchAll(/```typescript\r?\n([\s\S]*?)```/g)].map(m=>m[1])
 expect(blocks).toHaveLength(2)
 for(const block of blocks){const result=ts.transpileModule(block,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});expect(result.diagnostics?.filter(d=>d.category===ts.DiagnosticCategory.Error)).toEqual([])}
 const bank=await loadLearningSection('expanded/m03/doc18/lecture.md')
 expect(bank).toContain('Исходный урок doc18');expect(bank).toContain('Guided Workspace');expect(bank).toContain('Реальный локальный Bank reference')
 expect(bank).toContain('POST /api/v1/transfers')
})
