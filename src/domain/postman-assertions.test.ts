import {it,expect} from 'vitest'
import {runPostmanAssertion} from './postman-assertions'
import {exportPostmanAssertion} from './postman'
import {runAssertion} from './api-workbench'
const evidence={status:200,headers:{},body:'{"items":[{"owner":"alice"},{"owner":"bob"}]}',durationMs:10}
it('rejects schema dialect keywords whose external semantics would differ',()=>{expect(()=>exportPostmanAssertion({kind:'schema',path:'',expected:'{"type":"object","unevaluatedProperties":false}'})).toThrow('Unsupported');expect(()=>exportPostmanAssertion({kind:'schema',path:'',expected:'{"type":"object","required":["id"],"properties":{"id":{"type":"string"}}}'})).not.toThrow()})
it('every-item checking and generated script use the same nested condition',async()=>{const rule={kind:'every-equals' as const,path:'items',expected:'{"field":"owner","value":"alice"}'};expect((await runPostmanAssertion(rule,evidence)).passed).toBe(false);expect(exportPostmanAssertion(rule)).toContain('rows.forEach');expect((await runPostmanAssertion({...rule,expected:'{"field":"owner","value":"alice"}'},{...evidence,body:'{"items":[{"owner":"alice"}]}'})).passed).toBe(true)})
it('schema assertion is not falsely passed offline and equality ignores JSON key ordering',async()=>{expect((await runPostmanAssertion({kind:'schema',path:'',expected:'{"type":"object"}'},evidence)).passed).toBe(false);expect(runAssertion({kind:'equals',path:'',expected:'{"b":2,"a":1}'},{...evidence,body:'{"a":1,"b":2}'}).passed).toBe(true)})
