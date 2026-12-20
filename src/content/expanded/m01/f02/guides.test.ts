import {expect,it} from 'vitest'
import {cards} from '../../../knowledge/foundations'
import {guides} from './guides'
import {guideMap,initialGuide} from '@/domain/questionGuide'
import {readGuide} from '@/domain'
import lesson from '../../../generated/lessons/f02.json'

it('покрывает вопросы f02 и опирается на доступные знания',()=>{
 expect(Object.keys(guides).sort()).toEqual(lesson.questions.map(q=>q.id).sort())
 for(const [id,guide] of Object.entries(guides)){
  const index=guide!.steps.length
  expect(index).toBeGreaterThanOrEqual(2)
  expect(guideMap.safeParse({[id]:{...initialGuide,index,completed:true}}).success).toBe(true)
 }
 for(const guide of Object.values(guides)) for(const step of guide!.steps){
  for(const id of step.knowledgeIds) expect(['f01','f02']).toContain(cards.find(c=>c.id===id)?.lesson)
  if(step.rows)expect(new Set(step.rows.map(row=>row[1])).size).toBe(2)
  expect(['f01','f02']).toContain(cards.find(c=>c.id===step.knowledgeIds[0])?.lesson)
  expect(step.options[0]).not.toBe(step.options[1])
 }
})
it('безопасно читает отсутствующий или повреждённый шаг',()=>{
 for(const raw of [null,'{','{"phase":"ask","index":99}','{"phase":"passed","index":2}']){
  expect(readGuide({read:()=>raw},2)).toEqual({index:0,phase:'ask'})
 }
})
