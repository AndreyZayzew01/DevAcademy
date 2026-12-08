import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateDays} from './boundaries.ts'
import {partitionBoundaryValues} from '../../src/domain/boundaries.ts'
test('reference validates independent explicit boundary and type expectations',()=>{
 const cases:[unknown,string][]=[[5,'TOO_SHORT'],[6,'TOO_SHORT'],[7,'ACCEPTED'],[8,'ACCEPTED'],[29,'ACCEPTED'],[30,'ACCEPTED'],[31,'TOO_LONG'],[32,'TOO_LONG'],['7','TYPE'],[null,'TYPE'],[undefined,'TYPE'],[7.5,'FRACTIONAL'],[NaN,'TYPE'],[Infinity,'TYPE']]
 for(const [input,expected] of cases)assert.equal(validateDays(input),expected,`input=${String(input)}`)
})
test('the explicit table detects both comparator mutants',()=>{
 const lowerMutant=(value:number)=>value<=7?'TOO_SHORT':value>30?'TOO_LONG':'ACCEPTED'
 const upperMutant=(value:number)=>value<7?'TOO_SHORT':value>=30?'TOO_LONG':'ACCEPTED'
 assert.notEqual(lowerMutant(7),'ACCEPTED');assert.notEqual(upperMutant(30),'ACCEPTED')
})
test('full partition BVA includes invalid-class neighbours and clips impossible string lengths',()=>{
 assert.deepEqual(partitionBoundaryValues({min:'7',max:'30',step:'1',includeMin:true,includeMax:true},3),['5','6','7','8','29','30','31','32'])
 assert.deepEqual(partitionBoundaryValues({min:'6',max:'15',step:'1',includeMin:true,includeMax:true},3,{min:'0'}),['0','1','4','5','6','7','14','15','16','17'])
})
