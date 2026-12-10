import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const directory=fileURLToPath(new URL('../src/content/generated/lessons/',import.meta.url))
export function writeLessonBundles({lessons,tasks,questions}){
 mkdirSync(directory,{recursive:true})
 for(const lesson of lessons){
  if(!/^[\w-]+$/.test(lesson.id))throw new Error('Недопустимый ID урока')
  const bundle={lesson,tasks:tasks.filter(task=>task.lessonId===lesson.id),questions:questions.filter(question=>question.lessonId===lesson.id)}
  const text=JSON.stringify(bundle,(_,value)=>{if(['function','symbol','bigint'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))throw new Error('Неподдерживаемое значение в каталоге');return value},2)+'\n'
  const file=directory+lesson.id+'.json'
  if(!existsSync(file)||readFileSync(file,'utf8')!==text)writeFileSync(file,text)
 }
}
