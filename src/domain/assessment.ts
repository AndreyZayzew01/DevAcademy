import { z } from 'zod'

export const maxima = [3, 2, 2, 2, 1] as const
export const scoreSchema = z.tuple(
  maxima.map((max) => z.number().int().min(0).max(max)) as [
    z.ZodNumber,
    z.ZodNumber,
    z.ZodNumber,
    z.ZodNumber,
    z.ZodNumber,
  ],
)
export type Points = z.infer<typeof scoreSchema>
const pair = z.number().int().min(0).max(2)
export const practiceScoreSchema = z.union([
  z.object({ balanced: z.literal(true), points: z.tuple([pair,pair,pair,pair,pair]) }),
  z.object({ balanced: z.undefined().optional(), points: scoreSchema }),
])
export const examPart = z.enum(['theory', 'practice', 'interview', 'design', 'automation'])
export const examItem = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  part: examPart,
  prompt: z.string().min(1),
  options: z.array(z.string()),
  key: z.string().nullable(),
  reference: z.string().min(1),
  criteria: z.array(z.string()),
  followups: z.array(z.string()),
  answer: z.string(),
  points: scoreSchema.nullable(),
  correct: z.boolean().nullable(),
})
export type ExamItem = z.infer<typeof examItem>
export const examSchema = z.object({
  id: z.string().min(1),
  moduleId: z.string().min(1),
  at: z.iso.datetime(),
  submitted: z.iso.datetime().nullable(),
  items: z.array(examItem).min(1),
})
export type ExamAttempt = z.infer<typeof examSchema>
export const sumPoints = (points: readonly number[]) => points.reduce((a, b) => a + b, 0)
export function finishExam(attempt: ExamAttempt, at: string): ExamAttempt {
  if (
    attempt.submitted ||
    attempt.items.some(
      (item) => !item.answer.trim() || (item.part === 'theory' && !item.options.includes(item.answer)),
    )
  )
    return attempt
  return {
    ...attempt,
    submitted: at,
    items: attempt.items.map((item) => ({
      ...item,
      correct: item.part === 'theory' ? item.answer === item.key : null,
    })),
  }
}
