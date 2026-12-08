import { describe, expect, it } from 'vitest'
import { decodeData } from './storage'
import { emptyData } from './model'
import { architectureLabSchema, validateArchitectureLab, type ArchitectureDiagram } from './architecture-lab'

const at = '2026-12-06T00:00:00Z'
const lab=(diagrams:ArchitectureDiagram[])=>({diagrams,experiments:[]})
const diagram = (): ArchitectureDiagram => ({
  id:'d1', title:'Платёж', description:'', kind:'container', qaProjectId:null, createdAt:at, updatedAt:at,
  nodes:[{id:'ui',type:'frontend',name:'Web',responsibility:'Форма',x:80,y:80,boundary:'sut',notes:'',requirementIds:[],caseIds:[],defectIds:[],testLevel:'integration',testObjective:'',testEvidence:'',testRisk:''},{id:'api',type:'backend',name:'API',responsibility:'Перевод',x:360,y:80,boundary:'sut',notes:'',requirementIds:[],caseIds:[],defectIds:[],testLevel:'integration',testObjective:'',testEvidence:'',testRisk:''}],
  edges:[{id:'e1',from:'ui',to:'api',label:'POST /transfers',kind:'http',protocol:'HTTPS',mode:'sync',payload:'amount, recipient',timeoutMs:3000,errors:'401, 409, 5xx'}],
  groups:[],requirements:['REQ-1'],faultPoints:['api'],
})

describe('Architecture Lab schema', () => {
  it('accepts a bounded diagram with directed links and explicit boundaries', () => {
    expect(validateArchitectureLab(lab([diagram()]))).toEqual([])
  })
  it('rejects missing node references, duplicate diagram ids and over-limit collections', () => {
    const invalid = diagram(); invalid.edges[0].to = 'missing'; invalid.groups.push({id:'g',name:'Boundary',nodeIds:['missing']})
    expect(validateArchitectureLab(lab([invalid,invalid])).join(' ')).toContain('отсутствующий компонент')
    expect(()=>architectureLabSchema.parse({diagrams:Array.from({length:21},(_,i)=>({...diagram(),id:`d${i}`}))})).toThrow()
  })
  it('migrates V3 without losing learning and QA records, then preserves V4 diagrams', () => {
    const current = emptyData(); current.favorites.push('arch01'); current.qaWorkspace.projects.push({id:'p',name:'Existing',mode:'sandbox',createdAt:at})
    const {architectureLab: _lab, ...legacy} = {...current,version:3 as const}
    const migrated = decodeData(JSON.stringify(legacy))
    expect(migrated.version).toBe(9); expect(migrated.favorites).toEqual(['arch01']); expect(migrated.qaWorkspace.projects[0].id).toBe('p'); expect(migrated.architectureLab.diagrams).toEqual([])
    migrated.architectureLab.diagrams.push(diagram())
    expect(decodeData(JSON.stringify(migrated)).architectureLab.diagrams[0].edges[0].label).toBe('POST /transfers')
  })
  it('migrates V4 profiles into V5 without dropping existing study data',()=>{
    const current=emptyData();current.favorites.push('keep-favorite');current.lessons.existing={flags:{theory:true,examples:false,quiz:false,practice:false,explain:false},rating:2,note:'keep note',openedAt:at,lastReview:null,nextReview:null}
    const {networkingLab:_network, ...legacy}={...current,version:4 as const}
    const migrated=decodeData(JSON.stringify(legacy))
    expect(migrated.version).toBe(9);expect(migrated.favorites).toEqual(['keep-favorite']);expect(migrated.lessons.existing.note).toBe('keep note');expect(migrated.networkingLab.experiments).toEqual([])
  })
  it('rejects a V4 backup with dangling diagram references', () => {
    const profile=emptyData(), broken=diagram(); broken.faultPoints.push('deleted')
    profile.architectureLab.diagrams.push(broken)
    expect(()=>decodeData(JSON.stringify(profile))).toThrow('архитектурной схемы')
  })
  it('checks the link from a diagram to a real QA Workspace project',()=>{
    const linked=diagram();linked.qaProjectId='project-1'
    expect(validateArchitectureLab(lab([linked]),new Set())).toContain('Платёж: связанный проект QA Workspace не найден')
    expect(validateArchitectureLab(lab([linked]),new Set(['project-1']))).toEqual([])
  })
  it('validates component traceability to project-owned requirements, cases and defects',()=>{
    const linked=diagram();linked.qaProjectId='p';linked.nodes[0].requirementIds=['r'];linked.nodes[0].caseIds=['c'];linked.nodes[0].defectIds=['d']
    const workspace={requirements:[{id:'r',projectId:'p'}],cases:[{id:'c',projectId:'p'}],defects:[{id:'d',projectId:'other'}]}
    expect(validateArchitectureLab(lab([linked]),new Set(['p','other']),workspace)).toEqual(['Платёж: объект дефект d принадлежит другому проекту'])
    workspace.defects[0].projectId='p'
    expect(validateArchitectureLab(lab([linked]),new Set(['p']),workspace)).toEqual([])
  })
})
