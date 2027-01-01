// Только для Vitest и перехвата Vite в отдельном контексте Playwright.
export const moduleId='m09'
export const lessonId='qa102-synthetic-sql'
export const topic={id:'qa102-topic',moduleId,title:'Тестовая тема'}
export const lesson={id:lessonId,moduleId,topicId:topic.id,topic:topic.title,title:'QA102 SQL fixture',description:'Тест',minutes:1}
export const tasks=[1,2].map(n=>({id:'qa102-task-'+n,lessonId,title:'QA102 task '+n,kind:'text',level:'Junior',objective:false}))
export const questions=[1,2].map(n=>({id:'qa102-question-'+n,lessonId,title:'QA102 question '+n,level:'Junior'}))
export const bundle={lesson:{...lesson,markdown:'Тестовая запись'},tasks:tasks.map(t=>({...t,prompt:t.title,hint:'-',solution:'-',criteria:['-']})),questions:questions.map(q=>({...q,answer:'-',followups:[],mistakes:[],criteria:['-']}))}
