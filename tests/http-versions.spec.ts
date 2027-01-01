import { test, expect } from '@playwright/test'
import { connect, createServer, type ServerHttp2Stream } from 'node:http2'
import { once } from 'node:events'

test('net19 · второй поток HTTP/2 завершается до первого в одной сессии', async () => {
  const server = createServer()
  const sessions = new Set()
  const paths: string[] = []
  let report: ServerHttp2Stream | undefined
  server.on('stream', (stream, headers) => {
    sessions.add(stream.session)
    paths.push(String(headers[':path']))
    stream.respond({ ':status': 200 })
    if (headers[':path'] === '/report') {
      report = stream
      stream.write('part-')
    } else {
      stream.end('480')
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Нет порта HTTP/2')
  const client = connect('http://127.0.0.1:' + address.port)
  try {
    const order: string[] = []
    function get(path: string) {
      const stream = client.request({ ':method': 'GET', ':path': path })
      const body = new Promise<string>((resolve, reject) => {
        let text = ''
        stream.setEncoding('utf8')
        stream.on('data', chunk => { text += chunk })
        stream.on('end', () => { order.push(path); resolve(text) })
        stream.on('error', reject)
      })
      return { stream, body }
    }
    const first = get('/report')
    await once(first.stream, 'response')
    const second = get('/price')
    expect(await second.body).toBe('480')
    expect(order).toEqual(['/price'])
    expect(first.stream.id).not.toBe(second.stream.id)
    expect(sessions.size).toBe(1)
    expect(paths).toEqual(['/report', '/price'])
    report!.end('done')
    expect(await first.body).toBe('part-done')
    expect(order).toEqual(['/price', '/report'])
  } finally {
    client.destroy()
    server.close()
  }
})
