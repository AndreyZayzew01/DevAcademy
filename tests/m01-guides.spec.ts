import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const {lessons,questions}=JSON.parse(readFileSync(new URL('../src/content/catalog-summary.json',import.meta.url),'utf8')) as {
 lessons:{id:string,moduleId:string}[],questions:{id:string,lessonId:string}[]
}

test('Вопросы m01 доступны по прямой ссылке во всех уроках',async({page})=>{
 test.setTimeout(180000)
 for(const lesson of lessons.filter(l=>l.moduleId==='m01')){
  const items=questions.filter(q=>q.lessonId===lesson.id)
  const id=items[items.length-1].id
  await page.goto('/lessons/'+lesson.id+'?tab=questions&guide='+id)
  await expect(page.getByRole('region',{name:'Пошаговый разбор'})).toBeVisible({timeout:15000})
  await expect(page.getByText('Разобрать по шагам',{exact:true})).toHaveCount(items.length-1)
 }
})

test('Исторический ID q01-1 возвращает к l01 из повторения',async({page})=>{
 test.setTimeout(90000)
 await page.goto('/lessons/l01?tab=questions&guide=q01-1')
 await page.getByRole('button',{name:'Включить тёмную тему'}).first().click()
 await page.setViewportSize({width:375,height:812})
 const panel=page.getByRole('region',{name:'Пошаговый разбор'})
 const click=(name:string)=>panel.getByRole('button',{name,exact:true}).click()
 await click('Неверно')
 await expect(panel.getByText('Какая часть работала в опыте?')).toBeVisible()
 await page.goto('/review')
 await page.locator('a[href*="guide=q01-1"]').click()
 await expect(page).toHaveURL(/lessons\/l01\?tab=questions&guide=q01-1/)
 await click('Функция')
 await click('Верно')
 await click('Дальше')
 await click('Неверно')
 await click('Дальше')
 await panel.getByLabel(/Через публичный/).check()
 await page.reload()
 await expect(panel.getByLabel(/Через публичный/)).toBeChecked()
 await click('Проверить')
 await expect(panel.getByText('Где дешевле перебрать входы чистой формулы?')).toBeVisible()
 await click('В самой функции')
 await panel.getByLabel(/Комбинации скидок/).check()
 await click('Проверить')
 await click('Дальше')
 await panel.getByLabel('Самостоятельный вывод').fill('Проверяем границы отдельно')
 await click('Вывод проверен, снять с повторения')
 await expect(panel.getByLabel('Повторить этот вопрос')).not.toBeChecked()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})
