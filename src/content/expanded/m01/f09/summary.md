## Конспект уровней и границ

Уровень связан с объектом, целью и основанием. Протокол API, браузер, автоматизация и E2E path отвечают другим вопросам. Называйте real participants, doubles, oracle и limitation. CTFL различает пять уровней: component, component integration, system, system integration, acceptance.

Double проверяет модель зависимости. Test DB подтверждает выбранную transaction/config, не всю production topology. Приёмка может повторять системный путь с другой целью. E2E требует явного начала/конца, а не одного красивого ярлыка.

Самопроверка: где проверить округление, DB rollback, реальную подпись и пользовательскую квитанцию? Почему unit pass не покрывает migration/partner URL? Как заменить flaky dependency, сохранив честный delivery risk?

[Процесс](/lessons/f07), [качество](/lessons/f10), [basis техник](/lessons/f12). [ISTQB CTFL4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf).
