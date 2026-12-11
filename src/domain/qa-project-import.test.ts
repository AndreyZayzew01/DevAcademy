import {describe,it,expect} from 'vitest'
import {emptyQaWorkspace,qaWorkspaceSchema,importProject,exportProject} from './qa-workspace'
import {emptyData} from './model'
import {decodeData} from './storage'

const at='2026-12-10T00:00:00Z'
function fixture(){
 const workspace=emptyQaWorkspace()
 for(const projectId of ['p1','p2']){
  const entity=(id:string)=>({id:id+projectId,projectId,title:id,updatedAt:at})
  workspace.projects.push({id:projectId,name:projectId,mode:'sandbox',createdAt:at})
  workspace.requirements.push({...entity('r'),description:'Contract',priority:'P2',status:'approved',acceptanceCriteria:['Saved'],tags:[]})
  workspace.cases.push({...entity('c'),description:'',requirementIds:['r'+projectId],preconditions:'',data:'',steps:[],priority:'P2',tags:[],automation:'manual',automationRef:'',parameterSets:[]})
  workspace.checklists.push({...entity('ch'),requirementIds:['r'+projectId],items:[]})
  workspace.suites.push({...entity('s'),caseIds:['c'+projectId],purpose:'Regression',groups:[]})
  workspace.runs.push({...entity('run'),suiteId:'s'+projectId,environment:'local',build:'1',simulated:true,status:'completed',archived:false,cases:[{caseId:'c'+projectId,snapshot:workspace.cases.at(-1)!,attempts:[]}]})
  workspace.defects.push({...entity('d'),caseId:'c'+projectId,runId:'run'+projectId,requirementIds:['r'+projectId],relatedDefectIds:[],severity:'minor',priority:'P3',status:'new',archived:false,assignee:'',steps:[],expected:'Saved',actual:'Missing',environment:'local',appVersion:'1',reproFrequency:'1/1',attachments:[],comments:[],history:[]})
  workspace.reports.push({...entity('report'),runId:'run'+projectId,summary:'Completed',residualRisks:'None observed',recommendation:'ready',createdAt:at})
 }
 return qaWorkspaceSchema.parse(workspace)
}

describe('QA project import boundaries',()=>{
 it.each(['case requirement','checklist requirement','defect requirement','defect case','defect run','report run','run snapshot','snapshot requirement','snapshot current case','run attempt defect'] as const)('rejects a foreign %s instead of accepting a misleading trace',kind=>{
  const workspace=fixture()
  switch(kind){
   case 'case requirement':workspace.cases[0].requirementIds=['rp2'];break
   case 'checklist requirement':workspace.checklists[0].requirementIds=['rp2'];break
   case 'defect requirement':workspace.defects[0].requirementIds=['rp2'];break
   case 'defect case':workspace.defects[0].caseId='cp2';break
   case 'defect run':workspace.defects[0].runId='runp2';break
   case 'report run':workspace.reports[0].runId='runp2';break
   case 'run snapshot':workspace.runs[0].cases[0].snapshot={...workspace.cases[1],id:'cp1'};break
   case 'snapshot requirement':workspace.runs[0].cases[0].snapshot={...workspace.cases[0],requirementIds:['rp2']};break
   case 'snapshot current case':workspace.runs[0].cases[0]={caseId:'cp2',snapshot:{...workspace.cases[0],id:'cp2'},attempts:[]};break
   case 'run attempt defect':workspace.runs[0].cases[0].attempts=[{at,status:'failed',actual:'Missing',defectId:'dp2'}];break
  }
  expect(()=>importProject(JSON.stringify(workspace))).toThrow(/другому проекту/)
 })
 it('keeps valid isolated exports and historical snapshots when the current case changed',()=>{
  const workspace=fixture()
  workspace.cases[0].title='Changed definition'
  expect(importProject(exportProject(workspace,'p1')).runs[0].cases[0].snapshot.title).toBe('c')
 })
 it('retains historical snapshots after their case, requirement and linked defect were deleted',()=>{
  const workspace=fixture()
  workspace.runs[0].cases[0].snapshot.requirementIds=['deleted-requirement']
  workspace.runs[0].cases[0].attempts=[{at,status:'failed',actual:'Historical failure',defectId:'deleted-defect'}]
  workspace.cases.shift();workspace.suites[0].caseIds=[];workspace.defects[0].caseId=null
  const imported=importProject(exportProject(workspace,'p1'))
  expect(imported.runs[0].cases[0].caseId).toBe('cp1')
  expect(imported.runs[0].cases[0].snapshot.requirementIds).toEqual(['deleted-requirement'])
  expect(imported.runs[0].cases[0].attempts[0].defectId).toBe('deleted-defect')
 })
 it('preserves a previously readable full profile including its original cross-project link',()=>{
  const profile=emptyData();profile.qaWorkspace=fixture()
  profile.qaWorkspace.cases[0].requirementIds=['rp2']
  profile.lessons.doc04={flags:{theory:true,examples:false,quiz:false,practice:false,explain:false},rating:2,note:'Keep the original note',openedAt:at,lastReview:null,nextReview:null}
  const saved=JSON.stringify(profile)
  expect(decodeData(saved)).toEqual(profile)
  expect(JSON.stringify(profile)).toBe(saved)
 })
})
