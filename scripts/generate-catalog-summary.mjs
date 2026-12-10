import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
import {writeLessonBundles} from './write-lesson-bundles.mjs'
// Derived navigation data only. Authored IDs/content remain in the typed catalog.
const server=await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'error'})
try{
 const {lessons,tasks,questions}=await server.ssrLoadModule('/src/content/index.ts')
 const summary={
  lessons:lessons.map(({id,moduleId,topicId,topic,title,description,minutes})=>({id,moduleId,topicId,topic,title,description,minutes})),
  tasks:tasks.map(({id,lessonId,title,kind,level,correct})=>({id,lessonId,title,kind,level,objective:!!correct?.length})),
  questions:questions.map(({id,lessonId,title,level})=>({id,lessonId,title,level})),
 }
 writeFileSync('src/content/catalog-summary.json',JSON.stringify(summary))
 writeLessonBundles({lessons,tasks,questions})
 console.log(`Catalog summary: ${lessons.length} lessons, ${tasks.length} tasks, ${questions.length} questions; no lectures or solutions`)
}finally{await server.close()}
