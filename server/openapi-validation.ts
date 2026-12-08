import {parseSpec,reviewSpec,operations,obj,dereference,type Obj} from '../src/domain/openapi.ts'
import {validateSchema} from './schema-validation.ts'
function explain(errors:unknown,data:unknown,spec:string){return (Array.isArray(errors)?errors:[]).map(error=>{const row=obj(error);let actual=data;for(const part of String(row.instancePath??'').split('/').slice(1)){const key=part.replaceAll('~1','/').replaceAll('~0','~');actual=actual&&typeof actual==='object'?(actual as Obj)[key]:undefined}return {...row,expected:row.params,actual:actual===undefined?'[absent]':actual,spec:`${spec}${String(row.schemaPath??'').replace(/^#/,'')}`}})}
export type Exchange={method:string;url:string;requestHeaders:Record<string,string>;requestBody?:unknown;status:number;responseHeaders:Record<string,string>;responseBody?:unknown}
export type ContractResult={status:string;operation?:string;response?:string;media?:string;schema?:unknown;violations:unknown[]}
const header=(headers:Record<string,string>,name:string)=>Object.entries(headers).find(([key])=>key.toLowerCase()===name.toLowerCase())?.[1]
export function validateExchange(document:Obj,input:Exchange):ContractResult{
 const issues=reviewSpec(document);if(issues.some(i=>i.kind==='error'))return {status:'Specification Invalid',violations:issues}
 if(issues.some(i=>i.kind==='unsupported'))return {status:'Unsupported Feature',violations:issues}
 let url:URL;try{url=new URL(input.url,'http://local.test')}catch{return {status:'Request Invalid',violations:['Invalid URL']}}
 const op=operations(document).find(op=>op.method===input.method.toLowerCase()&&new RegExp('^'+op.path.split('/').map(segment=>/^\{[^}]+\}$/.test(segment)?'[^/]+':segment.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('/')+'$').test(url.pathname))
 if(!op)return {status:'Operation Not Found',violations:[]}
 const result=(status:string,violations:unknown[],extras:Partial<ContractResult>={})=>({status,operation:String(op.operation.operationId??op.path),violations,...extras})
 try{
  const security=op.operation.security??document.security
  if(Array.isArray(security)&&security.length){let permitted=false;for(const alternative of security){let valid=true;for(const [name,scopes] of Object.entries(obj(alternative))){const scheme=obj(obj(obj(document.components).securitySchemes)[name]);if(scheme.type==='http'&&scheme.scheme==='bearer'){if(!/^Bearer \S+$/i.test(header(input.requestHeaders,'authorization')??''))valid=false}else if(scheme.type==='apiKey'&&scheme.in==='header'){if(!header(input.requestHeaders,String(scheme.name)))valid=false}else return result('Unsupported Feature',[`security scheme ${name}; scopes ${JSON.stringify(scopes)}`])}if(valid)permitted=true}if(!permitted)return result('Request Invalid',[{path:'security',expected:'credential presence (not token authenticity)',actual:'absent/malformed'}])}
  if(op.operation.callbacks)return result('Unsupported Feature',['callbacks are not validated'])
  const params=[...(Array.isArray(op.pathItem.parameters)?op.pathItem.parameters:[]),...(Array.isArray(op.operation.parameters)?op.operation.parameters:[])].map(p=>obj(dereference(document,p)))
  for(const p of params){if(p.style&&!(p.in==='query'&&p.style==='form')&&!(p.in==='path'&&p.style==='simple'))return result('Unsupported Feature',[`parameter style ${p.style}`]);if(obj(p.schema).type==='array'||p.content)return result('Unsupported Feature',['array/content parameter runtime decoding unsupported; use Serialization Lab'])
   let value:unknown;if(p.in==='header')value=header(input.requestHeaders,String(p.name));else if(p.in==='query')value=url.searchParams.get(String(p.name))??undefined;else if(p.in==='path'){const index=op.path.split('/').indexOf(`{${p.name}}`);value=decodeURIComponent(url.pathname.split('/')[index])}else return result('Unsupported Feature',[`parameter location ${p.in}`])
   if(value===undefined){if(p.required)return result('Request Invalid',[{path:`parameters/${p.name}`,expected:'required',actual:'absent',spec:op.pointer}]);continue}
   const schema=obj(p.schema);if(['integer','number'].includes(String(schema.type))&&typeof value==='string'&&/^-?\d+(\.\d+)?$/.test(value))value=Number(value);if(schema.type==='boolean'&&['true','false'].includes(String(value)))value=value==='true'
   const check=validateSchema(schema,value);if(!check.valid)return result('Request Invalid',check.errors as unknown[])
  }
  const body=obj(dereference(document,op.operation.requestBody)),content=obj(body.content)
  if(input.requestBody===undefined&&body.required)return result('Request Invalid',[{path:'requestBody',expected:'required',actual:'absent'}])
  if(input.requestBody!==undefined&&Object.keys(content).length){const media=(header(input.requestHeaders,'content-type')??'').split(';')[0].trim().toLowerCase();if(media!=='application/json')return result(Object.hasOwn(content,media)?'Unsupported Feature':'Request Invalid',[`request media: ${media}`]);const schema=obj(content[media]).schema;if(schema===undefined)return result('Unsupported Feature',['Request schema not specified']);const check=validateSchema(obj(dereference(document,schema)),input.requestBody);if(!check.valid)return result('Request Invalid',check.errors as unknown[])}
  const responses=obj(op.operation.responses),code=String(input.status),selected=Object.hasOwn(responses,code)?code:Object.hasOwn(responses,`${code[0]}XX`)?`${code[0]}XX`:Object.hasOwn(responses,'default')?'default':undefined
  if(!selected)return result('Response Invalid',[{expected:'documented status',actual:input.status,spec:op.pointer}])
  const response=obj(dereference(document,responses[selected]))
  for(const [name,value] of Object.entries(obj(response.headers))){const h=obj(dereference(document,value)),actual=header(input.responseHeaders,name);if(actual===undefined&&h.required)return result('Response Invalid',[{path:`headers/${name}`,expected:'required',actual:'absent'}]);if(actual!==undefined&&h.schema){const checked=validateSchema(obj(dereference(document,h.schema)),actual);if(!checked.valid)return result('Response Invalid',checked.errors as unknown[])}}
  const responseContent=obj(response.content)
  if(!Object.keys(responseContent).length)return input.responseBody===undefined?result('Validation Passed',[],{response:selected}):result('Response Invalid',['Body not described for this response'])
  const media=(header(input.responseHeaders,'content-type')??'').split(';')[0].trim().toLowerCase();if(!Object.hasOwn(responseContent,media))return result('Response Invalid',[{expected:Object.keys(responseContent),actual:media,path:'headers/content-type'}])
  if(media!=='application/json'&&!media.endsWith('+json'))return result('Unsupported Feature',[`response media ${media}`])
  const schema=dereference(document,obj(responseContent[media]).schema);if(!schema||!Object.keys(obj(schema)).length)return result('Unsupported Feature',['Response schema is unconstrained or absent'])
  const serialized=JSON.stringify(schema);if(/"(discriminator|xml|nullable|\$dynamicRef|readOnly|writeOnly)"/.test(serialized))return result('Unsupported Feature',['directional/dynamic/discriminator/XML/3.0 nullable semantics unsupported'])
  const checked=validateSchema(obj(schema),input.responseBody)
  return result(checked.valid?'Validation Passed':'Response Invalid',explain(checked.errors,input.responseBody,`${op.pointer}/responses/${selected}/content/${media}/schema`),{response:selected,media,schema})
 }catch(error){return result(String(error).includes('Unsupported')?'Unsupported Feature':'Specification Invalid',[String(error)])}
}
export function checkText(text:string){const document=parseSpec(text);return {document,issues:reviewSpec(document)}}
export function validateExamples(document:Obj){
 const checks:unknown[]=[]
 function walk(value:unknown,path:string){if(!value||typeof value!=='object')return;const node=obj(value)
  if(node.schema){const schema=obj(dereference(document,node.schema));if(Object.hasOwn(node,'example'))checks.push({path:`${path}/example`,...validateSchema(schema,node.example)});for(const [name,example] of Object.entries(obj(node.examples))){const item=obj(dereference(document,example));checks.push(item.externalValue?{path:`${path}/examples/${name}`,status:'Unsupported Feature: externalValue'}:{path:`${path}/examples/${name}`,...validateSchema(schema,item.value)})}}
  if(node.type&&Array.isArray(node.examples))for(const [i,example] of node.examples.entries()){const schema=obj(dereference(document,node));delete schema.examples;checks.push({path:`${path}/examples/${i}`,...validateSchema(schema,example)})}
  for(const [key,child] of Object.entries(value))if(!['example','examples'].includes(key))walk(child,`${path}/${key}`)
 }walk(document,'#');return checks
}
