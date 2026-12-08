import {asObject,collectionRequests,type JsonObject} from './postman-collection'
import {substitute,type Scope,type Variable,type PostmanReport} from './postman'
import {field,sameJson} from './api-workbench'
import {runPostmanAssertion} from './postman-assertions'
import type {PostmanAssertion} from './postman'
import {fetchLocalBank} from './local-bank'
import {workflowSchema} from './postman-workflow'
import {cleanPostmanEvidence,cleanPostmanAssertionText} from './postman-evidence'
export async function runTrainingCollection(collection:JsonObject,environment:Variable[],data:Record<string,string>,mode:'simulation'|'real',mockBody:string,maxSteps=30,signal?:AbortSignal,folder=''){
 const startedAt=new Date().toISOString(),startedMs=Date.now()
 const collectionVariables=(Array.isArray(collection.variable)?collection.variable:[]).map(asObject).filter(row=>typeof row.key==='string').map(row=>({key:String(row.key),value:String(row.value??''),enabled:row.disabled!==true,secret:/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(String(row.key))}))
 const variables:Record<Scope,Variable[]>={global:[],collection:collectionVariables,environment:structuredClone(environment),data:Object.entries(data).map(([key,value])=>({key,value,secret:false,enabled:true})),local:[]}
 const requests=collectionRequests(collection).filter(row=>!folder||row.folder===folder||row.folder.startsWith(folder+'/')),log:string[]=[],failures:{test:string;message:string}[]=[],history:NonNullable<PostmanReport['history']>=[]
 let index=0,steps=0,requestErrors=0,total=0,assertions=0,assertionErrors=0
 const visits=new Map<number,number>()
 while(index>=0&&index<requests.length&&steps++<maxSteps){const {item}=requests[index],request=asObject(item.request),metadata=workflowSchema.parse(item['x-devacademy']??{})
  if(signal?.aborted){log.push('Stopped: пользователь остановил Runner');index=-1;break}
  if(metadata.skip){log.push(`${item.name}: skipped (declarative)`);index++;continue}
  total++
  try{
   const visited=(visits.get(index)??0)+1;visits.set(index,visited);if(visited>metadata.maxVisits)throw new Error('Retry/Polling visit limit exceeded')
   variables.local=variables.local.filter(v=>!metadata.clear.includes(v.key))
   for(const variable of metadata.set){const value=substitute(variable.value,variables);if(value.missing.length)throw new Error('Set variable unresolved');variables.local=[...variables.local.filter(v=>v.key!==variable.key),{key:variable.key,value:value.result,enabled:true,secret:/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(variable.key)}]}
   const urlRaw=typeof request.url==='string'?request.url:String(asObject(request.url).raw??''),resolved=substitute(urlRaw,variables);if(resolved.missing.length)throw new Error(`Unresolved: ${resolved.missing.join(',')}`)
   const url=new URL(resolved.result),headers:Record<string,string>={};for(const raw of Array.isArray(request.header)?request.header:[]){const row=asObject(raw);if(row.disabled)continue;const value=substitute(String(row.value??''),variables);if(value.missing.length)throw new Error(`Header variables: ${value.missing.join(',')}`);headers[String(row.key)]=value.result}
   const auth=asObject(request.auth);if(auth.type==='bearer'){const param=(Array.isArray(auth.bearer)?auth.bearer:[]).map(asObject).find(row=>row.key==='token');const value=substitute(String(param?.value??''),variables);if(value.missing.length)throw new Error('Bearer variable unresolved');headers.Authorization=`Bearer ${value.result}`}else if(auth.type&&auth.type!=='noauth')throw new Error(`Unsupported browser auth: ${auth.type}`)
   const body=substitute(String(asObject(request.body).raw??''),variables);if(body.missing.length)throw new Error(`Body variables unresolved: ${body.missing.join(',')}`)
   let evidence={status:200,headers:{'content-type':'application/json'} as Record<string,string>,body:mockBody,durationMs:0}
   if(mode==='real'){const start=performance.now(),response=await fetchLocalBank(url.origin,url.pathname+url.search,{method:String(request.method??'GET'),headers,body:request.body?body.result:undefined,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):undefined});const text=await response.text();evidence={status:response.status,headers:Object.fromEntries(response.headers.entries()),body:text,durationMs:Math.round(performance.now()-start)}}
   log.push(`${item.name}: ${mode==='real'?`HTTP ${evidence.status}, ${evidence.durationMs}ms`:'synthetic fixture (timing not measured)'}; scripts НЕ исполнялись`)
   const secrets=Object.values(variables).flat().filter(v=>v.secret&&v.value).map(v=>v.value)
   let responseBody:unknown;try{responseBody=JSON.parse(evidence.body)}catch{responseBody='[non-JSON body omitted]'}
   let requestBody:unknown;try{requestBody=JSON.parse(body.result)}catch{requestBody='[raw body omitted]'}
   history.push({name:String(item.name).slice(0,240),request:cleanPostmanEvidence({method:request.method,url:url.origin+url.pathname,headers,body:requestBody},secrets),response:cleanPostmanEvidence({status:evidence.status,headers:evidence.headers,body:responseBody,durationMs:mode==='real'?evidence.durationMs:'not measured'},secrets)})
   const failedBefore=assertionErrors
   for(const assertion of metadata.assertions){assertions++;const resolvedExpected=substitute(assertion.expected,variables);if(resolvedExpected.missing.length)throw new Error('Expected variable unresolved');const result=await runPostmanAssertion({...assertion,expected:resolvedExpected.result} as PostmanAssertion,evidence);if(!result.passed){assertionErrors++;failures.push({test:`${item.name}: ${assertion.kind} ${assertion.path}`,message:`Expected ${/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(assertion.path)?'[REDACTED]':cleanPostmanAssertionText(assertion.expected,secrets)}; actual ${/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(assertion.path)?'[REDACTED]':cleanPostmanAssertionText(result.actual,secrets)}; ${result.reason}`})}}
   if(assertionErrors>failedBefore){log.push('Stopped: prerequisite assertion failed; dependent requests not executed');index=-1;break}
   if(metadata.extract.length&&evidence.status>=400)throw new Error('Extraction stopped: prerequisite HTTP failed')
   for(const extraction of metadata.extract){const value=field(JSON.parse(evidence.body),extraction.path);if(value===undefined)throw new Error(`Extraction ${extraction.path} absent`);variables.local=[...variables.local.filter(v=>v.key!==extraction.variable),{key:extraction.variable,value:typeof value==='string'?value:JSON.stringify(value),enabled:true,secret:/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(extraction.variable)}];log.push(`Extract ${extraction.path} → local.${extraction.variable} ${/token|password|secret|api.?key|test.?key|authorization|cookie/i.test(extraction.variable)?'[MASKED]':''}`)}
   const next=metadata.condition?(sameJson(field(JSON.parse(evidence.body),metadata.condition.path),metadata.condition.equals)?metadata.condition.next:metadata.condition.otherwise):metadata.next;if(next==='STOP')index=-1;else if(next){const target=requests.findIndex(row=>row.item.name===next);if(target<0)throw new Error(`Unknown next request: ${next}`);index=target}else index++
  }catch(error){requestErrors++;failures.push({test:String(item.name),message:String(error).replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]')});log.push('Stopped: request/dependency error');index=-1}
 }
 if(index>=0&&index<requests.length){failures.push({test:'Workflow limit',message:`Execution stopped after ${maxSteps} steps`});requestErrors++}
 const report:PostmanReport={id:crypto.randomUUID(),source:mode==='real'?'browser-declarative-run':'simulated-run',collection:String(asObject(collection.info).name),at:startedAt,details:{startedAt,finishedAt:new Date().toISOString(),durationMs:Date.now()-startedMs,iterations:1,environment:mode==='real'?'Local loopback; см. request history':'Synthetic fixture; timing HTTP не измеряется'},requests:{total,failed:Math.min(total,requestErrors),pending:0},assertions:{total:assertions,failed:assertionErrors,pending:0},failures,history}
 const unsupportedScripts=requests.reduce((sum,row)=>sum+(Array.isArray(row.item.event)?row.item.event.length:0),Array.isArray(collection.event)?collection.event.length:0)
 return {report,log,counters:{requestsExecuted:history.length,requestErrors,assertionsExecuted:assertions,passedAssertions:assertions-assertionErrors,failedAssertions:assertionErrors,skippedRequests:log.filter(line=>line.includes('skipped (declarative)')).length,unsupportedScriptDefinitions:unsupportedScripts,iterationCompleted:!signal?.aborted},source:mode==='real'?'actual-browser-http/declarative-assertions':'simulation/fixture',note:'JavaScript scripts never executed; Newman execution is external. Zero assertions does not establish a passed test.',variables:variables.local.map(v=>({...v,value:v.secret?'[REDACTED]':v.value}))}
}
