## Конспект change-related testing

Confirmation проверяет конкретный исправленный failure; regression — побочный эффект изменения. Smoke даёт короткое evidence базовой пригодности. Sanity раскрывается через местный scope, а не догадку о единственном смысле.

Сохраняйте original trigger, fresh эквивалентные данные, fix version и final oracle. Impact включает зависимости, конфигурацию и миграции. Targeted набор не становится полным после переименования. Confirmation pass, regression fail и smoke pass могут одновременно быть честными статусами разных целей.

Самопроверка: разберите купон после reload, общий formatter и старые заказы после migration. Что именно подтверждено, что сломано, что не запускалось? Release options связываются с последствиями и owner остаточного риска.

[Процесс](/lessons/f07), [уровни](/lessons/l01). [ISTQB CTFL4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf).
