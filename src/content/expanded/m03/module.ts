import type {LessonLearning} from '../../learning-types'
import {documentationFirstLearning,documentationFirstTasks,documentationFirstQuestions} from './documentation-first'
export const documentationLearning:Record<string,LessonLearning>=Object.fromEntries(Object.entries(documentationFirstLearning).map(([id,learning])=>[id,{...learning,review:{status:'reviewed',at:'2026-12-13T05:22:34.040Z',notes:'Независимые предметные review doc01–03 и doc04–06 приняты; заголовок примера и описание объективной проверки исправлены. Критерии уточняющих вопросов повторно проверены отдельно; результаты UI и прогресс фиксируются в журнале.'}}]))
export const documentationExpansionTasks=[...documentationFirstTasks]
export const documentationExpansionQuestions=[...documentationFirstQuestions]
