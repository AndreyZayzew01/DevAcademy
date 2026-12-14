import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function attemptWindow(now:number, deadline:number, reserve:number, limit:number, minimum:number) {
  const remaining = deadline - now - reserve
  const allowed = Math.min(remaining, limit)
  return allowed >= minimum ? allowed : 0
}

test('reference matches the lesson without executing Markdown',()=>{
 const source=readFileSync(new URL('../../src/content/expanded/m04/arch06/advanced.md',import.meta.url),'utf8')
 const snippet=source.split('```javascript')[1].split('```')[0].trim()
 const compact=(s:string)=>s.replace(/\s+/g,'')
 assert.equal(compact(attemptWindow.toString()),compact(snippet))
})
test('accepts the final eligible millisecond and accounts for actual delay',()=>{
 const windowAt=(now:number)=>attemptWindow(now,500,40,200,90)
 assert.deepEqual([369,370,371,310+80,500,510].map(windowAt),[91,90,0,0,0,0])
})
test('local limit caps the available budget and may prevent another attempt',()=>{
 assert.equal(attemptWindow(0,500,40,200,90),200)
 assert.equal(attemptWindow(0,500,40,80,90),0)
 assert.equal(attemptWindow(480+100,800,100,200,100),120)
 assert.equal(attemptWindow(480+140,800,100,200,100),0)
})
