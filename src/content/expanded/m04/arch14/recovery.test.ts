import {expect,it} from 'vitest'
import {brokerRecoveryTasks} from './recovery'
import {taskLearningSchema} from '../../../learning-schema'
it('publishes recovery cases with distinct help, subject rubrics and explicit model boundaries',()=>{
 expect(brokerRecoveryTasks).toHaveLength(8)
 for(const task of brokerRecoveryTasks){expect(task.lessonId).toBe('arch14');expect(taskLearningSchema.safeParse(task.learning).success,task.id).toBe(true);expect(new Set(task.learning!.hints).size).toBe(4);expect(task.criteria).toHaveLength(5)}
 expect(new Set(brokerRecoveryTasks.map(task=>task.id)).size).toBe(8)
})
