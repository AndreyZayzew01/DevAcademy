import { guideMap } from './questionGuide'
import { z } from 'zod'
import { examSchema, scoreSchema, practiceScoreSchema } from './assessment'
import { emptyQaWorkspace, qaWorkspaceSchema } from './qa-workspace'
import { architectureLabSchema, emptyArchitectureLab } from './architecture-lab'
import { emptyNetworkingProgress, networkingProgressSchema } from './networking-progress'
import {apiWorkspaceSchema,emptyApiWorkspace} from './api-workspace'
import {openapiWorkspaceSchema,emptyOpenapiWorkspace} from './openapi-workspace'
import {postmanWorkspaceSchema,emptyPostmanWorkspace} from './postman-workspace'
import {learningProgressSchema,emptyLearningProgress} from './learning-progress'

export const flags = ['theory', 'examples', 'quiz', 'practice', 'explain'] as const
export type Flag = (typeof flags)[number]

const id = z
  .string()
  .min(1)
  .refine((value) => !(value in Object.prototype) && value !== 'prototype')
const level = z.number().int().min(0).max(5)
const timestamp = z.iso.datetime({ offset: true })
const result = z.enum(['correct', 'incorrect', 'saved', 'self-checked'])
const question = z.object({ answer: z.string(), level, studied: z.boolean().optional() })
const interviewEntry = question.extend({ id, points: scoreSchema.optional() })

const lesson = z.object({
  flags: z.record(z.enum(flags), z.boolean()),
  rating: level,
  note: z.string(),
  openedAt: timestamp,
  lastReview: timestamp.nullable(),
  nextReview: timestamp.nullable(),
})

// Keep each released schema available when adding a migration to a newer version.
export const schemaV1 = z.object({
  version: z.literal(1),
  lessons: z.record(id, lesson),
  tasks: z.record(id, z.object({ answer: z.array(z.string()), result, attempts: z.array(z.object({ answer: z.array(z.string()), result, at: timestamp.nullable() })).optional() })),
  questions: z.record(id, question),
  favorites: z.array(id),
  history: z.array(z.object({ kind: z.string().min(1), id, at: timestamp })),
  interviews: z.array(z.object({ at: timestamp, entries: z.array(interviewEntry) })),
  theme: z.enum(['light', 'dark']),
  lastLesson: id.nullable(),
})

export const schemaV2 = schemaV1.extend({
  version: z.literal(2),
  scores: z.record(id, z.array(z.object({ at: timestamp, answer: z.string() }).and(practiceScoreSchema))),
  exams: z.array(examSchema),
})
export const schemaV3 = schemaV2.extend({ version: z.literal(3), qaWorkspace: qaWorkspaceSchema })
export const schemaV4 = schemaV3.extend({ version: z.literal(4), architectureLab: architectureLabSchema })
export const schemaV5 = schemaV4.extend({version:z.literal(5),networkingLab:networkingProgressSchema})
export const schemaV6=schemaV5.extend({version:z.literal(6),apiWorkspace:apiWorkspaceSchema})
export const schemaV7=schemaV6.extend({version:z.literal(7),openapiWorkspace:openapiWorkspaceSchema})
export const schemaV8=schemaV7.extend({version:z.literal(8),postmanWorkspace:postmanWorkspaceSchema})
const savedQuestion = question.extend({
  savedAt: timestamp.optional(),
  previousAnswers: z.array(z.object({ answer: z.string(), level, at: timestamp.nullable() })).optional(),
})
export const schemaV9=schemaV8.extend({
  version:z.literal(9),
  guides:guideMap.optional(),
  learningProgress:learningProgressSchema,
  questions: z.record(id, savedQuestion),
})
export type LegacyUserData = z.infer<typeof schemaV8>
export type UserData = z.infer<typeof schemaV9>
export type LessonProgress = z.infer<typeof lesson>
export type TaskResult = z.infer<typeof result>
export type InterviewEntry = z.infer<typeof interviewEntry>

export function emptyData(): UserData {
  return {
    version: 9,
    learningProgress:emptyLearningProgress(),
    exams: [],
    scores: {},
    lessons: {},
    tasks: {},
    questions: {},
    favorites: [],
    history: [],
    interviews: [],
    theme: 'light',
    lastLesson: null,
    qaWorkspace: emptyQaWorkspace(),
    architectureLab: emptyArchitectureLab(),
    networkingLab: emptyNetworkingProgress(),
    apiWorkspace:emptyApiWorkspace(),
    openapiWorkspace:emptyOpenapiWorkspace(),
    postmanWorkspace:emptyPostmanWorkspace(),
  }
}

export function initialLesson(at: string): LessonProgress {
  return {
    flags: { theory: false, examples: false, quiz: false, practice: false, explain: false },
    rating: 0,
    note: '',
    openedAt: at,
    lastReview: null,
    nextReview: null,
  }
}
