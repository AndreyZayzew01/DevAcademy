import {expect,it} from 'vitest'
import {safeCommitOffset} from './broker-recovery'
it('stops before an unfinished delivered record even when later work completed',()=>{
 expect(safeCommitOffset(['10','12','15'],['10','15'],'20')).toBe('12')
 expect(safeCommitOffset(['10','12','15'],['12','15'],'20')).toBe('10')
 expect(safeCommitOffset(['10','12','15'],['10','12','15'],'20')).toBe('20')
})
it('keeps 64-bit offsets exact and uses client position rather than inventing last+1',()=>{
 expect(safeCommitOffset(['9007199254740993','9007199254740995'],['9007199254740993'],'9007199254741000')).toBe('9007199254740995')
 expect(safeCommitOffset([],[],'50')).toBe('50')
})
it('rejects contradictory batches, unknown completions and invalid offset representation',()=>{
 for(const args of [[['12','10'],[],'20'],[['10','10'],[],'20'],[['10'],['11'],'20'],[['10'],[],'10'],[['01'],[],'20'],[['9223372036854775808'],[],'9223372036854775809']] as [string[],string[],string][])expect(()=>safeCommitOffset(...args)).toThrow()
})
