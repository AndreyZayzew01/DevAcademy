import { useState } from 'react'
import {
  Database,
  Play,
  CheckCheck,
  Square,
  History,
  Lightbulb,
  RotateCcw,
  Expand,
  Table2,
} from 'lucide-react'
import { Button, Select } from '@/shared/ui'
import { tasks } from './tasks'
import { dataset } from './data'
import { Grid } from './Grid'
import { Editor } from './Editor'
import { useEngine } from './useEngine'
import { limits, type Reply } from './check'
import { assistance, load, record, save, type Draft } from './storage'
import './sql.css'
export default function SqlPlayground() {
  const [task, choose] = useState(0),
    [drafts, setDrafts] = useState(() => tasks.map((_, i) => load(i)))
  const [reply, show] = useState<Reply>(),
    [log, history] = useState(false),
    [solution, reveal] = useState(false),
    [wide, expand] = useState(false)
  const [failed, warn] = useState(false)
  const d = drafts[task],
    t = tasks[task]
  function patch(change: Partial<Draft>) {
    const next = { ...d, ...change }
    warn(!save(task, next))
    setDrafts((ds) => ds.map((x, i) => (i === task ? next : x)))
  }
  function edit(sql: string) {
    if (sql !== d.sql) {
      patch({ sql })
      show(undefined)
    }
  }
  const engine = useEngine((r, q) => {
    const help = assistance(d, !!r.ok && q.check)
    const feedback = (q.check ? 'Проверка' : 'Запуск') + ' · ' + r.message
    patch({
      last: r.result ? q.sql : d.last,
      history: record(d, { time: new Date().toLocaleString('ru-RU'), feedback, sql: q.sql, help }),
    })
    show(
      q.sql === d.sql
        ? { ...r, message: r.message + (r.ok && q.check ? ' ' + help + '.' : '') }
        : {
            id: q.id,
            message: 'Текст изменился. Результат предыдущего запроса сохранён в истории.',
          },
    )
  })
  const busy = engine.state === 'busy',
    ready = engine.state === 'ready',
    manual = engine.state === 'error'
  const valid = ready && !!d.sql.trim() && d.sql.length <= limits.chars
  function run(check: boolean) {
    if (valid) {
      show(undefined)
      engine.run(task, d.sql, check)
    }
  }
  const result = reply?.result
  return (
    <section className="sql-lab">
      <div className="sql-head">
        <div>
          <small>ПРАКТИКУМ · POSTGRESQL</small>
          <h1>SQL-тренажёр</h1>
        </div>
        <label>
          Задание {task + 1} из 6{' '}
          <Select
            aria-label="Задание"
            value={task}
            onChange={(e) => {
              if (busy) engine.reset()
              choose(+e.target.value)
              show(undefined)
              history(false)
              reveal(false)
            }}
          >
            {tasks.map((x, i) => (
              <option key={i} value={i}>
                {i + 1}. {x.title}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <div className="sql-layout">
        <div className="sql-stack" key={task}>
          <article>
            <small>
              {task === 4 ? 'ИНТЕРНЕТ-МАГАЗИН' : 'TESTING BANK'} ·{' '}
              {String(task + 1).padStart(2, '0')}
            </small>
            <h2>{t.title}</h2>
            <p>{t.goal}</p>
            <div className="sql-info">
              <b>Формат результата</b>
              <div>{t.format}</div>
            </div>
            {d.hints > 0 &&
              t.hints.slice(0, d.hints).map((h, i) => (
                <p key={i}>
                  <b>Подсказка {i + 1}.</b> {h}
                </p>
              ))}
            <div className="sql-actions">
              {d.hints < 3 && (
                <Button onClick={() => patch({ hints: d.hints + 1 })}>
                  <Lightbulb size={16} />
                  Подсказка {d.hints + 1}/3
                </Button>
              )}
              <Button
                variant="plain"
                onClick={() => {
                  if (!solution) patch({ seen: true })
                  reveal(!solution)
                }}
              >
                {solution ? 'Скрыть решение' : 'Показать решение'}
              </Button>
            </div>
            {solution && (
              <>
                <pre>{t.answer}</pre>
                <p>{t.why}</p>
                <p>Просмотрено решение. Автозачёта нет.</p>
              </>
            )}
          </article>
          <article>
            <h3>
              <Database size={17} />
              Структура и исходные данные
            </h3>
            {dataset(task === 4).map((x) => (
              <details key={x.name}>
                <summary>
                  {x.name} · {x.rows.length}
                </summary>
                <p>{x.info}</p>
                {x.columns.map((c) => (
                  <code key={c}>
                    {c}
                    {/PRIMARY KEY|NOT NULL/.test(c) ? '' : ' · допускает NULL'}
                  </code>
                ))}
                <b>Исходные строки</b>
                <Grid headers={x.columns.map((c) => c.split(' ')[0])} rows={x.rows} />
              </details>
            ))}
            <p className="sql-muted">
              PRIMARY KEY — уникальный ключ без NULL. REFERENCES указывает на связанную таблицу и
              поле. NOT NULL требует значение.
            </p>
          </article>
        </div>
        <div className="sql-stack">
          <article className={wide ? 'sql-wide' : ''}>
            <div className="sql-head">
              <h3>SQL-редактор</h3>
              <Button
                variant="icon"
                aria-label="Изменить высоту редактора"
                onClick={() => expand(!wide)}
              >
                <Expand size={16} />
              </Button>
            </div>
            <div role="status" className="sql-status">
              {manual
                ? 'Движок недоступен. Ручной режим — сверьте текст с решением без автоматической оценки. ' +
                  engine.error
                : busy
                  ? 'Выполняем запрос…'
                  : ready
                    ? 'База готова'
                    : 'Подготавливаем учебную базу данных'}
            </div>
            <Editor key={task} value={d.sql} onChange={edit} run={run} pos={reply?.pos} />
            {failed && (
              <p role="alert">
                Не удалось сохранить данные в браузере. Скопируйте текст до закрытия страницы.
              </p>
            )}
            {d.sql.length > limits.chars && <p>Сократите текст до {limits.chars} символов.</p>}
            <div className="sql-actions">
              <Button disabled={!valid} onClick={() => run(false)}>
                <Play size={15} />
                Выполнить
              </Button>
              <Button variant="primary" disabled={!valid} onClick={() => run(true)}>
                <CheckCheck size={16} />
                Проверить решение
              </Button>
              <Button disabled={!busy} onClick={() => engine.reset()}>
                <Square size={13} />
                Остановить
              </Button>
            </div>
            <p className="sql-muted">
              Один SELECT или WITH · Ctrl / ⌘ + Enter для запуска, с Shift для проверки ·{' '}
              {limits.ms / 1000} с
            </p>
            <div className="sql-actions">
              <Button variant="plain" onClick={() => edit('')}>
                Очистить редактор
              </Button>
              <Button variant="plain" onClick={() => edit(t.start)}>
                Восстановить исходный запрос
              </Button>
              <Button
                variant="plain"
                onClick={() => {
                  show(undefined)
                  engine.reset()
                }}
              >
                <RotateCcw size={14} />
                {manual ? 'Повторить загрузку' : 'Сбросить учебную базу'}
              </Button>
            </div>
          </article>
          <article aria-live="polite">
            <div className="sql-head">
              <h3>
                <Table2 size={17} />
                Результат
              </h3>
              <Button aria-expanded={log} onClick={() => history(!log)}>
                <History size={15} />
                История попыток ({d.history.length})
              </Button>
            </div>
            {log && (
              <div className="sql-log">
                {d.last && (
                  <Button onClick={() => edit(d.last)}>Вернуть последний успешный запрос</Button>
                )}
                {d.history.map((a, i) => (
                  <div key={i}>
                    <small>
                      {a.time} · {a.help}
                    </small>
                    <pre>{a.sql}</pre>
                    <p>{a.feedback}</p>
                    <Button
                      onClick={() => {
                        edit(a.sql)
                        history(false)
                      }}
                    >
                      В редактор
                    </Button>
                  </div>
                ))}
                {d.history.length > 0 && (
                  <Button onClick={() => patch({ history: [], last: '' })}>
                    Очистить историю задания
                  </Button>
                )}
              </div>
            )}
            {!reply ? (
              <p className="sql-muted">
                {busy
                  ? 'Ожидаем ответ…'
                  : 'Здесь появятся строки запроса. Выполнение не засчитывает решение.'}
              </p>
            ) : (
              <>
                <div className={'sql-info ' + (reply.ok ? '' : 'sql-error')}>
                  {reply.message}
                  {reply.pos !== undefined && ' Позиция ' + (reply.pos + 1) + '.'}
                </div>
                {reply.raw && (
                  <details>
                    <summary>Сообщение PostgreSQL</summary>
                    <pre>{reply.raw}</pre>
                  </details>
                )}
                {result && (
                  <>
                    <p>
                      Строк{result.cut ? ' больше ' : ': '}
                      {result.cut ? limits.rows : result.rows.length} · {reply.ms} мс{' '}
                      {result.cut ? '· показаны первые ' + limits.rows : ''}
                    </p>
                    <Grid headers={result.fields.map((f) => f.name)} rows={result.rows} />
                  </>
                )}
              </>
            )}
          </article>
          <p className="sql-muted">
            Экспериментальные задания не влияют на прогресс QA. Черновики хранятся в этом браузере.
          </p>
        </div>
      </div>
    </section>
  )
}
