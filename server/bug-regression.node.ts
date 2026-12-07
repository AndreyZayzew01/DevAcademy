import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Bank} from './bank.ts'
import {Resources,pageRows} from './resources.ts'
import {validateSchema} from './schema-validation.ts'
import {schemas} from './openapi.ts'
const payload={fromAccountId:'A001',toAccountId:'B002',amount:10000}
function scenario(bank:Bank,id:string){const resources=new Resources(bank);bank.fault=id
 switch(id){
 case 'BUG-IDEM-001':bank.transfer('alice',payload,'same');bank.transfer('alice',payload,'same');return bank.history('alice').length===1
 case 'BUG-CONFLICT-001':bank.transfer('alice',payload,'same');try{bank.transfer('alice',{...payload,amount:20000},'same');return false}catch(error){return (error as {code:string}).code==='KEY_PAYLOAD_CONFLICT'}
 case 'BUG-MIN-001':case 'BUG-MAX-001':try{bank.transfer('alice',{...payload,amount:id==='BUG-MIN-001'?9999:15000001},'bound');return false}catch(error){return (error as {code:string}).code==='INVALID_TRANSFER'}
 case 'BUG-BOLA-001':try{bank.account('alice','B002');return false}catch{return true}
 case 'BUG-AUTH-001':{const auth=bank.login('alice','demo-only');resources.tick(3601);try{bank.actor(auth.accessToken);return false}catch{return true}}
 case 'BUG-ATOMIC-001':bank.failAfterDebit=true;try{bank.transfer('alice',payload,'f')}catch{}return bank.accounts('alice')[0].balance===1000000&&bank.accounts('bob')[0].balance===300000
 case 'BUG-JOB-001':{const job=resources.job('alice',{type:'statement'});resources.tick(2);return resources.get('job',String(job.id),'alice').status==='completed'}
 case 'BUG-PAGE-001':{const rows=Array.from({length:11},(_,i)=>({id:String(i).padStart(2,'0')}));const items=[0,5,10].flatMap(offset=>pageRows(rows,new URLSearchParams(`offset=${offset}&limit=5`),bank.hasFault(id)).items);return new Set(items.map(item=>item.id)).size===11}
 default:throw new Error('Unknown scenario')
 }
}
for(const id of ['BUG-IDEM-001','BUG-CONFLICT-001','BUG-MIN-001','BUG-MAX-001','BUG-BOLA-001','BUG-AUTH-001','BUG-ATOMIC-001','BUG-JOB-001','BUG-PAGE-001'])test(`${id}: oracle passes Reference, detects isolated defect`,()=>{const good=new Bank(),bad=new Bank(':memory:','bug-hunt');try{assert.equal(scenario(good,id),true);assert.equal(scenario(bad,id),false)}finally{good.close();bad.close()}})
test('real JSON Schema 2020-12 validates types/required/extra fields and prohibits remote refs',()=>{const schema={type:'object',properties:{balance:{type:'integer'}},required:['balance'],additionalProperties:false};assert.equal(validateSchema(schema,{balance:1}).valid,true);assert.equal(validateSchema(schema,{balance:'1'}).valid,false);assert.equal(validateSchema(schema,{}).valid,false);assert.equal(validateSchema(schema,{balance:1,secret:1}).valid,false);assert.throws(()=>validateSchema({$ref:'https://example.test/schema'},{}))})
test('published account and transfer response schemas match Reference DTOs',()=>{const bank=new Bank();try{assert.equal(validateSchema(schemas.Token,bank.login('alice','demo-only')).valid,true);assert.equal(validateSchema(schemas.Account,bank.account('alice','A001')).valid,true);const result=bank.transfer('alice',payload,'contract');assert.equal(validateSchema(schemas.Transfer,result.transfer).valid,true);assert.equal(validateSchema(schemas.TransferInput,payload).valid,true)}finally{bank.close()}})
