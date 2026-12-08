export interface Range {
  min: string
  max: string
  step: string
  includeMin: boolean
  includeMax: boolean
}

function decimalPlaces(value: string): number {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error('Введите десятичное число без экспоненты.')
  return value.split('.')[1]?.length ?? 0
}

function scaled(value: string, places: number): bigint {
  const negative = value.startsWith('-')
  const [integer, fraction = ''] = (negative ? value.slice(1) : value).split('.')
  const amount = BigInt(integer + fraction.padEnd(places, '0'))
  return negative ? -amount : amount
}

function format(value: bigint, places: number): string {
  const sign = value < 0 ? '-' : ''
  const digits = (value < 0 ? -value : value).toString().padStart(places + 1, '0')
  return places ? sign + digits.slice(0, -places) + '.' + digits.slice(-places) : sign + digits
}

export function boundaryValues(range: Range, points: 2 | 3): string[] {
  const places = Math.max(...[range.min, range.max, range.step].map(decimalPlaces))
  const min = scaled(range.min, places), max = scaled(range.max, places), step = scaled(range.step, places)
  if (step <= 0n || min > max || min % step !== 0n || max % step !== 0n) {
    throw new Error('Границы должны принадлежать сетке с положительным шагом.')
  }
  const lower = range.includeMin ? min : min + step
  const upper = range.includeMax ? max : max - step
  if (lower > upper) throw new Error('Диапазон не содержит допустимых значений.')
  const values = points === 2
    ? [lower - step, lower, upper, upper + step]
    : [min - step, min, min + step, max - step, max, max + step]
  return [...new Set(values.map(String))].map(BigInt).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)
    .map((value) => format(value, places))
}

/** Coverage of every finite endpoint of the three selected partitions on a zero-origin discrete grid.
 * An optional feasible domain clips impossible values (e.g. negative string lengths).
 * The historical boundaryValues helper above remains the explicitly labelled threshold-neighbour model.
 */
export function partitionBoundaryValues(range:Range,points:2|3,domain:{min?:string;max?:string}={}):string[]{
 const inputs=[range.min,range.max,range.step,...domain.min===undefined?[]:[domain.min],...domain.max===undefined?[]:[domain.max]]
 const places=Math.max(...inputs.map(decimalPlaces)),min=scaled(range.min,places),max=scaled(range.max,places),step=scaled(range.step,places),domainMin=domain.min===undefined?undefined:scaled(domain.min,places),domainMax=domain.max===undefined?undefined:scaled(domain.max,places)
 if((points!==2&&points!==3)||step<=0n||min>max||inputs.some(value=>scaled(value,places)%step!==0n)||domainMin!==undefined&&domainMax!==undefined&&domainMin>domainMax)throw new Error('Нужны согласованные границы, сетка с положительным шагом и метод 2/3')
 let lower=range.includeMin?min:min+step,upper=range.includeMax?max:max-step
 if(domainMin!==undefined&&lower<domainMin)lower=domainMin
 if(domainMax!==undefined&&upper>domainMax)upper=domainMax
 if(lower>upper)throw new Error('Нет допустимых значений в выбранной области')
 const feasible=(value:bigint)=>(domainMin===undefined||value>=domainMin)&&(domainMax===undefined||value<=domainMax)
 const partition=(value:bigint)=>value<lower?0:value>upper?2:1
 const boundaries=new Set<bigint>([lower,upper])
 if(feasible(lower-step))boundaries.add(lower-step)
 if(feasible(upper+step))boundaries.add(upper+step)
 if(domainMin!==undefined)boundaries.add(domainMin)
 if(domainMax!==undefined)boundaries.add(domainMax)
 const values=new Set<bigint>()
 for(const boundary of boundaries){values.add(boundary);for(const neighbour of [boundary-step,boundary+step])if(feasible(neighbour)&&(points===3||partition(boundary)!==partition(neighbour)))values.add(neighbour)}
 return [...values].sort((a,b)=>a<b?-1:a>b?1:0).map(value=>format(value,places))
}
