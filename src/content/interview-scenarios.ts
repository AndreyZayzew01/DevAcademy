export interface InterviewScenario {
 id:string;title:string;shortTitle:string;moduleId:string;rootQuestionId:string
 steps:Record<string,{label:string;nextId:string|null}[]>
}
const finish={label:'Перейти к разбору',nextId:null}
export const interviewScenarios:InterviewScenario[]=[{
 id:'cors-diagnosis-v1',title:'CORS: диагностика и границы доказательства',shortTitle:'CORS',moduleId:'m05',rootQuestionId:'net17-v2-question-sent-read',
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
},{
 id:'broker-recovery-v1',title:'Брокеры: восстановление и границы подтверждений',shortTitle:'Kafka/RabbitMQ',moduleId:'m04',rootQuestionId:'arch14-v2-question-recovery',
 steps:{
  'arch14-v2-question-recovery':[{label:'Разобрать offset',nextId:'arch14-v2-question-offset'},{label:'Разобрать подтверждения',nextId:'arch14-v2-question-ack'},{label:'Перейти к границам exactly-once',nextId:'arch14-v2-question-exactly'}],
  'arch14-v2-question-offset':[{label:'Усложнить: порядок эффекта',nextId:'arch14-v2-question-order'},finish],
  'arch14-v2-question-ack':[{label:'Добавить Outbox',nextId:'arch14-v2-question-outbox'},finish],
  'arch14-v2-question-order':[finish],
  'arch14-v2-question-outbox':[finish],
  'arch14-v2-question-exactly':[finish],
 },
}]
