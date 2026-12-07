import type {Lesson,Topic,Task,Question} from '../types'
import {records} from './records'
const markdown=import.meta.glob('./api*.md',{query:'?raw',import:'default',eager:true}) as Record<string,string>
export const topics:Topic[]=records.map(([title],i)=>({id:`api-topic-${i+1}`,moduleId:'m06',title}))
export const lessons:Lesson[]=records.map(([title,,description],i)=>({id:`api${String(i+1).padStart(2,'0')}`,moduleId:'m06',topicId:topics[i].id,topic:title,title,description,minutes:25,markdown:markdown[`./api${String(i+1).padStart(2,'0')}.md`]}))
export const tasks:Task[]=records.flatMap(([title,term,definition,scenario,request,expected,pitfall,automation],i)=>{
 const lessonId=lessons[i].id
 const cases=[
  ['Контракт','contract',`Сформулируйте контракт проверки «${title}»: ${scenario} Запрос: ${request}. Укажите preconditions и oracle.`,`${definition} Ожидается: ${expected} Перед действием подготовить отдельную lab session и зафиксировать исходные данные.`],
  ['Негативный случай','test-cases',`Для темы «${title}» выберите одно нарушенное условие и спроектируйте негативный тест в условиях: ${scenario}`,`Опорный контракт: ${expected} Не смешивать независимые нарушения. Проверить status/code и конечное состояние. ${pitfall} — это ошибка, которую тест должен исключить.`],
  ['Диагностика','bug-report',`Коллега утверждает: «${pitfall}». Покажите, чего не хватает для обоснованного вывода, и составьте шаблон evidence для ${request}.`,`${automation} Сохранить build, actor/owner, request без secrets, response, before/after и минимальный reproduction; отделить факт, гипотезу и риск.`],
  ['Автоматизация','api-test',`Напишите локальный API-автотест темы «${title}» с подготовкой данных, asserts и cleanup: ${scenario}`,`${automation} Использовать независимый APIRequestContext, уникальные данные/ключи и явные await. Assert ожидаемого результата: ${expected} Код запускается локально, не в браузерном редакторе.`],
  ['Границы вывода','strategy',`Выберите между schema-only, mock и настоящей интеграционной проверкой для сценария «${title}». Обоснуйте, что каждый подход докажет: ${scenario}`,`Schema проверяет representation, mock — поведение потребителя на контролируемом ответе, реальный HTTP — выбранную интеграционную границу. ${automation} Допустим иной набор, если его oracle соответствует риску и остаточные ограничения явно названы.`],
  ['Ревью ответа','single',`Что является достаточным направлением проверки «${title}» в этом учебном контракте?`,expected],
 ]
 return cases.map(([name,kind,prompt,solution],j)=>({id:`${lessonId}-task-${j+1}`,lessonId,title:`${title}: ${name}`,kind,level:j>2?'Middle':'Junior',prompt,hint:`Опирайтесь на ${term} и явно заданные условия, а не на один зелёный status.`,solution,criteria:['Указаны actor, данные и изоляция.','Expected следует из конкретного контракта.','Oracle и границы доказательства объяснены.'],...(kind==='single'?{options:[expected,pitfall,'Достаточно того, что страница была открыта.'],correct:[expected]}:{})}))
})
export const questions:Question[]=records.flatMap(([title,term,definition,scenario,request,expected,pitfall,automation],i)=>[
 [`Как объяснить ${term}?`,`${definition} В условиях: ${scenario} Ожидается: ${expected}`],
 [`Как проверить «${title}» практически?`,`${automation} Запрос ${request}. До запуска фиксируются данные/роль; после проверяется: ${expected}`],
 [`Какая ошибка опасна в теме «${title}»?`,`${pitfall} Это недостаточное основание. Нужны контракт, изоляция и evidence. ${automation}`],
 [`Как выбрать oracle для «${title}»?`,`${expected} Объективная проверка должна сравнить наблюдаемый результат с договорённым правилом. Для неоднозначной архитектуры объясняются альтернативы и ограничения. ${automation}`],
 [`Что изменится при автоматизации «${title}»?`,`${automation} Нужны bounded deadline, synthetic credentials, независимый setup/cleanup и диагностика ошибок; фиктивный status и просмотр решения не засчитываются как выполненная проверка.`],
 [`Как ограничить покрытие темы «${title}»?`,`${definition} Schema, UI mock и live API проверяют разные границы. Для ${scenario} нужно явно выбрать ожидаемый эффект: ${expected} Остаточные риски перечисляются в отчёте.`],
].map(([title,answer],j)=>({id:`${lessons[i].id}-question-${j+1}`,lessonId:lessons[i].id,title,level:j<2?'Junior':j<4?'Middle':'Middle+',answer,followups:[`Как проявится ошибка «${pitfall}»?`,'Какие условия изменят ваш выбор подхода?'],mistakes:[pitfall],criteria:['Корректно объяснено понятие.','Есть конкретный oracle и условия.','Указаны ограничения вывода.']})))
