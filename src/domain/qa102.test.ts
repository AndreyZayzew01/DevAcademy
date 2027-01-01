import {it,expect,vi} from 'vitest'
import {createProgressStore} from './store'
import {decodeData,exportData,type ProgressRepository} from './storage'
import {lessonPercent,totalPercent} from './learning'
import {emptyProfile,expectedV9,guide,profile} from '../../tests/qa102-profile'
import * as ext from '../../tests/qa102-extension'
import {modulePercent,completedModules,moduleLessons,completedTasks} from '../entities/course/lib/catalog'
import {lessons,tasks,questions} from '../content/catalog-summary'
import {guideMap} from './questionGuide'

function memory(initial:string|null){
  let raw=initial
  const repo:ProgressRepository={read:()=>raw,write:value=>{raw=value},subscribe:()=>()=>{}}
  return {repo,raw:()=>raw,open:()=>createProgressStore(repo).getState}
}
it.each([1,2,3,4,5,6,7,8,9,0])('T05 — полный цикл профиля %i',version=>{
  const input=version?profile(version):emptyProfile
  const original=JSON.stringify(input), expected=expectedV9(input)
  const db=memory(original), first=db.open()
  expect(first().error).toBeNull()
  expect(first().data).toEqual(expected)
  expect(db.raw()).toBe(original)
  const backup=exportData(first().data)
  expect(JSON.parse(backup)).toEqual(expected)
  const target=memory(null), second=target.open()
  second().importData(backup)
  second().importData(backup)
  expect(target.open()().data).toEqual(expected)
  second().saveTask('f08-t5',['Изменено'],'correct')
  const next=target.open()().data
  const at=next.history[0].at
  expect(Date.parse(at)).toBeGreaterThan(0)
  const result={answer:['Изменено'],result:'correct'}
  expected.history.unshift({kind:'task-correct',id:'f08-t5',at})
  expected.tasks['f08-t5']={...result,attempts:[{...result,at},...(expected.tasks['f08-t5']?.attempts??[])]}
  expect(next).toEqual(expected)
  expect(JSON.parse(exportData(next))).toEqual(expected)
})
const valid=JSON.stringify(profile())
it.each([
  ['JSON','{'],['поле',JSON.stringify({...profile(),history:42})],
  ['версия',JSON.stringify({...profile(),version:100})],
  ['разбор',JSON.stringify({...profile(),guides:{unknown:guide}})]
])('T06 — повреждение: %s',(_,bad)=>{
  const db=memory(bad), get=db.open()
  expect(get().error).toMatch(/прочитать/)
  get().saveNote('f02','Не затирать')
  expect(db.raw()).toBe(bad)
  get().importData(valid)
  expect(db.open()().data).toEqual(profile())
  const before=db.raw()
  expect(()=>get().importData(bad)).toThrow()
  expect(db.raw()).toBe(before)
  expect(get().data).toEqual(profile())
})
it('T06 — пустое хранилище, необязательные поля и неизвестные материалы',()=>{
  const db=memory(null), get=db.open()
  expect(get().data).toEqual(emptyProfile)
  expect(db.raw()).toBeNull()
  const input={...emptyProfile,tasks:{legacy:{answer:['A'],result:'saved'}},favorites:['legacy']}
  get().importData(JSON.stringify(input))
  get().saveNote('f02','note')
  expect(db.open()().data.tasks).toEqual(input.tasks)
  expect(db.open()().data.favorites).toEqual(input.favorites)
})
it.each(['read','write','quota'])('T06 — %s, исходник и восстановление',kind=>{
  const db=memory(valid), {read,write}=db.repo
  if(kind==='read') db.repo.read=()=>{throw new Error('read')}
  else db.repo.write=()=>{throw new DOMException('write',kind==='quota'?'QuotaExceededError':'SecurityError')}
  const get=db.open()
  get().saveNote('f02','В памяти')
  expect(get().error).toMatch(kind==='read'?/прочитать/:/сохранить/)
  expect(db.raw()).toBe(valid)
  if(kind!=='read')expect(JSON.parse(exportData(get().data)).lessons.f02.note).toBe('В памяти')
  Object.assign(db.repo,{read,write})
  get().importData(valid)
  expect(db.open()().data).toEqual(profile())
})
it('T16 — состояния, обе ветви, повторение и прежний шаг',()=>{
  const db=memory(valid)
  const get=db.open()
  expect(get().data.guides?.['f02-q1']).toBeUndefined()
  for(const change of [{index:0},{phase:'basic',branch:0,answers:{0:false}},{phase:'passed'}, {index:2},{index:3,completed:true}]){
    const step=guideMap.parse({'f02-q2':{...guide,...change}})['f02-q2']
    get().saveGuide('f02-q2',step)
    const data=db.open()().data
    expect(data.guides?.['f02-q2']).toEqual(step)
    expect(data.questions).toEqual(profile().questions)
  }
  const old=memory(JSON.stringify(emptyProfile))
  old.repo.readLegacyGuide=key=>key.endsWith('f02-q2')?'{"index":2,"phase":"ask"}':null
  expect(old.open()().data.guides?.['f02-q2'].index).toBe(2)
  expect(old.raw()).toBe(JSON.stringify(emptyProfile))
})
it('T16 — декодирование V9 с изменённым реестром без изменения JSON',async()=>{
  const {routes}=await import('../content/expanded/m01/adaptive')
  const id='f02-q2', list=routes[id]
  const input=profile()
  input.guides[id]={...guide,index:2,phase:'basic'}
  const db=memory(JSON.stringify(input)), raw=db.raw()!
  const {[id]:removed,...rest}=routes
  try{
    for(const registry of [rest,{...rest,renamed:removed},{...rest,[id]:list.slice(0,1)},{...rest,[id]:list.slice(0,-1)}]){
      vi.resetModules()
      vi.doMock('../content/expanded/m01/adaptive',()=>({routes:registry}))
      const storage=await import('./storage')
      expect(()=>storage.decodeData(raw)).toThrow()
      // На границе длины ask остаётся валидным, хотя смысл шага меняется.
      // Именно поэтому T16 дополнительно сравнивает отпечатки шагов до выпуска.
      if(registry[id]?.length===2){
        const boundary=JSON.stringify({...input,guides:{[id]:{...guide,index:2}}})
        expect(storage.decodeData(boundary).guides?.[id].index).toBe(2)
      }
      expect(db.raw()).toBe(JSON.stringify(input))
    }
    vi.resetModules()
    vi.doMock('../content/expanded/m01/adaptive',()=>({routes:{...routes,extra:list}}))
    expect((await import('./storage')).decodeData(raw)).toEqual(input)
  } finally {
    vi.doUnmock('../content/expanded/m01/adaptive')
    vi.resetModules()
  }
},30000)
it('T17 — m09 в изолированной сводке, старые записи и 80 → 53',()=>{
  const p=decodeData(valid)
  const ids=['f02','f08']
  expect(ids.map(id=>lessonPercent(p,id))).toEqual([60,100])
  expect(totalPercent(p,ids)).toBe(80)
  expect(modulePercent(p,'m01')).toBeGreaterThan(0)
  expect(modulePercent(p,'m01')).toBeLessThan(100)
  expect(modulePercent(p,'qa102-empty')).toBe(0)
  const old=JSON.stringify({lessons,tasks,questions})
  const n=lessons.length,t=tasks.length,q=questions.length
  try{
    lessons.push(ext.lesson)
    tasks.push(...ext.tasks)
    questions.push(...ext.questions)
    expect(moduleLessons('m09')).toContainEqual(ext.lesson)
    expect(ext.lesson.topicId).toBe(ext.topic.id)
    expect(lessonPercent(p,ext.lessonId)).toBe(0)
    expect(totalPercent(p,[...ids,ext.lessonId])).toBe(53)
    expect(JSON.stringify({lessons:lessons.slice(0,n),tasks:tasks.slice(0,t),questions:questions.slice(0,q)})).toBe(old)
    expect(JSON.parse(exportData(p))).toEqual(profile())
    const count=completedTasks(p)
    p.tasks['f08-t5'].result='self-checked'
    expect(completedTasks(p)).toBe(count+1)
  } finally {lessons.length=n; tasks.length=t; questions.length=q}
})
it('10.2 — 249/250 уже даёт завершённый модуль',()=>{
  const p=decodeData(valid), old=lessons.slice()
  try{
    lessons.length=0
    for(let i=0;i<50;i++){
      const id='qa102-round-'+i
      lessons.push({...ext.lesson,id})
      p.lessons[id]=structuredClone(p.lessons.f08)
    }
    expect(completedModules(p)).toBe(1)
    p.lessons['qa102-round-0'].flags.practice=false
    expect(modulePercent(p,'m09')).toBe(100)
    expect(completedModules(p)).toBe(1)
    p.lessons['qa102-round-1'].flags.practice=false
    expect(completedModules(p)).toBe(0)
  } finally {lessons.splice(0,lessons.length,...old)}
})
