export type Table = {
  name: string
  info: string
  columns: string[]
  rows: (string | number | null)[][]
}
export function dataset(shop: boolean, variant = 0): Table[] {
  const n = variant * 100
  if (shop)
    return [
      {
        name: 'users',
        info: 'Покупатели. Имя может совпадать.',
        columns: ['id integer PRIMARY KEY', 'name text NOT NULL', 'city text'],
        rows: [
          [1 + n, 'Андрей', null],
          [2 + n, 'Иван', 'Омск'],
          [3 + n, 'Максим', 'Пермь'],
          [4 + n, 'Алексей', null],
          [5 + n, 'Иван', 'Тула'],
        ],
      },
      {
        name: 'orders',
        info: 'Заказы покупателей. Одна строка на заказ.',
        columns: [
          'id integer PRIMARY KEY',
          'user_id integer NOT NULL REFERENCES users(id)',
          'amount numeric(18,2) NOT NULL',
        ],
        rows:
          variant === 2
            ? []
            : [
                [101, 1 + n, 1500],
                [102, 3 + n, 2700],
                [103, 1 + n, 900],
                [104, variant ? 2 + n : 5, 300],
              ],
      },
    ]
  const names = variant
    ? ['Ада', 'Лев', 'Лев', 'Ева', 'Ян']
    : ['Анна', 'Борис', 'Анна', 'Вера', 'Илья']
  const payments = [
    [1, 11, '1000.00', 'done', 1],
    [2, 11, '1000.01', 'done', 3],
    [3, 12, '2300.00', 'pending', 4],
    [4, 13, '4500.00', 'cancelled', 5],
    [5, 11, '1000.01', 'done', 5],
    [6, 14, '1250.00', 'done', 5],
    [7, 13, '990.00', 'done', 2],
  ]
  if (variant) payments.push([8, 12, '1100.50', 'done', 6], [9, 13, '999.99', 'done', 6])
  if (variant === 2) payments.splice(0, payments.length)
  return [
    {
      name: 'clients',
      info: 'Клиенты банка. Город может быть неизвестен.',
      columns: ['id integer PRIMARY KEY', 'name text NOT NULL', 'city text'],
      rows: names.map((v, i) => [n + i + 1, v, i % 2 ? 'Омск' : null]),
    },
    {
      name: 'accounts',
      info: 'Счета клиентов и валюта счёта.',
      columns: [
        'id integer PRIMARY KEY',
        'client_id integer NOT NULL REFERENCES clients(id)',
        'currency text NOT NULL',
      ],
      rows: [
        [11 + n, 1 + n, 'RUB'],
        [12 + n, 1 + n, 'RUB'],
        [13 + n, 2 + n, 'RUB'],
        [14 + n, 3 + n, 'USD'],
        [15 + n, 4 + n, 'RUB'],
      ],
    },
    {
      name: 'transfers',
      info: 'Исходящие переводы в валюте счёта. done — завершён, pending — в работе, cancelled — отменён.',
      columns: [
        'id integer PRIMARY KEY',
        'account_id integer NOT NULL REFERENCES accounts(id)',
        'amount numeric(18,2) NOT NULL',
        'status text NOT NULL',
        'created_at timestamp NOT NULL',
      ],
      rows: payments.map(([id, a, sum, state, d]) => [
        Number(id) + n,
        Number(a) + n,
        sum,
        state,
        '2026-01-0' + d + ' 12:00:00',
      ]),
    },
    {
      name: 'transfer_status_history',
      info: 'Смена статуса. Чем больше id, тем позже запись.',
      columns: [
        'id integer PRIMARY KEY',
        'transfer_id integer NOT NULL REFERENCES transfers(id)',
        'status text NOT NULL',
      ],
      rows: payments.flatMap(([id, , , state]) =>
        (state === 'pending' ? ['pending'] : ['pending', state]).map((v, i) => [
          Number(id) * 10 + i,
          Number(id) + n,
          v,
        ]),
      ),
    },
  ]
}
// Only bundled fixtures are converted to DDL. Learner input never enters this path.
export function seed(tables: Table[]) {
  return tables
    .map(
      (t) =>
        'CREATE TABLE ' +
        t.name +
        ' (' +
        t.columns.join(',') +
        ');' +
        (t.rows.length
          ? 'INSERT INTO ' +
            t.name +
            ' VALUES ' +
            t.rows
              .map(
                (row) =>
                  '(' +
                  row
                    .map((v) =>
                      typeof v === 'string' ? "'" + v.replaceAll("'", "''") + "'" : String(v),
                    )
                    .join(',') +
                  ')',
              )
              .join(',') +
            ';'
          : ''),
    )
    .join('\n')
}
