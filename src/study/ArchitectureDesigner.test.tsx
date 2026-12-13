import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useStore } from 'zustand'
import * as domain from '../domain'
import { createProgressStore, type ProgressState } from '../domain/store'
import { emptyData } from '../domain/model'
import { decodeData, type ProgressRepository } from '../domain/storage'
import { ArchitectureDesigner } from './ArchitectureDesigner'
import { useProgress, type ArchitectureDiagram, type ArchitectureLabData } from '../domain'

describe('Architecture Designer',()=>{
  it('creates and persists an architecture with typed directed flow and test boundaries',async()=>{
    useProgress.getState().reset()
    render(<MemoryRouter><ArchitectureDesigner/></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Добавить компонент'),{target:{value:'frontend'}})
    fireEvent.click(screen.getByRole('button',{name:'Добавить блок'}))
    fireEvent.change(screen.getByLabelText('Добавить компонент'),{target:{value:'database'}})
    fireEvent.click(screen.getByRole('button',{name:'Добавить блок'}))
    const nodes=screen.getAllByRole('button',{name:/перемещаемый компонент/i})
    expect(nodes).toHaveLength(2)
    const ids=useProgress.getState().data.architectureLab.diagrams
    expect(ids).toHaveLength(0)
    // The two selector options use the accessible component names.
    const from=screen.getByLabelText('Источник компонента'),to=screen.getByLabelText('Компонент назначения')
    fireEvent.change(from,{target:{value:within(from).getByRole('option',{name:'Frontend'}).getAttribute('value')}})
    fireEvent.change(to,{target:{value:within(to).getByRole('option',{name:'База данных'}).getAttribute('value')}})
    fireEvent.click(screen.getByRole('button',{name:/добавить поток/i}))
    expect(screen.getByText(/Контракты потоков/)).toBeInTheDocument()
    await act(async()=>{fireEvent.click(screen.getByRole('button',{name:/сохранить/i}))})
    expect(screen.getByRole('status')).toHaveTextContent('Схема сохранена')
    expect(useProgress.getState().data.architectureLab.diagrams).toHaveLength(1)
    expect(useProgress.getState().data.architectureLab.diagrams[0].edges).toHaveLength(1)
  })
})

const savedDiagram=(id:string):ArchitectureDiagram=>({id,title:id,description:'Сохранённая схема',kind:'container',qaProjectId:null,createdAt:'2026-12-13T00:00:00Z',updatedAt:'2026-12-13T00:00:00Z',nodes:[],edges:[],groups:[],requirements:[],faultPoints:[]})
const experiment=(id:string):ArchitectureLabData['experiments'][number]=>({id,simulator:'cache',scenario:'Cache miss',result:'1000',snapshot:'{"databaseValue":1000}',at:'2026-12-13T00:00:00Z'})

it.each(['save','delete'] as const)('preserves simulator snapshots and other diagrams after mounting the editor and %s',async operation=>{
 useProgress.getState().reset()
 const original=savedDiagram('original'),other=savedDiagram('other'),first=experiment('before-mount'),later=experiment('after-mount')
 useProgress.getState().saveArchitectureLab({diagrams:[original],experiments:[first]})
 useProgress.getState().toggleFavorite('arch01')
 render(<MemoryRouter><ArchitectureDesigner/></MemoryRouter>)
 fireEvent.change(screen.getByLabelText('Название',{selector:'input'}),{target:{value:'Локальная редакция'}})
 act(()=>{useProgress.getState().saveArchitectureLab({diagrams:[original,other],experiments:[first,later]})})
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:operation==='save'?'Сохранить':'Удалить'}))})
 const profile=useProgress.getState().data
 expect(profile.architectureLab.experiments).toEqual([first,later])
 expect(profile.architectureLab.diagrams.find(d=>d.id==='other')).toEqual(other)
 expect(profile.architectureLab.diagrams.find(d=>d.id==='original')?.title).toBe(operation==='save'?'Локальная редакция':undefined)
 expect(profile.favorites).toContain('arch01')
})


afterEach(()=>vi.restoreAllMocks())
it.each(['cap','qa-reference'] as const)('keeps draft and never reports success when delayed commit is refused by %s',async conflict=>{
 const initial=emptyData(),original=savedDiagram('original')
 if(conflict==='qa-reference'){
  initial.qaWorkspace.projects.push({id:'qa',name:'QA',mode:'sandbox',createdAt:'2026-12-13T00:00:00Z'})
  initial.qaWorkspace.requirements.push({id:'req',projectId:'qa',title:'Rule',description:'',priority:'P1',status:'approved',acceptanceCriteria:[],tags:[],updatedAt:'2026-12-13T00:00:00Z'})
  original.qaProjectId='qa'
  original.nodes.push({id:'node',type:'backend',name:'API',responsibility:'',x:0,y:0,boundary:'sut',notes:'',requirementIds:['req'],caseIds:[],defectIds:[],testLevel:'integration',testObjective:'',testEvidence:'',testRisk:''})
 }
 initial.architectureLab={diagrams:[original],experiments:[experiment('before')]}
 let raw=JSON.stringify(initial),unlock:(()=>void)|undefined
 const repository:ProgressRepository={read:()=>raw,write:value=>{raw=value},subscribe:()=>()=>{},withWriteLock:write=>new Promise<void>(resolve=>{unlock=()=>{write();resolve()}})}
 const store=createProgressStore(repository)
 vi.spyOn(domain,'useProgress').mockImplementation(((selector:(state:ProgressState)=>unknown)=>useStore(store,selector)) as unknown as typeof domain.useProgress)
 render(<MemoryRouter><ArchitectureDesigner/></MemoryRouter>)
 if(conflict==='cap')fireEvent.click(screen.getByRole('button',{name:'Новая схема'}))
 const title=screen.getAllByLabelText('Название',{selector:'input'})[0]
 fireEvent.change(title,{target:{value:'Несохранённый черновик'}})
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Сохранить'}))})
 const fresh=decodeData(raw)
 fresh.architectureLab.experiments.push(experiment('while-locked'))
 if(conflict==='cap')fresh.architectureLab.diagrams=Array.from({length:20},(_,i)=>savedDiagram('external-'+i))
 else{
  fresh.qaWorkspace.requirements=[]
  fresh.architectureLab.diagrams[0].nodes[0].requirementIds=[]
  fresh.architectureLab.diagrams.push(savedDiagram('other'))
 }
 raw=JSON.stringify(fresh)
 expect(screen.queryByText('Схема сохранена в профиле.')).not.toBeInTheDocument()
 expect(title).toHaveValue('Несохранённый черновик')
 await act(async()=>{unlock!();await Promise.resolve()})
 expect(screen.queryByText('Схема сохранена в профиле.')).not.toBeInTheDocument()
 expect(screen.getByRole('alert')).toHaveTextContent(conflict==='cap'?'20 схем':'отсутствующий объект')
 expect(screen.getAllByLabelText('Название',{selector:'input'})[0]).toHaveValue('Несохранённый черновик')
 expect(decodeData(raw)).toEqual(fresh)
})
