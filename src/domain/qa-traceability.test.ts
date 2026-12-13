import {describe,it,expect} from 'vitest'
import {emptyQaWorkspace,qaWorkspaceSchema} from './qa-workspace'
import {parseCsv} from './postman-data'
import {traceabilityMatrix,latestTraceabilityRunId,traceabilityCsv} from './qa-traceability'

const at='2026-12-13T00:00:00Z'
function fixture(){
 const entity=(id:string,projectId='p1')=>({id,projectId,title:id,updatedAt:at})
 const test={...entity('c1'),title:'Текущий кейс',description:'',requirementIds:['r1'],preconditions:'',data:'',steps:[],priority:'P2',tags:[],automation:'manual',automationRef:'',parameterSets:[]}
 const snapshot={...test,title:'Исторический кейс',requirementIds:['r2']}
 const run=(id:string,build:string,snapshotCase:typeof snapshot,attempts:unknown[],projectId='p1')=>({...entity(id,projectId),suiteId:'s1',environment:'local',build,simulated:true,status:'completed',archived:false,cases:[{caseId:snapshotCase.id,snapshot:snapshotCase,attempts}]})
 return qaWorkspaceSchema.parse({...emptyQaWorkspace(),
  projects:['p1','p2'].map(id=>({id,name:id,mode:'sandbox',createdAt:at})),
  requirements:[['r1','Новая подпись'],['r2','Заказ, "рубль"\nИстория'],['r3','=1+2']].map(([id,title])=>({...entity(id),title,description:'',priority:'P2',status:'approved',acceptanceCriteria:[],tags:[]})),
  cases:[test,{...test,id:'orphan',title:'Без связи',requirementIds:[]},{...test,id:'foreign-case',projectId:'p2',requirementIds:[]}],
  suites:[{...entity('s1'),caseIds:['c1'],purpose:'Scope',groups:[]}],
  runs:[
   run('run1','b1',snapshot,[{at:'2026-12-13T12:00:00+07:00',status:'failed',actual:'First',defectId:null},{at:'2026-12-13T05:01:00Z',status:'passed',actual:'Second',defectId:null}]),
   run('run-old','b-old',{...snapshot,requirementIds:['r1']},[{at:'2026-12-13T04:00:00Z',status:'failed',actual:'Older',defectId:null}]),
   run('run-foreign','b-foreign',{...snapshot,projectId:'p2'},[{at:'2026-12-13T23:00:00Z',status:'passed',actual:'Other project',defectId:null}],'p2'),
  ],
 })
}

describe('read-only traceability',()=>{
 it('separates current planned coverage from the selected historical snapshot and keeps input unchanged',()=>{
  const workspace=fixture(),before=JSON.stringify(workspace)
  const matrix=traceabilityMatrix(workspace,'p1',{runId:'run1'})
  const current=matrix.rows.find(row=>row.requirementId==='r1')!,historical=matrix.rows.find(row=>row.requirementId==='r2')!
  expect(current.covered).toBe(true);expect(current.results).toEqual([])
  expect(historical.covered).toBe(false)
  expect(historical.results).toMatchObject([{caseId:'c1',caseTitle:'Исторический кейс',status:'passed',at:'2026-12-13T05:01:00Z'}])
  expect(matrix.source).toMatchObject({runId:'run1',build:'b1',environment:'local',status:'completed'})
  expect(matrix.orphanCases.map(row=>row.id)).toEqual(['orphan'])
  expect(JSON.stringify(workspace)).toBe(before)
 })
 it('does not mix another run into the selected baseline or accept another project as the source',()=>{
  const workspace=fixture(),matrix=traceabilityMatrix(workspace,'p1',{runId:'run-old'})
  expect(matrix.rows.find(row=>row.requirementId==='r1')!.results[0].status).toBe('failed')
  expect(matrix.rows.find(row=>row.requirementId==='r2')!.results).toEqual([])
  expect(()=>traceabilityMatrix(workspace,'p1',{runId:'run-foreign'})).toThrow(/проект/)
 })
 it('uses UTC moments for the suggested source and requires an explicit choice when latest runs tie',()=>{
  const workspace=fixture()
  expect(latestTraceabilityRunId(workspace,'p1')).toBe('run1')
  workspace.runs[1].cases[0].attempts[0].at='2026-12-13T12:01:00+07:00'
  expect(latestTraceabilityRunId(workspace,'p1')).toBeNull()
 })
 it('orders attempts by UTC even when records arrive out of order and uses record order for equal instants',()=>{
  const workspace=fixture(),attempts=workspace.runs[0].cases[0].attempts
  workspace.runs[0].cases[0].attempts=[attempts[1],attempts[0]]
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).rows[1].results[0].status).toBe('passed')
  workspace.runs[0].cases[0].attempts=[{...attempts[0],at:'2026-12-13T05:01:00Z'},{...attempts[1],at:'2026-12-13T12:01:00+07:00'}]
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).rows[1].results[0].status).toBe('passed')
 })
 it('keeps explicit archived sources and suggests no source when the project has no observations',()=>{
  const workspace=fixture();workspace.runs[0].archived=true
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).source?.archived).toBe(true)
  for(const run of workspace.runs.filter(run=>run.projectId==='p1'))for(const item of run.cases)item.attempts=[]
  expect(latestTraceabilityRunId(workspace,'p1')).toBeNull()
 })
 it('keeps the snapshot after deleting its current case and distinguishes Not Run from no selected source',()=>{
  const workspace=fixture();workspace.cases=workspace.cases.filter(row=>row.id!=='c1');workspace.suites[0].caseIds=[]
  workspace.runs[0].cases[0].attempts=[]
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).rows.find(row=>row.requirementId==='r2')!.results[0].status).toBe('not-run')
  const withoutSource=traceabilityMatrix(workspace,'p1')
  expect(withoutSource.source).toBeNull();expect(withoutSource.rows.every(row=>!row.results.length)).toBe(true)
 })
 it('ignores a foreign snapshot even if its requirement ID names a local requirement',()=>{
  const workspace=fixture();workspace.runs[0].cases[0].snapshot.projectId='p2'
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).rows.find(row=>row.requirementId==='r2')!.results).toEqual([])
 })
 it('also excludes a local-looking snapshot whose current case belongs to another project',()=>{
  const workspace=fixture(),item=workspace.runs[0].cases[0]
  item.caseId='foreign-case';item.snapshot.id='foreign-case'
  expect(traceabilityMatrix(workspace,'p1',{runId:'run1'}).rows[1].results).toEqual([])
  expect(latestTraceabilityRunId(workspace,'p1')).toBe('run-old')
 })
 it('exports only the selected coverage and source, quoting CSV data and preserving the exact model',()=>{
  const workspace=fixture(),before=JSON.stringify(workspace),matrix=traceabilityMatrix(workspace,'p1',{runId:'run1',coverage:'gap'})
  const csv=traceabilityCsv(matrix)
  expect(matrix.rows.map(row=>row.requirementId)).toEqual(['r2','r3'])
  expect(csv).toContain('"Заказ, ""рубль""\nИстория"')
  expect(csv).toContain("\"'=1+2\"")
  expect(csv).toContain('"run1"');expect(csv).toContain('"b1"')
  expect(csv).not.toContain('"r1"');expect(csv).not.toContain('b-old');expect(csv).not.toContain('b-foreign')
  expect(csv).toContain('\r\n')
  expect(JSON.stringify(workspace)).toBe(before)
 })
 it.each([' +2','-1','@x','＝1','\ttext'])('uses a text marker for formula-like CSV value %j',title=>{
  const workspace=fixture();workspace.requirements[2].title=title
  const csv=traceabilityCsv(traceabilityMatrix(workspace,'p1'))
  expect(csv).toContain('"\''+title+'"')
 })
 it('produces correctly aligned CSV columns across quoted multiline values, multiple snapshots and empty results',()=>{
  const workspace=fixture(),orphan=workspace.cases.find(row=>row.id==='orphan')!
  workspace.runs[0].cases.push({caseId:orphan.id,snapshot:{...orphan,title:'Вторая, "копия"\r\nСтрока',requirementIds:['r2']},attempts:[]})
  const csv=traceabilityCsv(traceabilityMatrix(workspace,'p1',{runId:'run1',coverage:'gap'}))
  expect(csv.startsWith('\ufeff')).toBe(true)
  // An independent, already tested platform CSV reader verifies the actual column structure.
  const records=parseCsv(csv.slice(1))
  const source={project_id:'p1',run_id:'run1',build:'b1',environment:'local',run_status:'completed',run_archived:'false'}
  const requirement={requirement_id:'r2',requirement_title:'Заказ, "рубль"\nИстория',planned_case_ids:'[]',planned_coverage:'gap',defect_ids:'[]'}
  expect(records).toEqual([
   {...source,...requirement,snapshot_case_id:'c1',snapshot_case_title:'Исторический кейс',result_status:'passed',result_at:'2026-12-13T05:01:00Z'},
   {...source,...requirement,snapshot_case_id:'orphan',snapshot_case_title:'Вторая, "копия"\r\nСтрока',result_status:'not-run',result_at:''},
   {...source,requirement_id:'r3',requirement_title:"'=1+2",planned_case_ids:'[]',planned_coverage:'gap',defect_ids:'[]',snapshot_case_id:'',snapshot_case_title:'',result_status:'',result_at:''},
  ])
 })
})
