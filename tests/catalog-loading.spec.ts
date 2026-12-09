import {test,expect} from '@playwright/test'
test('module overview loads lesson metadata without the full practice and solution catalog',async({page})=>{
 const heavy:string[]=[]
 page.on('request',request=>{if(request.url().includes('/src/content/index.ts'))heavy.push(request.url())})
 await page.goto('/modules/m01')
 await expect(page.locator('.study-lesson-row')).toHaveCount(18)
 expect(heavy).toEqual([])
})
test('OpenAPI tools do not load the full lesson and solution catalog for shared labels',async({page})=>{
 const heavy:string[]=[]
 page.on('request',request=>{if(request.url().includes('/src/content/index.ts'))heavy.push(request.url())})
 await page.goto('/modules/m07/openapi-lab')
 await expect(page.getByLabel('OpenAPI документ')).toBeVisible()
 expect(heavy).toEqual([])
})
