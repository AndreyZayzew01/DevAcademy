import {createServer,type Server} from 'node:http'
export interface CorsEvent {status?:number;path:string;method:string;cookie:string;authorization:string}
export interface CorsExample {pageOrigin:string;apiOrigin:string;events:CorsEvent[];writes:()=>number;close:()=>Promise<void>}
const listen=(server:Server)=>new Promise<string>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const address=server.address();if(!address||typeof address==='string')return reject(new Error('Нет TCP адреса'));resolve(`http://127.0.0.1:${address.port}`)})})
const close=(server:Server)=>new Promise<void>((resolve,reject)=>{server.close(error=>error?reject(error):resolve());server.closeAllConnections()})
/** Trusted local demonstration only: synthetic counters, no proxy, no code execution or real credentials. */
export async function startCorsExample():Promise<CorsExample>{
 const events:CorsEvent[]=[],page=createServer((_request,response)=>{response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});response.end('<!doctype html><html lang="ru"><title>CORS: учебная страница</title><h1>Учебный origin</h1></html>')})
 const pageOrigin=await listen(page);let writeCount=0
 const api=createServer((request,response)=>{
  const path=new URL(request.url??'/',pageOrigin).pathname,method=request.method??'GET'
  const event:CorsEvent={path,method,cookie:request.headers.cookie??'',authorization:request.headers.authorization??''}
  events.push(event)
  response.once('finish',()=>{event.status=response.statusCode})
  response.setHeader('Cache-Control','no-store')
  if(method==='OPTIONS'){
   if(path!=='/preflight-denied'){
    response.setHeader('Access-Control-Allow-Origin',pageOrigin)
    response.setHeader('Access-Control-Allow-Methods','PUT')
    response.setHeader('Access-Control-Allow-Headers','authorization, content-type')
    response.setHeader('Access-Control-Allow-Credentials','true')
    response.setHeader('Access-Control-Max-Age',path==='/cached-put'?'60':'0')
   }
   response.writeHead(204);response.end();return
  }
  if(path==='/session-readable'||path==='/session-hidden'){
   if(path==='/session-readable'){
    response.setHeader('Access-Control-Allow-Origin',pageOrigin)
    response.setHeader('Access-Control-Expose-Headers','X-Request-ID')
   }
   response.writeHead(401,{'WWW-Authenticate':'Bearer','Content-Type':'application/json','X-Request-ID':'lab-session'})
   response.end(JSON.stringify({reason:'session-required'}))
   return
  }
  if(path==='/cached-put'||path==='/uncached-put')response.setHeader('Access-Control-Allow-Origin',pageOrigin)
  if(method==='POST'||method==='PUT')writeCount++
  if(path==='/public'||path==='/credentials-wildcard')response.setHeader('Access-Control-Allow-Origin','*')
  if(path==='/credentialed-put'){
   response.setHeader('Access-Control-Allow-Origin',pageOrigin)
   response.setHeader('Access-Control-Allow-Credentials','true')
   response.setHeader('Access-Control-Expose-Headers','X-Request-ID')
   response.setHeader('X-Request-ID','synthetic-request');response.setHeader('X-Internal','not-exposed')
  }
  response.setHeader('Content-Type','application/json');response.end(JSON.stringify({message:'synthetic'}))
 })
 try{const apiOrigin=await listen(api);return {pageOrigin,apiOrigin,events,writes:()=>writeCount,close:async()=>{await Promise.all([close(page),close(api)])}}}catch(error){await close(page);throw error}
}
