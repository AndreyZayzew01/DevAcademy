import {test, expect} from '@playwright/test'
import {createServer} from 'node:http'
import {once} from 'node:events'

for (const mode of ['invalid','broken','fixed']) {
  test('net23 · диагностика оформления · '+mode, async ({page}) => {
    const orders: string[] = []
    const server = createServer(async (req,res) => {
      if (req.url === '/orders' && req.method === 'POST') {
        let body = ''
        for await (const part of req) body += part
        orders.push(body)
        res.writeHead(201, {'Content-Type':'application/json'}).end('{"id":71}')
        return
      }
      if (req.url !== '/') return res.writeHead(404).end()
      res.writeHead(200, {'Content-Type':'text/html;charset=utf-8'}).end(`
        <input type="number" min="1" value="${mode === 'invalid' ? 0 : 2}">
        <button>Оформить</button><output></output>
        <script>
          const output = document.querySelector('output')
          function showOrder(result) {
            output.textContent = 'Заказ ' + ${mode === 'broken' ? 'result.order.id' : 'result.id'}
          }
          document.querySelector('button').onclick = async () => {
            const quantity = document.querySelector('input').valueAsNumber
            if (quantity < 1) { output.textContent = 'Введите количество'; return }
            output.textContent = 'Загрузка'
            const response = await fetch('/orders', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({quantity})})
            showOrder(await response.json())
          }
        </script>`)
    })
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Нет HTTP-порта')
      await page.goto('http://127.0.0.1:'+address.port)
      const errors: Error[] = []
      page.on('pageerror', e => errors.push(e))
      const response = mode === 'invalid' ? null : page.waitForResponse(r => r.url().endsWith('/orders') && r.request().method() === 'POST')
      const failure = mode === 'broken' ? page.waitForEvent('pageerror') : null
      await page.getByRole('button').click()
      if (response) {
        const result = await response
        expect(result.status()).toBe(201)
        expect(await result.json()).toEqual({id:71})
      }
      if (failure) expect((await failure).stack).toContain('showOrder')
      await expect(page.locator('output')).toHaveText({invalid:'Введите количество',broken:'Загрузка',fixed:'Заказ 71'}[mode]!)
      expect(orders.map(body=>JSON.parse(body))).toEqual(mode === 'invalid' ? [] : [{quantity:2}])
      expect(errors).toHaveLength(mode === 'broken' ? 1 : 0)
    } finally {
      server.close()
      server.closeAllConnections()
    }
  })
}
