import {Bank} from './bank.ts'
import {createBankServer} from './app.ts'
const bank=new Bank(),server=createBankServer(bank,{supportKey:'e2e-only'})
server.listen(4010,'127.0.0.1')
process.on('SIGTERM',()=>server.close(()=>{bank.close();process.exit(0)}))
