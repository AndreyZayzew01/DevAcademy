export const limits = { rows: 500, ms: 5000, history: 20, chars: 16000, cells: 20000, output: 1000000 }
export type Result = {
  fields: { name: string; dataTypeID: number }[]
  rows: unknown[][]
  cut?: boolean
}
export function cap(r: Result): Result {
  return { ...r, cut: r.rows.length > limits.rows, rows: r.rows.slice(0, limits.rows) }
}
function key(row: unknown[], r: Result) {
  return JSON.stringify(
    row.map((v, i) => {
      if (v === null) return null
      if (r.fields[i].dataTypeID === 1700 && typeof v === 'string' && v.includes('.'))
        return v.replace(/0+$/, '').replace(/\.$/, '')
      return typeof v === 'bigint' ? v.toString() : v
    }),
  )
}
export function compare(got: Result, expected: Result, id: number) {
  if (got.cut || expected.cut) return 'Результат превышает лимит. Полная проверка невозможна.'
  const a = got.fields,
    b = expected.fields
  if (a.length !== b.length)
    return 'Столбцов получено ' + a.length + ', требуется ' + b.length + '.'
  const types = a.map((f) => f.dataTypeID),
    want = b.map((f) => f.dataTypeID)
  if (types.join() !== want.join())
    return types.sort().join() === want.sort().join()
      ? 'Нарушен порядок столбцов.'
      : 'Проверьте типы данных столбцов. Ожидаются исходные типы.'
  if (id === 1 && a.some((f, i) => f.name !== b[i].name))
    return 'Проверьте точные заголовки customer_id и customer_name.'
  const x = got.rows.map((row) => key(row, got)),
    y = expected.rows.map((row) => key(row, expected))
  const counts = new Map<string, number>()
  for (const k of y) counts.set(k, (counts.get(k) ?? 0) + 1)
  let extra = false,
    duplicate = false
  for (const k of x) {
    const left = counts.get(k)
    if (left === undefined) extra = true
    else if (!left) duplicate = true
    else counts.set(k, left - 1)
  }
  const size = 'Получено ' + x.length + ' строк, ожидалось ' + y.length + '. '
  if (duplicate) return size + 'Есть лишние дубликаты.'
  if (extra || x.length !== y.length)
    return (
      size +
      (x.length < y.length ? 'Отсутствуют необходимые строки. ' : 'Проверьте значения. ') +
      [
        'Сохраните всех клиентов.',
        'Не фильтруйте клиентов.',
        'Проверьте статус и границу 1000.',
        'Проверьте оба ключа сортировки.',
        'Какие пользователи сохраняются после соединения?',
        'Проверьте нулевые суммы и повторение переводов при соединении.',
      ][id]
    )
  if (id === 3 && x.some((k, i) => k !== y[i]))
    return 'Нарушен порядок строк. Проверьте направление обоих ключей.'
  return ''
}
export type RequestSQL = { id: number; task: number; sql: string; check: boolean }
export type Reply = {
  id: number
  message: string
  ok?: boolean
  raw?: string
  pos?: number
  result?: Result
  ms?: number
}
export function diagnose(code: string) {
  if (code === '42P01') return 'Таблица не найдена. Сверьте имя со схемой.'
  if (code === '42703') return 'Столбец не найден. Проверьте таблицу и псевдоним.'
  if (code === '42601')
    return 'Синтаксическая ошибка. Допустим один запрос SELECT, в том числе с WITH.'
  if (code?.startsWith('22') || ['42804', '42883'].includes(code))
    return 'Проверьте типы данных, значения и операции.'
  return 'Не удалось выполнить запрос. Проверьте подробности PostgreSQL.'
}
