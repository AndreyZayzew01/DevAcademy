import {describe,expect,it} from 'vitest'
import {createProgressStore} from './store'
import {decodeData,type ProgressRepository} from './storage'
import {emptyData} from './model'
import type {ArchitectureDiagram,ArchitectureLabData} from './architecture-lab'

const at='2026-12-13T00:00:00Z'
const diagram=(id:string):ArchitectureDiagram=>({id,title:id,description:'',kind:'container',qaProjectId:null,createdAt:at,updatedAt:at,nodes:[],edges:[],groups:[],requirements:[],faultPoints:[]})
const experiment=(id:string):ArchitectureLabData['experiments'][number]=>({id,simulator:'latency',scenario:'sequential',result:'230',snapshot:'{"result":230}',at})
function lockedRepository(){
 const initial=emptyData();initial.architectureLab={diagrams:[diagram('original')],experiments:[experiment('before')]};initial.favorites=['arch01']
 let raw=JSON.stringify(initial),unlock:(()=>void)|undefined
 const repository:ProgressRepository={read:()=>raw,write:value=>{raw=value},subscribe:()=>()=>{},withWriteLock:write=>new Promise<void>(resolve=>{unlock=()=>{write();resolve()}})}
 return {repository,read:()=>decodeData(raw),external:(update:(data:ReturnType<typeof emptyData>)=>void)=>{const data=decodeData(raw);update(data);raw=JSON.stringify(data)},release:()=>{if(!unlock)throw Error('write lock was not requested');unlock()}}
}

describe('targeted architecture updates',()=>{
 it.each(['save','delete'] as const)('keeps changes written by another tab while %s waits for the write lock',async operation=>{
  const backend=lockedRepository(),store=createProgressStore(backend.repository)
  expect(store.getState().upsertArchitectureDiagram).toEqual(expect.any(Function))
  expect(store.getState().deleteArchitectureDiagram).toEqual(expect.any(Function))
  const completion=operation==='save'?store.getState().upsertArchitectureDiagram({...diagram('original'),title:'Edited'}):store.getState().deleteArchitectureDiagram('original')
  expect(completion).toBeInstanceOf(Promise)
  let settled=false;void completion.then(()=>{settled=true})
  await Promise.resolve();expect(settled).toBe(false)
  backend.external(data=>{data.architectureLab.experiments.push(experiment('during-lock'));data.architectureLab.diagrams.push(diagram('other'));data.favorites.push('arch02')})
  backend.release();await Promise.resolve()
  expect(await completion).toEqual({ok:true})
  const data=backend.read()
  expect(data.architectureLab.experiments.map(x=>x.id)).toEqual(['before','during-lock'])
  expect(data.architectureLab.diagrams.find(x=>x.id==='other')).toEqual(diagram('other'))
  expect(data.architectureLab.diagrams.find(x=>x.id==='original')?.title).toBe(operation==='save'?'Edited':undefined)
  expect(data.favorites).toEqual(['arch01','arch02'])
  expect(store.getState().data).toEqual(data)
 })
 it('rejects an upsert that exceeds the latest diagram limit without losing concurrent data or other queued work',async()=>{
  const backend=lockedRepository(),store=createProgressStore(backend.repository)
  expect(store.getState().upsertArchitectureDiagram).toEqual(expect.any(Function))
  const completion=store.getState().upsertArchitectureDiagram(diagram('new'))
  store.getState().saveNote('arch01','Keep queued note')
  backend.external(data=>{data.architectureLab.diagrams=Array.from({length:20},(_,i)=>diagram(`external-${i}`));data.architectureLab.experiments.push(experiment('during-lock'))})
  backend.release();await Promise.resolve()
  const data=backend.read()
  expect(data.architectureLab.diagrams).toHaveLength(20)
  expect(data.architectureLab.diagrams.some(d=>d.id==='new')).toBe(false)
  expect(data.architectureLab.experiments.map(x=>x.id)).toEqual(['before','during-lock'])
  expect(data.lessons.arch01.note).toBe('Keep queued note')
  expect(store.getState().error).toMatch(/20 схем/)
  expect(await completion).toMatchObject({ok:false,error:expect.stringContaining('20 схем')})
 })
 it('keeps explicit full-lab replacement available',async()=>{
  const backend=lockedRepository(),store=createProgressStore(backend.repository)
  store.getState().saveArchitectureLab({diagrams:[],experiments:[]})
  backend.release();await Promise.resolve()
  expect(backend.read().architectureLab).toEqual({diagrams:[],experiments:[]})
 })
})

it('resolves a diagram write failure as an operation result without rejecting ignored promises',async()=>{
 const initial=emptyData();initial.architectureLab={diagrams:[],experiments:[experiment('keep')]}
 const raw=JSON.stringify(initial)
 const repository:ProgressRepository={read:()=>raw,write:()=>{throw Error('quota')},subscribe:()=>()=>{}}
 const store=createProgressStore(repository)
 await expect(store.getState().upsertArchitectureDiagram(diagram('new'))).resolves.toMatchObject({ok:false,error:expect.stringContaining('Не удалось сохранить')})
 expect(decodeData(raw)).toEqual(initial)
})
