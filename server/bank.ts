import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'

export class BankError extends Error { status:number;code:string;constructor(status:number,code:string){super(code);this.status=status;this.code=code} }
export class Bank {
  db:DatabaseSync
  mode:'reference'|'bug-hunt'
  fault='BUG-IDEM-001'
  clockOffset=0
  get now(){return Date.now()+this.clockOffset}
  set now(value:number){this.clockOffset=value-Date.now()}
  failAfterDebit=false
  constructor(path=':memory:',mode:'reference'|'bug-hunt'='reference'){
    this.mode=mode
    this.db=new DatabaseSync(path)
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, owner TEXT NOT NULL, balance INTEGER NOT NULL CHECK(balance>=0));
      CREATE TABLE IF NOT EXISTS transfers(id TEXT PRIMARY KEY, actor TEXT NOT NULL, fromId TEXT NOT NULL REFERENCES accounts(id), toId TEXT NOT NULL REFERENCES accounts(id), amount INTEGER NOT NULL, key TEXT, createdAt TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, actor TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS idempotency(actor TEXT NOT NULL,key TEXT NOT NULL,fingerprint TEXT NOT NULL,transferId TEXT NOT NULL REFERENCES transfers(id),PRIMARY KEY(actor,key));
      CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor TEXT,event TEXT,entity TEXT,at TEXT);`)
    this.db.exec("CREATE TABLE IF NOT EXISTS resources(kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,id))")
    const count=this.db.prepare('SELECT count(*) AS n FROM accounts').get() as {n:number}
    if(!count.n)this.db.exec("INSERT INTO accounts(id,owner,balance) VALUES ('A001','alice',1000000),('B002','bob',300000),('A003','alice',200000)")
    const columns=this.db.prepare('PRAGMA table_info(accounts)').all().map(row=>row.name)
    if(!columns.includes('status'))this.db.exec("ALTER TABLE accounts ADD COLUMN status TEXT NOT NULL DEFAULT 'active'; ALTER TABLE accounts ADD COLUMN version INTEGER NOT NULL DEFAULT 0; ALTER TABLE accounts ADD COLUMN createdAt TEXT NOT NULL DEFAULT '2026-12-07T00:00:00.000Z'")
  }
  login(username:unknown,password:unknown){
    const custom=typeof username==='string'?this.db.prepare("SELECT body FROM resources WHERE kind='user' AND json_extract(body,'$.username')=?").get(username):undefined
    const user=custom?JSON.parse(String(custom.body)) as {status:string}:null
    if(typeof username!=='string'||(!['alice','bob','admin'].includes(username)&&user?.status!=='active')||password!=='demo-only')throw new BankError(401,'INVALID_CREDENTIALS')
    const token=randomUUID(),expires=this.now+3600000
    this.db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(token,String(username),expires)
    return {accessToken:token,expiresAt:new Date(expires).toISOString()}
  }
  actor(token:string){const session=this.db.prepare('SELECT actor,expires FROM sessions WHERE token=?').get(token) as {actor:string;expires:number}|undefined;if(!session||(session.expires<=this.now&&!this.hasFault('BUG-AUTH-001')))throw new BankError(401,'UNAUTHENTICATED');return session.actor}
  hasFault(id:string){return this.mode==='bug-hunt'&&this.fault===id}
  accounts(actor:string){const rows=this.db.prepare('SELECT id,owner AS ownerId,balance,status,version,createdAt FROM accounts WHERE owner=? ORDER BY id').all(actor) as {id:string;ownerId:string;balance:number}[];return rows.map(row=>({...row,currency:'RUB',balanceUnit:'kopeck'}))}
  account(actor:string,id:string){const row=(actor==='admin'||this.hasFault('BUG-BOLA-001'))?this.db.prepare('SELECT id,owner AS ownerId,balance,status,version,createdAt FROM accounts WHERE id=?').get(id):this.db.prepare('SELECT id,owner AS ownerId,balance,status,version,createdAt FROM accounts WHERE id=? AND owner=?').get(id,actor);if(!row)throw new BankError(404,'ACCOUNT_NOT_FOUND');return {...row,currency:'RUB',balanceUnit:'kopeck'}}
  history(actor:string){return this.db.prepare('SELECT id,fromId AS fromAccountId,toId AS toAccountId,amount,createdAt FROM transfers WHERE actor=? ORDER BY createdAt,id').all(actor)}
  transfer(actor:string,body:unknown,key:string){
    const user=this.db.prepare("SELECT body FROM resources WHERE kind='user' AND json_extract(body,'$.username')=?").get(actor)
    if(user){const metadata=JSON.parse(String(user.body)) as {role:string;status:string};if(metadata.role!=='operator'||metadata.status!=='active')throw new BankError(403,'TRANSFER_PERMISSION_REQUIRED')}
    if(!body||typeof body!=='object'||Array.isArray(body))throw new BankError(422,'INVALID_BODY')
    const {fromAccountId,toAccountId,amount}=body as Record<string,unknown>
    if(Object.keys(body).some(k=>!['fromAccountId','toAccountId','amount'].includes(k))||typeof fromAccountId!=='string'||typeof toAccountId!=='string'||typeof amount!=='number'||!Number.isSafeInteger(amount)||amount<(this.hasFault('BUG-MIN-001')?1:10000)||amount>(this.hasFault('BUG-MAX-001')?15000001:15000000)||fromAccountId===toAccountId)throw new BankError(422,'INVALID_TRANSFER')
    if(!key||key.length>120)throw new BankError(422,'IDEMPOTENCY_KEY_REQUIRED')
    const fingerprint=JSON.stringify([fromAccountId,toAccountId,amount])
    this.db.exec('BEGIN IMMEDIATE')
    try{
      if(!this.hasFault('BUG-IDEM-001')){
        const prior=this.db.prepare('SELECT fingerprint,transferId FROM idempotency WHERE actor=? AND key=?').get(actor,key) as {fingerprint:string;transferId:string}|undefined
        if(prior){if(prior.fingerprint!==fingerprint&&!this.hasFault('BUG-CONFLICT-001'))throw new BankError(409,'KEY_PAYLOAD_CONFLICT');const transfer=this.publicTransfer(prior.transferId);this.db.exec('COMMIT');return {status:200,transfer}}
      }
      this.account(actor,fromAccountId)
      if(!this.db.prepare('SELECT id FROM accounts WHERE id=?').get(toAccountId))throw new BankError(404,'ACCOUNT_NOT_FOUND')
      if(this.db.prepare("SELECT id FROM accounts WHERE id IN (?,?) AND status!='active'").get(fromAccountId,toAccountId))throw new BankError(409,'ACCOUNT_INACTIVE')
      const debit=this.db.prepare('UPDATE accounts SET balance=balance-? WHERE id=? AND balance>=?').run(amount,fromAccountId,amount)
      if(!debit.changes)throw new BankError(409,'INSUFFICIENT_FUNDS')
      if(this.failAfterDebit){if(this.hasFault('BUG-ATOMIC-001')){this.db.exec('COMMIT');throw new BankError(503,'INJECTED_PARTIAL_FAILURE')}throw new BankError(503,'INJECTED_FAILURE')}
      if(!this.db.prepare('UPDATE accounts SET balance=balance+? WHERE id=? AND balance<=?').run(amount,toAccountId,Number.MAX_SAFE_INTEGER-amount).changes)throw new BankError(409,'BALANCE_LIMIT')
      this.db.prepare('UPDATE accounts SET version=version+1 WHERE id IN (?,?)').run(fromAccountId,toAccountId)
      const id=randomUUID(),createdAt=new Date().toISOString()
      this.db.prepare('INSERT INTO transfers VALUES (?,?,?,?,?,?,?)').run(id,actor,fromAccountId,toAccountId,amount,key,createdAt)
      this.db.prepare('INSERT INTO audit VALUES (?,?,?,?,?)').run(randomUUID(),actor,'transfer-completed',id,createdAt)
      if(!this.hasFault('BUG-IDEM-001'))this.db.prepare('INSERT INTO idempotency VALUES (?,?,?,?)').run(actor,key,fingerprint,id)
      const transfer=this.publicTransfer(id)
      this.db.exec('COMMIT');return {status:201,transfer}
    }catch(error){if(this.db.isTransaction)this.db.exec('ROLLBACK');throw error}
  }
  publicTransfer(id:string){return this.db.prepare("SELECT id,fromId AS fromAccountId,toId AS toAccountId,amount,createdAt,'RUB' AS currency,0 AS fee,'completed' AS status FROM transfers WHERE id=?").get(id)}
  close(){this.db.close()}
}
