import {test,expect} from '@playwright/test'
const batches=[['td01','td02','l02','td04','td05'],['td06','td07','td08','td09','td10'],['td11','td12','td13','td14','td15']]
for(const [index,ids] of batches.entries())test(`design cases fit mobile and preserve the completed BVA topic, batch ${index+1}`,async({page})=>{
 await page.setViewportSize({width:375,height:812})
 for(const [position,id] of ids.entries()){
  await page.goto(`/lessons/${id}?tab=examples`)
  if(index===1&&position===0)await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
  await expect(page.getByRole('heading',{name:/^Пример \d+\./})).toHaveCount(id==='l02'?8:5)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.getByLabel('Практические задания выполнены')).not.toBeChecked()
 }
})
test('decision table checkpoint stores the missing-combination analysis without revealing references early',async({page})=>{
 await page.goto('/lessons/td04?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('radio',{name:'Возможна избыточность, противоположного действия нет',exact:true}).check()
 await page.getByRole('textbox').nth(0).fill('Нужно 2^3=8 полных сочетаний. Найти отсутствующее перечислением и согласовать действие, затем добавить проверку.')
 await page.getByRole('textbox').nth(1).fill('Outsider должен получить deny. Owner остаётся существенным условием; раскрыть сочетания и проверить отказ без эффекта.')
 await page.reload()
 await expect(page.getByRole('textbox').nth(0)).toHaveValue(/2\^3=8/)
 const references=page.getByText('Критерии и ориентир',{exact:true})
 await expect(references).toHaveCount(2)
 for(const reference of await references.all())await expect(reference).toBeHidden()
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByText('Теория: 1 / 1 верно. Открытые ответы оцените по критериям.',{exact:true})).toBeVisible()
})
