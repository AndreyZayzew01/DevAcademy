/** Bounded diagnostic snapshots: known credentials and secret variable values never enter saved history. */
export function cleanPostmanText(text:string,secrets:string[]=[]){return secrets.filter(s=>s.length>0).sort((a,b)=>b.length-a.length).reduce((result,secret)=>result.split(secret).join('[REDACTED]'),text).replace(/Bearer\s+[^\s"<>]+/gi,'Bearer [REDACTED]').replace(/(["']?(?:accessToken|refreshToken|token|password|secret|apiKey|authorization|cookie|testKey)["']?\s*[:=]\s*)(?:"(?:[^"\\]|\\.)*"|'[^']*'|[^,\s;}]+)/gi,'$1"[REDACTED]"')}
export function cleanPostmanAssertionText(value:string,secrets:string[]=[]){try{return cleanPostmanEvidence(JSON.parse(value),secrets)}catch{return cleanPostmanText(value,secrets)}}
export function cleanPostmanEvidence(value:unknown,secrets:string[]=[]):string{
 const scrub=(text:string)=>cleanPostmanText(text,secrets)
 const seen=new WeakSet<object>()
 return scrub(JSON.stringify(value,(key,item:unknown)=>{
  if(/token|password|secret|authorization|cookie|testkey|api.?key/i.test(key))return '[REDACTED]'
  if(typeof item==='string')return scrub(item)
  if(item&&typeof item==='object'){if(seen.has(item))return '[circular]';seen.add(item)}
  return item
 })).slice(0,4000)
}
