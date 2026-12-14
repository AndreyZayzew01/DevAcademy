import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function projectTransfers(events: {id:string,version:number,status:string}[]) {
  const rows = new Map()
  for (const event of events) {
    const previous = rows.get(event.id)
    if (previous && previous.version === event.version &&
        previous.status !== event.status) {
      throw new Error('conflicting snapshot')
    }
    if (!previous || event.version > previous.version) {
      rows.set(event.id, { version: event.version, status: event.status })
    }
  }
  return rows
}

test('trusted reference matches the JavaScript printed in the lesson',()=>{
 const source=readFileSync(new URL('../../src/content/expanded/m04/arch05/advanced.md',import.meta.url),'utf8')
 const snippet=source.split('```javascript')[1].split('```')[0].trim()
 const compact=(s:string)=>s.replace(/\s+/g,'')
 assert.equal(compact(projectTransfers.toString()),compact(snippet))
})
const event=(version:number,id='T7',status='s'+version)=>({version,id,status})
test('late snapshots and duplicates cannot replace a newer state or another transfer',()=>{
 for(const order of [[1,3,2,3],[3,1,2,3],[1,2,3,3],[3,3,2,1]]){
  const rows=projectTransfers([...order.map(v=>event(v)),event(1,'T8')])
  assert.equal(rows.size,2)
  assert.deepEqual(rows.get('T7'),{version:3,status:'s3'})
  assert.deepEqual(rows.get('T8'),{version:1,status:'s1'})
 }
})
test('conflict with current version is rejected, historical conflicts are outside the projection',()=>{
 assert.throws(()=>projectTransfers([event(3),event(3,'T7','other')]),/conflicting snapshot/)
 assert.equal(projectTransfers([event(3),event(2),event(2,'T7','other')]).get('T7').version,3)
})
