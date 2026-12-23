import {test,expect} from '@playwright/test'

test('SDLC — практика, самостоятельный ответ и повторное открытие', async ({page}) => {
  test.setTimeout(90000)
  await page.goto('/lessons/f06?tab=practice')
  const cards = page.locator('article.study-work:visible')
  await expect(cards).toHaveCount(15)
  for (const width of [1440,375]) {
    await page.setViewportSize({width,height:812})
    if (width === 375) await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const second = cards.nth(1)
  for (const i of [0,1,3,4]) await second.getByRole('checkbox').nth(i).check()
  await second.getByText('Проверить ответ').click()
  await second.getByText('Сверить с эталоном').click()
  await expect(second.getByText(/Я выберу A, B/)).toBeVisible()
  const card = cards.nth(11)
  await card.getByRole('button',{name:'Подсказка 1',exact:true}).click()
  await expect(card.getByText(/Сравни обещание/)).toBeVisible()
  await card.getByRole('textbox').fill('Вход по новому адресу ещё не проверен')
  await expect(card.getByText(/Все условия готовности выполнены/)).toHaveCount(0)
  await card.getByText('Сохранить решение').click()
  await expect(card.getByText(/Все условия готовности выполнены/)).toBeVisible()
  await page.reload()
  await expect(card.getByRole('textbox')).toHaveValue('Вход по новому адресу ещё не проверен')
  await card.getByText('Сверить с эталоном').click()
  await expect(card.getByText(/Если в среду/)).toBeVisible()
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('devacademy.progress')!)
    data.tasks['f06-t3'] = {answer:['Старый план возврата'],result:'saved'}
    data.tasks['f06-v2-models'] = {answer:['Старая классификация'],result:'self-checked'}
    localStorage.setItem('devacademy.progress',JSON.stringify(data))
  })
  await page.reload()
  await expect(cards.nth(9).getByRole('textbox')).toHaveValue('Старый план возврата')
  await expect(cards.nth(5).getByRole('textbox')).toHaveValue('')
  await page.getByText(/Прежние задания и сохранённые решения/).click()
  await expect(page.locator('details article').filter({hasText:'Итерация и инкремент'}).getByRole('textbox')).toHaveValue('Старая классификация')
})
