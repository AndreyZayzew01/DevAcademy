import {expect,it} from 'vitest'
it('checks explicit true rows of veto formula and exactly-one choice',()=>{
 const trueRows:string[]=[]
 for(const l of [0,1])for(const c of [0,1])for(const r of [0,1])if(Boolean(l||c)&&!r)trueRows.push(`${l}${c}${r}`)
 expect(trueRows).toEqual(['010','100','110'])
 const xorRows:string[]=[];for(const s of [0,1])for(const e of [0,1])if(s+e===1)xorRows.push(`${s}${e}`)
 expect(xorRows).toEqual(['01','10'])
})
it('keeps issued-but-expired state under one-way implication',()=>{
 const allowed:string[]=[];for(const issued of [0,1])for(const valid of [0,1])if(!valid||issued)allowed.push(`${issued}${valid}`)
 expect(allowed).toEqual(['00','10','11'])
})
