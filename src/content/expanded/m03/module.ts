import type {LessonLearning} from '../../learning-types'
import {documentationFirstLearning,documentationFirstTasks,documentationFirstQuestions} from './documentation-first'
export const documentationLearning:Record<string,LessonLearning>=Object.fromEntries(Object.entries(documentationFirstLearning).map(([id,learning])=>[id,{...learning,review:{status:'reviewed',at:'2026-12-11T17:16:17.247Z',notes:'Независимые предметные review doc01–03 и doc04–06 приняты; заголовок примера и описание объективной проверки исправлены. Приёмка UI и общий модульный прогресс фиксируются отдельно.'}}]))
export const documentationExpansionTasks=[...documentationFirstTasks]
export const documentationExpansionQuestions=[...documentationFirstQuestions]
