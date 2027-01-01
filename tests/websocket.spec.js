import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { WebSocketServer } from 'ws'

test('net20 · потеря ACK, повтор команды и восстановление истории', async ({ page }) => {
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<title>Чат R</title><ul></ul>')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const wss = new WebSocketServer({
    server, path: '/chat', maxPayload: 4096,
    verifyClient: info => info.origin === origin,
    handleProtocols: offered => offered.has('chat.v2') && 'chat.v2'
  })
  const history = []
  const log = []
  wss.on('connection', socket => {
    socket.on('message', data => {
      const msg = JSON.parse(data.toString())
      log.push(msg.type)
      if (msg.room !== 'R') return socket.close(1008)
      if (msg.type === 'resume') {
        const events = history.filter(e => e.seq > msg.after)
        return socket.send(JSON.stringify({ type: 'history', events }))
      }
      if (msg.type !== 'send') return socket.close(1008)
      const prior = history.find(e => e.clientId === msg.clientId)
      if (!prior) {
        history.push({ ...msg, seq: history.length + 1 })
        return socket.terminate()
      }
      if (prior.text !== msg.text) return socket.send(JSON.stringify({ type: 'conflict' }))
      socket.send(JSON.stringify({ type: 'ack', clientId: msg.clientId, seq: prior.seq }))
    })
  })
  try {
    await page.goto(origin)
    const trace = await page.evaluate(async () => {
      const connect = () => new WebSocket('ws://' + location.host + '/chat', 'chat.v2')
      const waitFor = (socket, type) => new Promise((resolve, reject) => {
        const ok = event => { socket.removeEventListener('close', failed); resolve(event) }
        const failed = event => reject(new Error('Канал закрылся раньше ' + type + ': ' + event.code))
        socket.addEventListener(type, ok, { once: true })
        if (type !== 'close') socket.addEventListener('close', failed, { once: true })
      })
      const cmd = { type: 'send', room: 'R', clientId: 'c7', text: 'Готово' }
      const first = connect()
      const early = []
      first.onmessage = event => early.push(event.data)
      await waitFor(first, 'open')
      const dropped = waitFor(first, 'close')
      first.send(JSON.stringify(cmd))
      const loss = await dropped
      const second = connect()
      await waitFor(second, 'open')
      const exchange = async request => {
        const next = waitFor(second, 'message')
        second.send(JSON.stringify(request))
        return JSON.parse((await next).data)
      }
      const ack = await exchange(cmd)
      const conflict = await exchange({ ...cmd, text: 'Другая команда' })
      const replay = await exchange({ type: 'resume', room: 'R', after: 0 })
      for (const event of replay.events) {
        const li = document.createElement('li')
        li.textContent = event.text
        document.querySelector('ul').append(li)
      }
      const tail = await exchange({ type: 'resume', room: 'R', after: 1 })
      const closed = waitFor(second, 'close')
      second.close(1000)
      return { early, loss: loss.code, protocol: second.protocol, ack, conflict,
        replay, tail, end: (await closed).code }
    })
    expect(log).toEqual(['send', 'send', 'send', 'resume', 'resume'])
    expect(history).toEqual([{ type: 'send', room: 'R', clientId: 'c7', text: 'Готово', seq: 1 }])
    expect(trace).toEqual({
      early: [], loss: 1006, protocol: 'chat.v2',
      ack: { type: 'ack', clientId: 'c7', seq: 1 }, conflict: { type: 'conflict' },
      replay: { type: 'history', events: history }, tail: { type: 'history', events: [] }, end: 1000
    })
    await expect(page.getByRole('listitem')).toHaveText(['Готово'])
  } finally {
    for (const socket of wss.clients) socket.terminate()
    wss.close()
    await new Promise(resolve => server.close(resolve))
  }
})
