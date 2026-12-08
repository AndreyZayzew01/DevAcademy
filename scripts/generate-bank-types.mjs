import {mkdirSync,writeFileSync} from 'node:fs'
import {openapi} from '../server/openapi.ts'
import {generateTypes} from '../server/openapi-tools.ts'
mkdirSync('generated',{recursive:true})
writeFileSync('generated/testing-bank.d.ts',await generateTypes(JSON.stringify(openapi)))
console.log('generated/testing-bank.d.ts — from canonical server/openapi.ts')
