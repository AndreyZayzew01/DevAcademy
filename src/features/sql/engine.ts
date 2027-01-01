import { PGlite } from '@electric-sql/pglite'
import { dataset, seed } from './data'
import { cap, compare, diagnose, limits, type RequestSQL, type Reply } from './check'
import { tasks } from './tasks'
const prefix = 'DECLARE answer NO SCROLL CURSOR FOR '
const parsers = Object.fromEntries(
  [20, 1700, 1082, 1114, 1184].map((oid) => [oid, (s: string) => s]),
)
export async function prepare() {
  const db = new PGlite()
  await db.waitReady
  const database = await db.query<{ name: string }>('SELECT quote_ident(current_database()) AS name')
  await db.exec(`REVOKE CREATE ON SCHEMA public FROM PUBLIC;
    REVOKE TEMP ON DATABASE ${database.rows[0].name} FROM PUBLIC;`)
  for (let i = 0; i < 6; i++) {
    const schema = 'sample' + i
    await db.exec(`
      CREATE ROLE reader${i};
      CREATE SCHEMA ${schema};
      SET search_path TO ${schema};
      ${seed(dataset(i >= 3, i % 3))}
      GRANT USAGE ON SCHEMA ${schema} TO reader${i};
      GRANT SELECT ON ALL TABLES IN SCHEMA ${schema} TO reader${i};
    `)
  }
  async function read(i: number, sql: string) {
    await db.exec(
      'BEGIN READ ONLY; SET LOCAL ROLE reader' + i + '; SET LOCAL search_path TO sample' + i + ';',
    )
    try {
      // Extended protocol parses one statement. PostgreSQL restricts cursor bodies to queries.
      await db.query(prefix + sql)
      const r = await db.query<unknown[]>('FETCH ' + (limits.rows + 1) + ' FROM answer', [], {
        rowMode: 'array',
        parsers,
      })
      // Bound the data transferred to React, including unusually wide rows.
      let size = 0
      for (const row of r.rows) {
        size += JSON.stringify(row, (_, v) => typeof v === 'bigint' ? String(v) : v).length
        if (size > limits.output || r.fields.length * r.rows.length > limits.cells)
          throw new RangeError('Слишком большой результат. Сократите число полей или размер значений.')
      }
      return cap({ fields: r.fields, rows: r.rows })
    } finally {
      await db.exec('ROLLBACK')
      await db.exec('DISCARD ALL')
    }
  }
  async function run({ id, sql, task, check }: RequestSQL): Promise<Reply> {
    const base = task === 4 ? 3 : 0
    let result
    const start = performance.now()
    let ms
    for (let j = 0; j < (check ? 3 : 1); j++) {
      try {
        const actual = await read(base + j, sql)
        if (!j) {
          result = actual
          ms = Math.round(performance.now() - start)
        }
        if (check) {
          const mismatch = compare(actual, await read(base + j, tasks[task].answer), task)
          if (mismatch)
            return {
              id,
              result,
              ms,
              message: j
                ? 'Открытая проверка пройдена, дополнительный набор — нет. Проверьте граничные случаи и зависимость от конкретных данных.'
                : mismatch,
            }
        }
      } catch (error) {
        if (error instanceof RangeError) return { id, message: error.message }
        const e = error as { message: string; code: string; position?: string }
        return {
          id,
          result,
          ms,
          message: (j ? 'Ошибка на дополнительном наборе. ' : '') + diagnose(e.code),
          raw: e.message,
          pos: e.position ? Math.max(0, Number(e.position) - prefix.length - 1) : undefined,
        }
      }
    }
    return {
      id,
      result,
      ms,
      ok: true,
      message: check
        ? 'Решение успешно проверено на трёх наборах.'
        : 'Запрос выполнен без проверки решения.',
    }
  }
  return { run, close: () => db.close() }
}
