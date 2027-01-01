import {expect,it} from 'vitest'
import {emptyLearningProgress,learningProgressSchema,emptyKnowledge} from '@/domain/learning-progress'
import {cards} from './foundations'
import {checkKnowledge,matches} from './model'

it('detects missing prerequisites, dependency cycles, duplicate ids and future knowledge',()=>{
 const a={...cards[0],requires:[cards[1].id,'absent'],related:[]}
 const b={...cards[1],lesson:'f02',requires:[a.id],related:[]}
 const errors=checkKnowledge([a,{...a},b],['f01','f02'],{t:[b.id]},{t:'f01'})
 expect(errors).toEqual(expect.arrayContaining(['duplicate '+a.id,'missing absent','cycle '+a.id,'order '+a.id,'future t '+b.id]))
})
it('searches by Russian or English name and identifier',()=>{
 const card=cards[0]
 for(const term of ['тестирование','testing','tst-d01'])expect(matches(card,term)).toBe(true)
})
it('accepts previous progress and rejects malformed imported chains',()=>{
 const previous={...emptyLearningProgress(),referenceViews:{'f02-t3':'2026-12-01T00:00:00.000Z'}}
 expect(learningProgressSchema.parse(previous)).toEqual(previous)
 const next={...previous,knowledge:{...emptyKnowledge,review:['QA-D01']}}
 expect(learningProgressSchema.parse(JSON.parse(JSON.stringify(next)))).toEqual(next)
 expect(learningProgressSchema.safeParse({...previous,knowledge:{...emptyKnowledge,chains:{t:[42]}}}).success).toBe(false)
})
