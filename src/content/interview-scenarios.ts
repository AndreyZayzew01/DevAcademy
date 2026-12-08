export interface InterviewScenario {
 id:string;title:string;moduleId:string;rootQuestionId:string
 steps:Record<string,{label:string;nextId:string|null}[]>
}
const finish={label:'Перейти к разбору',nextId:null}
export const interviewScenarios:InterviewScenario[]=[{
 id:'cors-diagnosis-v1',title:'CORS: диагностика и границы доказательства',moduleId:'m05',rootQuestionId:'net17-v2-question-sent-read',
 steps:{
  'net17-v2-question-sent-read':[{label:'Уточнить основу: preflight',nextId:'net17-v2-question-preflight'},{label:'К практике: читаемые HTTP-ошибки',nextId:'net17-v2-question-http-errors'},{label:'К автоматизации: browser и API',nextId:'net17-v2-question-automation'}],
  'net17-v2-question-preflight':[{label:'Добавить credentials',nextId:'net17-v2-question-credentials'},finish],
  'net17-v2-question-http-errors':[{label:'Разобрать доступность заголовков',nextId:'net17-v2-question-exposure'},finish],
  'net17-v2-question-automation':[{label:'Усложнить: кэш и воспроизводимость',nextId:'net17-v2-question-caches'},finish],
  'net17-v2-question-credentials':[{label:'Рассмотреть auth на OPTIONS',nextId:'net17-v2-question-preflight-auth'},finish],
  'net17-v2-question-exposure':[{label:'Рассмотреть доверие к origin',nextId:'net17-v2-question-allowlist'},finish],
  'net17-v2-question-caches':[{label:'Усложнить: CSRF и границы CORS',nextId:'net17-v2-question-csrf'},finish],
  'net17-v2-question-preflight-auth':[finish],
  'net17-v2-question-allowlist':[finish],
  'net17-v2-question-csrf':[finish],
 },
}]
