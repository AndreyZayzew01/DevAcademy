import { randomUUID } from 'node:crypto'
import { Bank,BankError } from './bank.ts'

export function object(value:unknown):Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value))throw new BankError(422,'OBJECT_REQUIRED');return value as Record<string,unknown>}
export class Resources {
  bank:Bank
  requests=new Map<string,{start:number;count:number}>()
  rate(actor:string){const now=this.bank.now,previous=this.requests.get(actor);if(!previous||now-previous.start>=60000){this.requests.set(actor,{start:now,count:1});return}previous.count++;if(previous.count>120)throw new BankError(429,'RATE_LIMIT')}
  constructor(bank:Bank){this.bank=bank;bank.db.exec(`CREATE TABLE IF NOT EXISTS resources(kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor TEXT,event TEXT,entity TEXT,at TEXT);`)}
  audit(actor:string,event:string,entity:string){this.bank.db.prepare('INSERT INTO audit VALUES (?,?,?,?,?)').run(randomUUID(),actor,event,entity,new Date(this.bank.now).toISOString())}
  rows(kind:string,actor:string){const rows=actor==='admin'?this.bank.db.prepare('SELECT body FROM resources WHERE kind=?').all(kind):this.bank.db.prepare('SELECT body FROM resources WHERE kind=? AND owner=?').all(kind,actor);return rows.map(row=>JSON.parse(String(row.body)) as Record<string,unknown>)}
  get(kind:string,id:string,actor:string){const row=this.bank.db.prepare('SELECT body,owner FROM resources WHERE kind=? AND id=?').get(kind,id);if(!row||(row.owner!==actor&&actor!=='admin'))throw new BankError(404,'RESOURCE_NOT_FOUND');return JSON.parse(String(row.body)) as Record<string,unknown>}
  put(kind:string,id:string,owner:string,data:Record<string,unknown>){this.bank.db.prepare('INSERT INTO resources VALUES (?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body').run(kind,id,owner,JSON.stringify(data));return data}
  remove(kind:string,id:string,actor:string){this.get(kind,id,actor);this.bank.db.prepare('DELETE FROM resources WHERE kind=? AND id=?').run(kind,id);this.audit(actor,'deleted',id)}
  task(actor:string,input:unknown,id:string=randomUUID(),replace=false){const body=object(input),old=replace?{}:this.rows('task',actor).find(item=>item.id===id)??{};if(Object.keys(body).some(k=>!['title','completed'].includes(k)))throw new BankError(422,'UNKNOWN_FIELD');const data:Record<string,unknown>={...old,...body,id};if(typeof data.title!=='string'||!data.title.trim()||data.title.length>160||typeof data.completed!=='boolean')throw new BankError(422,'INVALID_TASK');this.put('task',id,actor,data);this.audit(actor,'task-saved',id);return data}
  job(actor:string,input:unknown){const body=object(input);if(body.type!=='statement'||Object.keys(body).some(k=>k!=='type'))throw new BankError(422,'INVALID_JOB');const id=randomUUID();return this.put('job',id,actor,{id,type:'statement',status:'pending',createdAt:this.bank.now,result:null,error:null})}
  tick(seconds:number){this.bank.now+=seconds*1000;for(const job of this.rows('job','admin'))if(job.status==='pending'||job.status==='processing'){if(this.bank.hasFault('BUG-JOB-001'))continue;const age=this.bank.now-Number(job.createdAt);job.status=age>=2000?'completed':'processing';if(job.status==='completed')job.result={reportId:`report-${job.id}`};const row=this.bank.db.prepare("SELECT owner FROM resources WHERE kind='job' AND id=?").get(String(job.id))!;this.put('job',String(job.id),String(row.owner),job)}}
  user(actor:string,input:unknown,id:string=randomUUID(),patch=false){if(actor!=='admin')throw new BankError(403,'ADMIN_REQUIRED');const body=object(input),old=patch?this.get('user',id,actor):{};if(Object.keys(body).some(k=>!['username','email','role','status'].includes(k)))throw new BankError(422,'UNKNOWN_FIELD');const data:Record<string,unknown>={...old,...body,id};if(typeof data.username!=='string'||!/^[a-z][a-z0-9-]{2,30}$/.test(data.username)||typeof data.email!=='string'||!data.email.endsWith('@example.test')||!['viewer','operator'].includes(String(data.role))||!['active','blocked'].includes(String(data.status)))throw new BankError(422,'INVALID_USER');if(['alice','bob','admin'].includes(String(data.username))||this.rows('user','admin').some(row=>row.username===data.username&&row.id!==id))throw new BankError(409,'USERNAME_CONFLICT');this.put('user',id,actor,data);this.audit(actor,'user-saved',id);return data}
}

export function pageRows(rows:Record<string,unknown>[],query:URLSearchParams,fault=false){
  const allowed=['offset','limit','cursor','sort','direction','status','search','minAmount']
  if(query.has('minAmount')&&!Number.isFinite(Number(query.get('minAmount'))))throw new BankError(422,'INVALID_FILTER')
  if([...query.keys()].some(key=>!allowed.includes(key)))throw new BankError(422,'UNKNOWN_QUERY')
  const offset=Number(query.get('cursor')??query.get('offset')??0),limit=Number(query.get('limit')??20),sort=query.get('sort')??'id',direction=query.get('direction')??'asc'
  if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>100||!['id','amount','createdAt','title'].includes(sort)||!['asc','desc'].includes(direction))throw new BankError(422,'INVALID_PAGINATION')
  let filtered=rows.filter(row=>(!query.has('status')||row.status===query.get('status'))&&(!query.has('search')||JSON.stringify(row).toLowerCase().includes(query.get('search')!.toLowerCase()))&&(!query.has('minAmount')||Number(row.amount)>=Number(query.get('minAmount'))))
  filtered=filtered.sort((a,b)=>{const av=a[sort],bv=b[sort];const cmp=typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv));return (direction==='desc'?-1:1)*(cmp||String(a.id).localeCompare(String(b.id)))})
  const start=offset+(fault&&offset>0?1:0),items=filtered.slice(start,start+limit)
  return {items,total:filtered.length,offset,limit,nextCursor:offset+limit<filtered.length?String(offset+limit):null}
}
