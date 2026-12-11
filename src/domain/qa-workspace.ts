import { z } from 'zod'

const text = z.string().max(4000)
const entityBase = z.object({ id: z.string().min(1), projectId: z.string().min(1), title: z.string().min(1).max(240), updatedAt: z.iso.datetime({ offset: true }) })
export const requirementSchema = entityBase.extend({ description: text, priority: z.enum(['P1','P2','P3']), status: z.enum(['draft','approved','changed']), acceptanceCriteria: z.array(text), tags: z.array(z.string()) })
export const testStepSchema = z.object({ id: z.string(), action: text, expected: text })
export const testCaseSchema = entityBase.extend({ description: text, requirementIds: z.array(z.string()), preconditions: text, data: text, steps: z.array(testStepSchema), priority: z.enum(['P1','P2','P3']), tags: z.array(z.string()), automation: z.enum(['manual','candidate','automated']), automationRef:z.string().max(500).default(''), parameterSets:z.array(z.record(z.string(),z.string())).default([]) })
export const checklistSchema = entityBase.extend({ requirementIds: z.array(z.string()), items: z.array(z.object({ id:z.string(), group:z.string().max(120).default('Общее'), text: z.string().min(1), expected:text, status:z.enum(['not-run','passed','failed','blocked','skipped']), priority:z.enum(['P1','P2','P3']), comment:text })) })
const suiteGroupSchema=z.object({id:z.string().min(1),title:z.string().min(1).max(120),caseIds:z.array(z.string())})
export const suiteSchema = entityBase.extend({ caseIds: z.array(z.string()), purpose: text, groups:z.array(suiteGroupSchema).default([]) })
export const dataSetSchema = entityBase.extend({ format:z.enum(['json','csv']), content:text, seed:z.string() })
const caseSnapshot = testCaseSchema
export const runSchema = entityBase.extend({ suiteId:z.string(), environment:text, build:text, simulated:z.literal(true), status:z.enum(['draft','running','completed']), archived:z.boolean().default(false), cases:z.array(z.object({ caseId:z.string(), snapshot:caseSnapshot, attempts:z.array(z.object({ at:z.iso.datetime({offset:true}), status:z.enum(['passed','failed','blocked','skipped']), actual:text, defectId:z.string().nullable() })) })) })
export const defectStatuses=['new','open','fixed','retest','closed','reopened','rejected','duplicate','cannot-reproduce','deferred','wont-fix'] as const
export const defectAttachmentSchema=z.object({id:z.string().min(1),kind:z.enum(['log','request','screenshot','video','other']),title:z.string().min(1).max(200),reference:z.string().max(1000).default(''),description:text,redacted:z.literal(true)})
export const defectSchema = entityBase.extend({ caseId:z.string().nullable(), runId:z.string().nullable(), requirementIds:z.array(z.string()), relatedDefectIds:z.array(z.string()).default([]), severity:z.enum(['blocker','critical','major','minor','trivial']), priority:z.enum(['P1','P2','P3']), status:z.string().min(1).max(80), archived:z.boolean().default(false), assignee:z.string().max(160).default(''), steps:z.array(text), expected:text, actual:text, environment:text, appVersion:text.default(''), reproFrequency:text.default('Не указана'), attachments:z.array(defectAttachmentSchema).default([]), comments:z.array(z.object({id:z.string(),at:z.iso.datetime({offset:true}),body:text})), history:z.array(z.object({at:z.iso.datetime({offset:true}),from:z.string().nullable(),to:z.string(),reason:text})) })
export const defaultDefectTransitions:Record<string,string[]>={new:['open','rejected','duplicate','cannot-reproduce'],open:['fixed','rejected','duplicate','cannot-reproduce','deferred','wont-fix'],fixed:['retest','reopened'],retest:['closed','reopened'],closed:['reopened'],reopened:['open','fixed','cannot-reproduce'],rejected:['reopened'],duplicate:['closed','reopened'], 'cannot-reproduce':['reopened','rejected'],'deferred':['open','wont-fix'],'wont-fix':['reopened']}
const customDefectStatusSchema=z.object({id:z.string().regex(/^custom-[a-z0-9-]{1,40}$/),label:z.string().min(1).max(80),kind:z.enum(['active','resolved'])})
const defectWorkflowSchema=z.object({projectId:z.string().min(1),transitions:z.record(z.string(),z.array(z.string())),reasons:z.record(z.string(),text).default({}),customStatuses:z.array(customDefectStatusSchema).default([])})
export const planSchema = entityBase.extend({ purpose:text, productDescription:text.default(''), scope:text, inScope:text.default(''), outOfScope:text, testObjectives:text.default(''), testApproach:text.default(''), testLevels:text.default(''), testTypes:text.default(''), testEnvironment:text.default(''), testData:text.default(''), roles:text.default(''), risks:z.array(text), mitigation:text.default(''), entryCriteria:z.array(text), exitCriteria:z.array(text), suspensionCriteria:text.default(''), resumptionCriteria:text.default(''), deliverables:text.default(''), reporting:text.default(''), resources:text, schedule:text })
export const strategySchema = entityBase.extend({ principles:text, levels:text, automation:text, riskApproach:text, environments:text, constraints:text, testPyramid:text.default(''), testTrophy:text.default(''), automationStrategy:text.default(''), environmentStrategy:text.default(''), testDataStrategy:text.default(''), regressionStrategy:text.default(''), cicdQualityGates:text.default(''), tools:text.default(''), coverageAssessment:text.default(''), documentation:text.default('') })
export const reportSchema = entityBase.extend({ runId:z.string().nullable(), summary:text, residualRisks:text, recommendation:z.enum(['ready','ready-with-risks','not-ready']), createdAt:z.iso.datetime({offset:true}) })
export const projectSchema = z.object({ id:z.string().min(1), name:z.string().min(1).max(120), mode:z.enum(['guided','sandbox']), createdAt:z.iso.datetime({offset:true}) })
export const qaWorkspaceSchema = z.object({ projects:z.array(projectSchema), requirements:z.array(requirementSchema), checklists:z.array(checklistSchema), cases:z.array(testCaseSchema), suites:z.array(suiteSchema), dataSets:z.array(dataSetSchema), runs:z.array(runSchema), defects:z.array(defectSchema), defectWorkflows:z.array(defectWorkflowSchema).default([]), plans:z.array(planSchema), strategies:z.array(strategySchema), reports:z.array(reportSchema), trainerAttempts:z.array(z.object({id:z.string(),projectId:z.string(),trainerId:z.number().int().min(1).max(10),answer:text,checkpointAnswers:z.array(text).default([]),selfAssessed:z.boolean(),score:z.number().min(0).max(1),updatedAt:z.iso.datetime({offset:true})})).default([]), skillEvents:z.array(z.object({skill:z.enum(['requirements','checklists','test-cases','test-data','defects','runs','planning','traceability','reports','automation']),at:z.iso.datetime({offset:true}),score:z.number().min(0).max(1),evidence:z.string()})) })
export type QaWorkspace = z.infer<typeof qaWorkspaceSchema>
export const emptyQaWorkspace = (): QaWorkspace => ({ projects:[], requirements:[], checklists:[], cases:[], suites:[], dataSets:[], runs:[], defects:[], defectWorkflows:[], plans:[], strategies:[], reports:[], trainerAttempts:[], skillEvents:[] })

export function validateWorkspace(workspace: QaWorkspace): string[] {
  const errors: string[] = [], ids = new Set<string>()
  const collections = [workspace.projects,workspace.requirements,workspace.checklists,workspace.cases,workspace.suites,workspace.dataSets,workspace.runs,workspace.defects,workspace.plans,workspace.strategies,workspace.reports,workspace.trainerAttempts]
  for (const row of collections.flat()) { if(ids.has(row.id)) errors.push(`Повторяется ID ${row.id}`); ids.add(row.id) }
  const projectIds = new Set(workspace.projects.map(x=>x.id)), reqIds = new Set(workspace.requirements.map(x=>x.id)), caseIds = new Set(workspace.cases.map(x=>x.id)), suiteIds = new Set(workspace.suites.map(x=>x.id)), runIds = new Set(workspace.runs.map(x=>x.id))
  for(const row of [...workspace.requirements,...workspace.checklists,...workspace.cases,...workspace.suites,...workspace.dataSets,...workspace.runs,...workspace.defects,...workspace.plans,...workspace.strategies,...workspace.reports]) if(!projectIds.has(row.projectId)) errors.push(`${row.id}: проект ${row.projectId} не найден`)
  for(const test of workspace.cases) for(const id of test.requirementIds) if(!reqIds.has(id)) errors.push(`${test.id}: требование ${id} не найдено`)
  for(const test of workspace.cases) if(test.parameterSets.length>0){const keys=Object.keys(test.parameterSets[0]).sort();if(!keys.length||test.parameterSets.some(row=>Object.keys(row).sort().join('\0')!==keys.join('\0')))errors.push(`${test.id}: строки параметров должны содержать одинаковые поля`)}
  for(const checklist of workspace.checklists) for(const id of checklist.requirementIds) if(!reqIds.has(id)) errors.push(`${checklist.id}: требование ${id} не найдено`)
  for(const suite of workspace.suites) { for(const id of suite.caseIds) { const test=workspace.cases.find(row=>row.id===id); if(!test) errors.push(`${suite.id}: кейс ${id} не найден`); else if(test.projectId!==suite.projectId) errors.push(`${suite.id}: кейс ${id} относится к другому проекту`) } for(const group of suite.groups) for(const id of group.caseIds) if(!suite.caseIds.includes(id))errors.push(`${suite.id}: группа ${group.id} содержит кейс ${id} вне набора`) }
  for(const run of workspace.runs) { const suite=workspace.suites.find(row=>row.id===run.suiteId); if(!suiteIds.has(run.suiteId)) errors.push(`${run.id}: набор ${run.suiteId} не найден`); else if(suite?.projectId!==run.projectId) errors.push(`${run.id}: набор относится к другому проекту`); for(const item of run.cases) if(item.snapshot.id!==item.caseId) errors.push(`${run.id}: снимок не совпадает с ID кейса ${item.caseId}`) }
  for(const workflow of workspace.defectWorkflows) { const workflowStatuses=new Set<string>([...defectStatuses,...workflow.customStatuses.map(status=>status.id)]); if(!projectIds.has(workflow.projectId)) errors.push(`Workflow: проект ${workflow.projectId} не найден`); const customIds=new Set<string>(); for(const status of workflow.customStatuses){if(defectStatuses.includes(status.id as typeof defectStatuses[number]))errors.push(`Workflow: пользовательский статус ${status.id} конфликтует со стандартным`);if(customIds.has(status.id))errors.push(`Workflow: повторяется пользовательский статус ${status.id}`);customIds.add(status.id)} for(const [from,tos] of Object.entries(workflow.transitions)) { if(!workflowStatuses.has(from)) errors.push(`Workflow: неизвестный исходный статус ${from}`); for(const to of tos) if(!workflowStatuses.has(to)||to===from) errors.push(`Workflow: недопустимый переход ${from} → ${to}`) } }
  for(const defect of workspace.defects) { if(defect.caseId && !caseIds.has(defect.caseId)) errors.push(`${defect.id}: кейс ${defect.caseId} не найден`); if(defect.runId && !runIds.has(defect.runId)) errors.push(`${defect.id}: запуск ${defect.runId} не найден`); for(const id of defect.requirementIds) if(!reqIds.has(id)) errors.push(`${defect.id}: требование ${id} не найдено`); const workflow=workspace.defectWorkflows.find(item=>item.projectId===defect.projectId),allowedStatuses=new Set<string>([...defectStatuses,...(workflow?.customStatuses||[]).map(status=>status.id)]);if(!allowedStatuses.has(defect.status))errors.push(`${defect.id}: неизвестный статус ${defect.status} для проекта`);for(const event of defect.history)if(!allowedStatuses.has(event.to)||(event.from!==null&&!allowedStatuses.has(event.from)))errors.push(`${defect.id}: неизвестный статус в истории переходов`);for(const id of defect.relatedDefectIds){const related=workspace.defects.find(row=>row.id===id);if(!related)errors.push(`${defect.id}: связанный дефект ${id} не найден`);else if(related.projectId!==defect.projectId)errors.push(`${defect.id}: связанный дефект ${id} относится к другому проекту`)} }
  for(const report of workspace.reports) if(report.runId && !runIds.has(report.runId)) errors.push(`${report.id}: запуск ${report.runId} не найден`)
  for(const attempt of workspace.trainerAttempts) if(!projectIds.has(attempt.projectId)) errors.push(`${attempt.id}: проект ${attempt.projectId} не найден`)
  return errors
}

export function runMetrics(run: QaWorkspace['runs'][number]) {
  const latest = run.cases.flatMap(test => test.attempts.length ? [test.attempts[test.attempts.length-1]] : [])
  const executed = latest.filter(x=>x.status==='passed'||x.status==='failed')
  const planned = run.cases.length, completed = latest.length
  return { planned, executed:completed, executionRate: planned ? completed/planned : null, passed:executed.filter(x=>x.status==='passed').length, failed:executed.filter(x=>x.status==='failed').length, passRate: executed.length ? executed.filter(x=>x.status==='passed').length/executed.length : null, blocked:latest.filter(x=>x.status==='blocked').length, skipped:latest.filter(x=>x.status==='skipped').length }
}

export function transitionDefect(defect: QaWorkspace['defects'][number], to: QaWorkspace['defects'][number]['status'], reason: string, at: string, allowed:Record<string,string[]>=defaultDefectTransitions) {
  if(!allowed[defect.status]?.includes(to)) throw new Error(`Недопустимый переход ${defect.status} → ${to}`)
  return {...defect,status:to,updatedAt:at,history:[...defect.history,{at,from:defect.status,to,reason}]}
}

export function generateSyntheticTransfer(seed:string) {
  let state=0; for(const char of seed) state=(Math.imul(state,31)+char.charCodeAt(0))>>>0
  const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state}
  const amount=((next()%5000000)+100)/100
  const suffix=String(next()%1000000).padStart(6,'0')
  return {sender:`QA-${suffix}`,recipient:`QA-${String(next()%1000000).padStart(6,'0')}`,amount:amount.toFixed(2),currency:'TST',idempotencyKey:`idem-${seed}-${String(next()%100000).padStart(5,'0')}`}
}

export type SyntheticDataKind='bank-transfer'|'account'|'order'
export type SyntheticDataMode='valid'|'invalid'|'boundary'
export function generateSyntheticTestData(seed:string,kind:SyntheticDataKind,count:number,min:number,max:number,mode:SyntheticDataMode,linked:boolean) {
  let state=0;for(const char of seed)state=(Math.imul(state,31)+char.charCodeAt(0))>>>0
  const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state}
  const rand=(low:number,high:number)=>low+(next()%(high-low+1))
  const tag=(next()%1000000).toString().padStart(6,'0')
  const accounts=linked?Array.from({length:Math.min(Math.max(count,2),10)},(_,i)=>({id:`QA-ACC-${tag}-${i+1}`,owner:`learner-${tag}-${i+1}`,currency:'TST'})):[]
  const products=linked?Array.from({length:Math.min(count,10)},(_,i)=>({id:`QA-SKU-${tag}-${i+1}`,title:`Учебный товар ${i+1}`,price:rand(100,10000)/100})):[]
  const records=Array.from({length:count},(_,i)=>{
    const offset=mode==='boundary'?[0,-0.01,0.01,max-min,max-min+0.01][i%5]:0
    const amount=mode==='invalid'?(i%3===0?0:i%3===1?min-0.01:max+0.01):mode==='boundary'?Number((min+offset).toFixed(2)):Number((rand(Math.ceil(min*100),Math.floor(max*100))/100).toFixed(2))
    const common={id:`QA-${kind.toUpperCase()}-${tag}-${i+1}`,synthetic:true,seed,index:i+1,validity:mode==='valid'?'expected-valid':mode==='invalid'?'intentionally-invalid':'boundary-probe'}
    if(kind==='bank-transfer')return {...common,senderAccountId:linked?accounts[i%accounts.length]?.id:`QA-SENDER-${tag}-${i+1}`,recipientAccountId:linked?accounts[(i+1)%accounts.length]?.id:`QA-RECIPIENT-${tag}-${i+1}`,amount:mode==='invalid'&&i%3===2?max+0.01:amount,currency:'TST',idempotencyKey:`idem-${tag}-${i+1}`}
    if(kind==='account')return {...common,accountId:linked?accounts[i%accounts.length]?.id:`QA-ACC-${tag}-${i+1}`,ownerId:`learner-${tag}-${i+1}`,role:['customer','support','admin'][i%3],balance:mode==='invalid'&&i%2===0?-Math.abs(amount):amount,currency:'TST'}
    const lower=Math.max(1,Math.ceil(min)),upper=Math.max(lower,Math.floor(max)),quantity=mode==='invalid'&&i%2===0?0:mode==='boundary'?[lower-1,lower,lower+1,upper,upper+1][i%5]:rand(lower,upper)
    return {...common,customerId:`learner-${tag}-${i+1}`,itemId:linked?products[i%products.length]?.id:`QA-SKU-${tag}-${i+1}`,quantity,total:amount,status:['draft','paid','cancelled'][i%3]}
  })
  return {seed,kind,mode,range:{min,max},relatedEntities:{accounts,products},records}
}

export function exportProject(workspace:QaWorkspace, projectId:string): string {
  return JSON.stringify(Object.fromEntries(Object.entries(workspace).map(([key,value])=>[key,key==='projects'?value.filter((row)=>'id' in row && row.id===projectId):key==='skillEvents'?[]:Array.isArray(value)?value.filter((row)=>'projectId' in row && row.projectId===projectId):value])),null,2)
}
export function importProject(raw:string): QaWorkspace {
  let value:unknown; try { value=JSON.parse(raw,(key,v)=>{if(['__proto__','constructor','prototype'].includes(key)) throw new Error(); return v}) } catch { throw new Error('Файл проекта содержит некорректный JSON.') }
  const result=qaWorkspaceSchema.safeParse(value); if(!result.success) throw new Error('Проверьте структуру резервной копии рабочего пространства.')
  const errors=[...validateWorkspace(result.data),...validateProjectOwnership(result.data)]; if(errors.length) throw new Error(errors.join('\n')); return result.data
}

// New project imports must not link independent projects together. Keep the released
// profile decoder's validation unchanged so previously readable profiles retain all data.
function validateProjectOwnership(workspace:QaWorkspace):string[]{
 const errors:string[]=[]
 const requirements=new Map(workspace.requirements.map(row=>[row.id,row.projectId]))
 const cases=new Map(workspace.cases.map(row=>[row.id,row.projectId]))
 const runs=new Map(workspace.runs.map(row=>[row.id,row.projectId]))
 const defects=new Map(workspace.defects.map(row=>[row.id,row.projectId]))
 const check=(owner:{id:string;projectId:string},id:string|null,parents:Map<string,string>,label:string)=>{
  if(id!==null&&parents.has(id)&&parents.get(id)!==owner.projectId)errors.push(`${owner.id}: ${label} ${id} относится к другому проекту`)
 }
 for(const owner of [...workspace.cases,...workspace.checklists,...workspace.defects])for(const id of owner.requirementIds)check(owner,id,requirements,'требование')
 for(const defect of workspace.defects){check(defect,defect.caseId,cases,'кейс');check(defect,defect.runId,runs,'запуск')}
 for(const report of workspace.reports)check(report,report.runId,runs,'запуск')
 for(const run of workspace.runs)for(const item of run.cases){
  check(run,item.caseId,cases,'кейс снимка')
  if(item.snapshot.projectId!==run.projectId)errors.push(`${run.id}: снимок кейса ${item.caseId} относится к другому проекту`)
  for(const id of item.snapshot.requirementIds)check(run,id,requirements,'требование снимка')
  // A snapshot is historical: do not require its case definition to still exist.
  for(const attempt of item.attempts)check(run,attempt.defectId,defects,'дефект')
 }
 return errors
}
