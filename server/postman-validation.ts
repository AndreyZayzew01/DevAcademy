import Ajv from 'ajv-draft-04'
import {readFileSync} from 'node:fs'
import {BankError} from './bank.ts'
const Constructor=Ajv as unknown as new(options:Record<string,unknown>)=>{compile(schema:object):{(value:unknown):boolean;errors:unknown}}
const ajv=new Constructor({allErrors:true,strict:false,validateFormats:false})
const check=ajv.compile(JSON.parse(readFileSync(new URL('../postman/collection-v2.1.schema.json',import.meta.url),'utf8')))
export function validatePostmanCollection(value:unknown){if(JSON.stringify(value).length>300000)throw new BankError(422,'COLLECTION_SIZE_LIMIT');return {valid:check(value),errors:check.errors??[],schema:'Official Postman Collection v2.1 JSON Schema (Draft 4)',execution:'not-executed'}}
