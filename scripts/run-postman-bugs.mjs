import newman from 'newman'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Bank} from '../server/bank.ts'
import {createBankServer} from '../server/app.ts'
import {bugScenarios,bugCollection,dataForBug,expectedBugDetected} from '../postman/bug-catalog.mjs'
const bank=new Bank(),server=createBankServer(bank,{supportKey:'synthetic-bug-key'})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{for(const [id,,oracle] of bugScenarios)for(const mode of ['reference','bug-hunt']){
 const collection=bugCollection(id,mode),result=await new Promise((resolve,reject)=>newman.run({collection,iterationData:dataForBug(id),environment:{values:[{key:'baseUrl',value:`http://127.0.0.1:${server.address().port}`},{key:'testKey',value:'synthetic-bug-key'}]},reporters:[],timeoutRequest:5000},(error,result)=>error?reject(error):resolve(result)))
 const report={source:'actual-newman-run',collection:collection.info.name,at:new Date().toISOString(),requests:result.run.stats.requests,assertions:result.run.stats.assertions,failures:result.run.failures.map(f=>({test:f.error?.test,message:f.error?.message})),expectedNegativeControl:mode==='bug-hunt'}
 mkdirSync('postman/reports',{recursive:true});writeFileSync(`postman/reports/${id}-${mode}.json`,JSON.stringify(report,null,2))
 const valid=mode==='reference'?report.failures.length===0&&report.requests.failed===0:expectedBugDetected(id,result.run)
 console.log(`${id} ${mode}: ${report.requests.total} requests / ${report.assertions.total} assertions / ${report.failures.length} failures; oracle ${valid?'confirmed':'NOT confirmed'}`)
 if(!valid)process.exitCode=1
}}finally{await new Promise(resolve=>server.close(resolve));bank.close()}
