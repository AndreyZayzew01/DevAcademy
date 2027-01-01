import { useEffect, useRef, useState } from 'react'
import { limits, type Reply, type RequestSQL } from './check'
export function useEngine(done: (r: Reply, q: RequestSQL) => void) {
  const [state, set] = useState('loading')
  const [error, setError] = useState('')
  const ref = useRef<Worker | null>(null),
    seq = useRef(0),
    pending = useRef<RequestSQL | null>(null),
    timer = useRef(0)
  const handler = useRef(done)
  handler.current = done
  function dispose() {
    clearTimeout(timer.current)
    ref.current?.terminate()
    ref.current = null
    pending.current = null
  }
  function finish(r: Reply) {
    const q = pending.current
    if (!q || q.id !== r.id) return
    pending.current = null
    clearTimeout(timer.current)
    set('ready')
    handler.current(r, q)
  }
  function reset(reason = 'Выполнение отменено.') {
    if (pending.current) finish({ id: pending.current.id, message: reason })
    dispose()
    set('loading')
    setError('')
    function fail(message: string) {
      if (pending.current) finish({ id: pending.current.id, message })
      dispose()
      set('error')
      setError(message)
    }
    try {
      const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      ref.current = w
      timer.current = window.setTimeout(() => fail('Истекло время загрузки.'), 60000)
      w.onerror = w.onmessageerror = () => {
        if (w === ref.current) fail('Ошибка Worker. Перезапустите базу.')
      }
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (w !== ref.current) return
        if (data.id === -1) return fail(data.message)
        if (data.id === 0) {
          clearTimeout(timer.current)
          set('ready')
          return
        }
        finish(data)
      }
    } catch {
      fail('Не удалось создать Worker.')
    }
  }
  useEffect(() => {
    const t = setTimeout(() => reset(), 0)
    return () => {
      clearTimeout(t)
      dispose()
    }
  }, [])
  function run(task: number, sql: string, check: boolean) {
    if (!ref.current || pending.current || state !== 'ready') return
    const q = { task, sql, check, id: ++seq.current }
    pending.current = q
    set('busy')
    timer.current = window.setTimeout(
      () => reset('Превышено время выполнения. Восстанавливаем базу.'),
      limits.ms,
    )
    ref.current.postMessage(q)
  }
  return { state, error, reset, run }
}
