import openapiTS,{astToString} from 'openapi-typescript'
import {parseSpec,reviewSpec} from '../src/domain/openapi.ts'
export async function generateTypes(text:string){const document=parseSpec(text),issues=reviewSpec(document);if(issues.some(issue=>issue.kind==='error'||issue.kind==='unsupported'))throw new Error(JSON.stringify(issues));return astToString(await openapiTS(document as never,{silent:true}))}
