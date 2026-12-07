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
