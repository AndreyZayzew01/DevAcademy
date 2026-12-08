import {z} from 'zod'
import {exportPostmanAssertion,type PostmanAssertion} from './postman.ts'
export const workflowSchema=z.object({
 assertions:z.array(z.object({kind:z.string(),path:z.string(),expected:z.string()})).max(30).default([]),
 extract:z.array(z.object({path:z.string().max(200),variable:z.string().min(1).max(120)})).max(20).default([]),
 set:z.array(z.object({key:z.string().min(1).max(120),value:z.string().max(4000)})).max(20).default([]),
 clear:z.array(z.string().min(1).max(120)).max(20).default([]),
 condition:z.object({path:z.string().max(200),equals:z.unknown(),next:z.string().min(1).max(200),otherwise:z.string().min(1).max(200)}).optional(),
 maxVisits:z.number().int().min(1).max(10).default(5),next:z.string().max(200).optional(),skip:z.boolean().optional()
})
export function exportWorkflowScripts(input:unknown,requestName:string){
 const meta=workflowSchema.parse(input),key=`(${JSON.stringify(`__devacademy_visits_${requestName}`)}+':'+String(pm.info.requestId)+':'+String(pm.info.iteration))`
 const pre=meta.clear.map(key=>`pm.variables.unset(${JSON.stringify(key)});`).concat(meta.set.map(v=>`pm.variables.set(${JSON.stringify(v.key)},pm.variables.replaceIn(${JSON.stringify(v.value)}));`))
 pre.push(`const visits=Number(pm.variables.get(${key})||0)+1;pm.variables.set(${key},visits);if(visits>${meta.maxVisits}){pm.test("Workflow visit limit",()=>pm.expect.fail("Retry/Polling visit limit exceeded"));pm.execution.setNextRequest(null);pm.execution.skipRequest();}`)
 if(meta.skip)pre.push('pm.execution.skipRequest();')
 const post=['let assertionFailed=false;const check=(name,fn)=>pm.test(name,()=>{try{fn();}catch(error){assertionFailed=true;throw error;}});',...meta.assertions.map(rule=>exportPostmanAssertion(rule as PostmanAssertion).replace('pm.test(','check(')),'if(assertionFailed){pm.execution.setNextRequest(null);}else{']
 for(const rule of meta.extract)post.push(`{const extracted=pm.response.json();const value=${JSON.stringify(rule.path)}.split('.').filter(Boolean).reduce((v,k)=>v&&Object.prototype.hasOwnProperty.call(v,k)?v[k]:undefined,extracted);if(value===undefined||pm.response.code>=400){pm.execution.setNextRequest(null);throw new Error("Dependency extraction failed");}pm.variables.set(${JSON.stringify(rule.variable)},typeof value==='string'?value:JSON.stringify(value));}`)
 if(meta.condition)post.push(`const actual=${JSON.stringify(meta.condition.path)}.split('.').filter(Boolean).reduce((v,k)=>v&&Object.prototype.hasOwnProperty.call(v,k)?v[k]:undefined,pm.response.json());const same=(a,b)=>{try{pm.expect(a).to.deep.eql(b);return true;}catch{return false;}};const next=same(actual,${JSON.stringify(meta.condition.equals)})?${JSON.stringify(meta.condition.next)}:${JSON.stringify(meta.condition.otherwise)};pm.execution.setNextRequest(next==='STOP'?null:next);`)
 else if(meta.next)post.push(`pm.execution.setNextRequest(${meta.next==='STOP'?'null':JSON.stringify(meta.next)});`)
 post.push('}')
 return {pre,post}
}
