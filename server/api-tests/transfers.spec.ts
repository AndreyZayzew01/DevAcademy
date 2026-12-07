import { test,expect } from '@playwright/test'
import { Bank } from '../bank'
import { createBankServer } from '../app'

test('same-key concurrent HTTP requests produce one transfer and one balance change',async({playwright})=>{
  const bank=new Bank(),server=createBankServer(bank)
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  const address=server.address();if(!address||typeof address==='string')throw new Error('Port unavailable')
  const request=await playwright.request.newContext({baseURL:`http://127.0.0.1:${address.port}`})
  try{
    const login=await request.post('/api/v1/auth/login',{data:{username:'alice',password:'demo-only'}})
    expect(login.status()).toBe(200)
    const {accessToken}=await login.json(),headers={Authorization:`Bearer ${accessToken}`,'Idempotency-Key':crypto.randomUUID()}
    const before=await (await request.get('/api/v1/accounts',{headers})).json()
    const data={fromAccountId:'A001',toAccountId:'B002',amount:10000}
    const responses=await Promise.all([request.post('/api/v1/transfers',{headers,data}),request.post('/api/v1/transfers',{headers,data})])
    expect(responses.map(response=>response.status()).sort()).toEqual([200,201])
    const bodies=await Promise.all(responses.map(response=>response.json()))
    expect(bodies[0].id).toBe(bodies[1].id);expect(bodies[0].amount).toBe(10000);expect(bodies[0].status).toBe('completed')
    expect(bodies[0]).not.toHaveProperty('actor');expect(bodies[0]).not.toHaveProperty('key')
    const after=await (await request.get('/api/v1/accounts',{headers})).json()
    expect(after.items.find((row:{id:string})=>row.id==='A001').balance).toBe(before.items.find((row:{id:string})=>row.id==='A001').balance-10000)
    const history=await (await request.get('/api/v1/transfers',{headers})).json();expect(history.items).toHaveLength(1)
    const bobLogin=await request.post('/api/v1/auth/login',{data:{username:'bob',password:'demo-only'}})
    const bob=await bobLogin.json(),recipient=await (await request.get('/api/v1/accounts/B002',{headers:{Authorization:`Bearer ${bob.accessToken}`}})).json()
    expect(recipient.balance).toBe(310000)
  }finally{await request.dispose();await new Promise<void>(resolve=>server.close(()=>resolve()));bank.close()}
})
