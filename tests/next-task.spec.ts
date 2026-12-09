import {test,expect} from '@playwright/test'

const selection='/practice?topic=l02&mode=guided&session=random&seed=next-order&module=m02&visible=100'

test('next and previous follow filtered random order without wrapping or changing URL filters',async({page})=>{
 await page.goto(selection)
 const rows=page.locator('.study-library-row')
 await expect(rows.first()).toBeVisible()
 const hrefs=await rows.evaluateAll(items=>items.map(item=>item.getAttribute('href')!))
 expect(hrefs.length).toBeGreaterThan(1)
 await rows.first().click()
 await page.getByRole('link',{name:'Следующая задача',exact:true}).click({timeout:5000})
 await expect(page).toHaveURL(new RegExp('id='+new URL(hrefs[1],'http://localhost').searchParams.get('id')))
 for(const [key,value] of new URLSearchParams(selection.split('?')[1]))expect(new URL(page.url()).searchParams.get(key)).toBe(value)
 await page.getByRole('link',{name:'Предыдущая задача',exact:true}).click()
 await expect(page).toHaveURL(new RegExp('id='+new URL(hrefs[0],'http://localhost').searchParams.get('id')))
 await expect(page.getByRole('link',{name:'Предыдущая задача',exact:true})).toHaveCount(0)
 await page.goto(hrefs.at(-1)!)
 await expect(page.getByText('Последняя задача текущей подборки.',{exact:true})).toBeVisible()
 await expect(page.getByRole('link',{name:'Следующая задача',exact:true})).toHaveCount(0)
})

test('an attempted task leaves new selection and next opens its first remaining task without marking progress',async({page})=>{
 const base='/practice?topic=l02&mode=guided&session=new'
 await page.goto(base)
 const rows=page.locator('.study-library-row')
 await expect(rows.first()).toBeVisible()
 const target='l02-v2-choose-domain'
 const remaining=await rows.evaluateAll((items,target)=>items.map(item=>item.getAttribute('href')!).filter(href=>new URL(href,location.origin).searchParams.get('id')!==target),target)
 expect(remaining.length).toBeGreaterThan(0)
 await page.goto(base+'&id='+target)
 await page.getByRole('radio').first().check()
 await page.getByRole('button',{name:'Проверить ответ',exact:true}).click()
 await expect(page.getByText(/Эта задача не входит в текущую подборку/)).toBeVisible()
 await page.getByRole('link',{name:'Следующая задача',exact:true}).click()
 await expect.poll(()=>new URL(page.url()).searchParams.get('id')).toBe(new URL(remaining[0],'http://localhost').searchParams.get('id'))
 await expect(page).toHaveURL(/session=new/)
 const results=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).tasks)
 expect(Object.keys(results)).toEqual([target])
})

test('direct task outside empty filters stays available and explains there is no next match',async({page})=>{
 await page.goto('/practice?id=l02-v2-choose-domain&topic=l02&search=no-such-title-for-navigation')
 await expect(page.getByRole('heading',{name:'Отрицательная длина: отказ или невозможный вход?',exact:true})).toBeVisible()
 await expect(page.getByText(/Эта задача не входит в текущую подборку/)).toBeVisible()
 await expect(page.getByText('В текущей подборке нет задач.',{exact:true})).toBeVisible()
 await expect(page.getByRole('link',{name:'Следующая задача',exact:true})).toHaveCount(0)
 await expect(page.getByRole('link',{name:'Предыдущая задача',exact:true})).toHaveCount(0)
})
