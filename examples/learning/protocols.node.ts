import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function decideDelivery(applied:number, incoming:number) {
  if (incoming <= applied) return { action: 'ignore' }
  if (incoming === applied + 1) return { action: 'apply' }
  return { action: 'recover', from: applied + 1 }
}

test('trusted reference matches the lesson without executing Markdown',()=>{
 const source=readFileSync(new URL('../../src/content/expanded/m04/arch08/advanced.md',import.meta.url),'utf8')
 const snippet=source.split('```javascript')[1].split('```')[0].trim()
 const compact=(s:string)=>s.replace(/\s+/g,'')
 assert.equal(compact(decideDelivery.toString()),compact(snippet))
})
test('distinguishes stale, repeated, next and missing entries',()=>{
 for(const id of [40,41]) assert.deepEqual(decideDelivery(41,id),{action:'ignore'})
 assert.deepEqual(decideDelivery(41,42),{action:'apply'})
 for(const id of [43,99]) assert.deepEqual(decideDelivery(41,id),{action:'recover',from:42})
})
test('failed application keeps the cursor eligible for replay',()=>{
 let applied=41
 const effects:number[]=[]
 function receive(id:number,fail=false){
  const decision=decideDelivery(applied,id)
  if(decision.action==='apply'&&!fail){effects.push(id);applied=id}
  return decision
 }
 receive(42,true)
 assert.equal(receive(43).from,42)
 for(const id of [42,42,43,43])receive(id)
 assert.deepEqual(effects,[42,43])
})
test('buffer and snapshot overlap gives the same total at either cut',()=>{
 for(const [cursor,count] of [[50,7],[51,8]]){
  let applied=cursor,total=count
  for(const [id,delta] of [[51,1],[52,2]]){
   if(decideDelivery(applied,id).action==='apply'){total+=delta;applied=id}
  }
  assert.equal(total,10)
  assert.equal(applied,52)
 }
})
