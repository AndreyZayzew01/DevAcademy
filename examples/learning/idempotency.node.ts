import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Bank,BankError} from '../../server/bank.ts'

const body={fromAccountId:'A001',toAccountId:'B002',amount:10000}
const state=(bank:Bank)=>({alice:bank.account('alice','A001').balance,bob:bank.account('bob','B002').balance,history:bank.history('alice').length,keys:bank.db.prepare('SELECT count(*) AS n FROM idempotency').get()!.n,audit:bank.db.prepare('SELECT count(*) AS n FROM audit').get()!.n})
const error=(status:number,code:string)=>(value:unknown)=>value instanceof BankError&&value.status===status&&value.code===code

test('same intent survives lost response and JSON property reordering',()=>{
 const bank=new Bank()
 try{
  // Имитируем потерю ответа у клиента, а не сетевой сбой: сервер уже завершил операцию.
  const first=bank.transfer('alice',body,'intent-1')
  const replay=bank.transfer('alice',{amount:10000,toAccountId:'B002',fromAccountId:'A001'},'intent-1')
  assert.equal(first.status,201);assert.equal(replay.status,200)
  assert.deepEqual(replay.transfer,first.transfer)
  assert.deepEqual(state(bank),{alice:990000,bob:310000,history:1,keys:1,audit:1})
  assert.throws(()=>bank.transfer('alice',{...body,amount:20000},'intent-1'),error(409,'KEY_PAYLOAD_CONFLICT'))
  assert.deepEqual(state(bank),{alice:990000,bob:310000,history:1,keys:1,audit:1})
 }finally{bank.close()}
})

test('new key creates a second effect; another actor has an independent namespace',()=>{
 const bank=new Bank()
 try{
  bank.transfer('alice',body,'same');bank.transfer('alice',body,'new')
  assert.deepEqual(state(bank),{alice:980000,bob:320000,history:2,keys:2,audit:2})
  const bob=bank.transfer('bob',{fromAccountId:'B002',toAccountId:'A001',amount:10000},'same')
  assert.equal(bob.status,201);assert.equal(bank.history('bob').length,1)
  assert.deepEqual(state(bank),{alice:990000,bob:310000,history:2,keys:3,audit:3})
 }finally{bank.close()}
})

test('validation and injected transaction failure do not reserve a key or leave a debit',()=>{
 const bank=new Bank()
 try{
  const before=state(bank)
  assert.throws(()=>bank.transfer('alice',{...body,amount:'10000'},'retry'),error(422,'INVALID_TRANSFER'))
  assert.deepEqual(state(bank),before)
  bank.failAfterDebit=true
  assert.throws(()=>bank.transfer('alice',body,'retry'),error(503,'INJECTED_FAILURE'))
  assert.deepEqual(state(bank),before)
  bank.failAfterDebit=false
  assert.equal(bank.transfer('alice',body,'retry').status,201)
  assert.deepEqual(state(bank),{alice:990000,bob:310000,history:1,keys:1,audit:1})
 }finally{bank.close()}
})
