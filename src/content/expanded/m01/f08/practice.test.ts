import {expect,it} from 'vitest'
import {tasks} from '../../../index'
import {taskLearningSchema} from '../../../learning-schema'

const lesson = tasks.filter(t=>t.lessonId==='f08')
const current = lesson.filter(t=>t.practice)
it('разделяет практику требований, интервью и контрольную, сохраняет совместимые ID',()=>{
  expect(current.map(t=>t.practice?.number)).toEqual(Array.from({length:20},(_,i)=>i+1))
  expect(current.filter(t=>t.learning?.mode==='advanced').map(t=>t.practice?.number)).toEqual([16,17,18,19,20])
  expect(current.filter(t=>t.practice?.followUp).map(t=>t.practice?.number)).toEqual([13,14,15,20])
  expect(lesson.filter(t=>t.learning?.mode==='checkpoint')).toHaveLength(3)
  expect(new Set(lesson.map(t=>t.id)).size).toBe(lesson.length)
  expect([current[5].id,current[7].id,current[17].id]).toEqual(['f08-t3','f08-v2-acceptance-criteria','f08-v2-time-zone'])
  expect(lesson.find(t=>t.id==='f08-t5')?.practice).toBeUndefined()
  expect(current[0].correct).toEqual(['Бизнес-требование','Пользовательское','Функциональное системное','Требование к производительности'])
  expect(current[1].correct?.map(t=>t[0])).toEqual(['B','D','F'])
  expect(current[2].correct).toEqual(['Неполнота','Противоречие','Неоднозначность','Нет проверяемого критерия'])
  for(const task of current){
    taskLearningSchema.parse(task.learning)
    expect(new Set(task.learning?.hints).size).toBe(3)
    expect(task.mistakes?.length).toBeGreaterThanOrEqual(3)
    if(!task.correct)expect(task.criteria).toHaveLength(5)
    task.correct?.forEach((key,i)=>expect(task.options??task.fields?.[i].choices).toContain(key))
    expect(task.prompt).not.toMatch(/В эталонном|В разборе|После первого ответа/)
  }
})

it('проверяет расчёты скидок, комиссий и смену срока хранения',()=>{
  for(const subtotal of [3200*0.9,3000*0.9,2000*0.9+1000]){
    expect(current[8].solution).toContain(`${subtotal} + 0 = ${subtotal}`)
    expect(current[8].solution).toContain(`${subtotal} + 300 = ${subtotal+300}`)
  }
  for(const amount of [15000,20000]){
    const total=(35000+amount)*101/100
    expect(current[9].solution).toContain(String(total).replace(/(\d{3})$/, ' $1'))
  }
  const orders=current[18].solution.split('\n').filter(row=>/^\| [A-D] \|/.test(row))
  expect(orders).toHaveLength(4)
  function instant(value:string){
    const [day,month,hour,minute]=value.split(/[. :]/).map(Number)
    return Date.UTC(2027,month-1,day,hour-3,minute)
  }
  for(const row of orders){
    const [, ,created,ready,hours,end]=row.split('|').map(s=>s.trim())
    expect(Number(hours)).toBe(instant(created)<instant('01.04 00:00')?72:120)
    expect(instant(end)).toBe(instant(ready)+Number(hours)*3600000)
  }
})
