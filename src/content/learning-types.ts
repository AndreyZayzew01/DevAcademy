/** New authored material uses these fields; legacy records are not silently declared compliant. */
export type LearningDifficulty='Introduction'|'Junior'|'Junior+'|'Middle'|'Middle+'|'Senior / Advanced'
export type PracticeMode='guided'|'independent'|'advanced'|'live-coding'|'cumulative'|'checkpoint'
export type LearningSection='lecture'|'advanced'|'examples'|'summary'
export interface LearningSource {title:string;url:string;kind:'standard'|'implementation'|'practice'|'recommendation'|'teaching-model';version?:string}
export interface TaskLearning {
 version:1
 mode:PracticeMode
 skills:string[]
 technologies:string[]
 prerequisites:string[]
 input:string
 preconditions:string[]
 constraints:string[]
 output:string
 hints:[string,string] | [string,string,string] | [string,string,string,string]
 solutionSteps:string[]
 rationale:string
 alternatives:{approach:string;when:string}[]
 scenarios:{input:string;expected:string}[]
 relatedLessonIds:string[]
 supersedes?:string
}
export interface LessonLearning {
 version:1
 scope:'subtopic'|'standard'|'fundamental'
 objectives:string[]
 prerequisites:string[]
 skills:string[]
 sources:LearningSource[]
 sectionFiles:Partial<Record<LearningSection,string>>
 workedExamples:{id:string;title:string;sectionFile:string}[]
 checkpointTaskIds:string[]
 review:{status:'pending'|'reviewed';notes:string;at?:string}
 scopeReason?:string
}
export interface QuestionLearning {version:1;skills:string[];basic:string;middle:string;advanced:string;relatedLessonIds:string[]}
