import { z } from 'zod'

const experiment = z.object({ id:z.string().min(1).max(80), kind:z.string().min(1).max(80), result:z.string().max(240), snapshot:z.string().max(12000), at:z.iso.datetime({offset:true}) })
export const networkingProgressSchema=z.object({experiments:z.array(experiment).max(100)})
export type NetworkingProgress=z.infer<typeof networkingProgressSchema>
export const emptyNetworkingProgress=():NetworkingProgress=>({experiments:[]})
export function sanitizeNetworkSnapshot(input:string):string {
  let output=input.slice(0,12_000)
  output=output.replace(/("(?:authorization|proxy-authorization|cookie|set-cookie|password|token|access_token|refresh_token|api[_-]?key|secret)"\s*:\s*")[^"]*(")/gi,'$1[REDACTED]$2')
  output=output.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi,'$1[REDACTED]')
  output=output.replace(/([?&](?:token|access_token|refresh_token|password|secret|api_key)=)[^&#\s]*/gi,'$1[REDACTED]')
  return output
}
export function addNetworkExperiment(data:NetworkingProgress, record:NetworkingProgress['experiments'][number]):NetworkingProgress {
  const parsed=experiment.safeParse({...record,snapshot:sanitizeNetworkSnapshot(record.snapshot)})
  if(!parsed.success)return data
  return {experiments:[parsed.data,...data.experiments.filter(item=>item.id!==parsed.data.id)].slice(0,100)}
}
