import newman from 'newman'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Bank} from '../server/bank.ts'
import {createBankServer} from '../server/app.ts'
import {bankingCollection,incompleteBankingCollection} from '../postman/banking-template.mjs'
import {expectedBugDetected} from '../postman/bug-catalog.mjs'
const bank=new Bank(),server=createBankServer(bank,{supportKey:'synthetic-run-key'})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const port=server.address().port
try{
 for(const mode of ['reference','bug-hunt','incomplete-bug-hunt']){
  const collection=mode.startsWith('incomplete')?incompleteBankingCollection('bug-hunt'):bankingCollection(mode)
  const summary=await new Promise((resolve,reject)=>newman.run({collection,environment:{values:[{key:'baseUrl',value:`http://127.0.0.1:${port}`},{key:'testKey',value:'synthetic-run-key'},{key:'labSession',value:''}]},timeoutRequest:5000,reporters:[]},(error,result)=>error?reject(error):resolve(result)))
  const report={source:'actual-newman-run',collection:collection.info.name,at:new Date().toISOString(),requests:summary.run.stats.requests,assertions:summary.run.stats.assertions,failures:summary.run.failures.map(f=>({test:f.error?.test,message:f.error?.message})),expectedNegativeControl:mode==='bug-hunt'}
  mkdirSync('postman/reports',{recursive:true});writeFileSync(`postman/reports/banking-${mode}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
  if((mode==='reference'||mode==='incomplete-bug-hunt')&&(report.failures.length||report.requests.failed))process.exitCode=1
  if(mode==='bug-hunt'&&!expectedBugDetected('BUG-IDEM-001',summary.run)){console.error('Negative control missing its oracle or contains unexpected request/script/assertion failures');process.exitCode=1}
 }
}finally{await new Promise(resolve=>server.close(resolve));bank.close()}
