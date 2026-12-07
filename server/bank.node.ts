import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Bank } from './bank.ts'
import { createBankServer } from './app.ts'

test('real HTTP transfer: authentication, replay, conflict, rollback and ownership',async()=>{
  const bank=new Bank(),server=createBankServer(bank)
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  const address=server.address();assert(address&&typeof address==='object')
  const base=`http://127.0.0.1:${address.port}`
  const post=(path:string,data:unknown,token='',key='')=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,'Idempotency-Key':key},body:JSON.stringify(data)})
  try{
    assert.equal((await fetch(base+'/api/v1/accounts')).status,401)
    const login=await post('/api/v1/auth/login',{username:'alice',password:'demo-only'}),{accessToken}=await login.json()
    assert.equal(login.status,200)
    const data={fromAccountId:'A001',toAccountId:'B002',amount:10000}
    const first=await post('/api/v1/transfers',data,accessToken,'test-key');assert.equal(first.status,201);const transfer=await first.json()
    const replay=await post('/api/v1/transfers',data,accessToken,'test-key');assert.equal(replay.status,200);assert.equal((await replay.json()).id,transfer.id)
    assert.equal((await post('/api/v1/transfers',{...data,amount:20000},accessToken,'test-key')).status,409)
    assert.equal((await post('/api/v1/transfers',{...data,amount:1000000},accessToken,'too-much')).status,409)
    assert.equal((await post('/api/v1/transfers',{...data,amount:'10000'},accessToken,'bad-type')).status,422)
    assert.equal((await fetch(base+'/api/v1/accounts/B002',{headers:{Authorization:`Bearer ${accessToken}`}})).status,404)
    assert.equal(bank.accounts('alice')[0].balance,990000);assert.equal(bank.accounts('bob')[0].balance,310000);assert.equal(bank.history('alice').length,1)
  }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));bank.close()}
})

test('concurrent requests preserve balance and replay identity',async()=>{
  const bank=new Bank()
  try{
    const outcomes=await Promise.allSettled(Array.from({length:20},(_,i)=>Promise.resolve().then(()=>bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount:100000},`k${i}`))))
    assert.equal(outcomes.filter(item=>item.status==='fulfilled').length,10)
    assert.equal(bank.accounts('alice')[0].balance,0);assert.equal(bank.accounts('bob')[0].balance,1300000)
  }finally{bank.close()}
})

test('isolated bug-hunt reproduces duplicate debit; reference does not',()=>{
  const reference=new Bank(),bug=new Bank(':memory:','bug-hunt')
  try{for(const bank of [reference,bug])for(let i=0;i<2;i++)bank.transfer('alice',{fromAccountId:'A001',toAccountId:'B002',amount:10000},'repeat')
    assert.equal(reference.history('alice').length,1);assert.equal(bug.history('alice').length,2)
  }finally{reference.close();bug.close()}
})
