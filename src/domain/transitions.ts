export interface Transition {
  from: string
  event: string
  to: string
}

export function assessTransitions(model: Transition[], initial: string, events: string[]) {
  const edgeKey = (from: string, event: string) => JSON.stringify([from, event])
  const edges = new Map<string, Transition>()
  for (const edge of model) {
    const key = edgeKey(edge.from, edge.event)
    if (!edge.from || !edge.event || !edge.to || edges.has(key)) throw new Error('Неоднозначный переход.')
    edges.set(key, edge)
  }
  let state = initial
  const visited: Transition[] = []
  const rejected: { state: string; event: string }[] = []
  for (const event of events) {
    const edge = edges.get(edgeKey(state, event))
    if (!edge) {
      rejected.push({ state, event })
      continue
    }
    visited.push(edge)
    state = edge.to
  }
  const used = new Set(visited.map((edge) => edgeKey(edge.from, edge.event)))
  return { state, visited, missing: model.filter((edge) => !used.has(edgeKey(edge.from, edge.event))), rejected }
}

/** Combines independently replayed paths without allowing one path's final state to leak into another. */
export function assessTransitionSequences(model: Transition[], initial: string, sequences: string[][]) {
  const paths = sequences.map((events) => assessTransitions(model, initial, events))
  const edgeKey = (edge: Transition) => JSON.stringify([edge.from, edge.event])
  const visited = new Map<string, Transition>()
  for (const path of paths) for (const edge of path.visited) visited.set(edgeKey(edge), edge)
  const covered = [...visited.values()]
  return {
    paths,
    visited: covered,
    missing: model.filter((edge) => !visited.has(edgeKey(edge))),
    rejected: paths.flatMap((path) => path.rejected),
  }
}
