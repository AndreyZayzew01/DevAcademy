import {expect,test} from '@playwright/test'
import {validateExchange,type Exchange} from '../openapi-validation'
import {openapi} from '../openapi'
test('real HTTP contract helper validates auth/accounts/transfers/pagination/jobs and rejects a synthetic type defect',async({request})=>{
 const created=await request.post('http://127.0.0.1:4010/test-support/sessions',{headers:{'X-Test-Key':'e2e-only'},data:{}})
 const {sessionId}=await created.json(),lab={'X-Lab-Session':sessionId},login=await request.post('http://127.0.0.1:4010/api/v1/auth/login',{headers:lab,data:{username:'alice',password:'demo-only'}}),auth=await login.json(),headers={...lab,Authorization:`Bearer ${auth.accessToken}`,'Content-Type':'application/json','Idempotency-Key':'contract-test'}
 function check(url:string,status:number,body:unknown,method='GET',requestBody?:unknown){const result=validateExchange(openapi,{method,url,requestHeaders:headers,requestBody,status,responseHeaders:{'Content-Type':'application/json'},responseBody:body} as Exchange);expect(result.status,JSON.stringify(result)).toBe('Validation Passed')}
 check('/api/v1/auth/login',login.status(),auth,'POST',{username:'alice',password:'demo-only'})
 const accounts=await request.get('http://127.0.0.1:4010/api/v1/accounts',{headers});check('/api/v1/accounts',accounts.status(),await accounts.json())
 const account=await request.get('http://127.0.0.1:4010/api/v1/accounts/A001',{headers}),accountBody=await account.json();check('/api/v1/accounts/A001',account.status(),accountBody);expect(accountBody.balance).toBe(1000000)
 const invalid=validateExchange(openapi,{method:'GET',url:'/api/v1/accounts/A001',requestHeaders:headers,status:200,responseHeaders:{'Content-Type':'application/json'},responseBody:{...accountBody,balance:'1000000'}});expect(invalid.status).toBe('Response Invalid')
 const payload={fromAccountId:'A001',toAccountId:'B002',amount:10000}
 for(const status of [201,200]){const response=await request.post('http://127.0.0.1:4010/api/v1/transfers',{headers,data:payload});expect(response.status()).toBe(status);check('/api/v1/transfers',status,await response.json(),'POST',payload)}
 const history=await request.get('http://127.0.0.1:4010/api/v1/transfers?limit=5',{headers}),page=await history.json();check('/api/v1/transfers?limit=5',history.status(),page);expect(page.items).toHaveLength(1)
 const job=await request.post('http://127.0.0.1:4010/api/v1/jobs',{headers,data:{type:'statement'}});check('/api/v1/jobs',job.status(),await job.json(),'POST',{type:'statement'})
 await request.delete('http://127.0.0.1:4010/test-support/sessions',{headers:{...lab,'X-Test-Key':'e2e-only'}})
})
test('OpenAPI editor/live contract/composition/generation and draft reload work in browser',async({page})=>{
 await page.goto('/modules/m07/openapi-lab')
 await page.getByRole('button',{name:'Загрузить контракт Testing Bank',exact:true}).click()
 await expect(page.getByLabel('Результат OpenAPI')).toContainText('Каноническая спецификация загружена')
 await page.getByRole('button',{name:'Contract Validator',exact:true}).click()
 await page.getByRole('combobox',{name:'Операция',exact:true}).selectOption({label:'get /api/v1/accounts/{accountId}'})
 await page.getByRole('button',{name:'Войти в Testing Bank',exact:true}).click()
 await expect(page.getByLabel('Результат OpenAPI')).toContainText('Login выполнен')
 await page.getByRole('button',{name:'Выполнить HTTP и проверить контракт',exact:true}).click()
 await expect(page.getByLabel('Результат OpenAPI')).toContainText('Validation Passed')
 await page.getByRole('button',{name:'Schema Composition',exact:true}).click()
 await page.getByRole('textbox',{name:'Instance',exact:true}).fill('{"passport":"DEMO","taxId":"DEMO"}')
 await page.getByRole('button',{name:'Проверить композицию (Ajv)',exact:true}).click()
 await expect(page.getByLabel('Результат OpenAPI')).toContainText('"valid": false')
 await page.getByRole('button',{name:'TypeScript Generation',exact:true}).click()
 await page.getByRole('button',{name:'Сгенерировать TypeScript',exact:true}).click()
 await expect(page.getByLabel('Результат OpenAPI')).toContainText('balance: number')
 await page.getByLabel('Название черновика').fill('Saved canonical copy')
 await page.getByRole('button',{name:'Сохранить черновик',exact:true}).click()
 await page.reload()
 await page.getByRole('button',{name:/Открыть черновик Saved canonical copy/}).click()
 await expect(page.getByLabel('OpenAPI документ')).toHaveValue(/Testing Bank/)
 expect(await page.evaluate(()=>localStorage.getItem('devacademy.progress'))).not.toMatch(/Bearer [0-9a-f-]{36}/)
})
