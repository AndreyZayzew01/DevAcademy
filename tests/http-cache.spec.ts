import { createServer } from 'node:http'
import { test, expect } from '@playwright/test'

test('net18 · проверка копии и смена цены на одном источнике', async ({ page }) => {
  let version = '"a"'
  const log: [string | undefined, number][] = []
  const server = createServer((request, response) => {
    if (request.url !== '/price') {
      response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Shop</title>')
      return
    }
    const condition = request.headers['if-none-match']
    const status = condition === version ? 304 : 200
    log.push([condition, status])
    response.writeHead(status, { 'Cache-Control': 'no-cache', ETag: version })
    response.end(status === 304 ? undefined : version === '"a"' ? '100' : '120')
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Нет порта HTTP')
    await page.goto('http://127.0.0.1:' + address.port)
    const readPrice = () => page.evaluate(async () => {
      const response = await fetch('/price')
      return [response.status, await response.text()]
    })
    expect(await readPrice()).toEqual([200, '100'])
    expect(await readPrice()).toEqual([200, '100'])
    version = '"b"'
    expect(await readPrice()).toEqual([200, '120'])
    expect(log).toEqual([[undefined, 200], ['"a"', 304], ['"a"', 200]])
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})
