export function Grid({ headers, rows }: { headers: string[]; rows: unknown[][] }) {
  return (
    <div className="sql-scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>
                  {v === null ? (
                    <em>NULL</em>
                  ) : v === '' ? (
                    <em>«»</em>
                  ) : typeof v === 'object' ? (
                    JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? String(x) : x))
                  ) : (
                    String(v)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
