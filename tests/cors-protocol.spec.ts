import {test,expect} from '@playwright/test'
import {startCorsExample,type CorsExample} from '../examples/learning/cors-server'
let lab:CorsExample
test.beforeAll(async()=>{lab=await startCorsExample()})
test.afterAll(async()=>{await lab.close()})
test.beforeEach(async({page})=>{lab.events.length=0;await page.goto(lab.pageOrigin)})
test('browser reads public CORS response, but no-cors returns an opaque response',async({page})=>{
 const readable=await page.evaluate(async url=>{const response=await fetch(url);return {status:response.status,body:await response.json()}},lab.apiOrigin+'/public')
 expect(readable).toEqual({status:200,body:{message:'synthetic'}})
 const opaque=await page.evaluate(async url=>{const response=await fetch(url,{mode:'no-cors'});return {status:response.status,type:response.type,body:await response.text()}},lab.apiOrigin+'/public')
 expect(opaque).toEqual({status:0,type:'opaque',body:''})
})
test('a safelisted POST can mutate server state although script cannot read its response',async({page})=>{
 const error=await page.evaluate(async url=>{try{await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},body:'synthetic update'});return ''}catch(error){return (error as Error).name}},lab.apiOrigin+'/no-allow')
 expect(error).toBe('TypeError')
 expect(lab.events.filter(event=>event.path==='/no-allow').map(event=>event.method)).toEqual(['POST'])
 expect(lab.writes()).toBeGreaterThan(0)
})
test('rejected preflight suppresses PUT; allowed preflight does not guarantee actual response visibility',async({page})=>{
 for(const path of ['/preflight-denied','/actual-denied']){
  const error=await page.evaluate(async url=>{try{await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer synthetic'},body:'{}'});return ''}catch(error){return (error as Error).name}},lab.apiOrigin+path)
  expect(error).toBe('TypeError')
 }
 expect(lab.events.filter(event=>event.path==='/preflight-denied').map(event=>event.method)).toEqual(['OPTIONS'])
 expect(lab.events.filter(event=>event.path==='/actual-denied').map(event=>event.method)).toEqual(['OPTIONS','PUT'])
})
test('credentialed mode rejects wildcard even without cookies and preflight omits actual credentials',async({page})=>{
 await page.context().clearCookies()
 const wildcard=await page.evaluate(async url=>{try{await fetch(url,{credentials:'include'});return ''}catch(error){return (error as Error).name}},lab.apiOrigin+'/credentials-wildcard')
 expect(wildcard).toBe('TypeError')
 await page.context().addCookies([{name:'demo_session',value:'synthetic',url:lab.pageOrigin}])
 const actual=await page.evaluate(async url=>{const response=await fetch(url,{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json',Authorization:'Bearer synthetic'},body:'{}'});return {status:response.status,requestId:response.headers.get('X-Request-ID'),hidden:response.headers.get('X-Internal')}},lab.apiOrigin+'/credentialed-put')
 expect(actual).toEqual({status:200,requestId:'synthetic-request',hidden:null})
 const events=lab.events.filter(event=>event.path==='/credentialed-put')
 expect(events.map(event=>event.method)).toEqual(['OPTIONS','PUT'])
 expect(events[0].cookie).toBe('');expect(events[0].authorization).toBe('')
 expect(events[1].cookie).toContain('demo_session=synthetic')
 expect(events[1].authorization).toBe('Bearer synthetic')
})
