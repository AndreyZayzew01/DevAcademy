export interface DecisionRule {
  conditions: (boolean | null)[]
  actions: string[]
}

export interface DecisionCase {
  conditions: boolean[]
  actions: string[]
}

const key = (conditions: boolean[]) => JSON.stringify(conditions)
const actionsKey = (actions: string[]) => JSON.stringify([...new Set(actions)].sort())

export function assessDecisionTable(model: DecisionCase[], rules: DecisionRule[]) {
  if (!model.length) throw new Error('Модель не содержит допустимых комбинаций.')
  const length = model[0].conditions.length
  if (model.some((item) => item.conditions.length !== length) ||
      new Set(model.map((item) => key(item.conditions))).size !== model.length) {
    throw new Error('Модель содержит повторяющиеся или неполные комбинации.')
  }
  const expected = new Map(model.map((item) => [key(item.conditions), item]))
  const assigned = new Map<string, Set<string>>()
  for (const rule of rules) {
    if (rule.conditions.length !== length) throw new Error('Неверное число условий.')
    let combinations: boolean[][] = [[]]
    for (const condition of rule.conditions) {
      combinations = combinations.flatMap((row) => (condition === null ? [false, true] : [condition]).map((value) => [...row, value]))
    }
    for (const conditions of combinations) {
      const id = key(conditions)
      if (!expected.has(id)) throw new Error('Правило включает невозможную комбинацию.')
      const values = assigned.get(id) ?? new Set<string>()
      values.add(actionsKey(rule.actions))
      assigned.set(id, values)
    }
  }
  return {
    missing: model.filter((item) => !assigned.has(key(item.conditions))).map((item) => item.conditions),
    wrong: model.filter((item) => {
      const choices = assigned.get(key(item.conditions))
      return choices && [...choices].some((choice) => choice !== actionsKey(item.actions))
    }).map((item) => item.conditions),
    conflicts: model.filter((item) => (assigned.get(key(item.conditions))?.size ?? 0) > 1).map((item) => item.conditions),
  }
}
