import {links,reasoningIds} from '../../../knowledge/links'
import {expect,it} from 'vitest'
import {corsTasks,corsQuestions,corsLearning} from './index'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
it('publishes varied CORS practice with full assistance, criteria and valid checkpoint membership',()=>{
 expect(corsTasks).toHaveLength(20);expect(corsQuestions).toHaveLength(12)
 expect(new Set(corsTasks.map(task=>task.learning!.mode)).size).toBe(6)
 expect(lessonLearningSchema.safeParse(corsLearning).success).toBe(true)
 for(const task of corsTasks){expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true);expect(task.criteria.length).toBeGreaterThanOrEqual(3);expect(new Set(task.learning!.hints).size).toBe(4);if(task.correct)expect(task.expected).toBeUndefined()}
 for(const question of corsQuestions)expect(questionLearningSchema.safeParse(question.learning).success,question.id).toBe(true)
 for(const id of corsLearning.checkpointTaskIds)expect(corsTasks.find(task=>task.id===id)?.learning?.mode).toBe('checkpoint')
})
it('loads four sections and eight worked examples without claiming API calls prove browser CORS',async()=>{
 const sections=await Promise.all(Object.values(corsLearning.sectionFiles).map(file=>loadLearningSection(file)))
 expect(sections).toHaveLength(4);expect(sections[2].match(/^## Пример /gm)).toHaveLength(8)
 expect(sections.join('\n')).toContain('APIRequestContext')
 expect(sections.join('\n')).toContain('opaque')
 expect(sections.join('\n')).toContain('tests/cors-protocol.spec.ts')
})

it('links every CORS task and keeps reasoning separate from the checkpoint and code editor',()=>{
 const ids=[...Array.from({length:5},(_,i)=>'net17-task-'+(i+1)),...corsTasks.map(t=>t.id)]
 expect(new Set(ids).size).toBe(25)
 for(const id of ids)expect(links[id].some(k=>k.startsWith('COR-')),id).toBe(true)
 const guided=corsTasks.filter(t=>reasoningIds.includes(t.id))
 expect(guided).toHaveLength(10)
 for(const task of guided){
  expect(task.correct).toBeUndefined()
  expect(['checkpoint','live-coding']).not.toContain(task.learning!.mode)
 }
 expect(links['net17-v2-cookie-missing']).toContain('CKI-A01')
 expect(links['net17-v2-transfer-case']).toContain('MTH-A02')
})

it('checks the published origin and preflight decisions for the stated examples',()=>{
 const item=(key:string)=>corsTasks.find(task=>task.id==='net17-v2-'+key)!
 const origin=item('origin')
 const pageUrl=origin.learning!.input.match(/https:[^;]+/)![0]
 expect(origin.correct).toEqual(origin.options!.filter(url=>new URL(url).origin===new URL(pageUrl).origin))
 const preflight=item('preflight-inputs')
 expect(preflight.correct).toEqual(preflight.options!.filter(option=>/X-Tenant|application\/json/.test(option)))
 expect(item('check-preflight').correct).toEqual(['Только OPTIONS; Authorization не разрешён'])
 expect(item('check-exposure').correct).toEqual(['Явно перечислить X-Request-ID в Expose-Headers'])
})
