import {expect,it} from 'vitest'
import {tasks} from '../../../index'
import {taskLearningSchema} from '../../../learning-schema'

const lesson = tasks.filter(t=>t.lessonId==='f10')
const current = lesson.filter(t=>t.practice)
it('отделяет десять основных проверок от продвинутых и контрольной',()=>{
  expect(current.map(t=>t.practice?.number)).toEqual(Array.from({length:15},(_,i)=>i+1))
  expect(current.filter(t=>t.learning?.mode==='advanced').map(t=>t.practice?.number)).toEqual([11,12,13,14,15])
  expect(current.filter(t=>t.practice?.followUp).map(t=>t.practice?.number)).toEqual([9,10,15])
  expect(lesson.filter(t=>t.learning?.mode==='checkpoint')).toHaveLength(3)
  expect(new Set(lesson.map(t=>t.id)).size).toBe(lesson.length)
  expect(current[6].id).toBe('f10-t5')
  expect(current.slice(10,14).map(t=>t.id)).toEqual(['f10-v2-workload','f10-v2-accessibility-scope','f10-v2-security-policy','f10-v2-recovery-oracle'])
  expect(lesson.find(t=>t.id==='f10-v2-p95-errors')?.practice).toBeUndefined()
  const times = current.slice(0,10).map(t=>t.practice!.time.split('–').map(Number))
  expect(times.reduce((sum,t)=>sum+t[0],0)).toBe(51)
  expect(times.reduce((sum,t)=>sum+t[t.length-1],0)).toBe(55)
  for(const t of current){
    taskLearningSchema.parse(t.learning)
    expect(new Set(t.learning?.hints).size).toBe(t.correct?2:3)
    if (!t.correct) expect(t.criteria).toHaveLength(5)
    expect(t.prompt).not.toMatch(/В разборе|В эталонном|Дополнительные вопросы|Изменение условий/)
  }
})
it('сверяет ключи, проценты и доступный пик',()=>{
  expect(current[0].correct?.map(x=>x[0]).join('')).toBe('ФНФНФНФН')
  expect(current[1].correct?.map(x=>x.split(' (')[0])).toEqual(['Производительность','Совместимость','Доступность интерфейса','Удобство использования','Восстановление','Локализация'])
  expect(current[2].correct).toEqual(['Load Testing','Stress Testing','Spike Testing','Endurance Testing'])
  for(const t of current.slice(0,3)){
    expect(t.correct).toHaveLength(t.fields!.length)
    t.correct!.forEach((key,i)=>expect(t.fields![i].choices).toContain(key))
  }
  expect(current[5].solution).toContain((250/10000*100).toFixed(1).replace('.',',')+'%')
  expect(current[8].solution).toContain(String(1000*0.6)+' запросов')
  expect(current[14].prompt).not.toContain('1,4 секунды')
  expect(current[14].practice?.followUp).toContain('1,4 секунды')
})
