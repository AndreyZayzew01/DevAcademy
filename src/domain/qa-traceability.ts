import type {QaWorkspace} from './qa-workspace'

type Run=QaWorkspace['runs'][number]
type Attempt=Run['cases'][number]['attempts'][number]
export type CoverageFilter='all'|'linked'|'gap'
export interface TraceabilityResult {caseId:string;caseTitle:string;status:Attempt['status']|'not-run';at:string|null}
export interface TraceabilityRow {
 requirementId:string;requirementTitle:string;covered:boolean
 plannedCases:{id:string;title:string}[];results:TraceabilityResult[];defects:{id:string;title:string}[]
}
export interface TraceabilityMatrix {
 projectId:string
 source:{runId:string;title:string;build:string;environment:string;status:Run['status'];archived:boolean}|null
 rows:TraceabilityRow[];orphanCases:{id:string;title:string}[]
}

function lastAttempt(attempts:Attempt[]):Attempt|undefined{
 let selected:Attempt|undefined,latest=-Infinity
 for(const attempt of attempts){const instant=Date.parse(attempt.at);if(Number.isFinite(instant)&&instant>=latest){selected=attempt;latest=instant}}
 return selected
}

/** Suggest one coherent run, never a mixture of per-case observations. A tie needs a choice. */
export function latestTraceabilityRunId(workspace:QaWorkspace,projectId:string):string|null{
 let latest=-Infinity,ids:string[]=[]
 const owners=new Map(workspace.cases.map(test=>[test.id,test.projectId]))
 for(const run of workspace.runs.filter(run=>run.projectId===projectId)){
  let runAt=-Infinity
  for(const item of run.cases){
   if(item.snapshot.projectId!==projectId||owners.has(item.caseId)&&owners.get(item.caseId)!==projectId)continue
   const attempt=lastAttempt(item.attempts)
   if(attempt)runAt=Math.max(runAt,Date.parse(attempt.at))
  }
  if(!Number.isFinite(runAt))continue
  if(runAt>latest){latest=runAt;ids=[run.id]}else if(runAt===latest)ids.push(run.id)
 }
 return ids.length===1?ids[0]:null
}

export function traceabilityMatrix(workspace:QaWorkspace,projectId:string,options:{runId?:string|null;coverage?:CoverageFilter}={}):TraceabilityMatrix{
 const requirements=workspace.requirements.filter(row=>row.projectId===projectId)
 const cases=workspace.cases.filter(row=>row.projectId===projectId)
 const requirementIds=new Set(requirements.map(row=>row.id))
 const owners=new Map(workspace.cases.map(test=>[test.id,test.projectId]))
 const run=options.runId?workspace.runs.find(row=>row.id===options.runId&&row.projectId===projectId):undefined
 if(options.runId&&!run)throw new Error('Прогон не принадлежит выбранному проекту.')
 const results=new Map<string,TraceabilityResult[]>()
 for(const item of run?.cases??[]){
  if(item.snapshot.projectId!==projectId||owners.has(item.caseId)&&owners.get(item.caseId)!==projectId)continue
  const attempt=lastAttempt(item.attempts)
  const result:TraceabilityResult={caseId:item.caseId,caseTitle:item.snapshot.title,status:attempt?.status??'not-run',at:attempt?.at??null}
  for(const requirementId of new Set(item.snapshot.requirementIds)){
   if(!requirementIds.has(requirementId))continue
   const entries=results.get(requirementId)??[];entries.push(result);results.set(requirementId,entries)
  }
 }
 const rows=requirements.map(requirement=>{
  const plannedCases=cases.filter(test=>test.requirementIds.includes(requirement.id)).map(({id,title})=>({id,title}))
  return {requirementId:requirement.id,requirementTitle:requirement.title,covered:plannedCases.length>0,plannedCases,results:results.get(requirement.id)??[],defects:workspace.defects.filter(defect=>defect.projectId===projectId&&defect.requirementIds.includes(requirement.id)).map(({id,title})=>({id,title}))}
 }).filter(row=>options.coverage==='linked'?row.covered:options.coverage==='gap'?!row.covered:true)
 return {projectId,source:run?{runId:run.id,title:run.title,build:run.build,environment:run.environment,status:run.status,archived:run.archived}:null,rows,orphanCases:cases.filter(test=>!test.requirementIds.some(id=>requirementIds.has(id))).map(({id,title})=>({id,title}))}
}

// Text marker is intentional for formula-like values; the original remains in the JSON export.
function csvCell(value:string):string{
 const text=/^[\s\p{Cc}]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(value)?"'"+value:value
 return '"'+text.replaceAll('"','""')+'"'
}
export function traceabilityCsv(matrix:TraceabilityMatrix):string{
 const header=['project_id','run_id','build','environment','run_status','run_archived','requirement_id','requirement_title','planned_case_ids','planned_coverage','snapshot_case_id','snapshot_case_title','result_status','result_at','defect_ids']
 const records:string[][]=[header]
 for(const row of matrix.rows)for(const result of row.results.length?row.results:[undefined])records.push([
  matrix.projectId,matrix.source?.runId??'',matrix.source?.build??'',matrix.source?.environment??'',matrix.source?.status??'',matrix.source?String(matrix.source.archived):'',row.requirementId,row.requirementTitle,
  JSON.stringify(row.plannedCases.map(test=>test.id)),row.covered?'linked':'gap',result?.caseId??'',result?.caseTitle??'',result?.status??'',result?.at??'',JSON.stringify(row.defects.map(defect=>defect.id)),
 ])
 return '\ufeff'+records.map(record=>record.map(csvCell).join(',')).join('\r\n')+'\r\n'
}
