import type {LessonLearning} from '../../../learning-types'
export {idempotencyTasks} from './tasks'
export {idempotencyQuestions} from './questions'
export const idempotencyLearning:LessonLearning={
 version:1,scope:'fundamental',objectives:['Отличать намерение пользователя от попытки отправки.','Выводить replay/conflict/ошибки из конкретного контракта.','Проверять оба счёта, идентичность и число операций.','Проектировать восстановление и ограничивать доказательства тестов.'],prerequisites:['l05'],skills:['api-idempotency','state-oracle'],
 sources:[{title:'RFC9110 §9.2.2',url:'https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2',kind:'standard'},{title:'SQLite transaction',url:'https://www.sqlite.org/lang_transaction.html',kind:'implementation'}],
 sectionFiles:{lecture:'expanded/m06/api19/lecture.md',advanced:'expanded/m06/api19/advanced.md',examples:'expanded/m06/api19/examples.md',summary:'expanded/m06/api19/summary.md'},
 workedExamples:['Успех и повтор','Потерянный ответ','Конфликт payload','Порядок JSON','Actor scope','Валидация и ключ','Rollback','Параллельные повторы'].map((title,i)=>({id:`api19-v2-example-${i+1}`,title,sectionFile:'expanded/m06/api19/examples.md'})),
 checkpointTaskIds:['api19-v2-check-semantic','api19-v2-check-evidence','api19-v2-check-recovery'],review:{status:'reviewed',at:'2026-12-09T03:44:27.3915755Z',notes:'Авторская C4 expansion:4 раздела,8 разборов,20 новых задач;12 expansion-вопросов включают 3 ранее опубликованных и 9 добавленных. Независимое предметное review не оставило блокеров после уточнения standalone условий, actor guard и parallel input. Focused content2/2, Bank reference3/3 и UI2/2 прошли; финальные общие проверки фиксируются в progress. Компонентный Bank не назван HTTP/transport тестом;TTL/email/внешняя сверка обозначены отдельными моделями.'},
}
