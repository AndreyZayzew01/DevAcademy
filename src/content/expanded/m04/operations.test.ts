import {it,expect} from 'vitest'
import {lessons,tasks,questions} from '../../index'
import {lessonLearningSchema,taskLearningSchema} from '../../learning-schema'
import {loadLearningSection} from '../../load-material'

it.each(['arch10','arch11','arch12','arch13','arch15','arch16','arch17','arch18','arch19','arch20','arch21','arch22','arch23','arch24'])('%s preserves published records and provides mixed practice',async id=>{
 const lesson=lessons.find(l=>l.id===id)!
 const meta=lessonLearningSchema.parse(lesson.learning)
 const lecture=await loadLearningSection(meta.sectionFiles.lecture)
 expect(lecture).toContain('## ')
 expect(meta.sectionFiles.lecture).toBe(lesson.markdownFile)
 const examples=await loadLearningSection(meta.sectionFiles.examples)
 expect(meta.workedExamples).toHaveLength(5)
 meta.workedExamples.forEach(({title},i)=>expect(examples).toContain('Разбор '+(i+1)+'. '+title))
 const pool=tasks.filter(t=>t.lessonId===id)
 expect(pool).toHaveLength(15)
 expect(questions.filter(q=>q.lessonId===id)).toHaveLength(10)
 for(let i=1;i<=5;i++){
  expect(pool.some(t=>t.id===id+'-task-0'+i)).toBe(true)
  expect(questions.some(q=>q.id===id+'-question-0'+i)).toBe(true)
 }
 for(const t of pool.filter(t=>t.learning)){
  expect(new Set(taskLearningSchema.parse(t.learning).hints).size).toBe(4)
  expect(t.criteria).toHaveLength(5)
  if(t.correct)expect(t.options).toEqual(expect.arrayContaining(t.correct))
 }
 const checks=meta.checkpointTaskIds.map(id=>pool.find(t=>t.id===id)!)
 expect(checks.map(t=>t.kind)).toEqual(['single','theory','theory'])
 expect(checks[0].correct).toHaveLength(1)
})

import {createLoadBalancerModel,routeLoadBalancedRequest,createCacheModel,readCacheModel,updateCacheDatabase,tickCacheTtl} from '../../../domain/architecture'

it('arch10 counts cumulative assignments after a node rejoins',()=>{
 let model=createLoadBalancerModel()
 model.algorithm='least-requests'
 model.nodes[1]!.healthy=false
 for(let i=0;i<6;i++)model=routeLoadBalancedRequest(model)
 expect(model.nodes.map(n=>n.requests)).toEqual([3,0,3])
 model={...model,nodes:model.nodes.map(n=>({...n,healthy:true}))}
 for(let i=0;i<4;i++)model=routeLoadBalancedRequest(model)
 expect(model.nodes.map(n=>n.requests)).toEqual([4,3,3])
})
it('arch13 shows the old cache after missed invalidation until expiry',()=>{
 let state=readCacheModel(createCacheModel())
 state=updateCacheDatabase({...state,redisAvailable:false},1200)
 state=readCacheModel({...state,redisAvailable:true})
 expect(state.cacheValue).toBe(1000)
 for(let i=0;i<3;i++)state=tickCacheTtl(state)
 expect(readCacheModel(state).cacheValue).toBe(1200)
})
