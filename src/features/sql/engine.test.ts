// @vitest-environment node
import { prepare } from './engine'
import { tasks } from './tasks'
it('PGlite · эталоны, эквивалентные запросы, типы, изоляция и восстановление', async () => {
  const db = await prepare()
  const run = (sql: string, task = 0, check = false) => db.run({ id: 1, sql, task, check })
  try {
    for (const [i, t] of tasks.entries()) expect((await run(t.answer, i, true)).ok).toBe(true)
    expect(
      (
        await run(
          'select id,name from users where not exists (select from orders where orders.user_id=users.id)',
          4,
          true,
        )
      ).ok,
    ).toBe(true)
    expect((await run('select id,name from clients where id<=5', 0, true)).message).toMatch(
      /дополнительный/,
    )
    for (const sql of [
      'delete from clients',
      'select 1; select 2',
      'with x as (delete from clients returning *) select * from x',
      'select * from sample1.clients',
      'select * from orders',
      'selekt 1',
    ])
      expect((await run(sql)).raw).toBeTruthy()
    expect((await run('select * from clients')).result?.rows).toHaveLength(5)
    expect((await run("select repeat('x',1000001)")).message).toMatch(/большой результат/)
    expect((await run('select * from generate_series(1,502)', 0, true)).message).toMatch(/лимит/)
    expect(
      (
        await run(
          "select 9007199254740993::bigint, 10.010::decimal,true,date '2025-01-01', timestamp '2025-01-01 00:00:00.123456',null",
        )
      ).result?.rows[0],
    ).toEqual([
      '9007199254740993',
      '10.010',
      true,
      '2025-01-01',
      '2025-01-01 00:00:00.123456',
      null,
    ])
  } finally {
    await db.close()
  }
}, 60000)
