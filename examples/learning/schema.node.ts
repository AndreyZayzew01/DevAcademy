import {test} from 'node:test'
import assert from 'node:assert/strict'
import Ajv2020 from 'ajv/dist/2020.js'

// Только доверенные учебные схемы. Код и схемы из редактора ученика не исполняются.
const ajv=new Ajv2020({strict:true,allErrors:true,coerceTypes:false,useDefaults:false,removeAdditional:false})
test('presence, null and type are independent constraints; validation does not repair data',()=>{
 const check=ajv.compile({type:'object',required:['amount'],properties:{amount:{type:'integer',minimum:10000}},additionalProperties:false})
 for(const data of [{},{amount:null},{amount:'10000'},{amount:9999},{amount:10000,currency:'RUB'}]){
  const before=JSON.stringify(data);assert.equal(check(data),false);assert.equal(JSON.stringify(data),before)
 }
 assert.equal(check({amount:10000}),true)
})
test('oneOf requires exactly one matching branch, anyOf allows overlap',()=>{
 const branches=[{type:'number',minimum:0},{type:'integer'}]
 const one=ajv.compile({oneOf:branches}),any=ajv.compile({anyOf:branches})
 assert.equal(one(2),false);assert.equal(any(2),true)
 assert.equal(one(2.5),true);assert.equal(one(-2),true)
 assert.equal(one('2'),false);assert.equal(any('2'),false)
})
test('unevaluatedProperties closes a composed object without rejecting evaluated base properties',()=>{
 const check=ajv.compile({type:'object',allOf:[{properties:{id:{type:'string'}},required:['id']},{properties:{amount:{type:'integer'}},required:['amount']}],unevaluatedProperties:false})
 assert.equal(check({id:'T1',amount:10000}),true)
 assert.equal(check({id:'T1',amount:10000,unexpected:true}),false)
 // Структурно допустимая сумма не доказывает корректность расчёта баланса.
 assert.equal(check({id:'T1',amount:-1}),true)
})
