import type {LessonLearning} from '../../learning-types'
import {documentationFirstLearning,documentationFirstTasks,documentationFirstQuestions} from './documentation-first'
import {documentationMiddleLearning,documentationMiddleTasks,documentationMiddleQuestions} from './documentation-middle'
const authored={...documentationFirstLearning,...documentationMiddleLearning}
const firstReview:LessonLearning['review']={"status":"reviewed","at":"2026-12-13T05:22:34.040Z","notes":"Независимые предметные review doc01–03 и doc04–06 приняты; заголовок примера и описание объективной проверки исправлены. Критерии уточняющих вопросов повторно проверены отдельно; результаты UI и прогресс фиксируются в журнале."}
const middleReview:LessonLearning['review']={"status":"reviewed","at":"2026-12-13T05:26:52.960Z","notes":"Независимое typed и Markdown review doc07–12 принято после предметных follow-up критериев и конкретизации календарного плана doc10. Интеграция/UI и общий прогресс модуля фиксируются отдельно."}
export const documentationLearning:Record<string,LessonLearning>=Object.fromEntries(Object.entries(authored).map(([id,learning])=>[id,{...learning,review:Object.hasOwn(documentationFirstLearning,id)?firstReview:middleReview}]))
export const documentationExpansionTasks=[...documentationFirstTasks,...documentationMiddleTasks]
export const documentationExpansionQuestions=[...documentationFirstQuestions,...documentationMiddleQuestions]
