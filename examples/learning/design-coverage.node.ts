import {test} from 'node:test'
import assert from 'node:assert/strict'

// Доверенная модель с вручную заданными точками. Это НЕ отчёт Istanbul/Jest/V8.
type Probe={statements:Set<string>;branches:Set<string>}
const probe=():Probe=>({statements:new Set(),branches:new Set()})
function optionalFlag(flag:boolean,p:Probe){
 let result=0;p.statements.add('S1')
 p.branches.add(flag?'D1:true':'D1:false')
 if(flag){result=1;p.statements.add('S2')}
 p.statements.add('S3');return result
}
function twoFlags(a:boolean,b:boolean,p:Probe){
 let result=0
 p.branches.add(a?'A:true':'A:false');if(a)result+=1
 p.branches.add(b?'B:true':'B:false');if(b)result+=2
 return result
}
test('three labelled statements can be visited without the false branch',()=>{
 const p=probe();assert.equal(optionalFlag(true,p),1)
 assert.deepEqual([...p.statements],['S1','S2','S3'])
 assert.equal(p.statements.size/3,1);assert.equal(p.branches.size/2,0.5)
 assert.equal(optionalFlag(false,p),0);assert.equal(p.branches.size/2,1)
})
test('all four decision outcomes do not cover all four complete input paths',()=>{
 const p=probe(),paths=new Set<string>()
 for(const [a,b,expected] of [[true,true,3],[false,false,0]] as const){
  assert.equal(twoFlags(a,b,p),expected);paths.add(`${a}/${b}`)
 }
 assert.equal(p.branches.size,4);assert.equal(paths.size,2)
 assert.equal(twoFlags(true,false,probe()),1);assert.equal(twoFlags(false,true,probe()),2)
})
test('short circuit skips the right condition instead of evaluating it as false',()=>{
 let rightCalls=0
 const allowed=(active:boolean,hasFunds:boolean)=>active&&(()=>{rightCalls++;return hasFunds})()
 assert.equal(allowed(false,true),false);assert.equal(rightCalls,0)
 assert.equal(allowed(true,false),false);assert.equal(rightCalls,1)
 assert.equal(allowed(true,true),true);assert.equal(rightCalls,2)
})
