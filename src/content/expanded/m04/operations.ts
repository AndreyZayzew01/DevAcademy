import type {LessonLearning} from '../../learning-types'
import * as arch10 from './arch10'
import * as arch11 from './arch11'
import * as arch12 from './arch12'
import * as arch13 from './arch13'
import * as arch15 from './arch15'
import * as arch16 from "./arch16"
import * as arch17 from "./arch17"
import * as arch18 from "./arch18"
import * as arch19 from "./arch19"
import * as arch20 from "./arch20"
import * as arch21 from './arch21'
import * as arch22 from './arch22'
import * as arch23 from './arch23'
import * as arch24 from './arch24'
const authored={arch24,arch23,arch22,arch21,arch20,arch19,arch18,arch17,arch16,arch10,arch11,arch12,arch13,arch15}
export const operationsLearning:Partial<Record<string,LessonLearning>>=Object.fromEntries(Object.entries(authored).map(([id,row])=>[id,row.learning]))
export const operationsTasks=Object.values(authored).flatMap(row=>row.tasks)
export const operationsQuestions=Object.values(authored).flatMap(row=>row.questions)
