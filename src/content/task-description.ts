import { z } from 'zod'
import published from './task-description-overrides.json'

export const taskDescriptionLimit = 8000
export const taskDescriptionSchema = z.string().trim().min(1).max(taskDescriptionLimit)
export const taskDescriptionsSchema = z.record(z.string(), taskDescriptionSchema)
export const publishedTaskDescriptions = taskDescriptionsSchema.parse(published)
