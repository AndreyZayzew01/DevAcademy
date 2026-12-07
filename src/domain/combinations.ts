export interface Parameter {
  name: string
  values: string[]
}

export type Combination = Record<string, string>
export type Constraint = (row: Combination) => boolean

function validateParameters(parameters: Parameter[]) {
  if (new Set(parameters.map((item) => item.name)).size !== parameters.length ||
      parameters.some((item) => !item.name || !item.values.length || new Set(item.values).size !== item.values.length)) {
    throw new Error('Параметры и их значения должны быть непустыми и уникальными.')
  }
}

export function enumerateCombinations(parameters: Parameter[], valid: Constraint = () => true): Combination[] {
  validateParameters(parameters)
  let rows: Combination[] = [{}]
  for (const parameter of parameters) {
    rows = rows.flatMap((row) => parameter.values.map((value) => ({ ...row, [parameter.name]: value })))
  }
  return rows.filter(valid)
}

export interface Pair {
  first: { parameter: string; value: string }
  second: { parameter: string; value: string }
}

export function pairCoverage(parameters: Parameter[], selected: Combination[], valid: Constraint = () => true) {
  const possible = enumerateCombinations(parameters, valid)
  for (const row of selected) {
    if (Object.keys(row).length !== parameters.length ||
        parameters.some((parameter) => !parameter.values.includes(row[parameter.name])) || !valid(row)) {
      throw new Error('Выбранная комбинация неполна или недопустима.')
    }
  }
  const pairs = (rows: Combination[]) => {
    const result = new Map<string, Pair>()
    for (const row of rows) {
      parameters.forEach((first, i) => parameters.slice(i + 1).forEach((second) => {
        const pair: Pair = {
          first: { parameter: first.name, value: row[first.name] },
          second: { parameter: second.name, value: row[second.name] },
        }
        result.set(JSON.stringify(pair), pair)
      }))
    }
    return result
  }
  const all = pairs(possible)
  const covered = pairs(selected)
  const missing = [...all].filter(([key]) => !covered.has(key)).map(([, pair]) => pair)
  return { total: all.size, covered: all.size - missing.length, missing }
}

/** Greedy set cover. The result covers all reachable pairs, without claiming minimality. */
export function generatePairwise(parameters: Parameter[], valid: Constraint = () => true): Combination[] {
  const candidates = enumerateCombinations(parameters, valid)
  if (parameters.length < 2 || !candidates.length) return candidates.slice(0, 1)
  const selected: Combination[] = []
  let uncovered = pairCoverage(parameters, [], valid).missing
  while (uncovered.length) {
    let best: Combination | undefined
    let mostCovered = 0
    for (const candidate of candidates) {
      const covered = uncovered.filter(({ first, second }) =>
        candidate[first.parameter] === first.value && candidate[second.parameter] === second.value).length
      if (covered > mostCovered) {
        best = candidate
        mostCovered = covered
      }
    }
    if (!best) throw new Error('Не удалось покрыть достижимые пары.')
    selected.push(best)
    uncovered = uncovered.filter(({ first, second }) =>
      best![first.parameter] !== first.value || best![second.parameter] !== second.value)
  }
  return selected
}
