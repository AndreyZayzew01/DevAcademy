import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Bank} from './bank.ts'
import {createBankServer} from './app.ts'
import {Resources,pageRows} from './resources.ts'

test('isolated sessions: support protection, seed, reset, CRUD, jobs, clock and session expiry',async()=>{
  const bank=new Bank(),server=createBankServer(bank,{supportKey:'test-only'})
  await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const address=server.address();assert(address&&typeof address==='object');const base=`http://127.0.0.1:${address.port}`
  let lab='',token=''
  async function call(path:string,method='GET',data?:unknown,support=false){return fetch(base+path,{method,headers:{'Content-Type':'application/json','X-Test-Key':support?'test-only':'','X-Lab-Session':lab,Authorization:`Bearer ${token}`},body:data===undefined?undefined:JSON.stringify(data)})}
  try{
    assert.equal((await call('/test-support/sessions','POST',{})).status,403)
    lab=(await (await call('/test-support/sessions','POST',{},true)).json()).sessionId
    token=(await (await call('/api/v1/auth/login','POST',{username:'alice',password:'demo-only'})).json()).accessToken
    const other=(await (await call('/test-support/sessions','POST',{},true)).json()).sessionId
    assert.equal((await call('/test-support/seed','POST',{count:6},true)).status,201)
    const first=await (await call('/api/v1/tasks?limit=3')).json(),second=await (await call('/api/v1/tasks?limit=3&offset=3')).json()
    assert.equal(first.total,6);assert.equal(new Set([...first.items,...second.items].map(item=>item.id)).size,6)
    const id=first.items[0].id
    assert.equal((await call(`/api/v1/tasks/${id}`,'PUT',{title:'replacement'})).status,422)
    assert.equal((await call(`/api/v1/tasks/${id}`,'PATCH',{completed:true})).status,200)
    assert.equal((await call(`/api/v1/tasks/${id}`,'DELETE')).status,204)
    const job=await (await call('/api/v1/jobs','POST',{type:'statement'})).json()
    await call('/test-support/clock','POST',{seconds:2},true)
    assert.equal((await (await call(`/api/v1/jobs/${job.id}`)).json()).status,'completed')
    assert.equal((await call(`/api/v1/jobs/${job.id}/cancel`,'POST',{})).status,409)
    const old=token;token=(await (await call('/api/v1/auth/refresh','POST',{})).json()).accessToken
    const current=token;token=old;assert.equal((await call('/api/v1/auth/me')).status,401);token=current
    await call('/test-support/clock','POST',{seconds:3601},true);assert.equal((await call('/api/v1/auth/me')).status,401)
    await call('/test-support/reset','POST',{},true);assert.equal(bank.accounts('alice')[0].balance,1000000)
    lab=other;token=(await (await call('/api/v1/auth/login','POST',{username:'alice',password:'demo-only'})).json()).accessToken
    assert.equal((await (await call('/api/v1/tasks')).json()).total,0)
    assert.equal((await call('/api/v1/users','POST',{username:'viewer',email:'viewer@example.test',role:'viewer',status:'active'})).status,403)
    token=(await (await call('/api/v1/auth/login','POST',{username:'admin',password:'demo-only'})).json()).accessToken
    const created=await call('/api/v1/users','POST',{username:'viewer',email:'viewer@example.test',role:'viewer',status:'active'});assert.equal(created.status,201)
    const user=await created.json();assert.equal((await call(`/api/v1/users/${user.id}`,'PATCH',{status:'blocked'})).status,200)
    assert.equal((await call('/api/v1/auth/login','POST',{username:'viewer',password:'demo-only'})).status,401)
    await call(`/api/v1/users/${user.id}`,'PATCH',{status:'active'})
    token=(await (await call('/api/v1/auth/login','POST',{username:'viewer',password:'demo-only'})).json()).accessToken
    assert.equal((await call('/api/v1/transfers','POST',{fromAccountId:'A001',toAccountId:'B002',amount:10000})).status,403)
    const spec=await (await call('/openapi.json')).json();assert.equal(spec.openapi,'3.1.1');assert(spec.paths['/api/v1/tasks/{taskId}'].delete)
    assert.match(await (await call('/docs')).text(),/SwaggerUIBundle/)
  }finally{await new Promise<void>(r=>server.close(()=>r()));bank.close()}
})
test('fault injection rolls back both balances; reference cannot activate faults',()=>{
  const bank=new Bank();try{bank.failAfterDebit=true;assert.throws(()=>bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount:10000},'f'));assert.equal(bank.accounts('alice')[0].balance,1000000);assert.equal(bank.accounts('bob')[0].balance,300000);assert.equal(bank.history('alice').length,0)}finally{bank.close()}
})
test('RBAC, task validation and deterministic sorting reject invalid boundaries',()=>{
  const bank=new Bank(),r=new Resources(bank);try{assert.throws(()=>r.user('alice',{}));assert.throws(()=>r.task('alice',{title:' ',completed:false}));assert.throws(()=>pageRows([],new URLSearchParams('limit=0')));assert.deepEqual(pageRows([{id:'b',amount:2},{id:'a',amount:1}],new URLSearchParams('sort=amount&direction=desc&limit=1')).items,[{id:'b',amount:2}])}finally{bank.close()}
})
test('integer monetary boundaries, inactive account and virtual rate window',()=>{
 const bank=new Bank(),resources=new Resources(bank)
 try{
  bank.db.prepare('UPDATE accounts SET balance=? WHERE id=?').run(30000000,'A001')
  for(const amount of [9999,15000001,10000.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount},`bad-${amount}`))
  assert.equal(bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount:15000000},'max').status,201)
  bank.db.prepare("UPDATE accounts SET status='blocked' WHERE id='B002'").run()
  assert.throws(()=>bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount:10000},'blocked'),/ACCOUNT_INACTIVE/)
  for(let i=0;i<120;i++)resources.rate('alice')
  assert.throws(()=>resources.rate('alice'),/RATE_LIMIT/);resources.tick(60);assert.doesNotThrow(()=>resources.rate('alice'))
 }finally{bank.close()}
})
