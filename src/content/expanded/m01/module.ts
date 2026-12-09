import type {LessonLearning} from '../../learning-types'
import {foundationsFirstLearning,foundationsFirstTasks,foundationsFirstQuestions} from './index'
import {processExpansionLearning,processExpansionTasks,processExpansionQuestions} from './process-expansion'
import {f13Learning,f13Tasks,f13Questions} from './f13'
import {f14Learning,f14Tasks,f14Questions} from './f14'
import {f15Learning,f15Tasks,f15Questions} from './f15'
import {f16Learning,f16Tasks,f16Questions} from './f16'
import {f17Learning,f17Tasks,f17Questions} from './f17'
import {f18Learning,f18Tasks,f18Questions} from './f18'

const authored={...foundationsFirstLearning,...processExpansionLearning,f13:f13Learning,f14:f14Learning,f15:f15Learning,f16:f16Learning,f17:f17Learning,f18:f18Learning}
export const foundationsLearning:Record<string,LessonLearning>=Object.fromEntries(Object.entries(authored).map(([id,learning])=>[id,{...learning,review:{status:'reviewed',at:'2026-12-09T14:24:00.9745526Z',notes:'Независимые предметные cross-review трёх блоков завершены после исправлений условий, рубрик, зависимостей и читаемости. Открытые ответы оцениваются по предметным критериям; текст не выдаётся за фактический запуск. Общие проверки и UI приёмка зафиксированы отдельно в CONTENT_EXPANSION_PROGRESS.md.'}}]))
export const foundationsExpansionTasks=[...foundationsFirstTasks,...processExpansionTasks,...f13Tasks,...f14Tasks,...f15Tasks,...f16Tasks,...f17Tasks,...f18Tasks]
export const foundationsExpansionQuestions=[...foundationsFirstQuestions,...processExpansionQuestions,...f13Questions,...f14Questions,...f15Questions,...f16Questions,...f17Questions,...f18Questions]
