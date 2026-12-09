## Пять разборов источника тестовой идеи

## Пример 1. API по матрице ролей

Для закрытия задачи spec разрешает assignee и запрещает viewer. Cases выбраны из этой матрицы без чтения кода. После failure инженер посмотрел log. Исходный basis black-box; log — diagnostic aid. Можно добавить новый structural case по найденной ветви, но это отдельное обоснование. Самопроверка: назовите отдельно вход API, реальную границу, автоматизацию и источник expected.

## Пример 2. Пустой список в структуре

Псевдокод сначала отвергает не-assignee, затем требует «все blockers done». Выбираем ранний отказ, all-done список, one-pending список и empty. По модели empty=true, но product expected пока неизвестен. Вопрос владельцу: можно ли закрывать задачу без blockers? После согласования появляется независимый black-box fixture. Альтернатива явной непустоты допустима только при таком бизнес-правиле, не ради coverage.

## Пример 3. Архитектура очереди и поиск

Canonical API сразу показывает closed, поиск обновляется через очередь за согласованные 5 сек. Сохраняем changeID/time, читаем API и search до deadline, сверяем status/ID в конечном observer. Queue log помогает triage, но не заменяет поиск. Это пример частичного внутреннего знания, которое команда может назвать grey-box. Дополнительный worker integration test локализует причину, а public path подтверждает обещание пользователю.

## Пример 4. Полное statements coverage и missing role

Coverage100% относится к существующим statements известного run. Auditor permission отсутствует в code/tests, но есть в требовании. Метрика может быть верной: missing code не входит в её denominator. Требуется review матрицы ролей и targeted fixture с независимым expected. Самопроверка: почему неверно и отвергать сам счётчик, и объявлять продукт полностью проверенным по его 100%?

## Пример 5. DB row против доступного чтения

UI показывает create success, row есть, но публичное чтение тем же actor скрывает задачу. Storage effect подтверждён, user promise нарушен. Добавляем public read по ID/fields, DB оставляем diagnostic либо отдельным storage oracle. Если внутренние assertions слишком связаны со schema, разделяем suites. Альтернатива только public test проще для refactoring, но может давать меньше локализации при failure.

Сценарии учебные; текст не выполняет код и не вычисляет фактическое coverage. [ISTQB CTFL4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf).
