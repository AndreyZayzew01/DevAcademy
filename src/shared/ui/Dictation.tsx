import { Mic, Square } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from './Controls'
import './dictation.css'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: (event: { results: SpeechRecognitionResultList }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
  onstart: () => void
}

type Constructor = new () => Recognition
const errors: Record<string, string> = {
  'not-allowed': 'Разрешите доступ к микрофону в настройках сайта.',
  'service-not-allowed': 'Браузер запретил распознавание речи.',
  'audio-capture': 'Проверьте, подключён ли микрофон и доступен ли он браузеру.',
  'no-speech': 'Не удалось услышать речь. Попробуйте ещё раз.',
  network: 'Сервис распознавания недоступен. Проверьте соединение или продолжите вручную.',
  'language-not-supported': 'Браузер не поддерживает диктовку на русском языке.',
}

let cancelCurrent: (() => void) | undefined
let informed = false

type Props = { fieldId: string; value: string; change: (text: string) => void; limit?: number }

export function Dictation({ fieldId, value, change, limit }: Props) {
  const browser = window as Window & { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor }
  const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const current = useRef<Recognition | null>(null)
  const latest = useRef({ value, change })
  const [phase, setPhase] = useState<'idle' | 'starting' | 'listening' | 'stopping'>('idle')
  const [message, setMessage] = useState('')

  useLayoutEffect(() => { latest.current = { value, change } }, [value, change])
  useLayoutEffect(() => {
    const hide = () => { if (document.hidden && current.current) cancelCurrent?.() }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      if (current.current) cancelCurrent?.()
    }
  }, [])

  function toggle() {
    if (current.current) {
      setPhase('stopping')
      setMessage('Завершаю распознавание…')
      current.current.stop()
      return
    }
    if (!Engine) {
      setMessage('Браузер не поддерживает диктовку. Используйте голосовой ввод клавиатуры или введите ответ вручную.')
      return
    }
    if (!informed && !window.confirm('Для диктовки браузер может отправлять аудио в сервис распознавания речи. Сайт сохраняет только текст. Включить микрофон?')) return
    informed = true
    cancelCurrent?.()
    setPhase('starting')
    setMessage('Подключаю микрофон…')
    let received = 0
    try {
      const session = new Engine()
      current.current = session
      function finish(text = '') {
        if (current.current !== session) return
        current.current = null
        cancelCurrent = undefined
        setPhase('idle')
        setMessage(text)
      }
      cancelCurrent = () => { finish(); session.abort() }
      session.lang = 'ru-RU'
      session.continuous = true
      session.interimResults = true
      session.onstart = () => {
        if (current.current !== session) return
        setPhase('listening')
        setMessage('Слушаю…')
      }
      session.onresult = ({ results }) => {
        if (current.current !== session) return
        const pending: string[] = []
        const words: string[] = []
        for (let i = received; i < results.length; i++) {
          const result = results[i]
          if (result.isFinal) {
            received = i + 1
            words.push(result[0].transcript.trim())
          } else pending.push(result[0].transcript)
        }
        setMessage(pending.join(' ') || 'Слушаю…')
        const phrase = words.join(' ').trim()
        if (!phrase) return
        const previous = latest.current.value
        const next = previous + (previous && !/\s$/.test(previous) ? ' ' : '') + phrase
        if (limit !== undefined && next.length > limit) {
          finish('Достигнут лимит символов. Последняя фраза не добавлена.')
          session.abort()
          return
        }
        latest.current.value = next
        latest.current.change(next)
      }
      session.onerror = ({ error }) => finish(errors[error] ?? 'Диктовка прервана. Попробуйте ещё раз.')
      session.onend = () => finish(received ? '' : 'Речь не распознана. Попробуйте ещё раз.')
      session.start()
    } catch {
      current.current = null
      cancelCurrent = undefined
      setPhase('idle')
      setMessage('Не удалось включить диктовку. Проверьте доступ к микрофону.')
    }
  }

  return (
    <div className="dictation">
      <Button type="button" aria-controls={fieldId} onClick={toggle} disabled={phase === 'stopping'}
        variant="toggle" aria-pressed={phase !== 'idle'}>
        {phase === 'idle' ? <Mic size={16} /> : <Square size={14} fill="currentColor" />}
        {phase === 'idle' ? 'Диктовать' : 'Остановить'}
      </Button>
      {message && <small aria-live="polite">{message}</small>}
    </div>
  )
}
