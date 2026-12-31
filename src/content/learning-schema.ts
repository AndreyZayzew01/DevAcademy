import {z} from 'zod'
const text=z.string().trim().min(1)
const texts=z.array(text).min(1)
const refs=z.array(text)
export const taskLearningSchema=z.object({
 version:z.literal(1),mode:z.enum(['guided','independent','advanced','live-coding','cumulative','checkpoint']),
 skills:texts,technologies:refs,prerequisites:refs,input:text,preconditions:texts,constraints:texts,output:text,
 hints:z.union([z.tuple([text,text]),z.tuple([text,text,text]),z.tuple([text,text,text,text])]),solutionSteps:texts,rationale:text,
 alternatives:z.array(z.object({approach:text,when:text})).min(1),
 scenarios:z.array(z.object({input:text,expected:text})).min(1),relatedLessonIds:refs,supersedes:text.optional(),
})
const file=text.refine(value=>/^expanded\/[\w/-]+\.md$/.test(value)&&!value.includes('..'),'Ожидается путь из manifest expanded')
export const lessonLearningSchema=z.object({
 version:z.literal(1),scope:z.enum(['subtopic','standard','fundamental']),objectives:texts,prerequisites:refs,skills:texts,
 sources:z.array(z.object({title:text,url:z.url({protocol:/^https?$/}),kind:z.enum(['standard','implementation','practice','recommendation','teaching-model']),version:text.optional()})).min(1),
 sectionFiles:z.object({lecture:file,advanced:file.optional(),examples:file,summary:file}),
 workedExamples:z.array(z.object({id:text,title:text,sectionFile:file})).min(1),checkpointTaskIds:refs,
 review:z.object({status:z.enum(['pending','reviewed']),notes:text,at:z.iso.datetime({offset:true}).optional()}),scopeReason:text.optional(),
}).refine(value=>value.review.status!=='reviewed'||!!value.review.at,'Для review нужна дата')
export const questionLearningSchema=z.object({version:z.literal(1),skills:texts,basic:text,middle:text,advanced:text,relatedLessonIds:refs})
