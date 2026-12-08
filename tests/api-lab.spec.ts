import { expect,test } from '@playwright/test'

test('API route loads only API tools without the full lesson catalog',async({page})=>{
 const heavy:string[]=[]
 page.on('request',request=>{if(/\/src\/(?:content|study)\/index\.ts/.test(request.url()))heavy.push(request.url())})
 await page.goto('/modules/m06/api-lab')
 await page.getByRole('heading',{name:'Testing Bank — API Lab'}).waitFor()
 expect(heavy).toEqual([])
})

test('API Lab explains local execution and does not send requests on page open',async({page})=>{
  let external=0
  page.on('request',request=>{if(request.url().startsWith('http://127.0.0.1:401'))external++})
  await page.goto('/modules/m06/api-lab')
  await expect(page.getByRole('heading',{name:'Testing Bank — API Lab'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Отправить перевод'})).toBeDisabled()
  await page.getByLabel('Среда').selectOption('bug-hunt')
  await expect(page.getByText(/Адрес: http:\/\/127.0.0.1:4011/)).toBeVisible()
  expect(external).toBe(0)
})

test('API course, skill overview, simulation and exam drafts survive reload on narrow dark layout',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/modules/m06')
 await page.getByRole('button',{name:'Включить тёмную тему'}).click()
 await expect(page.getByRole('link',{name:/Основы API/})).toBeVisible()
 await page.goto('/modules/m06/project')
 await expect(page.getByRole('heading',{name:'Навыки и доказательства'})).toBeVisible()
 await page.goto('/modules/m06/api-lab')
 await page.getByLabel('Режим исполнения').selectOption('simulation')
 await page.getByRole('button',{name:'Отправить запрос',exact:true}).click()
 await expect(page.locator('pre[aria-live]')).toContainText('SIMULATION')
 await page.goto('/modules/m06/exam')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await expect(page.locator('article')).toHaveCount(38)
 await page.locator('input[type=radio]').first().check()
 await page.reload()
 await expect(page.locator('input[type=radio]').first()).toBeChecked()
})
