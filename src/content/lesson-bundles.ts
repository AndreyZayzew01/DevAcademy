import type {Lesson,Task,Question} from './types'
export interface LessonBundle {lesson:Lesson;tasks:Task[];questions:Question[]}
const files=import.meta.glob('./generated/lessons/*.json',{import:'default'}) as Record<string,()=>Promise<LessonBundle>>
export async function loadLessonBundle(id:string):Promise<LessonBundle>{
 const load=files[`./generated/lessons/${id}.json`]
 if(!load)throw new Error('Урок не найден')
 const bundle=await load()
 if(bundle.lesson.id!==id||bundle.tasks.some(task=>task.lessonId!==id)||bundle.questions.some(question=>question.lessonId!==id))throw new Error('Неверные связи данных урока')
 return bundle
}
