import {test,expect} from '@playwright/test'
const batches=[['f01','f02','f03','f04','f05','f06'],['f07','f08','l01','f10','f11','f12'],['f13','f14','f15','f16','f17','f18']]
for(const [index,ids] of batches.entries())test(`expanded foundations cases remain usable on mobile, batch ${index+1}`,async({page})=>{
 await page.setViewportSize({width:375,height:812})
 for(const [position,id] of ids.entries()){
  await page.goto(`/lessons/${id}?tab=examples`)
  if(index===1&&position===0)await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
  await expect(page.getByRole('heading',{name:/^Пример [1-5]\./})).toHaveCount(5)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.getByLabel('Теория изучена')).not.toBeChecked()
 }
})
test('поле открытого ответа занимает ширину карточки контрольной работы', async ({ page }) => {
  await page.goto('/lessons/f01?tab=checkpoint')
  await page.getByRole('button', { name: 'Начать экзамен' }).click()
  const field = page.getByRole('textbox', { name: /Напишите сообщение о дефекте/ })
  await expect(field).toBeVisible()
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 812 })
    const gap = await field.evaluate((element) => {
      const card = element.closest('article')!
      const style = getComputedStyle(card)
      const innerWidth = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      return Math.abs(innerWidth - element.getBoundingClientRect().width)
    })
    expect(gap).toBeLessThan(2)
  }
})

test('a topic checkpoint preserves notes, favorites and hidden open references through reload',async({page})=>{
 await page.goto('/lessons/f08?tab=notes')
 await page.getByLabel('Ваш конспект').fill('Мой вопрос о политике доступа до расширения практики.')
 await page.getByRole('button',{name:'Сохранить заметку',exact:true}).click()
 await page.getByRole('button',{name:/^Добавить в избранное/}).click()
 await page.goto('/lessons/f08?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('radio',{name:'Ценность понятна, но условия приёмки требуют уточнения',exact:true}).check()
 await page.getByRole('radio',{name:'Одна корзина и два несовместимых expected с версиями R1/R2',exact:true}).check()
 await page.getByRole('textbox').fill('Уточнить правила доступа у владельца и security. Если запрет — отказ без утечки, если ограниченное чтение — согласованный subset. До решения риск явно открыт.')
 await page.reload()
 await expect(page.getByRole('textbox')).toHaveValue(/риск явно открыт/)
 await expect(page.getByText('Критерии и ориентир',{exact:true})).toBeHidden()
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByText('Теория: 2 / 2 верно. Открытые ответы оцените по критериям.',{exact:true})).toBeVisible()
 await page.goto('/lessons/f08?tab=notes')
 await expect(page.getByLabel('Ваш конспект')).toHaveValue('Мой вопрос о политике доступа до расширения практики.')
 await expect(page.getByRole('button',{name:/^Убрать из избранного/})).toBeVisible()
})
