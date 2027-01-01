// npm run build -- --base /DevAcademy/ && node scripts/sql-113-check.mjs
import { preview } from 'vite'
import { chromium, firefox, webkit, expect } from '@playwright/test'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const base = '/DevAcademy/'
async function memory(b) {
  if (process.platform !== 'win32' || b.browserType() !== chromium) return
  const c = await b.newBrowserCDPSession()
  const { processInfo } = await c.send('SystemInfo.getProcessInfo')
  await c.detach()
  const ids = processInfo.filter((x) => x.type === 'renderer').map((x) => Number(x.id))
  if (!ids.length) return
  return Number(
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      '(Get-Process -Id ' +
        ids.join(',') +
        ' -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum',
    ]).toString(),
  )
}
function sizes(dir, files) {
  const group = files.map((f) => readFileSync(join(dir, f)))
  return [
    group.reduce((n, x) => n + x.length, 0),
    group.reduce((n, x) => n + gzipSync(x).length, 0),
  ]
}
async function audit(dir, root, types) {
  const server = await preview({
    configFile: false,
    base: root,
    build: { outDir: dir },
    preview: { host: '127.0.0.1', port: 4291, strictPort: true },
  })
  const home = 'http://127.0.0.1:4291' + root
  console.log(
    'dist bytes',
    dir,
    readdirSync(dir, { recursive: true }).reduce((n, f) => {
      const s = statSync(join(dir, f))
      return n + (s.isFile() ? s.size : 0)
    }, 0),
  )
  try {
    for (const type of types) {
      let b
      try {
        b = await type.launch()
        console.log(type.name(), b.version())
        const p = await b.newPage()
        const paths = new Set()
        p.on('response', (r) => {
          const u = new URL(r.url())
          if (u.pathname.startsWith(root) && r.status() === 200 && u.pathname.includes('/assets/'))
            paths.add(u.pathname.slice(root.length))
        })
        p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 160)))
        await p.goto(home)
        await p.waitForLoadState('networkidle')
        console.log('home bytes raw/gzip', sizes(dir, ['index.html', ...paths]), [...paths])
        assert(![...paths].some((x) => /\.wasm|pglite|worker|codemirror/i.test(x)))
        if (root === '/') continue
        const common = new Set(paths)
        console.log('home RSS', await memory(b))
        await p.addInitScript(() => {
          const W = window.Worker
          window.metrics = []
          window.Worker = class extends W {
            constructor(...args) {
              super(...args)
              const start = performance.now()
              this.addEventListener('message', ({ data }) =>
                window.metrics.push([data.id, Math.round(performance.now() - start), data.ms]),
              )
            }
          }
        })
        const ready = () =>
          expect(p.locator('.sql-status')).toHaveText('База готова', { timeout: 60000 })
        const url = home + 'playground/sql'
        const start = Date.now()
        await p.goto(url)
        await ready()
        console.log('first page ms', Date.now() - start, 'RSS', await memory(b))
        const sql = [...paths].filter((x) => !common.has(x))
        console.log('SQL raw/gzip', sizes(dir, sql), sql)
        assert(sql.some((x) => x.endsWith('.wasm')))
        const editor = p.locator('.cm-content')
        const run = p.getByRole('button', { name: 'Выполнить', exact: true })
        await editor.click()
        await editor.press('ControlOrMeta+a')
        await p.keyboard.insertText('SELECT id, name FROM clients')
        await p.getByRole('button', { name: 'Проверить решение' }).click()
        await expect(p.getByText(/Решение успешно проверено/)).toBeVisible()
        for (let i = 0; i < 3; i++) {
          await run.click()
          await expect(p.getByText(/Запрос выполнен без/)).toBeVisible()
        }
        await p.getByText('Сбросить учебную базу').click()
        await ready()
        await editor.click()
        await editor.press('ControlOrMeta+a')
        await p.keyboard.insertText('SELECT pg_sleep(12)')
        await run.click()
        await p.getByText('Остановить', { exact: true }).click()
        await ready()
        console.log('worker [id,elapsed,query]', await p.evaluate(() => window.metrics))
        await p.goto(home)
        const second = Date.now()
        await p.goto(url)
        await editor.waitFor()
        console.log('reopen editor ms', Date.now() - second)
        await ready()
        console.log('reopen ready ms', Date.now() - second)
        await p.context().setOffline(true)
        await p.getByText('Восстановить исходный запрос').click()
        await run.click()
        await expect(p.getByText(/Запрос выполнен без/)).toBeVisible()
        console.log('offline query OK')
        try {
          await p.reload({ timeout: 12000 })
          await expect(p.locator('.sql-status')).toHaveText('База готова', { timeout: 12000 })
          console.log('offline reload OK')
        } catch {
          console.log('offline reload unavailable')
        }
      } catch (e) {
        console.error('FAILED', type.name(), e.message.slice(0, 700))
        process.exitCode = 1
      } finally {
        await b?.close()
      }
    }
  } finally {
    await server.close()
  }
}
if (process.env.SQL_BASELINE) await audit(process.env.SQL_BASELINE, '/', [chromium])
await audit(process.env.SQL_DIST || 'dist', base, [chromium, firefox, webkit])
