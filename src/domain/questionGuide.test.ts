import {it,expect} from 'vitest'
import {createProgressStore,exportData} from './index'
import {emptyData} from './model'
import {decodeData} from './storage'

it('переносит шаг пилота в старый профиль, экспортирует и сбрасывает без возврата старых ключей',()=>{
 let raw=JSON.stringify(emptyData())
 const repo={read:()=>raw,write:(next:string)=>{raw=next},subscribe:()=>()=>{},
  readLegacyGuide:(key:string)=>key.endsWith('f02-q2')?'{"index":2,"phase":"ask"}':null}
 const store=createProgressStore(repo)
 const get=store.getState
 const step=get().data.guides!['f02-q2']
 expect(step.index).toBe(2)
 get().saveGuide('f02-q2',{...step,review:true,difficulties:['QA-C01'],answers:{0:true}})
 const backup=exportData(get().data)
 expect(decodeData(backup)).toEqual(get().data)
 get().reset()
 expect(createProgressStore(repo).getState().data.guides).toEqual({})
 get().importData(backup)
 expect(get().data.guides?.['f02-q2'].review).toBe(true)
 expect(()=>get().importData(JSON.stringify({...get().data,guides:{'f02-q2':{...step,index:5}}}))).toThrow()
 store.dispose()
})
