import { mkdirSync } from 'node:fs'
import { Bank } from './bank.ts'
import { createBankServer } from './app.ts'

const mode=process.env.BANK_MODE??'reference'
if(mode!=='reference'&&mode!=='bug-hunt')throw new Error('BANK_MODE: reference | bug-hunt')
mkdirSync('.bank-data',{recursive:true})
const bank=new Bank(`.bank-data/${mode}.sqlite`,mode)
const server=createBankServer(bank,{supportKey:process.env.BANK_TEST_KEY})
server.listen(mode==='reference'?4010:4011,'127.0.0.1',()=>console.log(`Testing Bank ${mode}: http://127.0.0.1:${mode==='reference'?4010:4011}`))
function close(){server.close(()=>{bank.close();process.exit(0)})}
process.on('SIGINT',close);process.on('SIGTERM',close)
