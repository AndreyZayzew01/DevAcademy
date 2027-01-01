import { it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { lessons, topics, questions, tasks } from './index'
import { modules, tracks } from './modules'
import { routes } from './expanded/m01/adaptive'
import summary from './catalog-summary.json'
import { loadLearningSection } from './load-material'
import { cards } from './knowledge/foundations'
import { links } from './knowledge/links'
import { checkKnowledge } from './knowledge/model'

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const revised = new Set(tasks.filter(t=>t.practice).map(t=>t.lessonId))
const advanced = new Set(tasks.filter(t=>t.practice && t.learning?.mode==='advanced').map(t=>t.lessonId))
function archived(t:typeof tasks[number]){
  return revised.has(t.lessonId) && !t.practice && t.learning?.mode!=='checkpoint'
    && (t.learning?.mode!=='advanced' || advanced.has(t.lessonId))
}
const steps = Object.fromEntries(Object.entries(routes).map(([id,list])=>[id,list.map(digest)]))
const baseline = {
  tracks: tracks.map(t=>t.id),
  modules: modules.map(({id,trackId,number,prerequisites,related})=>({id,trackId,number,prerequisites,related})),
  topics: topics.map(({id,moduleId})=>[id,moduleId]),
  lessons: lessons.map(l=>[l.id,l.moduleId,l.topicId,l.markdownFile,l.learning?.sectionFiles]),
  tasks: tasks.map(t=>[t.id,t.lessonId,archived(t)?'archive':'active',digest([t.correct,t.expected,t.solution,t.criteria]),t.knowledgeIds]),
  questions: questions.map(q=>[q.id,q.lessonId,digest([q.answer,q.criteria])]),
  steps,
}
const path='docs/qa102-baseline.json'
const candidate='docs/qa102-candidate.json'
if(process.env.QA102_CANDIDATE==='1'){
  writeFileSync(candidate,JSON.stringify(baseline,null,1)+'\n',{flag:'wx'})
}
const original:typeof baseline=JSON.parse(readFileSync(process.env.QA102_CANDIDATE==='1'?candidate:path,'utf8'))
it('T01 — состав, порядок, ключи и статус публикации QA',()=>{
  for(const key of Object.keys(original) as (keyof typeof original)[])
    expect(JSON.parse(JSON.stringify(baseline[key])),key).toEqual(original[key])
})
it('T01 — уникальность, связи и источники',async()=>{
  function ids(list:{id:string}[]){
    const set=new Set(list.map(x=>x.id))
    expect(set.size).toBe(list.length)
    return set
  }
  const track=ids(tracks), mod=ids(modules), lesson=ids(lessons), question=ids(questions)
  const taskIds=ids(tasks)
  ids(topics)
  expect(checkKnowledge(cards,[...lesson],links,Object.fromEntries(tasks.map(t=>[t.id,t.lessonId])))).toEqual([])
  for(const m of modules){
    expect(track.has(m.trackId)).toBe(true)
    for(const id of [...m.related,...m.prerequisites]) expect(mod.has(id),id).toBe(true)
  }
  for(const t of topics) expect(mod.has(t.moduleId),t.id).toBe(true)
  for(const l of lessons){
    expect(topics.some(t=>t.id===l.topicId&&t.moduleId===l.moduleId),l.id).toBe(true)
    for(const id of l.learning?.prerequisites??[]) expect(lesson.has(id),l.id+' → '+id).toBe(true)
    for(const id of l.learning?.checkpointTaskIds??[]) expect(taskIds.has(id),l.id+' → '+id).toBe(true)
    for(const file of [l.markdownFile,...Object.values(l.learning?.sectionFiles??{}),...(l.learning?.workedExamples??[]).map(e=>e.sectionFile)]){
      if(!file) continue
      const md=await loadLearningSection(file)
      expect(md.trim(),l.id).not.toBe('')
      for(const [,kind,id] of md.matchAll(/\]\(\/(lessons|modules)\/([\w-]+)/g))
        expect((kind==='lessons'?lesson:mod).has(id),l.id+' → '+id).toBe(true)
    }
  }
  for(const t of [...tasks,...questions]){
    expect(lesson.has(t.lessonId),t.id).toBe(true)
    for(const id of t.learning?.relatedLessonIds??[]) expect(lesson.has(id),t.id+' → '+id).toBe(true)
  }
  for(const id of Object.keys(steps)) expect(question.has(id),id).toBe(true)
  expect(lessons.find(l=>l.id==='l15')?.moduleId).toBe('m15')
  const originalText=await loadLearningSection(lessons.find(l=>l.id==='l01')!.markdownFile!)
  const first=originalText.indexOf('Один перевод, шесть вопросов к качеству')
  expect(first).toBeGreaterThanOrEqual(0)
  expect(originalText.indexOf('Где проверять оформление заказа')).toBeGreaterThan(first)
  for(const status of [true,false]) expect(tasks.some(t=>t.lessonId==='f08'&&archived(t)===status)).toBe(true)
  expect(summary.questions).toEqual(questions.map(({id,lessonId,title,level})=>({id,lessonId,title,level})))
},30000)

function breaks(next:typeof steps, known:Set<string>){
  return Object.entries(original.steps).filter(([id,list])=>
    !known.has(id)||!Object.hasOwn(next,id)||digest(next[id])!==digest(list)).map(([id])=>id)
}
it('T16 — опубликованные шаги и их вопросы остаются читаемыми',()=>{
  expect(breaks(steps,new Set(questions.map(q=>q.id)))).toEqual([])
})
it('T16 — копия реестра отвергает удаление, переименование и изменение позиции шага',()=>{
  const id='f02-q2', copy={...steps}, known=new Set(questions.map(q=>q.id))
  const old=copy[id]
  delete copy[id]
  expect(breaks(copy,known)).toEqual([id])
  expect(breaks({...copy,renamed:old},known)).toEqual([id])
  for(const list of [old.slice(0,-1),old.filter((_,i)=>i!==1),[...old].reverse()])
    expect(breaks({...steps,[id]:list},known)).toEqual([id])
  known.delete(id)
  expect(breaks(steps,known)).toEqual([id])
  known.add(id) // архив сохраняет доступ к вопросу и реестру
  known.add('qa102-new')
  expect(breaks({...steps,'qa102-new':old},known)).toEqual([])
})
