import { test, expect } from '@playwright/test'
import { createServer, type RequestListener } from 'node:http'
import { once } from 'node:events'

async function withServer(handler: RequestListener, run: (url: string) => Promise<void>) {
  const server = createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Order</title>')
    } else if (req.url === '/favicon.ico') {
      res.writeHead(204).end()
    } else handler(req, res)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Нет порта HTTP')
    await run('http://127.0.0.1:' + address.port)
  } finally {
    const done = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await done
  }
}

test('net21 · EventSource переносит позицию и прекращает повторы после 204', async ({ page }) => {
  const positions: (string | undefined)[] = []
  await withServer((req, res) => {
    if (req.url !== '/events') return res.writeHead(404).end()
    positions.push(req.headers['last-event-id']?.toString())
    if (positions.length >= 3) return res.writeHead(204).end()
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
    if (positions.length === 1) {
      res.write(': keep-alive\nretry: 100\nid: 18\nevent: status\ndata: Собран\n')
      res.end('data: Склад 2\n\ndata: Незавершённый блок\n')
    } else {
      res.end('id: 19\nevent: status\ndata: Передан курьеру\n\n')
    }
  }, async url => {
    await page.goto(url)
    const trace = await page.evaluate(() => new Promise<string[][]>(resolve => {
      const source = new EventSource('/events')
      const events: string[][] = []
      function record(e: MessageEvent) {
        events.push([e.type, e.lastEventId, e.data])
      }
      source.onmessage = record
      source.addEventListener('status', record)
      source.onerror = () => {
        if (source.readyState === EventSource.CLOSED) resolve(events)
      }
    }))
    expect(positions).toEqual([undefined, '18', '19'])
    expect(trace).toEqual([['status', '18', 'Собран\nСклад 2'], ['status', '19', 'Передан курьеру']])
  })
})

test('net21 · короткий опрос, пустой ответ и продолжение длинного опроса', async ({ page }) => {
  let version = 7
  let publish: (() => void) | undefined
  const requests: string[] = []
  await withServer((req, res) => {
    requests.push(req.url!)
    res.setHeader('Cache-Control', 'no-store')
    if (req.url === '/snapshot') return res.end(String(version))
    if (req.url !== '/changes?after=7') return res.writeHead(404).end()
    // Для первого ожидания моделируем истечение срока без реального таймера.
    if (requests.length === 1) return res.writeHead(204).end()
    publish = () => { version++; res.end(String(version)) }
  }, async url => {
    await page.goto(url)
    const pending = page.evaluate(async () => {
      const first = await fetch('/changes?after=7')
      if (first.status !== 204) return 'unexpected'
      return (await fetch('/changes?after=7')).text()
    })
    await expect.poll(() => typeof publish).toBe('function')
    const snapshot = () => page.evaluate(async () => (await fetch('/snapshot')).text())
    expect(await snapshot()).toBe('7')
    publish!()
    expect(await pending).toBe('8')
    expect(await snapshot()).toBe('8')
    expect(requests).toEqual(['/changes?after=7', '/changes?after=7', '/snapshot', '/snapshot'])
  })
})
