import type {LessonLearning,TaskLearning,QuestionLearning} from './learning-types'

export interface Track {
  id: string
  title: string
  description: string
  available: boolean
}

export interface CourseModule {
  id: string
  trackId: string
  number: number
  title: string
  description: string
  goal: string
  level: string
  prerequisites: string[]
  related: string[]
}

export interface Topic {
  id: string
  moduleId: string
  title: string
}

export interface Lesson {
  learning?: LessonLearning
  id: string
  moduleId: string
  topicId: string
  topic: string
  title: string
  description: string
  minutes: number
  markdown: string
  markdownFile?: string | string[]
}

export interface Task {
  preparation?: {title: string; markdown: string}
  practice?: {number: number; time: string; followUp?: string}
  knowledgeIds?: string[]
  learning?: TaskLearning
  id: string
  lessonId: string
  title: string
  fields?: { label: string; choices?: string[] }[]
  expected?: string
  mistakes?: string[]
  kind: string
  level: string
  prompt: string
  options?: string[]
  correct?: string[]
  hint: string
  solution: string
  criteria: string[]
}

export interface Question {
  learning?: QuestionLearning
  id: string
  lessonId: string
  title: string
  level: 'Junior' | 'Middle' | 'Middle+' | 'Senior'
  expanded?: string
  example?: string
  keywords?: string[]
  rubric?: string[]
  answer: string
  followups: string[]
  mistakes: string[]
  criteria: string[]
}
