import type {LessonLearning} from '../../../learning-types'
export {corsTasks} from './tasks'
export {corsQuestions} from './questions'
export const corsLearning:LessonLearning={
 version:1,scope:'fundamental',objectives:['Разделять отправку запроса, серверный эффект и доступ к ответу.','Восстанавливать OPTIONS/actual и условия credentials.','Диагностировать error paths, exposure и cache.','Проектировать browser/API тесты с честной областью доказательства.'],prerequisites:['net12','net15','net16'],skills:['cors-preflight','cors-response','cors-credentials','browser-cors-tests'],
 sources:[{title:'WHATWG Fetch: CORS protocol',url:'https://fetch.spec.whatwg.org/#http-cors-protocol',kind:'standard',version:'Living Standard, проверено 2026-12-08'},{title:'RFC9110: Vary',url:'https://www.rfc-editor.org/rfc/rfc9110.html#name-vary',kind:'standard',version:'9110'},{title:'Playwright network',url:'https://playwright.dev/docs/network',kind:'implementation'}],
 sectionFiles:{lecture:'expanded/m05/net17/lecture.md',advanced:'expanded/m05/net17/advanced.md',examples:'expanded/m05/net17/examples.md',summary:'expanded/m05/net17/summary.md'},
 workedExamples:['Разные порты','Неразрешённый Authorization','POST с эффектом','Include без cookie','Exposure на401','Вариация shared cache','API и browser observers','Allowlist похожего домена'].map((title,index)=>({id:`net17-v2-example-${index+1}`,title,sectionFile:'expanded/m05/net17/examples.md'})),
 checkpointTaskIds:['net17-v2-check-preflight','net17-v2-check-retry','net17-v2-check-exposure'],
 review:{status:'reviewed',at:'2026-12-08T04:05:12.000Z',notes:'Предметное read-only review всех новых текстов/задач/вопросов выполнено; замечание о единицах банковского кейса исправлено. Проверены разнообразие8 примеров/6 режимов, явные условия, критерии и источники. Chromium reference4/4 и5 учебных browser сценариев прошли. Локальный стенд не доказывает конфигурацию production gateway; Firefox/WebKit отдельно не проверялись.'},
}
