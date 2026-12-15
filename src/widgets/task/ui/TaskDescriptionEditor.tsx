import { useId, useState, type FormEvent } from 'react'
import { Button, Input, Textarea } from '@/shared/ui'
import { taskDescriptionLimit } from '@/content/task-description'
import { publishTaskDescription, TaskDescriptionError } from './github-task-description'

export function TaskDescriptionEditor({
  taskId, original, previous, onCancel, onSave,
}: {
  taskId: string
  original: string
  previous: string | undefined
  onCancel: () => void
  onSave: (description: string) => void
}) {
  const fieldId = useId()
  const [value, setValue] = useState(original)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const token = new FormData(form).get('token')
    if (typeof token !== 'string' || busy) return
    const tokenField = form.elements.namedItem('token')
    if (tokenField instanceof HTMLInputElement) tokenField.value = ''
    setBusy(true)
    setError('')
    try {
      onSave(await publishTaskDescription(taskId, previous, value, token.trim()))
    } catch (cause) {
      setError(cause instanceof TypeError || (cause instanceof DOMException && cause.name === 'TimeoutError')
        ? 'Не удалось связаться с GitHub. Проверьте подключение и попробуйте ещё раз.'
        : cause instanceof TaskDescriptionError
          ? cause.message
          : 'Не удалось прочитать описания из GitHub.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="study-stack task-description-editor" onSubmit={submit} aria-busy={busy}>
      <label className="study-field">
        Описание задачи
        <Textarea autoFocus rows={8} required maxLength={taskDescriptionLimit} value={value}
          disabled={busy} onChange={event => setValue(event.currentTarget.value)} />
      </label>
      <label className="study-field">
        Токен GitHub
        <Input name="token" type="password" autoComplete="off" required disabled={busy}
          aria-describedby={fieldId} />
      </label>
      <p className="study-small" id={fieldId}>
        Публиковать может владелец DevAcademy. Используйте fine-grained токен только для этого
        репозитория с доступом Contents: Read and write.{' '}
        <a className="study-link" href="https://github.com/settings/personal-access-tokens/new"
          target="_blank" rel="noreferrer">Создать токен в GitHub</a>
      </p>
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="study-actions task-description-actions">
        <Button type="submit" variant="primary" disabled={busy || !value.trim() || value.trim() === original}>
          {busy ? 'Сохраняется…' : 'Сохранить и опубликовать'}
        </Button>
        <Button type="button" onClick={onCancel} disabled={busy}>Отмена</Button>
      </div>
    </form>
  )
}
