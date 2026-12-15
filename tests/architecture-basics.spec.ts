import {test,expect} from '@playwright/test'

for(const [id,choice,first,last] of [
 ['arch01','98,8%','Сверю читателя и сообщение.','Даже 98 из 100 недостаточно.'],
 ['arch02','Результат C','Проверю номер операции.','Сравню ответ и имя профиля.'],
 ['arch03','2 физических узла','После отката ожидаю 90 и 30.','Проверю корпус по исходным данным.'],
 ['arch04','Сначала расширить схему','В phone осталось 222, в contact 111.','Через 10 секунд заказ должен прийти от B.'],
 ['arch05','Одна запись с версией 3','Проверю обработку E4 и запись T9.','Сверю 2 секунды и 2000 миллисекунд.'],
 ['arch06','260 мс','После паузы осталось 70 мс.','Сверю заявку по K9.'],
 ['arch07','Завершить с ошибкой','Сверю O4 и событие E4.','Проверю DONE и CANCELLED.'],
 ['arch08','Запросить событие 42','Сверю путь order.eta.','После версии 8 должна остаться 9.'],
 ['arch09','История недоступна','Сверю final и price.','Начну сборку к 370 мс.'],
 ['arch10','Узел B','Сверю распределение.','Проверю состав очереди.'],
 ['arch11','4 копии','Оценю пропуски.','Посчитаю отказы.'],
 ['arch12','1 объект','Проверю источник.','Сопоставлю ключи.'],
 ['arch13','1000','Приостановлю заполнение.','Сравню версии.'],
 ['arch15','70','Проверю приёмник.','Изменю задержки.'],
 ['arch16','Только 1','Сверю подтверждения.','Запрошу время применения.'],
 ['arch17','9 единиц','Сначала прочитаю B.','Повторю отправку с прежним ключом.'],
 ['arch18','8 единиц','Проверю две доставки M и остаток 5.','Сверю возврат по P и резерв B.'],
 ['arch19','230 мс','Оставлю профилю одно соединение.','Проверю пункт Y в заявке.'],
 ['arch20','Остаток 200 ₽, принято 800 ₽','Проверю ожидание B и разрешу A завершиться.','Заново прочитаю состав проекта.'],
 ['arch21','2 %','Сверю D8 с обеими строками.','Проверю номер запуска и маску.'],
 ['arch22','Развёртывание','Проверю владельца события.','Сверю обе копии.'],
 ['arch23','Интеграция с целевой БД','Сверю старого получателя.','Заблокирую выпуск до проверки.'],
 ['arch24','800 и 600','Сопоставлю K с T1 и T2.','Отделю доставку от списания.']
])test(id+' mobile examples and checkpoint preserve the answer across reload',async({page})=>{
 await page.setViewportSize({width:375,height:812})
 await page.goto('/lessons/'+id+'?tab=examples')
 await expect(page.getByRole('heading',{name:/^Разбор \d+\./})).toHaveCount(5)
 await page.getByRole('button',{name:'Включить тёмную тему',exact:true}).click()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await expect(page.getByLabel('Практические задания выполнены')).not.toBeChecked()
 await page.goto('/lessons/'+id+'?tab=checkpoint')
 await page.getByRole('button',{name:'Начать экзамен',exact:true}).click()
 const answer=page.getByRole('radio',{name:choice,exact:true})
 await answer.check()
 await page.getByRole('textbox').first().fill(first)
 await page.getByRole('textbox').last().fill(last)
 await page.reload()
 await expect(answer).toBeChecked()
 await expect(page.getByRole('textbox').first()).toHaveValue(first)
 await expect(page.getByRole('textbox').last()).toHaveValue(last)
 const guides=page.getByText('Критерии и ориентир',{exact:true})
 await expect(guides).toHaveCount(2)
 for(const guide of await guides.all())await expect(guide).toBeHidden()
 await page.getByRole('button',{name:'Завершить попытку',exact:true}).click()
 await expect(page.getByText('Теория: 1 / 1 верно. Открытые ответы оцените по критериям.',{exact:true})).toBeVisible()
})
