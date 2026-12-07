export interface Interval { from: number; to: number; valid: boolean }
export interface ProposedInterval extends Interval { representative: number | null }
export interface Span { from: number; to: number }

function merge(values: Span[]) {
  const result: Span[] = []
  for (const value of values) {
    const last = result[result.length - 1]
    if (last && last.to + 1 === value.from) last.to = value.to
    else result.push({ ...value })
  }
  return result
}

/** Compares integer intervals by splitting at all boundaries, without enumerating the domain. */
export function assessPartitions(model: Interval[], submitted: ProposedInterval[]) {
  const validInterval = (interval: Interval) => Number.isSafeInteger(interval.from) && Number.isSafeInteger(interval.to) && interval.from <= interval.to && interval.to < Number.MAX_SAFE_INTEGER
  if (!model.length || model.some((row) => !validInterval(row))) throw new Error('Некорректная область задачи.')
  const ordered = [...model].sort((a, b) => a.from - b.from)
  if (ordered.some((row, i) => i > 0 && ordered[i - 1].to + 1 !== row.from)) throw new Error('Модель должна описывать непрерывную область без пересечений.')
  const min = ordered[0].from, max = ordered[ordered.length - 1].to
  if (submitted.some((row) => !validInterval(row) || row.from < min || row.to > max)) throw new Error('Укажите целые границы внутри области задачи.')
  const edges = [...new Set([min, max + 1, ...ordered.flatMap((row) => [row.from, row.to + 1]), ...submitted.flatMap((row) => [row.from, row.to + 1])])].sort((a, b) => a - b)
  const gaps: Span[] = [], overlaps: Span[] = [], wrong: Span[] = []
  for (let i = 0; i < edges.length - 1; i++) {
    const span = { from: edges[i], to: edges[i + 1] - 1 }
    const expected = ordered.find((row) => row.from <= span.from && row.to >= span.to)!
    const matching = submitted.filter((row) => row.from <= span.from && row.to >= span.to)
    if (!matching.length) gaps.push(span)
    if (matching.length > 1) overlaps.push(span)
    if (matching.some((row) => row.valid !== expected.valid)) wrong.push(span)
  }
  const missingRepresentatives = submitted.flatMap((row, index) => row.representative === null || !Number.isSafeInteger(row.representative) || row.representative < row.from || row.representative > row.to ? [index] : [])
  return { gaps: merge(gaps), overlaps: merge(overlaps), wrong: merge(wrong), missingRepresentatives }
}
