import {expect,it} from 'vitest'
it('checks the trusted NFC fixture and millisecond TTL contrast without running learner code',()=>{
 expect('\u00e9'.normalize('NFC')).toBe('e\u0301'.normalize('NFC'))
 const issued=100000
 expect([100004,100005,105000].map(now=>now-issued>=5000)).toEqual([false,false,true])
 expect([100004,100005,105000].map(now=>now-issued>=5)).toEqual([false,true,true])
})
