import { createServer } from 'node:http'
import { Bank, BankError } from './bank.ts'
import { Resources,object,pageRows } from './resources.ts'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join,dirname } from 'node:path'
import { openapi } from './openapi.ts'
import { validateSchema } from './schema-validation.ts'
import {checkText,validateExamples,validateExchange,type Exchange} from './openapi-validation.ts'
import {generateTypes} from './openapi-tools.ts'
import {validatePostmanCollection} from './postman-validation.ts'

export function createBankServer(root:Bank,options:{supportKey?:string}={}){
  const sessions=new Map<string,{bank:Bank;resources:Resources}>(),rootResources=new Resources(root)
  const swaggerPath=dirname(createRequire(import.meta.url).resolve('swagger-ui-dist/package.json'))
  const server=createServer(async(req,res)=>{
    let bank=root,resources=rootResources
    const send=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
    try{
      const url=new URL(req.url??'/','http://127.0.0.1'),path=url.pathname
      if(path==='/openapi.json'&&req.method==='GET'){if(req.headers.origin&&['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:4173','http://localhost:4173'].includes(req.headers.origin))res.setHeader('Access-Control-Allow-Origin',req.headers.origin);return send(200,openapi)}
      if(path==='/docs'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end('<!doctype html><html lang="ru"><head><title>Testing Bank API</title><link rel="stylesheet" href="/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:"/openapi.json",dom_id:"#swagger-ui",persistAuthorization:false})</script></body></html>')}
      if(['/swagger-ui.css','/swagger-ui-bundle.js'].includes(path)&&req.method==='GET'){res.writeHead(200,{'Content-Type':path.endsWith('.css')?'text/css':'application/javascript'});return res.end(readFileSync(join(swaggerPath,path.slice(1))))}

      if(req.headers.origin&&!['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:4173','http://localhost:4173'].includes(req.headers.origin))return send(403,{code:'ORIGIN_DENIED'})
      if(req.headers.origin)res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
      res.setHeader('Vary','Origin')
      if(req.method==='GET'&&path==='/health')return send(200,{status:'ok',mode:bank.mode})
      if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization,Idempotency-Key,X-Lab-Session,X-Test-Key');res.writeHead(204);return res.end()}
      let body:unknown
      if(['POST','PUT','PATCH'].includes(req.method??'')){
        if(req.headers['content-type']?.split(';')[0].trim()!=='application/json')throw new BankError(415,'JSON_REQUIRED')
        let size=0;const chunks:Buffer[]=[]
        for await(const chunk of req){size+=chunk.length;if(size>(path.startsWith('/api/v1/openapi/')||path.startsWith('/api/v1/postman/')?350000:65536))throw new BankError(413,'BODY_TOO_LARGE');chunks.push(chunk)}
        try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new BankError(400,'INVALID_JSON')}
      }
      if(path==='/api/v1/postman/validate'&&req.method==='POST')return send(200,validatePostmanCollection(body))
      if(path.startsWith('/api/v1/openapi/')&&req.method==='POST'){
        const input=object(body);if(typeof input.text!=='string')throw new BankError(422,'SPEC_TEXT_REQUIRED')
        try{const checked=checkText(input.text);if(path.endsWith('/check'))return send(200,{issues:checked.issues});if(path.endsWith('/examples'))return send(200,{checks:validateExamples(checked.document)});if(path.endsWith('/types'))return send(200,{code:await generateTypes(input.text)});if(path.endsWith('/validate'))return send(200,validateExchange(checked.document,input.exchange as Exchange))}catch(error){return send(422,{status:'Specification Invalid',violations:[String(error)]})}
      }
      if(path.startsWith('/test-support/')){
        if(!options.supportKey||req.headers['x-test-key']!==options.supportKey)throw new BankError(403,'TEST_SUPPORT_DISABLED')
        if(path==='/test-support/sessions'&&req.method==='POST'){
          if(sessions.size>=20)throw new BankError(429,'SESSION_LIMIT')
          const id=randomUUID(),input=object(body),mode=input.mode??'reference'
          if(!['reference','bug-hunt'].includes(String(mode)))throw new BankError(422,'INVALID_MODE')
          const child=new Bank(':memory:',mode as 'reference'|'bug-hunt');sessions.set(id,{bank:child,resources:new Resources(child)});return send(201,{sessionId:id,mode})
        }
      }
      const labId=req.headers['x-lab-session']
      if(labId){const lab=sessions.get(String(labId));if(!lab)throw new BankError(404,'LAB_SESSION_NOT_FOUND');bank=lab.bank;resources=lab.resources}
      if(path.startsWith('/test-support/')){
        if(!labId)throw new BankError(422,'ISOLATED_SESSION_REQUIRED')
        const input=body?object(body):{}
        if(path==='/test-support/sessions'&&req.method==='DELETE'){bank.close();sessions.delete(String(labId));return send(200,{released:true})}
        if(path==='/test-support/reset'&&req.method==='POST'){bank.close();const next=new Bank(':memory:',bank.mode);sessions.set(String(labId),{bank:next,resources:new Resources(next)});return send(200,{reset:true})}
        if(path==='/test-support/seed'&&req.method==='POST'){const count=input.count??10;if(!Number.isInteger(count)||Number(count)<1||Number(count)>100)throw new BankError(422,'INVALID_COUNT');for(let i=0;i<Number(count);i++)resources.task('alice',{title:`Seed ${i+1}`,completed:false});return send(201,{seeded:count})}
        if(path==='/test-support/account'&&req.method==='POST'){if(typeof input.id!=='string'||typeof input.balance!=='number'||!Number.isSafeInteger(input.balance)||input.balance<0||input.balance>100000000||!['active','blocked'].includes(String(input.status)))throw new BankError(422,'INVALID_ACCOUNT_FIXTURE');const changed=bank.db.prepare('UPDATE accounts SET balance=?,status=? WHERE id=?').run(input.balance,String(input.status),input.id);if(!changed.changes)throw new BankError(404,'ACCOUNT_NOT_FOUND');return send(200,{prepared:true})}
        if(path==='/test-support/clock'&&req.method==='POST'){if(typeof input.seconds!=='number'||!Number.isInteger(input.seconds)||input.seconds<0||input.seconds>86400)throw new BankError(422,'INVALID_TIME');resources.tick(input.seconds);return send(200,{now:bank.now})}
        if(path==='/test-support/fault'&&req.method==='POST'){if(bank.mode!=='bug-hunt')throw new BankError(403,'BUG_HUNT_ONLY');if(typeof input.id!=='string'||!['BUG-IDEM-001','BUG-CONFLICT-001','BUG-MIN-001','BUG-MAX-001','BUG-BOLA-001','BUG-AUTH-001','BUG-ATOMIC-001','BUG-JOB-001','BUG-PAGE-001'].includes(input.id))throw new BankError(422,'UNKNOWN_FAULT');bank.fault=input.id;return send(200,{configured:true})}
        if(path==='/test-support/failure'&&req.method==='POST'){if(typeof input.afterDebit!=='boolean')throw new BankError(422,'INVALID_FAILURE');bank.failAfterDebit=input.afterDebit;return send(200,{configured:true})}
        if(path==='/test-support/state'&&req.method==='GET')return send(200,{accounts:bank.db.prepare('SELECT id,balance FROM accounts ORDER BY id').all(),transfers:bank.db.prepare('SELECT id,amount FROM transfers').all(),audit:bank.db.prepare('SELECT * FROM audit').all()})
        throw new BankError(404,'ROUTE_NOT_FOUND')
      }
      if(req.method==='POST'&&path==='/api/v1/auth/login'){const credentials=body as Record<string,unknown>|null;return send(200,bank.login(credentials?.username,credentials?.password))}
      if(req.method==='POST'&&path==='/api/v1/schema/validate'){const input=object(body);return send(200,validateSchema(input.schema,input.data))}
      const actor=bank.actor(req.headers.authorization?.replace(/^Bearer /,'')??'')
      resources.rate(actor)
      if(path==='/api/v1/auth/logout'&&req.method==='POST'){bank.db.prepare('DELETE FROM sessions WHERE token=?').run(req.headers.authorization!.slice(7));return send(200,{revoked:true})}
      if(path==='/api/v1/auth/refresh'&&req.method==='POST'){const auth=bank.login(actor,'demo-only');bank.db.prepare('DELETE FROM sessions WHERE token=?').run(req.headers.authorization!.slice(7));return send(200,auth)}
      const parts=path.split('/'),group=parts[3],id=parts[4]
      if(!path.startsWith('/api/v1/')||(parts.length>5&&!(group==='accounts'&&['balance','transactions'].includes(parts[5])&&parts.length===6)&&!(group==='jobs'&&parts[5]==='cancel'&&parts.length===6)))throw new BankError(404,'ROUTE_NOT_FOUND')
      if(group==='tasks'){
        if(!id&&req.method==='GET')return send(200,pageRows(resources.rows('task',actor),url.searchParams,bank.hasFault('BUG-PAGE-001')))
        if(!id&&req.method==='POST')return send(201,resources.task(actor,body))
        if(id&&req.method==='GET')return send(200,resources.get('task',id,actor))
        if(id&&['PUT','PATCH'].includes(req.method!)){resources.get('task',id,actor);return send(200,resources.task(actor,body,id,req.method==='PUT'))}
        if(id&&req.method==='DELETE'){resources.remove('task',id,actor);res.writeHead(204);return res.end()}
      }
      if(group==='users'){
        if(actor!=='admin')throw new BankError(403,'ADMIN_REQUIRED')
        if(req.method==='GET')return send(200,id?resources.get('user',id,actor):pageRows(resources.rows('user',actor),url.searchParams))
        if(req.method==='POST'&&!id)return send(201,resources.user(actor,body))
        if(req.method==='PATCH'&&id)return send(200,resources.user(actor,body,id,true))
      }
      if(group==='jobs'){
        if(req.method==='POST'&&!id)return send(202,resources.job(actor,body))
        if(req.method==='GET')return send(200,id?resources.get('job',id,actor):pageRows(resources.rows('job',actor),url.searchParams))
        if(req.method==='POST'&&id&&parts[5]==='cancel'){const job=resources.get('job',id,actor);if(!['pending','processing'].includes(String(job.status)))throw new BankError(409,'TERMINAL_JOB');job.status='cancelled';return send(200,resources.put('job',id,actor,job))}
      }
      if(group==='accounts'&&id&&req.method==='GET'&&parts[5]){const account=bank.account(actor,id);if(parts[5]==='balance')return send(200,account);if(parts[5]==='transactions')return send(200,pageRows(bank.history(actor).filter(row=>row.fromAccountId===id||row.toAccountId===id),url.searchParams))}
      if(group==='transfers'&&id&&req.method==='GET'){const row=bank.history(actor).find(item=>item.id===id);if(!row)throw new BankError(404,'TRANSFER_NOT_FOUND');return send(200,bank.publicTransfer(id))}
      if(req.method==='GET'&&path==='/api/v1/auth/me')return send(200,{username:actor})
      if(req.method==='GET'&&path==='/api/v1/accounts')return send(200,{items:bank.accounts(actor)})
      if(req.method==='GET'&&/^\/api\/v1\/accounts\/[^/]+$/.test(path))return send(200,bank.account(actor,decodeURIComponent(path.split('/').at(-1)!)))
      if(req.method==='GET'&&path==='/api/v1/transfers')return send(200,pageRows(bank.history(actor),url.searchParams))
      if(req.method==='POST'&&path==='/api/v1/transfers'){const result=bank.transfer(actor,body,String(req.headers['idempotency-key']??''));return send(result.status,result.transfer)}
      send(404,{code:'ROUTE_NOT_FOUND'})
    }catch(error){if(error instanceof BankError)send(error.status,{code:error.code});else send(500,{code:'INTERNAL_ERROR'})}
  })
  server.on('close',()=>{for(const session of sessions.values())session.bank.close()})
  return server
}
