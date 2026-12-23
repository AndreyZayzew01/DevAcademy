import {expect,it} from 'vitest'
import {tasks} from '../../../index'
import {taskLearningSchema} from '../../../learning-schema'
import {emptyData,schemaV9} from '../../../../domain/model'

const lesson = tasks.filter(task => task.lessonId === 'l01')
const list = lesson.filter(task => task.practice)
it('сохраняет порядок, ключи и границы двух разделов об уровнях',()=>{
  expect(list.map(task=>task.practice?.number)).toEqual(Array.from({length:20},(_,i)=>i+1))
  expect(list.slice(15).every(t=>t.learning?.mode==='advanced')).toBe(true)
  expect(list.slice(0,15).every(t=>t.learning?.mode!=='advanced')).toBe(true)
  expect(lesson.filter(t=>t.learning?.mode==='checkpoint')).toHaveLength(3)
  expect(list[0].correct).toEqual(['Модульное (Unit)','Интеграционное','Системное','Приёмочное'])
  expect(list[1].correct?.map(x=>x[0])).toEqual(['A','C','E'])
  expect(list[2].correct?.map(x=>x[0])).toEqual(['B'])
  expect(list.filter(t=>t.practice?.followUp).map(t=>t.practice?.number)).toEqual([9,13,14,15,20])
  expect([list[8].id,list[15].id,list[16].id]).toEqual(['t01-2','f09-t3','l01-v2-db-rollback'])
  for (const t of list) {
    taskLearningSchema.parse(t.learning)
    expect(new Set(t.learning?.hints).size).toBe(3)
    if (!t.correct) expect(t.criteria).toHaveLength(5)
    expect(t.mistakes?.length).toBeGreaterThanOrEqual(3)
  }
})

it('читает прежнюю самооценку и новую шкалу без пересчёта истории',()=>{
  const profile=emptyData()
  const old={at:new Date().toISOString(),answer:'старое решение',points:[3,2,2,2,1]}
  const current={...old,answer:'новое решение',balanced:true,points:[2,2,2,2,2]}
  const read=(entries:unknown[])=>schemaV9.safeParse({...profile,scores:{'t01-2':entries}})
  expect(read([old]).success).toBe(true)
  expect(read([current,old]).data?.scores['t01-2']).toEqual([current,old])
  expect(read([{...current,points:old.points}]).success).toBe(false)
  expect(read([{...old,points:current.points}]).success).toBe(false)
})
