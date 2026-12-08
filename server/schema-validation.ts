import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import {BankError} from './bank.ts'
// NodeNext CommonJS interop is isolated here.
const AjvCtor=Ajv2020 as unknown as new(options:Record<string,unknown>)=>{compile(schema:object):{(data:unknown):boolean;errors:unknown}}
const formats=addFormats as unknown as (ajv:unknown)=>void
export function validateSchema(schema:unknown,data:unknown){
  if(!schema||typeof schema!=='object'||Array.isArray(schema)||JSON.stringify(schema).length>20000||JSON.stringify(data)?.length>30000)throw new BankError(422,'SCHEMA_LIMIT')
  function inspect(value:unknown,depth=0){if(depth>20)throw new BankError(422,'SCHEMA_DEPTH');if(value&&typeof value==='object')for(const [key,child] of Object.entries(value)){if(['__proto__','constructor','prototype','$async'].includes(key)||(key==='$ref'&&typeof child==='string'&&!child.startsWith('#/')))throw new BankError(422,'LOCAL_SCHEMA_ONLY');inspect(child,depth+1)}}
  inspect(schema)
  try{const ajv=new AjvCtor({allErrors:true,strict:true,strictRequired:false,coerceTypes:false,validateFormats:true});formats(ajv);const validate=ajv.compile(schema);return {valid:validate(data),errors:validate.errors??[]}}catch(error){if(error instanceof BankError)throw error;throw new BankError(422,'INVALID_SCHEMA')}
}
