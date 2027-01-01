import {test,expect} from '@playwright/test'

// Воспроизведение дефекта 10.2. Первая кнопка и последнее поле выбраны
// намеренно: при корректной отрисовке до второго клика они единственные.
test('T10 — добавление второго шага сохраняет первый факт после перезагрузки',async({page})=>{
  await page.goto('/practice?id=f02-t4')
  const add=page.getByRole('button',{name:'Добавить шаг',exact:true})
  const facts=page.getByLabel('Факт из условия',{exact:true})
  const read=()=>page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('devacademy.progress')??'{}')
    return data.learningProgress?.knowledge?.chains?.['f02-t4']?.map((s:{fact:string})=>s.fact)
  })
  await add.click()
  await facts.last().fill('QA102: первый факт')
  await expect.poll(read).toEqual(['QA102: первый факт'])
  await add.first().click()
  await page.evaluate(()=>navigator.locks.request('devacademy.progress',()=>{}))
  await page.reload()
  await expect(add.first()).toBeVisible()
  expect(await read()).toEqual(['QA102: первый факт',''])
  await expect(facts.first()).toHaveValue('QA102: первый факт')
  await expect(add).toHaveCount(1)
})
