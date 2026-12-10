## Конспект проверок по Use Case

Цель actor, preconditions, trigger, flows и postconditions связывают действия с результатом. Alternative может быть успешным; exception может требовать compensation. Handoff сохраняет identity объекта и отдельные роли. Resume учитывает изменившиеся условия, не только сохранённые поля.

Назовите criterion покрытия: все описанные flows не равно всем узлам, данным и состояниям. API setup не доказывает штатную подготовку пользователем. Unknown policy требует вопросов и условных вариантов.

Самопроверка: какое postcondition у резерва, чем approval precondition отличается от части общей цели, как проверить hold после отказа? Timing failure и eventual recovery отражайте отдельно.

[Состояния](/lessons/td05), [таблицы](/lessons/td04), [ISTQB2018 v3.1.1](https://istqb-main-web-prod.s3.amazonaws.com/media/documents/ISTQB-CTFL_Syllabus_2018_v3.1.1.pdf).
