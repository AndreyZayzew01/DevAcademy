import { test, expect } from '@playwright/test'
import { createServer, request } from 'node:http'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { once } from 'node:events'

type Payment = { eventId: string; type: 'paid'; paymentId: string; amount: number }
const payment: Payment = { eventId: 'E42', type: 'paid', paymentId: 'P7', amount: 1500 }
const raw = JSON.stringify(payment)

async function runLab(check: (lab: {
  post: (attempt: string, body: string, signedBody?: string) => Promise<number>
  inbox: Map<string, { event: Payment; done: boolean }>
  attempts: string[]
  ledger: Payment[]
  processPending: () => void
}) => Promise<void>, loseFirstAck = false) {
  const key = randomBytes(32)
  const attempts: string[] = []
  const inbox = new Map<string, { event: Payment; done: boolean }>()
  const ledger: Payment[] = []
  const server = createServer(async (req, res) => {
    const reply = (code: number) => res.writeHead(code).end()
    if (req.method !== 'POST' || req.url !== '/hooks/payments') return reply(404)
    attempts.push(String(req.headers['x-attempt-id']))
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 4096) return reply(413)
      chunks.push(chunk)
    }
    const bytes = Buffer.concat(chunks)
    const signature = req.headers['x-signature']
    const expected = createHmac('sha256', key).update(bytes).digest()
    if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/.test(signature)
      || !timingSafeEqual(Buffer.from(signature, 'hex'), expected)) return reply(403)
    let event: Payment
    try { event = JSON.parse(bytes.toString('utf8')) } catch { return reply(400) }
    if (!event || typeof event.eventId !== 'string' || !event.eventId ||
        typeof event.paymentId !== 'string' || !event.paymentId ||
        event.type !== 'paid' || !Number.isSafeInteger(event.amount) || event.amount <= 0) return reply(400)
    const prior = inbox.get(event.eventId)
    if (prior) return reply(prior.event.paymentId === event.paymentId &&
      prior.event.amount === event.amount ? 200 : 409)
    inbox.set(event.eventId, { event, done: false })
    if (loseFirstAck) {
      loseFirstAck = false
      res.destroy()
      return
    }
    reply(202)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Нет HTTP-порта')
    const post = (attempt: string, body: string, signedBody = body) => new Promise<number>((resolve, reject) => {
      const req = request({
        hostname: '127.0.0.1', port: address.port, method: 'POST', path: '/hooks/payments',
        agent: false,
        headers: {
          'Content-Type': 'application/json', 'X-Attempt-Id': attempt,
          'X-Signature': createHmac('sha256', key).update(signedBody, 'utf8').digest('hex')
        }
      }, response => {
        response.resume()
        response.once('end', () => resolve(response.statusCode!))
      })
      req.once('error', reject)
      req.end(body)
    })
    function processPending() {
      for (const row of inbox.values()) {
        if (row.done) continue
        const prior = ledger.find(p => p.paymentId === row.event.paymentId && p.type === row.event.type)
        if (!prior) ledger.push(row.event)
        else if (prior.amount !== row.event.amount) throw new Error('Конфликт суммы платежа')
        row.done = true
      }
    }
    await check({ post, inbox, attempts, ledger, processPending })
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
}

test('net22 · потеря ACK после приёма и повтор той же команды', async () => {
  await runLab(async ({ post, inbox, ledger, attempts, processPending }) => {
    await expect(post('D1', raw)).rejects.toMatchObject({ code: 'ECONNRESET' })
    expect(inbox.get('E42')?.done).toBe(false)
    expect(await post('D2', raw)).toBe(200)
    expect(attempts).toEqual(['D1', 'D2'])
    expect(inbox.size).toBe(1)
    expect(ledger).toHaveLength(0)
    processPending()
    processPending()
    expect(ledger).toEqual([payment])
    expect(inbox.get('E42')?.done).toBe(true)
  }, true)
})

test('net22 · подпись исходных байтов и конфликт принятого события', async () => {
  await runLab(async ({ post, inbox, ledger, processPending }) => {
    const spaced = raw.replace('{', '{ ')
    expect(await post('D1', spaced, raw)).toBe(403)
    expect(inbox.size).toBe(0)
    expect(await post('D2', spaced)).toBe(202)
    expect(await post('D3', JSON.stringify({ ...payment, amount: 2000 }))).toBe(409)
    expect(inbox.size).toBe(1)
    expect(inbox.get('E42')?.event).toEqual(payment)
    expect(ledger).toHaveLength(0)
    processPending()
    expect(ledger).toEqual([payment])
  })
})

test('net22 · разные идентификаторы событий одной операции', async () => {
  await runLab(async ({ post, inbox, ledger, processPending }) => {
    const second = JSON.stringify({ ...payment, eventId: 'E43' })
    expect(await Promise.all([post('D1', raw), post('D2', second)])).toEqual([202, 202])
    expect(inbox.size).toBe(2)
    processPending()
    expect(ledger).toHaveLength(1)
    expect(ledger[0]).toMatchObject({ paymentId: 'P7', type: 'paid', amount: 1500 })
    expect([...inbox.values()].every(row => row.done)).toBe(true)
  })
})
