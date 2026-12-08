import {bugScenarios,bugCollection} from '../postman/bug-catalog.mjs'
import {readyDatasets,scenarioCollections} from '../postman/scenario-template.mjs'
import {mkdirSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs'
import {bankingCollection,incompleteBankingCollection} from '../postman/banking-template.mjs'
import {dataCollection,dataset} from '../postman/data-template.mjs'
import {supportCollections,regressionCollection} from '../postman/support-templates.mjs'
const test=exec=>[{listen:'test',script:{type:'text/javascript',exec}}]
export const collection={info:{name:'Testing Bank — Login and Accounts',description:'Синтетический smoke: login → runtime token → защищённое чтение. Postman Collection v2.1 для Newman.',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[
 {name:'Login',request:{method:'POST',header:[{key:'Content-Type',value:'application/json'}],url:'{{baseUrl}}/api/v1/auth/login',body:{mode:'raw',raw:'{"username":"alice","password":"demo-only"}',options:{raw:{language:'json'}}}},event:test(['pm.test("Login status 200", () => pm.response.to.have.status(200));','const body = pm.response.json();','pm.test("Token is a nonempty string", () => { pm.expect(body.accessToken).to.be.a("string").and.not.empty; });','pm.environment.set("accessToken", body.accessToken);'])},
 {name:'Protected accounts',request:{method:'GET',url:'{{baseUrl}}/api/v1/accounts',auth:{type:'bearer',bearer:[{key:'token',value:'{{accessToken}}',type:'string'}]}},event:test(['pm.test("Accounts status 200", () => pm.response.to.have.status(200));','pm.test("JSON content type", () => pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json"));','const body = pm.response.json();','pm.test("Accounts belong to alice", () => { pm.expect(body.items).to.be.an("array").and.not.empty; body.items.forEach(a => { pm.expect(a.ownerId).to.eql("alice"); pm.expect(a.balance).to.be.a("number"); pm.expect(a.currency).to.eql("RUB"); }); });','pm.environment.unset("accessToken");'])},
]}
export const environment={name:'Testing Bank Local — synthetic only',values:[{key:'baseUrl',value:'http://127.0.0.1:4010',enabled:true,type:'default'},{key:'accessToken',value:'',enabled:true,type:'secret'}],_postman_variable_scope:'environment'}
mkdirSync('postman',{recursive:true})
writeFileSync('postman/testing-bank-smoke.postman_collection.json',JSON.stringify(collection,null,2))
writeFileSync('postman/local.postman_environment.json',JSON.stringify(environment,null,2))
writeFileSync('postman/testing-bank-banking.postman_collection.json',JSON.stringify(bankingCollection(),null,2))
writeFileSync('postman/testing-bank-bug-hunt.postman_collection.json',JSON.stringify(bankingCollection('bug-hunt'),null,2))
writeFileSync('postman/testing-bank-data.postman_collection.json',JSON.stringify(dataCollection,null,2))
writeFileSync('postman/validation-data.json',JSON.stringify(dataset,null,2))
const columns=Object.keys(dataset[0]);const csv=value=>'"'+String(value).replaceAll('"','""')+'"'
writeFileSync('postman/validation-data.csv',[columns.map(csv).join(','),...dataset.map(row=>columns.map(key=>csv(row[key])).join(','))].join('\n'))
writeFileSync('postman/banking.postman_environment.json',JSON.stringify({...environment,name:'Banking isolated (supply local BANK_TEST_KEY)',values:[...environment.values,{key:'testKey',value:'',enabled:true,type:'secret'},{key:'labSession',value:'',enabled:true,type:'default'}]},null,2))

mkdirSync('public/postman',{recursive:true})
writeFileSync('postman/testing-bank-regression.postman_collection.json',JSON.stringify(regressionCollection,null,2))
copyFileSync('postman/testing-bank-regression.postman_collection.json','public/postman/testing-bank-regression.postman_collection.json')
for(const [key,value] of Object.entries(supportCollections)){const name=`testing-bank-${key}.postman_collection.json`;writeFileSync('postman/'+name,JSON.stringify(value,null,2));copyFileSync('postman/'+name,'public/postman/'+name)}
for(const file of ['testing-bank-smoke.postman_collection.json','testing-bank-banking.postman_collection.json','testing-bank-bug-hunt.postman_collection.json','testing-bank-data.postman_collection.json','local.postman_environment.json','banking.postman_environment.json','validation-data.json','validation-data.csv'])copyFileSync('postman/'+file,'public/postman/'+file)

for(const [key,value] of Object.entries(readyDatasets)){const file='dataset-'+key+'.json';writeFileSync('postman/'+file,JSON.stringify(value,null,2));copyFileSync('postman/'+file,'public/postman/'+file)}
for(const [key,value] of Object.entries(scenarioCollections)){const file='testing-bank-'+key+'.postman_collection.json';writeFileSync('postman/'+file,JSON.stringify(value,null,2));copyFileSync('postman/'+file,'public/postman/'+file)}

writeFileSync('postman/testing-bank-incomplete.postman_collection.json',JSON.stringify(incompleteBankingCollection(),null,2));copyFileSync('postman/testing-bank-incomplete.postman_collection.json','public/postman/testing-bank-incomplete.postman_collection.json')

for(const [id] of bugScenarios){const file='testing-bank-'+id+'.postman_collection.json';writeFileSync('postman/'+file,JSON.stringify(bugCollection(id),null,2));copyFileSync('postman/'+file,'public/postman/'+file)}

for(const [name,baseUrl] of [['reference','http://127.0.0.1:4010'],['bug-hunt','http://127.0.0.1:4011']]){const file='local-'+name+'.postman_environment.json';const value={...environment,name:'Testing Bank '+name,values:[{key:'baseUrl',value:baseUrl,enabled:true,type:'default'},{key:'accessToken',value:'',enabled:true,type:'secret'},{key:'testKey',value:'',enabled:true,type:'secret'},{key:'labSession',value:'',enabled:true,type:'default'}]};writeFileSync('postman/'+file,JSON.stringify(value,null,2));copyFileSync('postman/'+file,'public/postman/'+file)}
