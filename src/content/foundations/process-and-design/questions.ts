import type { Question } from '../../types'
import { processQuestions } from './questions-process'
import { levelsQuestions } from './questions-levels'
import { changeQuestions } from './questions-changes'

export const questions: Question[] = [...processQuestions, ...levelsQuestions, ...changeQuestions]
