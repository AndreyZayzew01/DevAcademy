import {test,expect} from '@playwright/test'

for(const path of ['/questions?view=interview','/modules/m04/interview'])test(`interview setup ${path} loads no question answers`,async({page})=>{
 const heavy:string[]=[],bundles:string[]=[]
 page.on('request',request=>{const url=request.url();if(url.includes('/src/content/index.ts'))heavy.push(url);if(/\/generated\/lessons\/.*\.json/.test(url))bundles.push(url)})
 await page.goto(path)
 await expect(page.getByRole('button',{name:'Начать собеседование',exact:true})).toBeVisible()
 expect(heavy).toEqual([]);expect(bundles).toEqual([])
})

test('prepared interview loads only its selected topic and keeps references hidden',async({page})=>{
 const heavy:string[]=[],bundles:string[]=[]
 page.on('request',request=>{const url=request.url();if(url.includes('/src/content/index.ts'))heavy.push(url);if(/\/generated\/lessons\/.*\.json/.test(url))bundles.push(url)})
 await page.goto('/questions?view=interview')
 await page.getByRole('button',{name:'Начать подготовленный сценарий CORS',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Может ли запрос выполниться после CORS-ошибки?',exact:true})).toBeVisible()
 await expect(page.getByText('Эталонный ответ',{exact:true})).toHaveCount(0)
 await page.getByRole('textbox').fill('Браузер может скрыть ответ после уже выполненного действия.')
 await page.getByRole('button',{name:'К практике: читаемые HTTP-ошибки',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Чем читаемый401 отличается от отклонённого fetch?',exact:true})).toBeVisible()
 expect(heavy).toEqual([]);expect(bundles).toHaveLength(1);expect(bundles[0]).toContain('/net17.json')
})

test('a failed interview request records no attempt and can recover after reload',async({page})=>{
 await page.route('**/generated/lessons/net17.json*',route=>route.abort('failed'),{times:1})
 await page.goto('/questions?view=interview')
 await page.getByRole('button',{name:'Начать подготовленный сценарий CORS',exact:true}).click()
 await expect(page.getByRole('alert')).toContainText('Не удалось загрузить вопросы')
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')??'{}').interviews??[])).toEqual([])
 await page.getByRole('button',{name:'Обновить страницу',exact:true}).click()
 await page.getByRole('button',{name:'Начать подготовленный сценарий CORS',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Может ли запрос выполниться после CORS-ошибки?',exact:true})).toBeVisible()
})
