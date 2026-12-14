import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function composeCard(account:{id:number}|null, history:{state:string,items?:unknown}|null) {
  if (account === null) return { state: 'account-unavailable' }
  if (history?.state === 'timeout') {
    return { state: 'partial', account, reason: 'timeout' }
  }
  if (history?.state !== 'ok' || !Array.isArray(history.items)) {
    return { state: 'partial', account, reason: 'format' }
  }
  return { state: 'complete', account, items: history.items }
}

test('trusted reference matches the displayed code without executing Markdown',()=>{
 const source=readFileSync(new URL('../../src/content/expanded/m04/arch09/advanced.md',import.meta.url),'utf8')
 const snippet=source.split('```javascript')[1].split('```')[0].trim()
 const compact=(s:string)=>s.replace(/\s+/g,'')
 assert.equal(compact(composeCard.toString()),compact(snippet))
})
const account={id:17}
test('valid empty and populated histories are complete',()=>{
 for(const items of [[],['H9']])assert.deepEqual(composeCard(account,{state:'ok',items}),{state:'complete',account,items})
})
test('timeout and invalid history are distinct and do not fabricate empty data',()=>{
 assert.deepEqual(composeCard(account,{state:'timeout'}),{state:'partial',account,reason:'timeout'})
 for(const h of [null,{state:'ok'},{state:'ok',items:null},{state:'ok',items:{}},{state:'unexpected',items:[]}]){
  assert.deepEqual(composeCard(account,h),{state:'partial',account,reason:'format'})
 }
})
test('history is never shown without the required account',()=>{
 for(const h of [null,{state:'timeout'},{state:'ok',items:['H9']}]){
  assert.deepEqual(composeCard(null,h),{state:'account-unavailable'})
 }
})
