import {parseDocument,stringify} from 'yaml'
export type Obj=Record<string,unknown>
export const obj=(value:unknown):Obj=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Obj:{}
export const methods=['get','post','put','patch','delete','head','options','trace']
export type Issue={path:string;message:string;kind:'error'|'warning'|'unsupported'}
export function pointer(root:unknown,ref:string):unknown{
 if(ref==='#')return root
 if(!ref.startsWith('#/'))throw new Error('Unsupported Feature: только local JSON Pointer refs')
 return ref.slice(2).split('/').reduce<unknown>((value,key)=>{const decoded=decodeURIComponent(key).replaceAll('~1','/').replaceAll('~0','~');if(['__proto__','constructor','prototype'].includes(decoded))throw new Error('Недопустимый reference key');if(!value||typeof value!=='object'||!Object.hasOwn(value,decoded))throw new Error(`Reference не найден: ${ref}`);return (value as Obj)[decoded]},root)
}
export function parseSpec(text:string):Obj{
 if(text.length>250000)throw new Error('Документ превышает 250 KB')
 const doc=parseDocument(text,{uniqueKeys:true});if(doc.errors.length)throw new Error(doc.errors.map(e=>e.message).join('\n'))
 const value:unknown=doc.toJS({maxAliasCount:0})
 let nodes=0
 function inspect(v:unknown,depth:number){if(depth>40||++nodes>15000)throw new Error('Превышена сложность документа');if(v&&typeof v==='object')for(const [k,child] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))throw new Error('Недопустимый ключ');inspect(child,depth+1)}}inspect(value,0)
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Ожидается OpenAPI object')
 return value as Obj
}
export function formatSpec(document:unknown,format:'json'|'yaml'){return format==='json'?JSON.stringify(document,null,2):stringify(document,{aliasDuplicateObjects:false})}
export function dereference(document:Obj,value:unknown,seen:string[]=[],budget={nodes:0}):unknown{
 if(++budget.nodes>20000||seen.length>30)throw new Error('Unsupported Feature: reference complexity limit')
 if(!value||typeof value!=='object')return value
 if(Array.isArray(value))return value.map(item=>dereference(document,item,seen,budget))
 const node=obj(value)
 if(typeof node.$ref==='string'){if(seen.includes(node.$ref))throw new Error('Unsupported Feature: recursive schema');return dereference(document,{...obj(pointer(document,node.$ref)),...Object.fromEntries(Object.entries(node).filter(([k])=>k!=='$ref'))},[...seen,node.$ref],budget)}
 return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,dereference(document,v,seen,budget)]))
}
export function operations(document:Obj){return Object.entries(obj(document.paths)).flatMap(([path,item])=>methods.filter(method=>obj(item)[method]).map(method=>({path,method,operation:obj(obj(item)[method]),pathItem:obj(item),pointer:`#/paths/${path.replaceAll('~','~0').replaceAll('/','~1')}/${method}`})))}
export function references(document:Obj){const refs:{path:string;ref:string}[]=[];function walk(v:unknown,path:string){if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){if(k==='$ref'&&typeof x==='string')refs.push({path,ref:x});else walk(x,`${path}/${k.replaceAll('~','~0').replaceAll('/','~1')}`)}}walk(document,'#');return refs}
export function reviewSpec(document:Obj):Issue[]{
 const issues:Issue[]=[],add=(path:string,message:string,kind:Issue['kind']='error')=>issues.push({path,message,kind})
 if(typeof document.openapi!=='string'||!/^3\.1\./.test(document.openapi))add('#/openapi','Runtime поддерживает OpenAPI 3.1.x; 2.0/3.0/3.2 требуют отдельной интерпретации','unsupported')
 if(!obj(document.info).title||!obj(document.info).version)add('#/info','info.title и info.version обязательны')
 if(!document.paths||typeof document.paths!=='object'||Array.isArray(document.paths))add('#/paths','paths должен быть object')
 const ids=new Set<string>()
 for(const ref of references(document))try{pointer(document,ref.ref)}catch(error){add(ref.path,String(error),ref.ref.startsWith('#/')?'error':'unsupported')}
 if(/"(\$dynamicRef|discriminator|nullable|readOnly|writeOnly|xml)"/.test(JSON.stringify(document)))add('#','Dynamic refs, discriminator, directional read/write, XML и 3.0 nullable не поддержаны runtime validator','unsupported')
 for(const [path,item] of Object.entries(obj(document.paths)))if(obj(item).$ref)add(`#/paths/${path}`,'PathItem refs не поддержаны explorer/runtime','unsupported')
 for(const op of operations(document)){
  if(!op.path.startsWith('/'))add(op.pointer,'Path должен начинаться с /')
  const id=op.operation.operationId;if(typeof id!=='string')add(op.pointer,'Отсутствует operationId','warning');else if(ids.has(id))add(op.pointer,'Повторяется operationId');else ids.add(id)
  const parameters=[...(Array.isArray(op.pathItem.parameters)?op.pathItem.parameters:[]),...(Array.isArray(op.operation.parameters)?op.operation.parameters:[])].map(p=>{try{return obj(dereference(document,p))}catch{return obj(p)}})
  for(const match of op.path.matchAll(/\{([^}]+)\}/g))if(!parameters.some(p=>p.name===match[1]&&p.in==='path'&&p.required===true))add(op.pointer,`Path parameter ${match[1]} должен иметь required:true`)
  if(!Object.keys(obj(op.operation.responses)).length)add(op.pointer,'responses обязательны и не пусты')
  if(!Object.keys(obj(op.operation.responses)).some(code=>/^[45]/.test(code)))add(op.pointer,'Нет описанных ошибок','warning')
  if(op.operation.security===undefined&&document.security===undefined)add(op.pointer,'Политика security не задана явно','warning')
 }
 if(document.webhooks||document.jsonSchemaDialect)add('#','webhooks/custom dialect не проверяются runtime validator','unsupported')
 return issues
}
export function candidates(document:Obj){return operations(document).flatMap(op=>{const params=[...(Array.isArray(op.pathItem.parameters)?op.pathItem.parameters:[]),...(Array.isArray(op.operation.parameters)?op.operation.parameters:[])].map(p=>obj(p));return [{operationId:op.operation.operationId,path:op.path,method:op.method,test:'Корректный запрос и каждый описанный response; затем проверить бизнес-эффект'},...params.filter(p=>p.required).map(p=>({operationId:op.operation.operationId,path:op.path,method:op.method,test:`Отсутствует required ${p.in}:${p.name}`})),...(op.operation.requestBody?[{operationId:op.operation.operationId,path:op.path,method:op.method,test:'Пустое тело, неверный type, required/enum/minimum/maximum и дополнительные поля'}]:[])]})}
export function serializeParameter(name:string,value:string[],style='form',explode=true){if(style==='form')return explode?value.map(item=>`${encodeURIComponent(name)}=${encodeURIComponent(item)}`).join('&'):`${encodeURIComponent(name)}=${value.map(encodeURIComponent).join(',')}`;if(style==='simple')return value.map(encodeURIComponent).join(',');throw new Error('Unsupported Feature: поддерживаются form/simple array serialization')}
