import {scenarioCollections} from '../postman/scenario-template.mjs'
import newman from 'newman'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Bank} from '../server/bank.ts'
import {createBankServer} from '../server/app.ts'
import {supportCollections,regressionCollection} from '../postman/support-templates.mjs'
const bank=new Bank(),server=createBankServer(bank,{supportKey:'synthetic-support-key'})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{for(const [name,collection] of Object.entries(process.argv.includes('--datasets')?scenarioCollections:process.argv.includes('--regression')?{regression:regressionCollection}:supportCollections)){const summary=await new Promise((resolve,reject)=>newman.run({collection,environment:{values:[{key:'baseUrl',value:`http://127.0.0.1:${server.address().port}`},{key:'testKey',value:'synthetic-support-key'},{key:'labSession',value:''}]},timeoutRequest:5000,reporters:[]},(error,result)=>error?reject(error):resolve(result)));const report={source:'actual-newman-run',collection:collection.info.name,at:new Date().toISOString(),requests:summary.run.stats.requests,assertions:summary.run.stats.assertions,failures:summary.run.failures.map(f=>({test:f.error?.test,message:f.error?.message}))};mkdirSync('postman/reports',{recursive:true});writeFileSync(`postman/reports/${name}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(report.failures.length||report.requests.failed||report.assertions.failed)process.exitCode=1}}finally{await new Promise(resolve=>server.close(resolve));bank.close()}
