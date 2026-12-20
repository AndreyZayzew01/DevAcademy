import {expect,it} from 'vitest'
import {lessons,questions} from '../../../catalog-summary'
import {cards} from '../../../knowledge/foundations'
import {guideMap,initialGuide} from '../../../../domain/questionGuide'
import {routes} from './index'
import {cases} from './cases'

const order=lessons.filter(l=>l.moduleId==='m01').map(l=>l.id)
const scope=questions.filter(q=>order.includes(q.lessonId))
it('разбор есть у каждого вопроса первого модуля и только у него',()=>{
 expect(order).toHaveLength(18)
 expect(Object.keys(routes).sort()).toEqual(scope.map(q=>q.id).sort())
 expect(new Set(Object.values(cases).map(c=>c.claim)).size).toBe(175)
 for(const q of scope){
  const steps=routes[q.id]
  expect(steps.length).toBeGreaterThanOrEqual(2)
  expect(guideMap.safeParse({[q.id]:{...initialGuide,index:steps.length,completed:true}}).success,q.id).toBe(true)
  const item=cases[q.id]
  if(item){
   const refs=[q.id,...(item.then?[item.then]:[]),...('match' in item?item.match:item.select)]
   expect(new Set(refs).size,q.id).toBe(refs.length)
   for(const ref of refs)expect(scope.find(other=>other.id===ref)?.lessonId).toBe(q.lessonId)
  }
 }
})
it('проверяет доступность оснований, подсказки и ветви каждой ситуации',()=>{
 for(const q of scope)for(const step of routes[q.id]){
  if(step.rows)expect(new Set(step.rows.map(row=>row[1])).size,q.id).toBe(2)
  for(const part of [step,...(step.rows??[]).map(row=>row[2])]){
   expect(part.hint,q.id).toBeTruthy()
   expect(part.simpler,q.id).toBeTruthy()
   expect(part.why,q.id).toBeTruthy()
   expect(new Set(part.basic).size).toBe(2)
   for(const id of part.knowledgeIds){
    const lesson=cards.find(c=>c.id===id)?.lesson
    expect(order.slice(0,order.indexOf(q.lessonId)+1),id).toContain(lesson)
   }
  }
 }
})
