import {expect,it} from 'vitest'
import {postmanScopesLearning,postmanScopesTasks,postmanScopesQuestions} from './index'
import {tasks as legacyTasks,questions as legacyQuestions} from '../../../postman'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
import {resolveVariable,substitute,type Scope,type Variable} from '../../../../domain/postman'
it('extends stable pm09 IDs with six modes and validates authored metadata',()=>{
 expect(postmanScopesTasks).toHaveLength(20);expect(postmanScopesQuestions).toHaveLength(12)
 const oldTasks=legacyTasks.filter(t=>t.lessonId==='pm09'),oldQuestions=legacyQuestions.filter(q=>q.lessonId==='pm09')
 expect(oldTasks).toHaveLength(6);expect(oldQuestions).toHaveLength(6)
 expect(new Set([...oldTasks,...postmanScopesTasks].map(t=>t.id)).size).toBe(26)
 expect(new Set([...oldQuestions,...postmanScopesQuestions].map(q=>q.id)).size).toBe(18)
 expect(new Set(postmanScopesTasks.map(t=>t.learning!.mode)).size).toBe(6)
 expect(lessonLearningSchema.safeParse(postmanScopesLearning).success).toBe(true)
 for(const t of postmanScopesTasks){expect(taskLearningSchema.safeParse(t.learning).success,t.id).toBe(true);expect(t.prompt).toContain('Формат:');for(const a of t.correct??[])expect(t.options).toContain(a)}
 for(const q of postmanScopesQuestions)expect(questionLearningSchema.safeParse(q.learning).success,q.id).toBe(true)
 for(const id of postmanScopesLearning.checkpointTaskIds)expect(postmanScopesTasks.find(t=>t.id===id)?.learning?.mode).toBe('checkpoint')
})
it('loads four sections and eight worked examples with explicit runtime boundaries',async()=>{
 const texts=await Promise.all(Object.values(postmanScopesLearning.sectionFiles).map(loadLearningSection))
 expect(texts).toHaveLength(4);expect(texts[2].match(/^## Пример /gm)).toHaveLength(8)
 expect(texts.join('\n')).toContain('scopeDraft');expect(texts.join('\n')).toContain('JavaScript events не исполняет')
 expect(texts.join('\n')).toContain('local value');expect(texts.join('\n')).toContain('однопроходный')
})
it('checks teaching-model evidence: disabled/presence/fallback/nested substitution are distinct',()=>{
 const values:Record<Scope,Variable[]>={global:[],collection:[],environment:[{key:'x',value:'env',enabled:true,secret:false}],data:[{key:'x',value:'row',enabled:true,secret:false}],local:[{key:'x',value:'',enabled:false,secret:true}]}
 expect(resolveVariable('x',values)).toMatchObject({scope:'data',value:'row'})
 values.local[0].enabled=true;expect(substitute('{{x}}',values)).toEqual({result:'',missing:[]})
 values.local=[];expect(resolveVariable('x',values).scope).toBe('data')
 expect(substitute('{{absent}}',values)).toEqual({result:'{{absent}}',missing:['absent']})
 values.environment.push({key:'a',value:'{{b}}',enabled:true,secret:false},{key:'b',value:'ready',enabled:true,secret:false})
 expect(substitute('{{a}}',values)).toEqual({result:'{{b}}',missing:[]})
})
