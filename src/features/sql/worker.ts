import { prepare } from './engine'
import type { RequestSQL, Reply } from './check'
const send = (reply: Reply) => self.postMessage(reply)
prepare()
  .then((db) => {
    self.onmessage = async ({ data }: MessageEvent<RequestSQL>) => {
      try {
        send(await db.run(data))
      } catch {
        send({ id: -1, message: 'Сбой обработки результата.' })
      }
    }
    send({ id: 0, message: 'База готова' })
  })
  .catch((e) => send({ id: -1, message: 'Ошибка загрузки базы. ' + String(e).slice(0, 200) }))
