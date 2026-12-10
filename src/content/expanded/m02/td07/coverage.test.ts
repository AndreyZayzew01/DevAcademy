import {expect,it} from 'vitest'
import {enumerateCombinations,pairCoverage,type Combination} from '../../../../domain/combinations'
const names=['A','B','C','D']
const parameters=names.map(name=>({name,values:['0','1']}))
function triples(rows:Combination[]){const targets=new Set<string>();for(const row of rows)for(let omitted=0;omitted<4;omitted++)targets.add(names.filter((_,index)=>index!==omitted).map(name=>name+row[name]).join(':'));return targets}
it('verifies32reachable triples of even-parity8rows while8full rows remain absent',()=>{
 const all=enumerateCombinations(parameters),even=all.filter(row=>names.reduce((sum,name)=>sum+Number(row[name]),0)%2===0)
 expect(all).toHaveLength(16);expect(even).toHaveLength(8)
 expect(triples(even)).toEqual(triples(all));expect(triples(even).size).toBe(32)
 expect(even.some(row=>names.map(name=>row[name]).join('')==='1110')).toBe(false)
})
it('independently checks9of11pairs after filtering and repairs both reachable gaps',()=>{
 const factors=parameters.slice(0,3),valid=(row:Combination)=>row.C!=='1'||row.A==='1'
 const row=(bits:string):Combination=>({A:bits[0],B:bits[1],C:bits[2]})
 expect(enumerateCombinations(factors,valid)).toHaveLength(6)
 const remaining=['000','101','110'].map(row),before=pairCoverage(factors,remaining,valid)
 expect(before.total).toBe(11);expect(before.covered).toBe(9)
 expect(before.missing).toEqual([{first:{parameter:'A',value:'0'},second:{parameter:'B',value:'1'}},{first:{parameter:'B',value:'1'},second:{parameter:'C',value:'1'}}])
 const after=pairCoverage(factors,[...remaining,row('010'),row('111')],valid)
 expect(after.covered).toBe(11);expect(after.missing).toEqual([])
})
