import {Script} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {validatePostmanCollection} from './postman-validation.ts'
import {exportWorkflowScripts} from '../src/domain/postman-workflow.ts'
import {createRequire} from 'node:module'
import {Bank} from './bank.ts'
import {createBankServer} from './app.ts'
import {reference,snippets} from '../src/content/postman/reference.ts'
test('negative control does not suppress unrelated request, script or assertion errors',()=>{const {expectedBugDetected}=createRequire(import.meta.url)('../postman/bug-catalog.mjs');const run={stats:{requests:{failed:0}},failures:[{error:{name:'AssertionError',test:'Same transfer ID'}}]};assert.equal(expectedBugDetected('BUG-IDEM-001',run),true);assert.equal(expectedBugDetected('BUG-IDEM-001',{...run,stats:{requests:{failed:1}}}),false);assert.equal(expectedBugDetected('BUG-IDEM-001',{...run,failures:[...run.failures,{error:{name:'SyntaxError',test:'Same transfer ID'}}]}),false);assert.equal(expectedBugDetected('BUG-IDEM-001',{...run,failures:[...run.failures,{error:{name:'AssertionError',test:'Unexpected fixture failure'}}]}),false)})
test('reference examples and snippet library parse as JavaScript without executing user code',()=>{for(const [name,,,,code] of reference)assert.doesNotThrow(()=>new Script(code),name);for(const [name,,code] of snippets)assert.doesNotThrow(()=>new Script(code),name)})
test('generated workflow executes in actual Newman and stops after failed prerequisite',async()=>{
 const bank=new Bank(),server=createBankServer(bank),newman=createRequire(import.meta.url)('newman')
 await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{const address=server.address();assert.ok(address&&typeof address==='object');const url=`http://127.0.0.1:${address.port}/health`
  for(const fail of [false,true]){const scripts=exportWorkflowScripts({set:[{key:'expectedStatus',value:'200'}],extract:[{path:'status',variable:'status'},{path:'mode',variable:'mode'}],assertions:[{kind:'status',path:'',expected:fail?'201':'{{expectedStatus}}'}],condition:{path:'status',equals:'ok',next:'STOP',otherwise:'Forbidden dependent'}},'Health');[scripts.pre.join('\n'),scripts.post.join('\n')].forEach(code=>assert.doesNotThrow(()=>new Script(code)))
   const result=await new Promise<{run:{stats:{requests:{total:number};assertions:{failed:number}};failures:unknown[]}}>((resolve,reject)=>newman.run({collection:{info:{name:'Workflow oracle',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[{name:'Health',request:{method:'GET',url},event:[{listen:'prerequest',script:{exec:scripts.pre}},{listen:'test',script:{exec:scripts.post}}]},{name:'Forbidden dependent',request:{method:'GET',url}}]},iterationData:fail?undefined:Array.from({length:6},()=>({})),reporters:[]},(error:Error|null,result:never)=>error?reject(error):resolve(result)))
   assert.equal(result.run.stats.requests.total,fail?1:6);assert.equal(result.run.stats.assertions.failed,fail?1:0);assert.equal(result.run.failures.length,fail?1:0)
  }
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));bank.close()}
})
test('official Postman v2.1 schema accepts the exported smoke collection and rejects malformed collection',()=>{const collection=JSON.parse(readFileSync(new URL('../postman/testing-bank-smoke.postman_collection.json',import.meta.url),'utf8'));assert.equal(validatePostmanCollection(collection).valid,true);assert.equal(validatePostmanCollection({info:{name:'broken'},item:[{request:{method:5}}]}).valid,false)})
test('banking and negative-control exports use real v2.1 documents',()=>{for(const file of ['testing-bank-banking.postman_collection.json','testing-bank-bug-hunt.postman_collection.json']){const collection=JSON.parse(readFileSync(new URL(`../postman/${file}`,import.meta.url),'utf8'));assert.equal(validatePostmanCollection(collection).valid,true)}})
test('all exported collections conform to official schema and contain syntactically valid scripts',()=>{for(const file of readdirSync(new URL('../postman/',import.meta.url)).filter(file=>file.endsWith('.postman_collection.json'))){const collection=JSON.parse(readFileSync(new URL(`../postman/${file}`,import.meta.url),'utf8'));assert.equal(validatePostmanCollection(collection).valid,true,file);function walk(items:{name?:string;event?:{script:{exec?:string[]}}[];item?:unknown[]}[]){for(const item of items){for(const event of item.event??[])assert.doesNotThrow(()=>new Script((event.script.exec??[]).join('\n')),`${file}: ${item.name}`);if(item.item)walk(item.item as Parameters<typeof walk>[0])}}walk(collection.item)}})
