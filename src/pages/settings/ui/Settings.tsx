import { useRef, useState } from 'react'
import { Database, Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react'
import { exportData, useProgress } from '@/domain'
import { PageTitle, PanelTitle } from '@/shared/ui'
import { dayKey } from '@/entities/course'

export function Settings() {
  const { data, setTheme, reset, importData } = useProgress(),
    upload = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null)
  const [message, setMessage] = useState(''),
    [backup, setBackup] = useState<{ name: string; raw: string } | null>(null)
  function download() {
    const url = URL.createObjectURL(new Blob([exportData(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'devacademy-' + dayKey(new Date()) + '.json'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    setMessage('Файл резервной копии подготовлен.')
  }
  return (
    <>
      <PageTitle
        title="Настройки"
        description="Оформление платформы и управление данными на этом устройстве."
      />
      <div className="settings-wrap">
        <section className="panel">
          <PanelTitle title="Оформление" />
          <p className="panel-sub">Выберите тему для учебного пространства.</p>
          <div className="theme-options">
            {(['light', 'dark'] as const).map((t, i) => (
              <button key={t} aria-pressed={data.theme === t} onClick={() => setTheme(t)}>
                {i ? <Moon size={18} /> : <Sun size={18} />} {i ? 'Тёмная' : 'Светлая'}
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <PanelTitle title="Резервная копия" />
          <div className="info-line">
            <Database size={20} />
            <p>
              Прогресс хранится в этом браузере. Экспортируйте JSON-файл, чтобы перенести результаты,
              конспекты и избранное на другое устройство.
            </p>
          </div>
          <div className="button-row">
            <button className="btn-primary" onClick={download}>
              <Download size={16} />
              Экспортировать JSON
            </button>
            <button className="btn-secondary" onClick={() => upload.current?.click()}>
              <Upload size={16} />
              Импортировать JSON
            </button>
            <input
              ref={upload}
              type="file"
              accept=".json,application/json"
              aria-label="Файл резервной копии"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  const raw = await file.text()
                  setBackup({ raw, name: file.name })
                  dialog.current?.showModal()
                } catch {
                  setMessage('Не удалось прочитать файл. Выберите его ещё раз.')
                }
              }}
            />
          </div>
        </section>
        <section className="panel">
          <PanelTitle title="Сброс прогресса" />
          <p className="panel-sub">
            Удаляет сохранённые результаты, конспекты, избранное и историю этого профиля.
          </p>
          <button
            className="btn-danger"
            onClick={() => {
              setBackup(null)
              dialog.current?.showModal()
            }}
          >
            <RotateCcw size={16} />
            Сбросить прогресс
          </button>
        </section>
        {message && (
          <div className="notice" role="status">
            {message}
          </div>
        )}
      </div>
      <dialog ref={dialog} className="confirm-dialog" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{backup ? 'Заменить текущие данные?' : 'Сбросить весь прогресс?'}</h2>
        <p>
          {backup
            ? 'Данные из файла «' + backup.name + '» заменят текущий профиль после проверки.'
            : 'Конспекты и история занятий будут удалены с этого устройства. Восстановление возможно из экспортированной копии.'}
        </p>
        <div className="button-row">
          <button className="btn-secondary" autoFocus onClick={() => dialog.current?.close()}>
            Отмена
          </button>
          <button
            className={backup ? 'btn-primary' : 'btn-danger'}
            onClick={() => {
              try {
                if (backup) {
                  importData(backup.raw)
                  setMessage('Данные импортированы.')
                } else {
                  reset()
                  setMessage('Прогресс сброшен.')
                }
              } catch (e) {
                setMessage(e instanceof Error ? e.message : 'Не удалось импортировать данные.')
              }
              dialog.current?.close()
              setBackup(null)
            }}
          >
            {backup ? 'Заменить данные' : 'Подтвердить сброс'}
          </button>
        </div>
      </dialog>
    </>
  )
}
