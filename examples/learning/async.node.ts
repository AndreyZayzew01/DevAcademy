import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function inspectJob(id:string, snapshot:{id:string,status:string,ready?:boolean}, now:number, deadline:number) {
  if (snapshot.id !== id) return 'wrong-job'
  if (now > deadline) return 'timeout'
  if (snapshot.status === 'DONE') {
    return snapshot.ready === true ? 'success' : 'missing-file'
  }
  if (snapshot.status === 'FAILED') return 'failed'
  if (snapshot.status === 'CANCELLED') return 'cancelled'
  if (!['QUEUED', 'RUNNING'].includes(snapshot.status)) return 'unknown-status'
  return now === deadline ? 'timeout' : 'wait'
}

test('the trusted reference matches the displayed function without running Markdown',()=>{
 const source=readFileSync(new URL('../../src/content/expanded/m04/arch07/advanced.md',import.meta.url),'utf8')
 const snippet=source.split('```javascript')[1].split('```')[0].trim()
 const compact=(s:string)=>s.replace(/\s+/g,'')
 assert.equal(compact(inspectJob.toString()),compact(snippet))
})
const check=(status:string,now:number,ready=false,id='J7')=>inspectJob('J7',{status,ready,id},now,30)
test('ready must belong to the requested job and have a file',()=>{
 assert.equal(check('DONE',4,true,'J8'),'wrong-job')
 assert.equal(check('DONE',4),'missing-file')
 assert.equal(check('DONE',4,true),'success')
})
test('only pending jobs before the deadline allow another poll',()=>{
 for(const status of ['QUEUED','RUNNING']){
  assert.equal(check(status,29),'wait')
  assert.equal(check(status,30),'timeout')
 }
 assert.deepEqual([29,30,31].map(t=>check('DONE',t,true)),['success','success','timeout'])
})
test('terminal and malformed statuses do not get masked by more polling',()=>{
 assert.equal(check('FAILED',4),'failed')
 assert.equal(check('CANCELLED',30),'cancelled')
 assert.equal(check('BROKEN',2),'unknown-status')
})
