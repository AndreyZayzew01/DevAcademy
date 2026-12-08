import {expect,it} from 'vitest'
import {brokerLearning,brokerTasks,brokerQuestions} from './index'
import {taskLearningSchema,lessonLearningSchema,questionLearningSchema} from '../../../learning-schema'
import {loadLearningSection} from '../../../load-material'
it('extends rather than replaces recovery IDs and publishes six practice modes',()=>{
 expect(brokerTasks).toHaveLength(20);expect(brokerQuestions).toHaveLength(12)
 expect(brokerTasks.some(task=>task.id==='arch14-v2-unfinished')).toBe(true)
 expect(new Set(brokerTasks.map(task=>task.learning!.mode)).size).toBe(6)
 expect(lessonLearningSchema.safeParse(brokerLearning).success).toBe(true)
 for(const task of brokerTasks)expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true)
 for(const question of brokerQuestions)expect(questionLearningSchema.safeParse(question.learning).success,question.id).toBe(true)
 for(const id of brokerLearning.checkpointTaskIds)expect(brokerTasks.find(task=>task.id===id)?.learning?.mode).toBe('checkpoint')
})
it('loads four split sections and eight worked cases with an explicit model boundary',async()=>{
 const text=await Promise.all(Object.values(brokerLearning.sectionFiles).map(loadLearningSection))
 expect(text).toHaveLength(4);expect(text[2].match(/^## Пример /gm)).toHaveLength(8)
 expect(text.join('\n')).toContain('safeCommitOffset')
 expect(text.join('\n')).toContain('не является запуском Kafka')
})
