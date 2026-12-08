import {test,expect} from '@playwright/test'

test('idempotency cases load by direct link in both themes without changing an existing note',async({page})=>{
 await page.setViewportSize({width:375,height:812})
 await page.goto('/lessons/api19')
 await expect(page.getByRole('heading',{name:'Пример 8. Одновременные повторы и предел доказательства',exact:true})).toBeVisible()
 await expect.poll(async()=>page.evaluate(()=>Boolean(JSON.parse(localStorage.getItem('devacademy.progress')??'{}').lessons?.api19))).toBe(true)
 await page.evaluate(()=>{const profile=JSON.parse(localStorage.getItem('devacademy.progress')!);profile.lessons.api19.note='Сохранённое намерение';localStorage.setItem('devacademy.progress',JSON.stringify(profile))})
 await page.reload()
 await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Воспроизводимый эталон и границы проверки',exact:true})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).lessons.api19.note)).toBe('Сохранённое намерение')
})
