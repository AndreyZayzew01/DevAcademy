import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const summary=JSON.parse(readFileSync(new URL('../src/content/catalog-summary.json',import.meta.url),'utf8')) as {tasks:{id:string;lessonId:string;title:string}[];questions:{id:string;lessonId:string;title:string}[]}

for(const [path,title] of [['practice','Практические задачи'],['questions','База вопросов']])test(`${path} lists metadata without fetching answers`,async({page})=>{
 const heavy:string[]=[],bundles:string[]=[]
 page.on('request',request=>{const url=request.url();if(url.includes('/src/content/index.ts'))heavy.push(url);if(/\/generated\/lessons\/.*\.json/.test(url))bundles.push(url)})
 await page.goto('/'+path)
 await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
 await expect(page.locator('.study-library-row').first()).toBeVisible()
 expect(heavy).toEqual([])
 expect(bundles).toEqual([])
})

for(const mode of ['practice','questions'] as const)test(`${mode} opens only the selected lesson bundle`,async({page})=>{
 const entry=mode==='practice'?summary.tasks.find(task=>task.id==='l02-v2-choose-domain')!:summary.questions[0]
 const heavy:string[]=[],bundles:string[]=[]
 page.on('request',request=>{const url=request.url();if(url.includes('/src/content/index.ts'))heavy.push(url);if(/\/generated\/lessons\/.*\.json/.test(url))bundles.push(url)})
 await page.goto(`/${mode}?id=${entry.id}`)
 await expect(page.getByRole('heading',{name:entry.title,exact:true})).toBeVisible()
 expect(heavy).toEqual([])
 expect(bundles).toHaveLength(1)
 expect(bundles[0]).toContain('/'+entry.lessonId+'.json')
})

test('a failed selected-task request preserves the saved answer and allows recovery',async({page})=>{
 await page.goto('/practice?id=l02-v2-choose-domain')
 await page.getByRole('radio').first().check()
 await page.getByRole('button',{name:'Проверить ответ',exact:true}).click()
 const previous=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!))
 await page.route('**/generated/lessons/l02.json*',route=>route.abort('failed'),{times:1})
 await page.reload()
 await expect(page.getByRole('alert')).toContainText('Не удалось загрузить материал')
 const failed=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!))
 expect(failed.tasks).toEqual(previous.tasks)
 expect(failed.learningProgress).toEqual(previous.learningProgress)
 await page.getByRole('button',{name:'Обновить страницу',exact:true}).click()
 await expect(page.getByRole('radio').first()).toBeChecked()
 const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!))
 expect(restored.learningProgress.attempts).toEqual(previous.learningProgress.attempts)
})

test('a late task response cannot replace a newly selected task',async({page})=>{
 const original=summary.tasks.find(task=>task.lessonId==='api01')!
 let release!:()=>void,started!:()=>void,completed!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve}),requested=new Promise<void>(resolve=>{started=resolve}),finished=new Promise<void>(resolve=>{completed=resolve})
 await page.route('**/generated/lessons/api01.json*',async route=>{const response=await route.fetch();started();await gate;await route.fulfill({response});completed()})
 await page.goto('/practice?id='+original.id,{waitUntil:'domcontentloaded'})
 await requested
 await page.evaluate(()=>{history.pushState(null,'','/practice?id=l02-v2-choose-domain');dispatchEvent(new PopStateEvent('popstate'))})
 await expect(page.getByRole('heading',{name:'Отрицательная длина: отказ или невозможный вход?',exact:true})).toBeVisible()
 release();await finished
 await expect(page.getByRole('heading',{name:original.title,exact:true})).toHaveCount(0)
 await expect(page).toHaveURL(/id=l02-v2-choose-domain/)
})
