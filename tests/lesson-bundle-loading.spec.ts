import {test,expect} from '@playwright/test'
test('a lesson loads its own tasks and questions without importing the complete solution catalog',async({page})=>{
 const heavy:string[]=[]
 const bundles:string[]=[]
 page.on('request',request=>{if(request.url().includes('/src/content/index.ts'))heavy.push(request.url());if(/\/generated\/lessons\/.*\.json/.test(request.url()))bundles.push(request.url())})
 await page.goto('/lessons/api01')
 await expect(page.getByRole('heading',{name:'Зачем это нужно',exact:true})).toBeVisible()
 expect(heavy).toEqual([])
 expect(bundles).toHaveLength(1)
 expect(bundles[0]).toContain('/api01.json')
})
test('unknown lesson identifiers show not found without fetching arbitrary data',async({page})=>{
 const bundles:string[]=[]
 page.on('request',request=>{if(/\/generated\/lessons\/.*\.json/.test(request.url()))bundles.push(request.url())})
 await page.goto('/lessons/not-published')
 await expect(page.getByRole('heading',{name:'Урок не найден',exact:true})).toBeVisible()
 expect(bundles).toEqual([])
})
test('a failed data request offers retry and does not mark the lesson opened before recovery',async({page})=>{
 await page.route('**/generated/lessons/api01.json*',route=>route.abort('failed'),{times:1})
 await page.goto('/lessons/api01')
 await expect(page.getByRole('alert')).toContainText('Не удалось загрузить урок')
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')??'{}').lessons?.api01)).toBeUndefined()
 await page.getByRole('button',{name:'Обновить страницу',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Зачем это нужно',exact:true})).toBeVisible()
 await expect(page.getByLabel('Теория изучена')).not.toBeChecked()
})
test('a late bundle cannot replace the lesson selected after it',async({page})=>{
 let release!:()=>void,started!:()=>void,completed!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve}),requested=new Promise<void>(resolve=>{started=resolve}),finished=new Promise<void>(resolve=>{completed=resolve})
 await page.route('**/generated/lessons/api01.json*',async route=>{const response=await route.fetch();started();await gate;await route.fulfill({response});completed()})
 await page.goto('/lessons/api01',{waitUntil:'domcontentloaded'})
 await requested
 await page.evaluate(()=>{history.pushState(null,'','/lessons/f01');dispatchEvent(new PopStateEvent('popstate'))})
 await expect(page.getByRole('heading',{name:'Введение в тестирование программного обеспечения',exact:true})).toBeVisible()
 release();await finished
 await expect(page).toHaveURL(/\/lessons\/f01$/)
 await expect(page.getByRole('heading',{name:'Введение в тестирование программного обеспечения',exact:true})).toBeVisible()
 await expect.poll(async()=>page.evaluate(()=>Boolean(JSON.parse(localStorage.getItem('devacademy.progress')??'{}').lessons?.f01))).toBe(true)
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')??'{}').lessons?.api01)).toBeUndefined()
})
