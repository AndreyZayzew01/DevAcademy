import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'

for (const mode of ['gateway', 'disconnect', 'partial'] as const) {
  test('net24 · стадии запроса · ' + mode, async ({ page }) => {
    const server = createServer((req, res) => {
      if (req.url !== '/probe') {
        res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Network lab</title>')
        return
      }
      if (mode === 'disconnect') return res.destroy()
      if (mode === 'gateway') return res.writeHead(504).end('gateway timeout')
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Length': 100, Connection: 'close' })
      res.end('short')
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Нет порта HTTP')
      const url = 'http://127.0.0.1:' + address.port
      await page.goto(url)
      const events: string[] = []
      page.on('response', r => {
        if (r.url() === url + '/probe') events.push(String(r.status()))
      })
      page.on('requestfailed', r => {
        if (r.url() === url + '/probe') events.push('requestfailed')
      })
      page.on('requestfinished', r => {
        if (r.url() === url + '/probe') events.push('requestfinished')
      })
      const observed = await page.evaluate(async () => {
        let status: number | null = null
        try {
          const response = await fetch('/probe', { cache: 'no-store' })
          status = response.status
          return { status, body: await response.text() }
        } catch {
          return { status, body: null }
        }
      })
      expect(observed).toEqual({
        gateway: { status: 504, body: 'gateway timeout' },
        disconnect: { status: null, body: null },
        partial: { status: 200, body: null }
      }[mode])
      await expect.poll(() => events).toEqual({
        gateway: ['504', 'requestfinished'],
        disconnect: ['requestfailed'],
        partial: ['200', 'requestfailed']
      }[mode])
    } finally {
      server.close()
      server.closeAllConnections()
    }
  })
}
