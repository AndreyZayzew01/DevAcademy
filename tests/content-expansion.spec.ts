import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('home loads navigation metadata without lecture or solution catalog modules',async({page})=>{
 const heavy:string[]=[]
 const bundles:string[]=[]
 page.on('request',request=>{const url=request.url();if(url.includes('/src/content/index.ts')||/\/src\/content\/.*\.md\?/.test(url))heavy.push(url);if(/\/generated\/lessons\/.*\.json/.test(url))bundles.push(url)})
 await page.goto('/')
 await expect(page.getByRole('link',{name:'Начать обучение',exact:true})).toBeVisible()
 expect(heavy).toEqual([])
 expect(bundles).toEqual([])
 await page.getByRole('link',{name:'Начать обучение',exact:true}).click()
 await expect(page).toHaveURL(/\/lessons\//)
 await expect(page.getByLabel('Теория изучена')).toBeVisible()
 await expect(page.locator('.study-markdown').first()).toBeVisible()
 expect(heavy.some(url=>url.includes('/src/content/index.ts'))).toBe(false)
 expect(bundles).toHaveLength(1)
})

test('direct practice link restores drafts and preserves help provenance across reload',async({page})=>{
 await page.goto('/practice?id=l02-v2-choose-domain')
 await expect(page.getByRole('heading',{name:'Отрицательная длина: отказ или невозможный вход?'})).toBeVisible()
 await page.getByRole('radio').first().check()
 await page.getByRole('button',{name:'Подсказка 3',exact:true}).click()
 await page.getByRole('button',{name:'Проверить ответ',exact:true}).click()
 await page.reload()
 await expect(page.getByRole('radio').first()).toBeChecked()
 const snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!))
 expect(snapshot.version).toBe(9)
 expect(snapshot.learningProgress.attempts['l02-v2-choose-domain'][0].assistance).toBe('major-help')
 await page.getByRole('button',{name:'Сверить с эталоном',exact:true}).click()
 await page.getByRole('button',{name:'Новая попытка',exact:true}).click()
 await page.getByRole('button',{name:'Новая попытка без подсказок',exact:true}).click()
 await page.reload()
 await expect(page.getByRole('button',{name:'Подсказка 1',exact:true})).toBeDisabled()
 await expect(page.getByRole('button',{name:'Сверить с эталоном',exact:true})).toHaveCount(0)
 await expect(page.getByRole('heading',{name:'Эталонное решение',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'Проверить ответ',exact:true}).click()
 const attempts=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).learningProgress.attempts['l02-v2-choose-domain'])
 expect(attempts).toHaveLength(2)
 expect(attempts[0]).toMatchObject({noHints:true,referencePreviouslyViewed:true})
 expect(attempts[1].assistance).toBe('major-help')
 await page.goto('/practice?view=mistakes')
 await page.getByRole('checkbox',{name:'Показать все новые попытки для ручного разбора'}).check()
 await page.getByLabel('Моя категория ошибки').first().selectOption('Неверная модель области')
 await page.getByLabel('Причина и план исправления').first().fill('Перепроверить область длины и пустую строку')
 await page.getByRole('button',{name:'Сохранить запись журнала'}).first().click()
 await page.reload()
 await expect(page.getByLabel('Причина и план исправления').first()).toHaveValue('Перепроверить область длины и пустую строку')
 await page.goto('/practice?mode=guided&help=reference&topic=l02')
 await expect(page.getByRole('link',{name:/Отрицательная длина: отказ или невозможный вход/})).toBeVisible()
})

test('expanded lecture and eight worked cases load on a narrow screen in both themes',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/lessons/l02')
 await expect(page.getByRole('heading',{name:/Граничные значения и классы эквивалентности/,level:1})).toBeVisible()
 await page.getByRole('button',{name:'Разобранные примеры',exact:true}).click()
 await expect(page.getByRole('heading',{name:/8\./})).toBeVisible()
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
 }
})

test('code draft exports its exact text and reset preserves submitted history without execution',async({page})=>{
 const id='l02-v2-write-validator',code='globalThis.__draftExecuted = true;'
 await page.goto(`/practice?id=${id}`)
 await page.getByRole('textbox',{name:'Ваш код'}).fill(code)
 await page.getByRole('button',{name:'Сохранить решение',exact:true}).click()
 const downloadPromise=page.waitForEvent('download')
 await page.getByRole('button',{name:'Экспортировать код',exact:true}).click()
 const download=await downloadPromise
 expect(await readFile((await download.path())!,'utf8')).toBe(code)
 expect(await page.evaluate(()=>'__draftExecuted' in globalThis)).toBe(false)
 await page.getByRole('button',{name:'Сбросить черновик',exact:true}).click()
 await expect(page.getByRole('textbox',{name:'Ваш код'})).toHaveValue(code)
 await page.getByRole('button',{name:'Подтвердить сброс черновика',exact:true}).click()
 await page.reload()
 await expect(page.getByRole('textbox',{name:'Ваш код'})).toHaveValue('')
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!))
 expect(data.tasks[id].answer).toEqual([code])
 expect(data.learningProgress.attempts[id][0]).toMatchObject({source:'draft',result:'saved'})
})
