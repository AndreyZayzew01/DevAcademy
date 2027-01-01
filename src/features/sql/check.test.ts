import { compare, cap, limits, type Result } from './check'
import { assistance, load, save, record } from './storage'
function result(rows: unknown[][], types = [23], names = ['id']): Result {
  return { rows, fields: types.map((dataTypeID, i) => ({ name: names[i], dataTypeID })) }
}
it('сохраняет кратность и учитывает порядок только для ленты', () => {
  const a = result([[1], [1], [2]]),
    b = result([[1], [2], [1]])
  expect(compare(a, b, 0)).toBe('')
  expect(compare(a, b, 3)).toMatch(/порядок/)
  expect(compare(result([[1], [2], [2]]), a, 0)).toMatch(/дубликаты/)
})
it('различает NULL, пустой текст, тип, порядок и заголовок', () => {
  expect(compare(result([[null]], [25]), result([['']], [25]), 0)).not.toBe('')
  expect(compare(result([], [25, 23]), result([], [23, 25]), 0)).toMatch(/порядок/)
  expect(compare(result([]), result([], [23], ['customer_id']), 1)).toMatch(/заголовки/)
  expect(compare(result([[true]], [16]), result([['true']], [25]), 0)).not.toBe('')
})
it('сохраняет точность и не принимает усечённое решение', () => {
  const a = result([['9007199254740993.010']], [1700])
  expect(compare(a, result([['9007199254740993.01']], [1700]), 0)).toBe('')
  expect(compare(a, result([['9007199254740993.02']], [1700]), 0)).not.toBe('')
  const big = cap(result(Array(limits.rows + 1).fill([1])))
  expect(big.rows).toHaveLength(limits.rows)
  expect(compare(big, big, 0)).toMatch(/лимит/)
})
it('разделяет черновики, ограничивает историю, учитывает помощь', () => {
  const d = load(0)
  d.sql = 'SELECT 9'
  expect(assistance(d, true)).toMatch(/самостоятельно/)
  d.hints = 2
  expect(assistance(d, true)).toMatch(/подсказка/)
  d.seen = true
  expect(assistance(d, true)).toMatch(/после просмотра/)
  for (let i = 0; i < 24; i++)
    d.history = record(d, { sql: String(i), time: '', help: '', feedback: '' })
  expect(save(0, d)).toBe(true)
  expect(load(0)).toEqual(d)
  expect(load(1).sql).not.toBe(d.sql)
  expect(d.history).toHaveLength(20)
  expect(d.history[0].sql).toBe('23')
})
it('при исчерпании квоты оставляет черновик в памяти', () => {
  const d = load(1)
  d.sql = 'SELECT 42'
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('quota', 'QuotaExceededError')
  })
  try {
    expect(save(1, d)).toBe(false)
    expect(d.sql).toBe('SELECT 42')
  } finally {
    write.mockRestore()
  }
})
