import {it,expect} from 'vitest'
import {tasks} from '../content'
import {skillLabels,practiceModeLabels} from './learning-labels'
it('provides readable learning labels for every published task with authored metadata',()=>{
 for(const task of tasks){
  if(!task.learning)continue
  expect(practiceModeLabels[task.learning.mode],task.id).toBeTruthy()
  for(const skill of task.learning.skills)expect(skillLabels[skill],`${task.id}:${skill}`).toBeTruthy()
 }
})
