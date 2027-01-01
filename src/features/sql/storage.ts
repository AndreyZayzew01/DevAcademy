import { limits } from './check'
import { tasks } from './tasks'
export type Attempt = { sql: string; time: string; feedback: string; help: string }
export type Draft = { sql: string; last: string; hints: number; seen: boolean; history: Attempt[] }
const key = (i: number) => 'sql-playground.v1.' + i
export function load(i: number): Draft {
  const blank = { sql: tasks[i].start, last: '', hints: 0, seen: false, history: [] }
  try {
    const d = JSON.parse(localStorage.getItem(key(i)) || 'null')
    if (
      d &&
      typeof d.sql === 'string' &&
      typeof d.last === 'string' &&
      Number.isInteger(d.hints) &&
      d.hints >= 0 &&
      d.hints <= 3 &&
      typeof d.seen === 'boolean' &&
      Array.isArray(d.history) &&
      d.history.every((a: Attempt) =>
        ['sql', 'time', 'feedback', 'help'].every((k) => typeof a[k as keyof Attempt] === 'string'),
      )
    )
      return { ...d, history: d.history.slice(0, limits.history) }
  } catch {
    /* The first write reports unavailable storage. */
  }
  return blank
}
export function save(i: number, d: Draft) {
  try {
    localStorage.setItem(key(i), JSON.stringify(d))
    return true
  } catch {
    return false
  }
}
export function assistance(d: Draft, passed: boolean) {
  return d.seen
    ? passed
      ? 'Решено после просмотра решения'
      : 'Просмотрено решение'
    : d.hints
      ? 'Использована подсказка ' + d.hints
      : passed
        ? 'Решено самостоятельно'
        : 'Без помощи'
}
export function record(d: Draft, a: Attempt) {
  return [a, ...d.history].slice(0, limits.history)
}
