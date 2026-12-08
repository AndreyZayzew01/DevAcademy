import newman from 'newman'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Bank} from '../server/bank.ts'
import {createBankServer} from '../server/app.ts'
import {dataCollection,dataset} from '../postman/data-template.mjs'
const bank=new Bank(),server=createBankServer(bank,{supportKey:'synthetic-data-key'})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{for(const format of ['json','csv']){const summary=await new Promise((resolve,reject)=>newman.run({collection:dataCollection,environment:{values:[{key:'baseUrl',value:`http://127.0.0.1:${server.address().port}`},{key:'testKey',value:'synthetic-data-key'},{key:'labSession',value:''}]},iterationData:format==='json'?dataset:'postman/validation-data.csv',reporters:[],timeoutRequest:5000},(error,result)=>error?reject(error):resolve(result)));const report={source:'actual-newman-run',collection:`${dataCollection.info.name} (${format})`,at:new Date().toISOString(),requests:summary.run.stats.requests,assertions:summary.run.stats.assertions,failures:summary.run.failures.map(f=>({test:f.error?.test,message:f.error?.message}))};mkdirSync('postman/reports',{recursive:true});writeFileSync(`postman/reports/data-${format}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(report.failures.length||report.requests.failed||report.assertions.failed)process.exitCode=1}}finally{await new Promise(resolve=>server.close(resolve));bank.close()}
