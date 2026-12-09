import {test,expect} from '@playwright/test'
test('a lesson route avoids importing unrelated study screens through the barrel',async({page})=>{
 const unrelated:string[]=[]
 page.on('request',request=>{if(/\/src\/study\/(?:index\.ts|PostmanLab\.tsx|OpenapiLab\.tsx|QAWorkspace\.tsx|ArchitectureLab\.tsx)/.test(request.url()))unrelated.push(request.url())})
 await page.goto('/lessons/api01')
 await expect(page.getByRole('heading',{name:'Зачем это нужно',exact:true})).toBeVisible()
 expect(unrelated).toEqual([])
})
test('an API lesson requests its own lecture without eagerly requesting other API course Markdown',async({page})=>{
 const lectures:string[]=[]
 page.on('request',request=>{if(/\/src\/content\/(?:api|openapi|postman|networking)\/.*\.md\?/.test(request.url()))lectures.push(request.url())})
 await page.goto('/lessons/api01')
 await expect(page.getByRole('heading',{name:'Зачем это нужно',exact:true})).toBeVisible()
 expect(lectures.length).toBe(1)
 expect(lectures[0]).toContain('/api/api01.md?')
 await expect(page.getByLabel('Теория изучена')).not.toBeChecked()
 await page.reload()
 await expect(page.getByRole('heading',{name:'Зачем это нужно',exact:true})).toBeVisible()
})
test('the published levels lesson retains both source documents in their original order',async({page})=>{
 await page.goto('/lessons/l01')
 const first=page.getByRole('heading',{name:'Один перевод, шесть вопросов к качеству',exact:true})
 const second=page.getByRole('heading',{name:'Где проверять оформление заказа',exact:true})
 await expect(first).toBeVisible()
 await expect(second).toBeVisible()
 const headings=await page.locator('.study-markdown h2').allTextContents()
 expect(headings.indexOf('Один перевод, шесть вопросов к качеству')).toBeLessThan(headings.indexOf('Где проверять оформление заказа'))
})
