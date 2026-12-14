import { useState } from 'react'
import { Check } from 'lucide-react'
import { useProgress } from '@/domain'
import { AnswerField } from '@/shared/ui'

export function LessonNotes({ id }: { id: string }) {
  const note = useProgress((state) => state.data.lessons[id]?.note ?? '')
  const save = useProgress((state) => state.saveNote)
  const [draft, setDraft] = useState(note)
  const [saved, setSaved] = useState(false)
  return (
    <section className="study-card study-section">
      <h2>Личные заметки</h2>
      <AnswerField
        label="Ваш конспект"
        rows={10}
        value={draft}
        placeholder="Запишите выводы, примеры или вопросы по уроку…"
        onChange={(event) => {
          setDraft(event.target.value)
          setSaved(false)
        }}
      />
      <div className="study-actions">
        <button
          type="button"
          className="study-button study-primary"
          disabled={draft === note}
          onClick={() => {
            save(id, draft)
            setSaved(true)
          }}
        >
          Сохранить заметку
        </button>
        {saved && (
          <span className="study-result" role="status">
            <Check size={15} />
            Заметка сохранена
          </span>
        )}
      </div>
    </section>
  )
}
