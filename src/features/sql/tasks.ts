export const tasks = [
  {
    title: 'Выбор столбцов',
    goal: 'Для сверки реестра выведите идентификатор и имя каждого клиента. Сохраните всех клиентов с совпадающими именами.',
    format: 'id, name · все клиенты',
    start: 'SELECT * FROM clients;',
    hints: [
      'Какие два поля нужны для сверки?',
      'SELECT задаёт порядок полей, FROM выбирает таблицу.',
      'SELECT id, … FROM clients',
    ],
    answer: 'SELECT id, name FROM clients;',
    why: 'Читаем clients без фильтра. Сначала указываем ключ, затем имя. Звёздочка добавила бы город. Можно уточнить источник через clients.id.',
  },
  {
    title: 'Псевдонимы',
    goal: 'Выгрузите ключ и имя каждого клиента для системы с фиксированными заголовками. Названия должны совпасть точно.',
    format: 'customer_id, customer_name',
    start: 'SELECT id, name FROM clients;',
    hints: [
      'Значения остаются прежними.',
      'AS меняет имя поля в результате.',
      'SELECT id AS customer_id, …',
    ],
    answer: 'SELECT id AS customer_id,\n       name AS customer_name\nFROM clients;',
    why: 'Выбираем два исходных поля и каждому даём заголовок через AS. Лишняя колонка нарушит формат. В PostgreSQL здесь можно опустить AS.',
  },
  {
    title: 'Фильтрация',
    goal: 'Для аудита найдите все завершённые переводы (done) строго больше 1000 единиц валюты счёта. Пересчёт валют не нужен.',
    format: 'id, amount · без округления',
    start: 'SELECT id, amount FROM transfers;',
    hints: [
      'Нужны оба условия одновременно.',
      'WHERE отбирает строки. Объедините сравнения через AND.',
      "WHERE status = 'done' AND …",
    ],
    answer: "SELECT id, amount FROM transfers\nWHERE status = 'done' AND amount > 1000;",
    why: 'Из transfers берём ключ и сумму. AND требует совпадения статуса и суммы. Оператор >= ошибочно включит 1000. Можно записать 1000 < amount.',
  },
  {
    title: 'Сортировка',
    goal: 'Для ленты операций покажите три самых новых перевода любого статуса. При одинаковом времени первым идёт больший id. Если переводов меньше трёх, покажите все.',
    format: 'id, created_at · порядок важен',
    start: 'SELECT id, created_at FROM transfers;',
    hints: [
      'Одной даты недостаточно.',
      'ORDER BY сортирует по очереди ключей. DESC задаёт убывание для каждого ключа.',
      'ORDER BY created_at DESC, … LIMIT 3',
    ],
    answer: 'SELECT id, created_at FROM transfers\nORDER BY created_at DESC, id DESC\nLIMIT 3;',
    why: 'Сначала упорядочиваем время от нового к старому. Внутри одинакового времени сравниваем id. Только затем ограничиваем выдачу. Вместо LIMIT подходит FETCH FIRST 3 ROWS ONLY.',
  },
  {
    title: 'Покупатели без заказов',
    goal: 'Для рассылки найдите пользователей, которые не сделали ни одного заказа. Каждый пользователь должен встретиться один раз.',
    format: 'id, name · без заказов',
    start: 'SELECT u.id, u.name FROM users u;',
    hints: [
      'С какой стороны должны сохраниться все строки?',
      'INNER JOIN теряет покупателей без заказов. LEFT JOIN оставляет у них NULL в полях заказа.',
      'LEFT JOIN orders o ON o.user_id = u.id\nWHERE … IS NULL',
    ],
    answer:
      'SELECT u.id, u.name FROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.id IS NULL;',
    why: 'Связываем пользователей с заказами по ключу. У найденного заказа id обязателен, поэтому NULL означает отсутствие пары. Проверять город нельзя. Альтернатива — WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id).',
  },
  {
    title: 'Сумма по счетам',
    goal: 'Для сверки посчитайте по каждому счёту RUB сумму завершённых исходящих переводов (done). Для счетов без таких переводов верните числовой ноль. Суммы могут повторяться.',
    format: 'id счёта, сумма NUMERIC · одна строка на счёт',
    start: 'SELECT * FROM accounts;',
    hints: [
      'Начните со всех рублёвых счетов. Сколько раз один перевод встретится в истории?',
      'Отберите done в ON для LEFT JOIN. Сгруппируйте по ключу счёта. COALESCE заменяет NULL нулём.',
      'SELECT a.id, COALESCE(SUM(t.amount), 0)\nFROM accounts a LEFT JOIN transfers t ON …',
    ],
    answer:
      "SELECT a.id, COALESCE(SUM(t.amount), 0) AS total\nFROM accounts a\nLEFT JOIN transfers t ON t.account_id = a.id\n  AND t.status = 'done'\nWHERE a.currency = 'RUB'\nGROUP BY a.id;",
    why: 'LEFT JOIN сохраняет счета без совпадений. WHERE ограничивает валюту. SUM внутри группы учитывает каждый перевод, COALESCE даёт ноль для пустой суммы. История умножит строки, а SUM(DISTINCT …) потеряет равные платежи. Можно сначала агрегировать done по account_id в подзапросе.',
  },
]
