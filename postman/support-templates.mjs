import {bankingCollection} from './banking-template.mjs'
const event=exec=>[{listen:'test',script:{type:'text/javascript',exec}}]
const status=n=>`pm.test("HTTP ${n}",()=>pm.response.to.have.status(${n}));`
export const req=(name,method,path,body,exec=[],support=false,token='accessToken')=>({name,request:{method,url:'{{baseUrl}}'+path,header:[{key:'Content-Type',value:'application/json'},{key:'X-Lab-Session',value:'{{labSession}}'},...(support?[{key:'X-Test-Key',value:'{{testKey}}'}]:[{key:'Authorization',value:`Bearer {{${token}}}`}])],...(body===undefined?{}:{body:{mode:'raw',raw:JSON.stringify(body)}})},event:event(exec)})
const login=()=>req('Login','POST','/api/v1/auth/login',{username:'alice',password:'demo-only'},[status(200),'pm.environment.set("accessToken",pm.response.json().accessToken);'])
const setup=()=>{const request=req('Create session','POST','/test-support/sessions',{},[status(201),'pm.environment.set("labSession",pm.response.json().sessionId);'],true);request.request.header=request.request.header.filter(h=>h.key!=='X-Lab-Session');return request}
const cleanup=()=>req('Release session','DELETE','/test-support/sessions',undefined,[status(200),'["accessToken","oldToken","labSession","jobId"].forEach(k=>pm.environment.unset(k));'],true)
export const collection=(name,requests)=>({info:{name:`Testing Bank — ${name}`,schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[setup(),login(),...requests,cleanup()]})
export const authCollection=collection('Authentication lifecycle',[
 req('Other owner denied','GET','/api/v1/accounts/B002',undefined,[status(404)]),
 req('Who am I','GET','/api/v1/auth/me',undefined,[status(200),'pm.test("Actor",()=>pm.expect(pm.response.json().username).to.eql("alice"));']),
 req('Refresh','POST','/api/v1/auth/refresh',{},[status(200),'pm.environment.set("oldToken",pm.environment.get("accessToken"));pm.environment.set("accessToken",pm.response.json().accessToken);']),
 req('Old token denied','GET','/api/v1/auth/me',undefined,[status(401)],false,'oldToken'),
 req('Refreshed token works','GET','/api/v1/auth/me',undefined,[status(200)]),
 req('Logout','POST','/api/v1/auth/logout',{},[status(200)]),
 req('Revoked token denied','GET','/api/v1/auth/me',undefined,[status(401)]),
 login(),req('Expire token via virtual clock','POST','/test-support/clock',{seconds:3601},[status(200)],true),
 req('Expired token denied','GET','/api/v1/auth/me',undefined,[status(401)]),
])
export const jobsCollection=collection('Background jobs',[
 req('Create pending job','POST','/api/v1/jobs',{type:'statement'},[status(202),'pm.environment.set("jobId",pm.response.json().id);pm.test("Pending",()=>pm.expect(pm.response.json().status).to.eql("pending"));']),
 req('Advance one second','POST','/test-support/clock',{seconds:1},[status(200)],true),
 req('Processing job','GET','/api/v1/jobs/{{jobId}}',undefined,[status(200),'pm.test("Processing",()=>pm.expect(pm.response.json().status).to.eql("processing"));']),
 req('Cancel pending work','POST','/api/v1/jobs/{{jobId}}/cancel',{},[status(200),'pm.test("Cancelled",()=>pm.expect(pm.response.json().status).to.eql("cancelled"));']),
 req('Create completing job','POST','/api/v1/jobs',{type:'statement'},[status(202),'pm.environment.set("jobId",pm.response.json().id);']),
 req('Advance two seconds','POST','/test-support/clock',{seconds:2},[status(200)],true),
 req('Completed result','GET','/api/v1/jobs/{{jobId}}',undefined,[status(200),'pm.test("Completed result",()=>{const b=pm.response.json();pm.expect(b.status).to.eql("completed");pm.expect(b.result.reportId).to.be.a("string");});']),
 req('Terminal cancel denied','POST','/api/v1/jobs/{{jobId}}/cancel',{},[status(409)]),
])
export const paginationCollection=collection('Pagination filtering sorting',[
 req('Seed immutable set','POST','/test-support/seed',{count:11},[status(201)],true),
 req('Page zero','GET','/api/v1/tasks?offset=0&limit=5',undefined,[status(200),'pm.test("First page",()=>{const b=pm.response.json();pm.expect(b.total).to.eql(11);pm.expect(b.items).to.have.lengthOf(5);});pm.environment.set("pageIds",JSON.stringify(pm.response.json().items.map(x=>x.id)));']),
 req('Page one','GET','/api/v1/tasks?offset=5&limit=5',undefined,[status(200),'const old=JSON.parse(pm.environment.get("pageIds"));const ids=pm.response.json().items.map(x=>x.id);pm.test("No overlap",()=>pm.expect(ids.filter(id=>old.includes(id))).to.have.lengthOf(0));pm.environment.set("pageIds",JSON.stringify(old.concat(ids)));']),
 req('Page last','GET','/api/v1/tasks?offset=10&limit=5',undefined,[status(200),'const all=JSON.parse(pm.environment.get("pageIds")).concat(pm.response.json().items.map(x=>x.id));pm.test("Complete snapshot",()=>{pm.expect(all).to.have.lengthOf(11);pm.expect(new Set(all).size).to.eql(11);});']),
 req('Search subset','GET','/api/v1/tasks?search=Seed%201',undefined,[status(200),'pm.test("Search matches all rows",()=>pm.response.json().items.forEach(x=>pm.expect(x.title).to.include("Seed 1")));']),
 req('Invalid limit','GET','/api/v1/tasks?limit=0',undefined,[status(422)]),
])
export const crudCollection=collection('Task CRUD',[
 req('Create task','POST','/api/v1/tasks',{title:'Synthetic CRUD',completed:false},[status(201),'pm.environment.set("taskId",pm.response.json().id);']),
 req('Read created','GET','/api/v1/tasks/{{taskId}}',undefined,[status(200),'pm.test("Created fields",()=>pm.expect(pm.response.json()).to.include({title:"Synthetic CRUD",completed:false}));']),
 req('Replace','PUT','/api/v1/tasks/{{taskId}}',{title:'Replaced',completed:false},[status(200)]),
 req('Partial update','PATCH','/api/v1/tasks/{{taskId}}',{completed:true},[status(200),'pm.test("Patch preserves title",()=>pm.expect(pm.response.json()).to.include({title:"Replaced",completed:true}));']),
 req('Remove','DELETE','/api/v1/tasks/{{taskId}}',undefined,[status(204)]),
 req('Read deleted','GET','/api/v1/tasks/{{taskId}}',undefined,[status(404)]),
])
export const contractsCollection=collection('Response contracts',[
 req('Account schema','GET','/api/v1/accounts/A001',undefined,[status(200),'pm.test("Account contract",()=>pm.response.to.have.jsonSchema({type:"object",required:["id","ownerId","balance","currency"],properties:{id:{type:"string"},ownerId:{type:"string"},balance:{type:"integer",minimum:0},currency:{enum:["RUB"]}}}));','pm.test("JSON media type",()=>pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json"));']),
 req('Invalid task contract','POST','/api/v1/tasks',{title:'',completed:false},[status(422),'pm.test("Error contract",()=>pm.response.to.have.jsonSchema({type:"object",required:["code"],properties:{code:{type:"string"}}}));']),
])
export const supportCollections={auth:authCollection,jobs:jobsCollection,pagination:paginationCollection,crud:crudCollection,contracts:contractsCollection}
export const regressionCollection={info:{name:'Testing Bank — Reference regression',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[...Object.values(supportCollections),bankingCollection()].map(c=>({name:c.info.name,item:c.item}))}
