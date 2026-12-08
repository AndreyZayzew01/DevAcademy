import {obj,operations,type Obj} from './openapi.ts'
export const contractScenarios=[
 ['required','Нет обязательного поля','Response Invalid'],['type','Неверный тип balance','Response Invalid'],['null','Недопустимый null','Response Invalid'],['extra','Запрещённое дополнительное поле','Response Invalid'],['enum','Неизвестная валюта','Response Invalid'],['range','Отрицательный баланс','Response Invalid'],['array','Неверный вложенный item','Response Invalid'],['date','Невалидная дата','Response Invalid'],['status','Неописанный статус','Response Invalid'],['media','Неверный Content-Type','Response Invalid'],['error','Некорректное тело ошибки','Response Invalid'],['oneOf','Две успешные oneOf ветви','Response Invalid'],['header','Нет required response header','Response Invalid'],['request','Принят невалидный request (BUG-MIN-001)','Request Invalid'],['business','Отклонён допустимый request: schema-valid ≠ business-correct','Validation Passed'],
] as const
export function contractFixture(input:Obj,index:number){
 const document=structuredClone(input),op=operations(document).find(op=>op.path==='/api/v1/accounts/{accountId}'&&op.method==='get');if(!op)throw new Error('Сначала загрузите канонический контракт Testing Bank')
 const account:Obj={id:'A001',ownerId:'alice',balance:1000000,currency:'RUB',balanceUnit:'kopeck',status:'active',version:0,createdAt:'2026-12-07T00:00:00.000Z'}
 const exchange={method:'GET',url:'/api/v1/accounts/A001',requestHeaders:{Authorization:'Bearer synthetic','Content-Type':'application/json','Idempotency-Key':'contract-fixture'},requestBody:undefined as unknown,status:200,responseHeaders:{'Content-Type':'application/json'},responseBody:account as unknown}
 const kind=contractScenarios[index][0]
 if(kind==='required')delete account.balance
 if(kind==='type')account.balance='1000000'
 if(kind==='null')account.balance=null
 if(kind==='extra')account.internal='not-public'
 if(kind==='enum')account.currency='USD'
 if(kind==='range')account.balance=-1
 if(kind==='date')account.createdAt='yesterday'
 if(kind==='status')exchange.status=299
 if(kind==='media')exchange.responseHeaders['Content-Type']='text/plain'
 if(kind==='error'){exchange.status=404;exchange.responseBody={message:'unexpected'}}
 const response=obj(obj(op.operation.responses)['200'])
 if(kind==='header')response.headers={'X-Request-Id':{required:true,schema:{type:'string'}}}
 if(kind==='array'){response.content={'application/json':{schema:{type:'array',items:{$ref:'#/components/schemas/Account'}}}};exchange.responseBody=[{...account,balance:'bad'}]}
 if(kind==='oneOf'){response.content={'application/json':{schema:{oneOf:[{type:'object',required:['passport']},{type:'object',required:['taxId']}]}}};exchange.responseBody={passport:'DEMO',taxId:'DEMO'}}
 if(kind==='request'||kind==='business'){exchange.method='POST';exchange.url='/api/v1/transfers';exchange.requestBody={fromAccountId:'A001',toAccountId:'B002',amount:kind==='request'?9999:10000};exchange.status=kind==='request'?201:422;exchange.responseBody=kind==='request'?{id:'synthetic',amount:9999,status:'completed'}:{code:'INVALID_TRANSFER'}}
 const actualOp=kind==='request'||kind==='business'?operations(document).find(item=>item.method==='post'&&item.path==='/api/v1/transfers'):op
 return {document,exchange,expected:contractScenarios[index][2],requirement:`OAS-CONTRACT-${index+1}`,operationId:String(actualOp?.operation.operationId),schema:kind==='request'?'#/components/schemas/TransferInput':kind==='business'?'#/components/schemas/Error':'#/components/schemas/Account',reason:kind==='business'?'Схема ошибки корректна, но отказ разрешённому запросу требует проверки бизнес-условий.':'Сравните фактическую fixture с конкретным constraint и Reference.'}
}
