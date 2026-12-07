import { describe,expect,it } from 'vitest'
import { addNetworkExperiment,emptyNetworkingProgress,sanitizeNetworkSnapshot } from './networking-progress'

describe('networking progress',()=>{
  it('redacts credentials before saving experiment snapshots',()=>{
    const snapshot=sanitizeNetworkSnapshot('{"Authorization":"Bearer abc.def.sig","password":"pass","url":"/x?access_token=secret"}')
    expect(snapshot).not.toContain('abc.def.sig');expect(snapshot).not.toContain('"pass"');expect(snapshot).not.toContain('access_token=secret');expect(snapshot).toContain('[REDACTED]')
  })
  it('bounds experiment history and validates stored records',()=>{
    let data=emptyNetworkingProgress()
    for(let index=0;index<105;index++)data=addNetworkExperiment(data,{id:`e${index}`,kind:'dns',result:'ok',snapshot:'{}',at:new Date(0).toISOString()})
    expect(data.experiments).toHaveLength(100);expect(addNetworkExperiment(data,{id:'bad',kind:'dns',result:'x',snapshot:'x'.repeat(13000),at:'bad'})).toBe(data)
  })
})
