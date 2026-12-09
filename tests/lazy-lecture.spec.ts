import {test,expect} from '@playwright/test'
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
