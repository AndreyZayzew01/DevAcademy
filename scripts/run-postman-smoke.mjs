import newman from 'newman'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Bank} from '../server/bank.ts'
import {createBankServer} from '../server/app.ts'
import {collection,environment} from './export-postman.mjs'
const bank=new Bank(),server=createBankServer(bank)
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const address=server.address()
const env=structuredClone(environment)
env.values[0].value=`http://127.0.0.1:${address.port}`
try{
 mkdirSync('postman/reports',{recursive:true})
 const summary=await new Promise((resolve,reject)=>newman.run({collection,environment:env,reporters:['junit'],reporter:{junit:{export:'postman/reports/smoke-junit.xml'}},timeoutRequest:5000},(error,summary)=>error?reject(error):resolve(summary)))
 const report={source:'actual-newman-run',newmanVersion:JSON.parse((await import('node:fs')).readFileSync('node_modules/newman/package.json','utf8')).version,collection:collection.info.name,at:new Date().toISOString(),requests:summary.run.stats.requests,assertions:summary.run.stats.assertions,failures:summary.run.failures.map(f=>({source:f.source?.name,test:f.error?.test,message:f.error?.message})),note:'Sanitized factual summary: response bodies and credentials intentionally omitted.'}
 mkdirSync('postman/reports',{recursive:true});writeFileSync('postman/reports/smoke-summary.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
 if(report.failures.length||report.requests.failed||report.assertions.failed)process.exitCode=1
}finally{await new Promise(resolve=>server.close(resolve));bank.close()}
