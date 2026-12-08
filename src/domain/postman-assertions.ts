import {field,sameJson,runAssertion,type Assertion,type ApiEvidence} from './api-workbench'
import type {PostmanAssertion} from './postman'
import {assertPortablePostmanSchema} from './postman-schema'
export async function runPostmanAssertion(rule:PostmanAssertion,evidence:ApiEvidence,validator?:(schema:unknown,data:unknown)=>Promise<{valid:boolean;errors?:unknown}>){
 if(rule.kind==='schema'){if(!validator)return {passed:false,actual:'Unsupported: schema assertion требует локальный validator',expected:rule.expected,reason:'Не выполнена'};const schema:unknown=JSON.parse(rule.expected);assertPortablePostmanSchema(schema);const result=await validator(schema,JSON.parse(evidence.body));return {passed:result.valid,actual:JSON.stringify(result.errors??[]),expected:rule.expected,reason:result.valid?'Passed':'Schema mismatch'}}
 if(rule.kind==='every-equals'){const expected=JSON.parse(rule.expected) as {field:string;value:unknown},actual=field(JSON.parse(evidence.body),rule.path);if(!expected||typeof expected.field!=='string')throw new Error('Every expected: field/value');const passed=Array.isArray(actual)&&actual.every(item=>sameJson(field(item,expected.field),expected.value));return {passed,actual:JSON.stringify(actual),expected:rule.expected,reason:passed?'Passed':'Not every item matches'}}
 return runAssertion(rule as Assertion,evidence)
}
