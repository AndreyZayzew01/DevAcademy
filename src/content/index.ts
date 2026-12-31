import { sdlcPractice } from './expanded/m01/f06/practice'
import {documentationLearning,documentationExpansionTasks,documentationExpansionQuestions} from './expanded/m03/module'
import {designLearning,designExpansionTasks,designExpansionQuestions} from './expanded/m02/module'
import {foundationsLearning,foundationsExpansionTasks,foundationsExpansionQuestions} from './expanded/m01/module'
import {schemaLearning,schemaTasks,schemaQuestions} from './expanded/m07/oas12'
import {postmanScopesLearning,postmanScopesTasks,postmanScopesQuestions} from './expanded/m08/pm09'
import {idempotencyLearning,idempotencyTasks,idempotencyQuestions} from './expanded/m06/api19'
import type { Topic } from './types'
import { lessons as otherLessons, topics as otherTopics } from './lessons'
import { tasks as originalTasks } from './tasks'
import { questions as originalQuestions } from './questions'
import * as principles from './foundations/principles'
import * as techniques from './foundations/process-and-design'
import * as delivery from './foundations/risks-and-delivery'
import { trainerTasks } from './foundations/trainers'
import * as testDesign from './test-design'
import { practiceCases } from './test-design/practice-cases'
import { interviewCases } from './test-design/interview-cases'
import { designWorkshops } from './test-design/workshops'
import { advancedPractice } from './test-design/practice-advanced'
import { practicalInterview } from './test-design/interview-practical'
import { decisionInterview } from './test-design/interview-decisions'
import { practiceChecks } from './test-design/practice-checks'
import { scenarioPractice } from './test-design/practice-scenarios'
import { extendedInterview } from './test-design/interview-extension'
import * as documentation from './documentation'
import * as architecture from './architecture'
import * as networking from './networking'
import * as api from './api'
import * as openapiCourse from './openapi'
import * as postmanCourse from './postman'
import {boundaryLearning,boundaryTasks,boundaryQuestions} from './expanded/m02/l02'
import {corsLearning,corsTasks,corsQuestions} from './expanded/m05/net17'
import {operationsLearning,operationsTasks,operationsQuestions} from './expanded/m04/operations'
import {gatewayLearning,gatewayTasks,gatewayQuestions} from './expanded/m04/arch09'
import {protocolLearning,protocolTasks,protocolQuestions} from './expanded/m04/arch08'
import {asyncLearning,asyncTasks,asyncQuestions} from './expanded/m04/arch07'
import {syncLearning,syncTasks,syncQuestions} from './expanded/m04/arch06'
import {microserviceLearning,microserviceTasks,microserviceQuestions} from './expanded/m04/arch05'
import {monolithLearning,monolithTasks,monolithQuestions} from './expanded/m04/arch04'
import {layerLearning,layerTasks,layerQuestions} from './expanded/m04/arch03'
import {clientLearning,clientTasks,clientQuestions} from './expanded/m04/arch02'
import {architectureBasics,architectureBasicsTasks,architectureBasicsQuestions} from './expanded/m04/arch01'
import {brokerLearning,brokerTasks,brokerQuestions} from './expanded/m04/arch14'

export type { CourseModule, Lesson, Question, Task, Topic, Track } from './types'
export { modules, tracks } from './modules'
export { taskKindLabels } from './tasks'

const foundations = [principles, techniques, delivery]
const firstModuleLessons = foundations.flatMap((section) => section.lessons)
const firstModuleTopics = new Map(
  firstModuleLessons.map(({ topicId: id, topic: title, moduleId }) => [id, { id, title, moduleId }]),
)
const testDesignTopics = testDesign.lessons.map(({ topicId: id, topic: title, moduleId }) => ({ id, title, moduleId }))
export const topics: Topic[] = [...firstModuleTopics.values(), ...testDesignTopics, ...documentation.topics, ...architecture.topics, ...networking.topics, ...api.topics, ...openapiCourse.topics, ...postmanCourse.topics, ...otherTopics]
const publishedLessons = [
  ...firstModuleLessons,
  ...testDesign.lessons.filter((lesson) => ['td01', 'td02'].includes(lesson.id)),
  ...otherLessons.filter((lesson) => lesson.id === 'l02'),
  ...testDesign.lessons.filter((lesson) => !['td01', 'td02'].includes(lesson.id)),
  ...networking.lessons.filter((lesson) => ['net01', 'net02', 'net03', 'net04', 'net05', 'net06', 'net07', 'net08', 'net09'].includes(lesson.id)),
  ...otherLessons.filter((lesson) => lesson.id === 'l05'),
  ...networking.lessons.filter((lesson) => ['net11', 'net12', 'net13', 'net14', 'net15', 'net16', 'net17', 'net18', 'net19', 'net20', 'net21', 'net22', 'net23', 'net24', 'net25'].includes(lesson.id)),
  ...otherLessons.filter((lesson) => !['l02', 'l05'].includes(lesson.id)),
  ...documentation.lessons,
  ...architecture.lessons,
  ...api.lessons,
  ...openapiCourse.lessons,
  ...postmanCourse.lessons,
]
export const lessons=publishedLessons.map(lesson=>foundationsLearning[lesson.id]?{...lesson,learning:foundationsLearning[lesson.id],minutes:70}:designLearning[lesson.id]?{...lesson,learning:designLearning[lesson.id],minutes:70}:documentationLearning[lesson.id]?{...lesson,learning:documentationLearning[lesson.id],minutes:70}:lesson.id==='l02'?{...lesson,learning:boundaryLearning,minutes:70}:lesson.id==='net17'?{...lesson,learning:corsLearning,minutes:85}:lesson.id==='arch01'?{...lesson,learning:architectureBasics,minutes:70}:lesson.id==='arch02'?{...lesson,learning:clientLearning,minutes:70}:lesson.id==='arch03'?{...lesson,learning:layerLearning,minutes:70}:lesson.id==='arch04'?{...lesson,learning:monolithLearning,minutes:70}:lesson.id==='arch05'?{...lesson,learning:microserviceLearning,minutes:70}:lesson.id==='arch06'?{...lesson,learning:syncLearning,minutes:70}:lesson.id==='arch07'?{...lesson,learning:asyncLearning,minutes:70}:lesson.id==='arch08'?{...lesson,learning:protocolLearning,minutes:70}:lesson.id==='arch09'?{...lesson,learning:gatewayLearning,minutes:70}:operationsLearning[lesson.id]?{...lesson,learning:operationsLearning[lesson.id],minutes:70}:lesson.id==='arch14'?{...lesson,learning:brokerLearning,minutes:100}:lesson.id==='api19'?{...lesson,learning:idempotencyLearning,minutes:100}:lesson.id==='oas12'?{...lesson,learning:schemaLearning,minutes:100}:lesson.id==='pm09'?{...lesson,learning:postmanScopesLearning,minutes:90}:lesson)
import { levelsPractice } from './expanded/m01/f09/practice'
import { requirementsPractice } from './expanded/m01/f08/practice'
import { qualityPractice } from './expanded/m01/f10/practice'
const revisedPractice = [...requirementsPractice, ...levelsPractice, ...qualityPractice]
const revisedIds = new Set(revisedPractice.map(task => task.id))
export const tasks = [
  ...originalTasks,
  ...foundations.flatMap((section) => section.tasks).flatMap(task => task.id === 'f06-t3' ? sdlcPractice : [task]),
  ...trainerTasks,
  ...testDesign.tasks,
  ...practiceCases,
  ...designWorkshops,
  ...advancedPractice,
  ...practiceChecks,
  ...scenarioPractice,
  ...documentation.tasks,
  ...architecture.tasks,
  ...networking.tasks,
  ...api.tasks,
  ...openapiCourse.tasks,
  ...postmanCourse.tasks,
  ...boundaryTasks,
  ...corsTasks,
  ...architectureBasicsTasks,
  ...clientTasks,
  ...layerTasks,
  ...monolithTasks,
  ...microserviceTasks,
  ...syncTasks,
  ...asyncTasks,
  ...protocolTasks,
  ...gatewayTasks,
  ...operationsTasks,
  ...brokerTasks,
  ...idempotencyTasks,
  ...schemaTasks,
  ...postmanScopesTasks,
  ...foundationsExpansionTasks,
  ...designExpansionTasks,
  ...documentationExpansionTasks,
].filter(task => !revisedIds.has(task.id)).concat(revisedPractice)
export const questions = [...originalQuestions, ...foundations.flatMap((section) => section.questions), ...testDesign.questions, ...interviewCases, ...practicalInterview, ...decisionInterview, ...extendedInterview, ...documentation.questions, ...architecture.questions, ...networking.questions, ...api.questions, ...openapiCourse.questions, ...postmanCourse.questions, ...boundaryQuestions, ...corsQuestions, ...architectureBasicsQuestions, ...clientQuestions, ...layerQuestions, ...monolithQuestions, ...microserviceQuestions, ...syncQuestions, ...asyncQuestions, ...protocolQuestions, ...gatewayQuestions, ...operationsQuestions, ...brokerQuestions, ...idempotencyQuestions, ...schemaQuestions, ...postmanScopesQuestions, ...foundationsExpansionQuestions, ...designExpansionQuestions, ...documentationExpansionQuestions]
