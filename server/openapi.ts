const object=(properties:Record<string,unknown>,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const str={type:'string'},integer={type:'integer'},id={type:'string',minLength:1}
export const schemas={
  Login:object({username:{type:'string',minLength:1,examples:['alice']},password:{type:'string',const:'demo-only'}}),
  Token:object({accessToken:str,expiresAt:{type:'string',format:'date-time'}}),
  TransferInput:object({fromAccountId:id,toAccountId:id,amount:{type:'integer',minimum:10000,maximum:15000000}}),
  Transfer:object({id,fromAccountId:id,toAccountId:id,amount:integer,createdAt:{type:'string',format:'date-time'},currency:{const:'RUB'},fee:{const:0},status:{const:'completed'}}),
  Account:object({id,ownerId:str,balance:{type:'integer',minimum:0},currency:{const:'RUB'},balanceUnit:{const:'kopeck'},status:{enum:['active','blocked']},version:{type:'integer',minimum:0},createdAt:{type:'string',format:'date-time'}}),
  TaskInput:object({title:{type:'string',minLength:1,maxLength:160},completed:{type:'boolean'}}),
  UserInput:object({username:{type:'string',pattern:'^[a-z][a-z0-9-]{2,30}$'},email:{type:'string',pattern:'@example\\.test$'},role:{enum:['viewer','operator']},status:{enum:['active','blocked']}}),
  JobInput:object({type:{const:'statement'}}),
  Error:object({code:str}),
  SchemaInput:object({schema:{type:'object'},data:{}}),
  SchemaResult:object({valid:{type:'boolean'},errors:{type:'array',items:{type:'object'}}}),
}
const ref=(name:string)=>({$ref:`#/components/schemas/${name}`})
const json=(schema:unknown)=>({'application/json':{schema}})
const paths:Record<string,Record<string,unknown>>={}
const collection=(item:unknown)=>object({items:{type:'array',items:item}})
const page=(item:unknown)=>object({items:{type:'array',items:item},total:{type:'integer',minimum:0},offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:100},nextCursor:{type:['string','null']}})
const task=object({id,...schemas.TaskInput.properties})
const user=object({id,...schemas.UserInput.properties})
const job=object({id,type:{const:'statement'},status:{enum:['pending','processing','completed','cancelled']},createdAt:{type:'integer'},result:{type:['object','null']},error:{type:['string','null']}})
const history=object({id,fromAccountId:id,toAccountId:id,amount:integer,createdAt:{type:'string',format:'date-time'}})
function op(path:string,method:string,status:number,input?:string,output?:string,extra:Record<string,unknown>={}){
  const parameters:unknown[]=[]
  for(const match of path.matchAll(/\{([^}]+)\}/g))parameters.push({name:match[1],in:'path',required:true,schema:{type:'string'}})
  if(method==='get'&&!path.includes('{'))for(const name of ['offset','limit','cursor','sort','direction','status','search','minAmount'])parameters.push({name,in:'query',schema:{type:'string'},description:'List queries apply to tasks/users/jobs/transfers; auth/accounts ignore list options.'})
  parameters.push({name:'X-Lab-Session',in:'header',schema:{type:'string'},description:'Optional isolated test session ID.'})
  if(path==='/api/v1/transfers'&&method==='post')parameters.push({name:'Idempotency-Key',in:'header',required:true,schema:{type:'string',minLength:1,maxLength:120}})
  const responses:Record<string,unknown>={[status]:status===204?{description:'Deleted'}:{description:'Success',content:json(output?ref(output):{})}}
  for(const code of [400,401,403,404,409,413,415,422,429,500,503])responses[code]={description:'See error.code and documented requirements',content:json(ref('Error'))}
  paths[path]??={};paths[path][method]={operationId:`${method}_${path.replace(/[^a-z0-9]/gi,'_')}`,summary:`${method.toUpperCase()} ${path}`,parameters,responses,...(input?{requestBody:{required:true,content:json(ref(input))}}:{}),...extra}
}
op('/health','get',200,undefined,undefined,{security:[]})
op('/api/v1/auth/login','post',200,'Login','Token',{security:[]})
op('/api/v1/auth/me','get',200)
op('/api/v1/schema/validate','post',200,'SchemaInput','SchemaResult',{security:[]})
for(const action of ['refresh','logout'])op(`/api/v1/auth/${action}`,'post',200,undefined,action==='refresh'?'Token':undefined,{requestBody:{required:true,content:json(object({}))}})
op('/api/v1/accounts','get',200);op('/api/v1/accounts/{accountId}','get',200,undefined,'Account')
op('/api/v1/accounts/{accountId}/balance','get',200,undefined,'Account');op('/api/v1/accounts/{accountId}/transactions','get',200)
op('/api/v1/transfers','get',200);op('/api/v1/transfers','post',201,'TransferInput','Transfer');op('/api/v1/transfers/{transferId}','get',200,undefined,'Transfer')
;(paths['/api/v1/transfers'].post as {responses:Record<string,unknown>}).responses['200']={description:'Idempotent replay, same payload and actor scoped key',content:json(ref('Transfer'))}
op('/api/v1/users','get',200);op('/api/v1/users','post',201,'UserInput');op('/api/v1/users/{userId}','get',200);op('/api/v1/users/{userId}','patch',200,undefined,undefined,{requestBody:{required:true,content:json({...schemas.UserInput,required:[]})}})
op('/api/v1/tasks','get',200);op('/api/v1/tasks','post',201,'TaskInput');op('/api/v1/tasks/{taskId}','get',200);op('/api/v1/tasks/{taskId}','put',200,'TaskInput');op('/api/v1/tasks/{taskId}','patch',200,undefined,undefined,{requestBody:{required:true,content:json({...schemas.TaskInput,required:[]})}});op('/api/v1/tasks/{taskId}','delete',204)
op('/api/v1/jobs','get',200);op('/api/v1/jobs','post',202,'JobInput');op('/api/v1/jobs/{jobId}','get',200);op('/api/v1/jobs/{jobId}/cancel','post',200,undefined,undefined,{requestBody:{required:true,content:json(object({}))}})
function output(path:string,method:string,status:string,schema:unknown){const operation=paths[path][method] as {responses:Record<string,{content?:unknown}>};operation.responses[status].content=json(schema)}
output('/health','get','200',object({status:{const:'ok'},mode:{enum:['reference','bug-hunt']}}))
output('/api/v1/auth/me','get','200',object({username:str}));output('/api/v1/auth/logout','post','200',object({revoked:{const:true}}))
output('/api/v1/accounts','get','200',collection(ref('Account')))
output('/api/v1/accounts/{accountId}/transactions','get','200',page(history))
output('/api/v1/transfers','get','200',page(history))
for(const [group,schema] of [['tasks',task],['users',user],['jobs',job]] as const){output(`/api/v1/${group}`,'get','200',page(schema));output(`/api/v1/${group}`,'post',group==='jobs'?'202':'201',schema);const name=group==='tasks'?'taskId':group==='users'?'userId':'jobId';output(`/api/v1/${group}/{${name}}`,'get','200',schema);if(group==='tasks')for(const method of ['put','patch'])output(`/api/v1/${group}/{${name}}`,method,'200',schema);if(group==='users')output('/api/v1/users/{userId}','patch','200',schema)}
output('/api/v1/jobs/{jobId}/cancel','post','200',job)
export const openapi={openapi:'3.1.1',info:{title:'Testing Bank — учебный API',version:'1.0.0',description:'Synthetic RUB kopecks. No fees. Reference repeats key/payload: 200, conflict:409. Opaque token TTL one virtual hour. alice/bob are operators; admin manages metadata users. Active metadata users can log in with demo-only; viewer cannot transfer. Tasks PUT requires title/completed; PATCH merges. Jobs progress only via protected virtual clock. Test support intentionally excluded from public operations; see server README.'},servers:[{url:'/'}],security:[{bearerAuth:[]}],paths,components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer'}},schemas}}
