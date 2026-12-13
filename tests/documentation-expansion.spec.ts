import {test,expect} from '@playwright/test'

for(const [index,ids] of [['doc01','doc02','doc03'],['doc04','doc05','doc06'],['doc07','doc08','doc09'],['doc10','doc11','doc12'],['doc13','doc14','doc15'],['doc16','doc17','doc18']].entries())test(`documentation worked cases remain usable on mobile, batch ${index+1}`,async({page})=>{
 await page.setViewportSize({width:375,height:812})
 for(const [position,id] of ids.entries()){
  await page.goto(`/lessons/${id}?tab=examples`)
  if(index%2===1&&position===0)await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
  await expect(page.getByRole('heading',{name:/^Разбор \d+\./})).toHaveCount(5)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.getByLabel('Практические задания выполнены')).not.toBeChecked()
 }
})

test('requirements checkpoint preserves answers and keeps open references hidden before submission',async({page})=>{
 await page.goto('/lessons/doc02?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('radio',{name:'Цель понятна, но нужны условия приёмки',exact:true}).check()
 await page.getByRole('textbox').nth(0).fill('Фактический отказ не устанавливает политику. Нужен владелец требования и согласованные условия.')
 await page.getByRole('textbox').nth(1).fill('До решения разделю проверки инвариантов и спорного правила, явно запишу альтернативы и риск.')
 await page.reload()
 await expect(page.getByRole('textbox').nth(0)).toHaveValue(/не устанавливает политику/)
 const references=page.getByText('Критерии и ориентир',{exact:true})
 await expect(references).toHaveCount(2)
 for(const reference of await references.all())await expect(reference).toBeHidden()
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByText('Теория: 1 / 1 верно. Открытые ответы оцените по критериям.',{exact:true})).toBeVisible()
})

test('a clarified interview rubric preserves the existing answer and self-rating without marking study complete',async({page})=>{
 await page.goto('/questions?id=doc02-v2-question-unknown')
 await page.getByLabel('Ваш ответ').fill('До согласования TTL подготовлю событие старта, управляемые часы и проверки относительно будущей границы.')
 await page.getByLabel('Уровень владения вопросом').selectOption('3')
 await page.getByRole('button',{name:'Сохранить ответ',exact:true}).click()
 await page.reload()
 await expect(page.getByLabel('Ваш ответ')).toHaveValue(/До согласования TTL/)
 await expect(page.getByLabel('Уровень владения вопросом')).toHaveValue('3')
 await page.getByRole('button',{name:'Показать эталонный ответ',exact:true}).click()
 await expect(page.getByText(/^Условный выбор: Подготовлены управляемые часы/)).toBeVisible()
 await expect(page.getByLabel('Вопрос изучен')).not.toBeChecked()
})

test('a new planning checkpoint keeps the unfinished requirements attempt separate',async({page})=>{
 await page.goto('/lessons/doc02?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('textbox').nth(0).fill('Сохранённый разбор требования до начала контрольной по планированию.')
 await page.goto('/lessons/doc10?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('radio',{name:'Не обязательно: проверить полноту договора и внешние обязательства',exact:true}).check()
 await page.getByRole('textbox').nth(0).fill('Exit criteria подтверждают согласованные проверки и остаточный риск, но не отсутствие всех дефектов.')
 await page.getByRole('textbox').nth(1).fill('Область с недоступной средой остаётся Blocked; независимые проверки можно продолжать по согласованному плану.')
 await page.reload()
 await expect(page.getByRole('textbox').nth(0)).toHaveValue(/Exit criteria/)
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByText('Теория: 1 / 1 верно. Открытые ответы оцените по критериям.',{exact:true})).toBeVisible()
 await page.goto('/lessons/doc02?tab=checkpoint')
 await expect(page.getByRole('textbox').nth(0)).toHaveValue(/Сохранённый разбор требования/)
 await expect(page.getByRole('button',{name:'Завершить попытку',exact:true})).toBeVisible()
})
