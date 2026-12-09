import {test,expect} from '@playwright/test'

test('idempotency cases load by direct link in both themes without changing an existing note',async({page})=>{
 await page.setViewportSize({width:375,height:812})
 await page.goto('/lessons/api19?tab=examples')
 await expect(page.getByRole('heading',{name:'Пример 8. Одновременные повторы и предел доказательства',exact:true})).toBeVisible()
 await expect.poll(async()=>page.evaluate(()=>Boolean(JSON.parse(localStorage.getItem('devacademy.progress')??'{}').lessons?.api19))).toBe(true)
 await page.evaluate(()=>{const profile=JSON.parse(localStorage.getItem('devacademy.progress')!);profile.lessons.api19.note='Сохранённое намерение';localStorage.setItem('devacademy.progress',JSON.stringify(profile))})
 await page.reload()
 await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Пример 8. Одновременные повторы и предел доказательства',exact:true})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).lessons.api19.note)).toBe('Сохранённое намерение')
})

test('idempotency checkpoint saves open answers and keeps references hidden before submission',async({page})=>{
 await page.goto('/lessons/api19?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 await page.getByRole('radio',{name:'Нет: эффект одинаков, статусы могут отличаться',exact:true}).check()
 await page.getByRole('textbox').nth(0).fill('Expected201/200 и один id, actual201/201 и разные id; проверить обе дельты, историю и actor/key.')
 await page.getByRole('textbox').nth(1).fill('После reset запись ключа удалена. Draft не доказывает эффект; исход неизвестен, нужна сверка по контракту.')
 await page.reload()
 await expect(page).toHaveURL(/tab=checkpoint/)
 await expect(page.getByRole('textbox').nth(1)).toHaveValue(/исход неизвестен/)
 await expect(page.getByText('Критерии и ориентир',{exact:true})).toHaveCount(2)
 for(const reference of await page.getByText('Критерии и ориентир',{exact:true}).all())await expect(reference).toBeHidden()
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Результат попытки',exact:true})).toBeVisible()
})
