import type {Task,Question} from '../../types'
import type {PracticeMode} from '../../learning-types'

export interface Exercise{
 key:string
 title:string
 mode:PracticeMode
 input:string
 ask:string
 output:string
 hints:[string,string,string,string]
 result:string
 why:string
 alternative:string
 when:string
 mistake:string
 criteria:[string,string,string,string,string]
 choice?:{options:string[],answer:string}
}
export function practice(lessonId:string,skills:string[],exercises:Exercise[]):Task[]{
 const prefix=lessonId+"-v2-"
 return exercises.map(e=>({
 id:prefix+e.key,lessonId,title:e.title,kind:e.choice?'single':'theory',
 level:e.mode==='guided'?'Junior':e.mode==='independent'?'Junior+':'Middle+',
 prompt:[e.input,e.ask,'Формат ответа — '+e.output].join('\n\n'),expected:e.output,
 ...(e.choice?{options:e.choice.options,correct:[e.choice.answer]}:{}),
 hint:e.hints[0],solution:[e.result,e.why,'Другой подход. '+e.alternative+' '+e.when].join('\n\n'),
 mistakes:[e.mistake],criteria:e.criteria,
 learning:{version:1,mode:e.mode,skills,technologies:[],prerequisites:[],input:e.input,preconditions:[e.input],
 constraints:['Опирайтесь на наблюдения учебной модели. Укажите, какие выводы требуют новых данных.'],
 output:e.output,hints:e.hints,solutionSteps:[e.hints[0],e.hints[2],e.result],rationale:e.why,
 alternatives:[{approach:e.alternative,when:e.when}],scenarios:[{input:e.input,expected:e.result}],relatedLessonIds:[lessonId]}
}))

}
export interface Interview {
 key:string
 title:string
 basic:string
 middle:string
 advanced:string
 example:string
 followup:string
 criterion:string
 mistake:string
 keywords:string[]
}
export function questionsFor(lessonId:string,skills:string[],interview:Interview[]):Question[]{
 const prefix=lessonId+"-v2-"
 return interview.map(q=>({
 id:prefix+'question-'+q.key,lessonId,title:q.title,level:'Middle',
 answer:q.basic,expanded:q.middle+'\n\n'+q.advanced,example:q.example,keywords:q.keywords,
 followups:[q.followup],criteria:[q.basic,q.middle,q.advanced,q.example,q.criterion],
 mistakes:[q.mistake],rubric:[q.basic,q.middle,q.advanced,q.example,q.criterion],
 learning:{version:1,skills,basic:q.basic,middle:q.middle,advanced:q.advanced,relatedLessonIds:[lessonId]}
}))
}
