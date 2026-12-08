const tests=exec=>[{listen:'test',script:{type:'text/javascript',exec}}]
const request=(name,method,path,body,exec,support=false)=>({name,request:{method,url:`{{baseUrl}}${path}`,header:[{key:'Content-Type',value:'application/json'},{key:'X-Lab-Session',value:'{{labSession}}'},{key:'Idempotency-Key',value:'data-{{case}}'},...(support?[{key:'X-Test-Key',value:'{{testKey}}'}]:[{key:'Authorization',value:'Bearer {{accessToken}}'}])],...(body===undefined?{}:{body:{mode:'raw',raw:body,options:{raw:{language:'json'}}}})},event:tests(exec)})
const payload=amount=>JSON.stringify({fromAccountId:'A001',toAccountId:'B002',amount})
export const dataset=[
 {case:'below-min',payload:payload(9999),expectedStatus:422,debit:0},
 {case:'minimum',payload:payload(10000),expectedStatus:201,debit:10000},
 {case:'maximum',payload:payload(15000000),expectedStatus:201,debit:15000000},
 {case:'above-max',payload:payload(15000001),expectedStatus:422,debit:0},
 {case:'wrong-type',payload:payload('10000'),expectedStatus:422,debit:0},
 {case:'null',payload:payload(null),expectedStatus:422,debit:0},
 {case:'missing',payload:'{"fromAccountId":"A001","toAccountId":"B002"}',expectedStatus:422,debit:0},
 {case:'same-account',payload:'{"fromAccountId":"A001","toAccountId":"A001","amount":10000}',expectedStatus:422,debit:0},
]
export const dataCollection={info:{name:'Testing Bank — Data-driven validation and rollback',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',description:'Each iteration owns a separate in-memory session. JSON/CSV rows validate bounds/types, real status and both balances. Requires local BANK_TEST_KEY.'},item:[
 request('Setup iteration','POST','/test-support/sessions','{}',['pm.response.to.have.status(201);','pm.environment.set("labSession", pm.response.json().sessionId);'],true),
 request('Prepare source balance','POST','/test-support/account','{"id":"A001","balance":30000000,"status":"active"}',['pm.test("Fixture prepared", () => pm.response.to.have.status(200));'],true),
 request('Login iteration','POST','/api/v1/auth/login','{"username":"alice","password":"demo-only"}',['pm.response.to.have.status(200);','pm.environment.set("accessToken", pm.response.json().accessToken);']),
 request('Validate transfer row','POST','/api/v1/transfers','{{payload}}',['pm.test("Expected status for row", () => pm.expect(pm.response.code).to.eql(Number(pm.iterationData.get("expectedStatus"))));','pm.test("JSON contract at least result or error", () => {const b=pm.response.json(); pm.expect(pm.response.code===201 ? b.status : b.code).to.be.a("string");});']),
 request('Check both balances and history','GET','/test-support/state',undefined,['const state=pm.response.json(); const debit=Number(pm.iterationData.get("debit"));','pm.test("Source balance", () => pm.expect(state.accounts.find(a=>a.id==="A001").balance).to.eql(30000000-debit));','pm.test("Recipient balance", () => pm.expect(state.accounts.find(a=>a.id==="B002").balance).to.eql(300000+debit));','pm.test("History count", () => pm.expect(state.transfers).to.have.lengthOf(debit ? 1 : 0));'],true),
 request('Teardown iteration','DELETE','/test-support/sessions',undefined,['pm.response.to.have.status(200);','pm.environment.unset("accessToken"); pm.environment.unset("labSession");'],true),
]}
dataCollection.item[0].request.header=dataCollection.item[0].request.header.filter(header=>header.key!=='X-Lab-Session')
