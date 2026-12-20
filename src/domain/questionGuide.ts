import { routes } from '../content/expanded/m01/adaptive'
import { z } from 'zod'
import type { ProgressRepository } from './storage'

const legacyLengths:Record<string,number> = {
 'f02-q1':2,'f02-q2':2,'f02-q3':2,'f02-q4':3,'f02-q5':3,
 'f02-v2-question-overlap':3,'f02-v2-question-prevention':2,
 'f02-v2-question-metrics':2,'f02-v2-question-ci':2,'f02-v2-question-loop':3
}
export const guideSchema=z.object({
 index:z.number().int().min(0).max(6),
 phase:z.enum(['ask','basic','explain','passed']),
 answers:z.record(z.string().regex(/^[0-5]$/),z.boolean()).default({}),
 branch:z.number().int().min(0).max(5).optional(),
 difficulties:z.array(z.string().regex(/^[A-Z]+-[A-Z]\d+$/)).max(64).default([]),
 review:z.boolean().default(false),
 conclusion:z.string().max(4000).default(''),
 completed:z.boolean().default(false)
})
const lengths = Object.fromEntries(Object.entries(routes).map(([id,steps])=>[id,steps.length]))
export const guideMap=z.record(z.string().refine(id=>Object.hasOwn(lengths,id)),guideSchema)
 .refine(map=>Object.entries(map).every(([id,s])=>s.index===lengths[id]
  ? s.phase==='ask' : s.index<lengths[id]&&!s.completed))
export type GuideState=z.infer<typeof guideSchema>
export const initialGuide=guideSchema.parse({index:0,phase:'ask'})

export function readGuide(repo:Pick<ProgressRepository,'read'>,count:number){
 try {
  const value=JSON.parse(repo.read() ?? 'null')
  if(value && Number.isInteger(value.index) && value.index>=0 && value.index<=count &&
    ['ask','basic','explain','passed'].includes(value.phase) && (value.index<count || value.phase==='ask'))
    return {index:value.index as number,phase:value.phase as GuideState['phase']}
 } catch { /* Повреждённый шаг не блокирует загрузку профиля. */ }
 return {index:0,phase:'ask' as const}
}
export function migrateGuides(read:(key:string)=>string|null){
 const result:Record<string,GuideState>={}
 for(const [id,count] of Object.entries(legacyLengths)){
  const old=readGuide({read:()=>read('devacademy.guide.v1.'+id)},count)
  if(old.index || old.phase!=='ask') result[id]={...initialGuide,...old}
 }
 return result
}
