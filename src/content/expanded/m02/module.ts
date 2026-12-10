import type {LessonLearning} from '../../learning-types'
import {designFirstLearning,designFirstTasks,designFirstQuestions} from './design-first'
import {designMiddleLearning,designMiddleTasks,designMiddleQuestions} from './design-middle'
import {designLastLearning,designLastTasks,designLastQuestions} from './design-last'
const authored={...designFirstLearning,...designMiddleLearning,...designLastLearning}
export const designLearning:Record<string,LessonLearning>=Object.fromEntries(Object.entries(authored).map(([id,learning])=>[id,{...learning,review:{status:'reviewed',at:'2026-12-10T05:02:06.6567884Z',notes:'Независимые предметные cross-review завершены после исправления oracle и читаемости. Предметное review принято; результаты интеграционной приёмки фиксируются отдельно в прогрессе. l02/BVA не переделывается.'}}]))
export const designExpansionTasks=[...designFirstTasks,...designMiddleTasks,...designLastTasks]
export const designExpansionQuestions=[...designFirstQuestions,...designMiddleQuestions,...designLastQuestions]
