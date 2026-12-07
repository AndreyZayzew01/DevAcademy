/** Coverage of the fixed three-statement teaching example, not runtime instrumentation. */
export function assessDeliveryCoverage(inputs: number[]) {
  if (inputs.some((value) => !Number.isSafeInteger(value))) throw new Error('Введите целые безопасные значения.')
  const low = inputs.some((value) => value < 3000)
  const high = inputs.some((value) => value >= 3000)
  return {
    statements: Number(inputs.length > 0) + Number(low) + Number(high),
    totalStatements: 3,
    branches: Number(low) + Number(high),
    totalBranches: 2,
    low,
    high,
  }
}

export function compareDeliveryCoverage(first: number[], second: number[]) {
  return {
    first: assessDeliveryCoverage(first),
    second: assessDeliveryCoverage(second),
  }
}
