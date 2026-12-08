import {test} from 'node:test'
import assert from 'node:assert/strict'
import {safeCommitOffset} from '../../src/domain/broker-recovery.ts'
test('explicit recovery oracles preserve the unfinished gap, sparse offsets and signed64 precision',()=>{
 const cases:[string[],string[],string,string][]=[
  [['10','12','15'],['10','15'],'20','12'],
  [['10','12','15'],['12','15'],'20','10'],
  [['10','12','15'],['10','12','15'],'20','20'],
  [['9007199254740993','9007199254740995'],['9007199254740993'],'9007199254741000','9007199254740995'],
 ]
 for(const [delivered,completed,position,expected] of cases)assert.equal(safeCommitOffset(delivered,completed,position),expected)
})
