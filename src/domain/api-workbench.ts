import { z } from 'zod'

export const assertionKinds=['status','status-set','header-exists','header-equals','json','exists','absent','equals','not-equals','type','contains','greater','length','array-contains','duration'] as const
export type Assertion={kind:typeof assertionKinds[number];path:string;expected:string}
export type ApiEvidence={status:number;headers:Record<string,string>;body:string;durationMs:number}
export function field(root:unknown,path:string):unknown {
  if(!path)return root
  const parts=path.split('.');if(parts.length>20||parts.some(part=>!/^\w+$/.test(part)||['__proto__','prototype','constructor'].includes(part)))throw new Error('Используйте безопасный dotted path: items.0.id')
  return parts.reduce<unknown>((value,key)=>value!==null&&typeof value==='object'&&Object.prototype.hasOwnProperty.call(value,key)?(value as Record<string,unknown>)[key]:undefined,root)
}
function value(input:string):unknown{try{return JSON.parse(input) as unknown}catch{return input}}
export function sameJson(a:unknown,b:unknown):boolean{if(a===b)return true;if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((item,i)=>sameJson(item,b[i]));const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return ak.length===bk.length&&ak.every((key,i)=>key===bk[i]&&sameJson((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key]))}
export function runAssertion(rule:Assertion,evidence:ApiEvidence){
  let actual:unknown,passed=false
  try{
    const expected=value(rule.expected)
    let json:unknown
    if(!['status','status-set','header-exists','header-equals','duration'].includes(rule.kind))json=JSON.parse(evidence.body) as unknown
    actual=rule.kind==='status'||rule.kind==='status-set'?evidence.status:rule.kind==='duration'?evidence.durationMs:rule.kind.startsWith('header')?Object.entries(evidence.headers).find(([key])=>key.toLowerCase()===rule.path.toLowerCase())?.[1]:field(json,rule.path)
    switch(rule.kind){
      case 'status':case 'equals':case 'header-equals':passed=sameJson(actual,expected);break
      case 'not-equals':passed=!sameJson(actual,expected);break
      case 'status-set':passed=Array.isArray(expected)&&expected.includes(actual);break
      case 'header-exists':case 'exists':passed=actual!==undefined;break
      case 'absent':passed=actual===undefined;break
      case 'json':passed=true;actual=json;break
      case 'type':passed=(Array.isArray(actual)?'array':actual===null?'null':typeof actual)===String(expected);break
      case 'contains':passed=typeof actual==='string'&&actual.includes(String(expected));break
      case 'array-contains':passed=Array.isArray(actual)&&actual.some(item=>sameJson(item,expected));break
      case 'greater':passed=typeof actual==='number'&&typeof expected==='number'&&actual>expected;break
      case 'duration':passed=typeof expected==='number'&&Number.isFinite(expected)&&evidence.durationMs<=expected;break
      case 'length':passed=Array.isArray(actual)&&actual.length===expected;break
    }
    return {passed,actual:actual===undefined?'[undefined]':JSON.stringify(actual),expected:rule.expected,reason:passed?'Passed':'Failed: сравнение не выполнено'}
  }catch(error){return {passed:false,actual:'—',expected:rule.expected,reason:error instanceof Error?error.message:'Failed'}}
}
export function exportAssertion(rule:Assertion){
  const expected=JSON.stringify(value(rule.expected)),path=JSON.stringify(rule.path)
  const pre='// response: APIResponse; body = await response.json(); field — safe dotted accessor из api-workbench.ts\n'
  switch(rule.kind){
    case 'status':return `expect(response.status()).toBe(${expected})`
    case 'status-set':return `expect(${expected}).toContain(response.status())`
    case 'header-exists':return `expect(response.headers()[${JSON.stringify(rule.path.toLowerCase())}]).toBeDefined()`
    case 'header-equals':return `expect(response.headers()[${JSON.stringify(rule.path.toLowerCase())}]).toBe(${expected})`
    case 'json':return 'const rawBody = await response.text(); expect(() => JSON.parse(rawBody)).not.toThrow()'
    case 'duration':return `expect(durationMs).toBeLessThanOrEqual(${expected}) // durationMs измеряется до чтения body`
    default:{const actual=`field(body, ${path})`;const assertion=rule.kind==='type'?`expect(Array.isArray(${actual}) ? "array" : ${actual} === null ? "null" : typeof ${actual}).toBe(${expected})`:rule.kind==='exists'?`expect(${actual}).toBeDefined()`:rule.kind==='absent'?`expect(${actual}).toBeUndefined()`:rule.kind==='length'?`expect(${actual}).toHaveLength(${expected})`:rule.kind==='greater'?`expect(${actual}).toBeGreaterThan(${expected})`:rule.kind==='contains'?`expect(${actual}).toContain(${expected})`:rule.kind==='array-contains'?`expect(${actual}).toContainEqual(${expected})`:rule.kind==='not-equals'?`expect(${actual}).not.toEqual(${expected})`:`expect(${actual}).toEqual(${expected})`;return pre+assertion}
  }
}
export function contractDiff(before:unknown,after:unknown,path='$'):string[]{
  if(JSON.stringify(before)===JSON.stringify(after))return []
  if(!before||!after||typeof before!=='object'||typeof after!=='object'||Array.isArray(before)||Array.isArray(after))return [`${path}: ${JSON.stringify(before)} → ${JSON.stringify(after)} (оцените совместимость потребителя)`]
  const a=before as Record<string,unknown>,b=after as Record<string,unknown>
  return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(key=>!(key in b)?[`${path}.${key}: удалено — возможный breaking change`]:!(key in a)?[`${path}.${key}: добавлено — проверьте strict consumers`]:contractDiff(a[key],b[key],`${path}.${key}`))
}
export function generateTasks(seed:number,count:number){if(!Number.isInteger(count)||count<1||count>100)throw new Error('count: 1..100');let state=seed>>>0;return Array.from({length:count},(_,i)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return {title:`Synthetic-${i+1}-${state%10000}`,completed:state%2===0}})}
const rule=z.object({kind:z.enum(assertionKinds),path:z.string().max(300),expected:z.string().max(2000)})
export const apiDraftSchema=z.object({name:z.string().max(120),path:z.string().regex(/^\/api\/v1\/[a-zA-Z0-9_/?=&%{}.:-]*$/).max(1000),method:z.enum(['GET','POST','PUT','PATCH','DELETE']),body:z.string().max(8000),rules:z.array(rule).max(20),code:z.string().max(8000).default(''),headers:z.string().max(8000).default('{"Accept":"application/json"}'),accountId:z.string().max(80).default('A001')})
export type ApiDraft=z.infer<typeof apiDraftSchema>
