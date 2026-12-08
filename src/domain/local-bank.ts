export function fetchLocalBank(origin:string,path:string,options:RequestInit={}){
 if(!['http://127.0.0.1:4010','http://127.0.0.1:4011'].includes(origin)||!path.startsWith('/')||path.startsWith('//'))throw new Error('Разрешён только loopback Testing Bank')
 const url=new URL(path,origin);if(url.origin!==origin||url.username||url.password)throw new Error('Недопустимый local URL')
 return fetch(url,{...options,signal:options.signal??AbortSignal.timeout(8000),redirect:'error'})
}
