export const apiBugs=[
 ['BUG-IDEM-001','BANK-IDEM-01','POST /api/v1/transfers','Повтор ключа','Дедупликация отключена.','Отправить дважды одинаковые from=A001,to=B002,amount=10000 и key.','Один ID, одна дельта 10000 и одна история.','Два ID, дельта 20000, две операции.'],
 ['BUG-CONFLICT-001','BANK-IDEM-01','POST /api/v1/transfers','Изменённый payload','Fingerprint не сравнивается.','Выполнить перевод 10000, повторить key с amount=20000.','409 KEY_PAYLOAD_CONFLICT без нового эффекта.','Возвращается прежний перевод со статусом 200.'],
 ['BUG-MIN-001','BANK-AMOUNT-01','POST /api/v1/transfers','Нижняя граница','Минимум ошибочно равен 1.','Отправить amount=9999 с новым key.','422, балансы неизменны.','201, списано 9999.'],
 ['BUG-MAX-001','BANK-AMOUNT-01','POST /api/v1/transfers','Верхняя граница','Максимум ошибочно увеличен на копейку.','Отправить amount=15000001; даже при недостатке средств сначала должен проверяться диапазон.','422 INVALID_TRANSFER.','409 INSUFFICIENT_FUNDS вместо 422.'],
 ['BUG-BOLA-001','BANK-OWNER-01','GET /api/v1/accounts/B002','Чужой счёт','Ownership predicate пропущен.','Войти alice и запросить B002.','404 без данных.','200, данные счёта bob.'],
 ['BUG-AUTH-001','BANK-AUTH-01','GET /api/v1/auth/me','Истёкшая сессия','Expiry проверка пропущена.','После login продвинуть virtual clock на 3601 секунд и прочитать me.','401.','200 с actor.'],
 ['BUG-ATOMIC-001','BANK-ATOMIC-01','POST /api/v1/transfers','Частичное списание','При fault injection debit ошибочно commit до отказа.','Включить failure afterDebit, отправить 10000, прочитать состояние.','503, исходные балансы.','503, отправитель потерял 10000, получатель не получил.'],
 ['BUG-JOB-001','BANK-JOB-01','GET /api/v1/jobs/{id}','Зависший job','Worker пропускает переходы.','Создать statement job, virtual clock +2, прочитать job.','completed с result.','pending без результата.'],
 ['BUG-PAGE-001','BANK-PAGE-01','GET /api/v1/tasks','Пропуск страницы','Offset ошибочно увеличен на 1 после первой страницы.','Seed 11 tasks; получить offset=0,5,10, limit=5 на неизменном наборе.','11 уникальных ID без пропусков.','Часть ID отсутствует.'],
] as const
