import { describe, expect, it } from 'vitest'
import { decodeData } from './storage'
import { emptyData } from './model'
import { emptyQaWorkspace, exportProject, generateSyntheticTransfer, generateSyntheticTestData, importProject, qaWorkspaceSchema, runMetrics, runSchema, suiteSchema, testCaseSchema, transitionDefect, validateWorkspace, type QaWorkspace } from './qa-workspace'

describe('QA Workspace migration', () => {
  it('migrates a V2 profile without losing learning data and creates an empty workspace', () => {
    const old = { ...emptyData(), version: 2 as const, favorites: ['td01'], tasks: { saved: { answer: ['x'], result: 'saved' as const } } }
    const migrated = decodeData(JSON.stringify(old))
    expect(migrated.favorites).toContain('td01')
    expect(migrated.tasks.saved.answer).toEqual(['x'])
    expect(migrated.version).toBe(6)
    expect(migrated.qaWorkspace.projects).toEqual([])
  })

  it('migrates a V1 profile and preserves theme, history, favorites and lesson state', () => {
    const old={version:1 as const,lessons:{lesson:{flags:{theory:true,examples:false,quiz:false,practice:false,explain:false},rating:3,note:'keep',openedAt:'2026-12-06T00:00:00Z',lastReview:null,nextReview:null}},tasks:{},questions:{},favorites:['lesson'],history:[{kind:'lesson-opened',id:'lesson',at:'2026-12-06T00:00:00Z'}],interviews:[],theme:'dark' as const,lastLesson:'lesson'}
    const migrated=decodeData(JSON.stringify(old))
    expect(migrated.version).toBe(6);expect(migrated.theme).toBe('dark');expect(migrated.favorites).toEqual(['lesson']);expect(migrated.lessons.lesson.note).toBe('keep');expect(migrated.history).toHaveLength(1)
  })

  it('rejects a V3 backup with broken workspace links', () => {
    const broken={...emptyData(),version:3 as const}; delete (broken as Partial<typeof broken>).architectureLab; broken.qaWorkspace.cases.push({id:'c',projectId:'missing-project',title:'Case',description:'',requirementIds:[],preconditions:'',data:'',steps:[],priority:'P2',tags:[],automation:'manual',automationRef:'',parameterSets:[],updatedAt:'2026-12-06T00:00:00Z'})
    expect(()=>decodeData(JSON.stringify(broken))).toThrow('ссылки на отсутствующие объекты')
  })

  it('adds backwards-compatible defaults when a saved V3 workspace lacks newer optional fields', () => {
    const profile=emptyData();profile.qaWorkspace.projects.push({id:'p',name:'p',mode:'sandbox',createdAt:'2026-12-06T00:00:00Z'})
    const raw={...profile,qaWorkspace:{...emptyQaWorkspace(),projects:profile.qaWorkspace.projects,cases:[{id:'c',projectId:'p',title:'c',description:'',requirementIds:[],preconditions:'',data:'',steps:[],priority:'P2',tags:[],automation:'manual',updatedAt:'2026-12-06T00:00:00Z'}],defects:[{id:'d',projectId:'p',title:'d',updatedAt:'2026-12-06T00:00:00Z',caseId:null,runId:null,requirementIds:[],severity:'minor',priority:'P3',status:'new',steps:[],expected:'',actual:'',environment:'sim',comments:[],history:[]}]}}
    const decoded=decodeData(JSON.stringify(raw))
    expect(decoded.qaWorkspace.cases[0].automationRef).toBe('')
    expect(decoded.qaWorkspace.defects[0].assignee).toBe('')
    expect(decoded.qaWorkspace.defects[0].archived).toBe(false)
    expect(decoded.qaWorkspace.defects[0].relatedDefectIds).toEqual([])
    expect(decoded.qaWorkspace.defects[0].appVersion).toBe('')
    expect(decoded.qaWorkspace.defects[0].reproFrequency).toBe('Не указана')
    expect(decoded.qaWorkspace.defects[0].attachments).toEqual([])
    expect(decoded.qaWorkspace.defectWorkflows).toEqual([]); expect(decoded.architectureLab.diagrams).toEqual([])
  })

  it('validates entity references and rejects orphan cases', () => {
    const workspace=emptyQaWorkspace(); workspace.projects.push({id:'p',name:'Demo',mode:'sandbox',createdAt:'2026-12-06T00:00:00Z'})
    workspace.cases.push({id:'c',projectId:'p',title:'Case',description:'',requirementIds:['missing'],preconditions:'',data:'',steps:[],priority:'P2',tags:[],automation:'manual',automationRef:'',parameterSets:[],updatedAt:'2026-12-06T00:00:00Z'})
    expect(validateWorkspace(workspace)).toContain('c: требование missing не найдено')
    workspace.defectWorkflows.push({projectId:'p',transitions:{new:['unknown']},reasons:{},customStatuses:[]})
    expect(validateWorkspace(workspace).some(error=>error.includes('Workflow: недопустимый переход new → unknown'))).toBe(true)
  })

  it('supports project-specific defect statuses and validates workflow/history references', () => {
    const workspace=emptyQaWorkspace(),at='2026-12-06T00:00:00Z',project={id:'p',name:'Demo',mode:'sandbox' as const,createdAt:at}
    workspace.projects.push(project)
    workspace.defectWorkflows.push({projectId:'p',transitions:{new:['custom-awaiting-product'],'custom-awaiting-product':['open']},reasons:{'new->custom-awaiting-product':'Product owner triage'},customStatuses:[{id:'custom-awaiting-product',label:'Ожидает решения продукта',kind:'active'}]})
    workspace.defects.push({id:'d',projectId:'p',title:'Wait for product decision',updatedAt:at,caseId:null,runId:null,requirementIds:[],relatedDefectIds:[],severity:'minor',priority:'P3',status:'custom-awaiting-product',archived:false,assignee:'Analyst',steps:['Reproduce'],expected:'Defined result',actual:'Decision pending',environment:'sim',appVersion:'build-1',reproFrequency:'1/1',attachments:[],comments:[],history:[{at,from:'new',to:'custom-awaiting-product',reason:'Product owner triage'}]})
    expect(validateWorkspace(workspace)).toEqual([])
    workspace.defectWorkflows[0].transitions['custom-awaiting-product']=['missing-status']
    expect(validateWorkspace(workspace)).toContain('Workflow: недопустимый переход custom-awaiting-product → missing-status')
  })

  it('preserves nested suite groups, defaults old suites and validates group membership', () => {
    const at='2026-12-06T00:00:00Z',base={id:'s',projectId:'p',title:'Regression',purpose:'Risk-based',caseIds:['c1','c2'],updatedAt:at}
    const suite=suiteSchema.parse({...base,groups:[{id:'g1',title:'P1 · Transfers',caseIds:['c1']},{id:'g2',title:'P2 · Permissions',caseIds:['c2']}]})
    expect(suite.groups).toEqual([{id:'g1',title:'P1 · Transfers',caseIds:['c1']},{id:'g2',title:'P2 · Permissions',caseIds:['c2']}])
    expect(suiteSchema.parse(base).groups).toEqual([])
    const workspace=emptyQaWorkspace();workspace.projects.push({id:'p',name:'Demo',mode:'sandbox',createdAt:at});workspace.cases.push(...['c1','c2'].map(id=>({id,projectId:'p',title:id,description:'',requirementIds:[],preconditions:'',data:'',steps:[],priority:'P2' as const,tags:['transfer'],automation:'manual' as const,automationRef:'',parameterSets:[],updatedAt:at})));workspace.suites.push(suite)
    expect(validateWorkspace(workspace)).toEqual([])
    workspace.suites[0].groups[0].caseIds=['missing']
    expect(validateWorkspace(workspace)).toContain('s: группа g1 содержит кейс missing вне набора')
  })

  it('stores parameterized case rows and rejects inconsistent parameter columns', () => {
    const at='2026-12-06T00:00:00Z',base={id:'c',projectId:'p',title:'Boundary transfer',description:'',requirementIds:[],preconditions:'',data:'',steps:[],priority:'P1' as const,tags:['transfer'],automation:'manual' as const,automationRef:'',parameterSets:[],updatedAt:at}
    const parameterized=testCaseSchema.parse({...base,parameterSets:[{amount:'1.00',expected:'accepted'},{amount:'50000.01',expected:'rejected'}]})
    expect(parameterized.parameterSets).toEqual([{amount:'1.00',expected:'accepted'},{amount:'50000.01',expected:'rejected'}])
    expect(testCaseSchema.parse(base).parameterSets).toEqual([])
    const workspace=emptyQaWorkspace();workspace.projects.push({id:'p',name:'Demo',mode:'sandbox',createdAt:at});workspace.cases.push({...parameterized,parameterSets:[{amount:'1.00',expected:'accepted'},{amount:'50000.01',reason:'outside'}]})
    expect(validateWorkspace(workspace)).toContain('c: строки параметров должны содержать одинаковые поля')
  })

  it('calculates execution rate by planned cases and pass rate among executed latest outcomes', () => {
    const run={id:'r',projectId:'p',title:'Run',updatedAt:'2026-12-06T00:00:00Z',suiteId:'s',environment:'sim',build:'b',simulated:true as const,status:'running' as const,archived:false,cases:[
      {caseId:'a',snapshot:{} as QaWorkspace['cases'][number],attempts:[{at:'2026-12-06T00:00:00Z',status:'failed' as const,actual:'x',defectId:null},{at:'2026-12-06T00:01:00Z',status:'passed' as const,actual:'y',defectId:null}]},
      {caseId:'b',snapshot:{} as QaWorkspace['cases'][number],attempts:[{at:'2026-12-06T00:00:00Z',status:'blocked' as const,actual:'z',defectId:null}]},
      {caseId:'c',snapshot:{} as QaWorkspace['cases'][number],attempts:[]},
    ]}
    expect(runMetrics(run)).toMatchObject({planned:3,executed:2,executionRate:2/3,passed:1,failed:0,passRate:1,blocked:1})
  })

  it('defaults archived to false when parsing a run saved before archive support', () => {
    const oldRun={id:'r',projectId:'p',title:'Run',updatedAt:'2026-12-06T00:00:00Z',suiteId:'s',environment:'sim',build:'b',simulated:true,status:'running',cases:[]}
    expect(runSchema.parse(oldRun).archived).toBe(false)
  })

  it('defaults defect workflow settings for workspaces created before customization', () => {
    const {defectWorkflows: _discarded,...oldWorkspace}=emptyQaWorkspace()
    expect(qaWorkspaceSchema.parse(oldWorkspace).defectWorkflows).toEqual([])
    const parsed=qaWorkspaceSchema.parse({...emptyQaWorkspace(),defectWorkflows:[{projectId:'p',transitions:{new:['open']}}]})
    expect(parsed.defectWorkflows[0]?.reasons).toEqual({})
    expect(parsed.defectWorkflows[0]?.customStatuses).toEqual([])
  })

  it('adds empty sections to legacy test plans without changing their saved content', () => {
    const oldPlan={id:'plan-old',projectId:'p',title:'Старый план',updatedAt:'2026-12-06T00:00:00Z',purpose:'Перевод денег',scope:'Основной поток',outOfScope:'Банк-эквайер',risks:['Двойное списание'],entryCriteria:['Требования согласованы'],exitCriteria:['Нет блокирующих дефектов'],resources:'QA',schedule:'До релиза'}
    const oldStrategy={id:'strategy-old',projectId:'p',title:'Старая стратегия',updatedAt:'2026-12-06T00:00:00Z',principles:'Проверять риски',levels:'API и UI',automation:'CI smoke',riskApproach:'Финансовый риск первый',environments:'Staging',constraints:'Нет production'}
    const parsed=qaWorkspaceSchema.parse({...emptyQaWorkspace(),projects:[{id:'p',name:'Demo',mode:'sandbox',createdAt:'2026-12-06T00:00:00Z'}],plans:[oldPlan],strategies:[oldStrategy]})
    expect(parsed.plans[0]).toMatchObject({purpose:'Перевод денег',scope:'Основной поток',risks:['Двойное списание'],productDescription:'',inScope:'',testObjectives:'',suspensionCriteria:'',reporting:''})
    expect(parsed.strategies[0]).toMatchObject({principles:'Проверять риски',automation:'CI smoke',testPyramid:'',testDataStrategy:'',cicdQualityGates:'',documentation:''})
  })

  it('preserves defect transition history and refuses invalid transitions', () => {
    const at='2026-12-06T00:00:00Z'; const defect={id:'d',projectId:'p',title:'bug',updatedAt:at,caseId:null,runId:null,requirementIds:[],relatedDefectIds:[],severity:'major' as const,priority:'P2' as const,status:'new' as const,archived:false,assignee:'Unassigned',steps:[],expected:'',actual:'',environment:'sim',appVersion:'build-1',reproFrequency:'1/1',attachments:[],comments:[],history:[]}
    const open=transitionDefect(defect,'open','Подтверждён',at)
    expect(open.history).toHaveLength(1); expect(()=>transitionDefect(defect,'closed','',at)).toThrow('Недопустимый переход')
    const custom=transitionDefect(defect,'closed','Разрешено пользовательским процессом',at,{new:['closed']})
    expect(custom.status).toBe('closed')
    const triaged=transitionDefect(defect,'cannot-reproduce','Evidence insufficient',at)
    expect(triaged.status).toBe('cannot-reproduce')
    expect(triaged.history[0]?.reason).toBe('Evidence insufficient')
  })

  it('exports and validates a single project independently', () => {
    const workspace=emptyQaWorkspace();workspace.projects.push({id:'p',name:'Demo',mode:'sandbox',createdAt:'2026-12-06T00:00:00Z'});workspace.defectWorkflows.push({projectId:'p',transitions:{new:['closed']},reasons:{},customStatuses:[]})
    const imported=importProject(exportProject(workspace,'p'))
    expect(imported.projects).toHaveLength(1); expect(imported.projects[0].id).toBe('p')
    expect(imported.defectWorkflows[0]?.transitions.new).toEqual(['closed'])
  })

  it('generates repeatable synthetic test data from a seed', () => {
    expect(generateSyntheticTransfer('seed-1')).toEqual(generateSyntheticTransfer('seed-1'))
    expect(generateSyntheticTransfer('seed-1').sender).not.toBe(generateSyntheticTransfer('seed-2').sender)
  })

  it('generates configurable, repeatable data with boundary values and linked entities', () => {
    const first=generateSyntheticTestData('fixed-seed','bank-transfer',7,1,100,'boundary',true)
    expect(first).toEqual(generateSyntheticTestData('fixed-seed','bank-transfer',7,1,100,'boundary',true))
    expect(first.records).toHaveLength(7)
    expect(first.relatedEntities.accounts.length).toBeGreaterThanOrEqual(2)
    const transfers=first.records as Record<string,unknown>[]
    expect(transfers[0].senderAccountId).not.toBe(transfers[0].recipientAccountId)
    expect(transfers.some(row=>row.amount===1||row.amount===100||row.amount===0.99||row.amount===100.01)).toBe(true)
    const validOrders=generateSyntheticTestData('order-seed','order',12,4,7,'valid',false)
    expect((validOrders.records as Record<string,unknown>[]).every(row=>Number(row.quantity)>=4&&Number(row.quantity)<=7)).toBe(true)
    const invalid=generateSyntheticTestData('fixed-seed','order',3,1,5,'invalid',false)
    expect((invalid.records as Record<string,unknown>[]).some(row=>row.quantity===0)).toBe(true)
  })
})
