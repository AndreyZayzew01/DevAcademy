import {test,expect} from '@playwright/test'
test('a lesson route avoids importing unrelated study screens through the barrel',async({page})=>{
 const unrelated:string[]=[]
 page.on('request',request=>{if(/\/src\/pages\/(?:index\.ts|postman-lab\/|openapi-lab\/|qa-workspace\/|architecture-lab\/)/.test(request.url()))unrelated.push(request.url())})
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
test('l01 показывает разделы действующей расширенной лекции в исходном порядке',async({page})=>{
 const lecture=page.waitForResponse(r=>r.url().includes('/expanded/m01/f09/lecture.md?'))
 await page.goto('/lessons/l01')
 expect((await lecture).ok()).toBe(true)
 const start='1. Зачем нужны уровни тестирования', end='8.2. Пример E2E-теста на Playwright'
 const first=page.getByRole('heading',{name:start,exact:true})
 const second=page.getByRole('heading',{name:end,exact:true})
 await expect(first).toBeVisible()
 await expect(second).toBeVisible()
 const headings=await page.locator('.study-markdown h2').allTextContents()
 expect(headings.indexOf(start)).toBeGreaterThanOrEqual(0)
 expect(headings.indexOf(start)).toBeLessThan(headings.indexOf(end))
})
