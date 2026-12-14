import { useState } from 'react'
import { BookmarkCheck, ChevronDown } from 'lucide-react'
import { lessonPercent, useProgress, type Flag } from '@/domain'
import { RatingSelect } from '@/shared/ui'
import './progress.css'

const flags: [Flag, string][] = [
  ['theory', 'Теория изучена'],
  ['examples', 'Примеры разобраны'],
  ['quiz', 'Проверочные вопросы пройдены'],
  ['practice', 'Практические задания выполнены'],
  ['explain', 'Могу объяснить материал'],
]
export function LessonProgressPanel({ id }: { id: string }) {
  const [expanded, setExpanded] = useState(false)
  const { data, rateLesson, setFlag, scheduleReview } = useProgress()
  const entry = data.lessons[id]
  const percent = lessonPercent(data, id)
  return (
    <aside className="study-card study-section study-lesson-progress">
      <h2>
        <BookmarkCheck size={18} />
        Мой прогресс
      </h2>
      <button
        type="button"
        className="lesson-progress-toggle"
        aria-expanded={expanded}
        aria-controls="lesson-progress-content"
        onClick={() => setExpanded(!expanded)}
      >
        <BookmarkCheck size={18} aria-hidden="true" />
        Мой прогресс
        <strong>{percent}%</strong>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id="lesson-progress-content">
        <div className="study-progress">
          <div>
            <span>Пройдено этапов</span>
            <strong>{percent}%</strong>
          </div>
          <progress aria-label="Завершение урока" max={100} value={percent} />
        </div>
        <fieldset className="study-checks">
          <legend className="study-sr">Отметки урока</legend>
          {flags.map(([key, text]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={entry?.flags[key] ?? false}
                onChange={(event) => setFlag(id, key, event.target.checked)}
              />
              {text}
            </label>
          ))}
        </fieldset>
        <RatingSelect
          label="Самооценка знаний"
          value={entry?.rating ?? 0}
          onChange={(score) => rateLesson(id, score)}
        />
        <button className="study-button" onClick={() => scheduleReview(id)}>
          Отметить для повторения
        </button>
        {entry?.nextReview && (
          <p className="study-small">
            Следующее повторение —{' '}
            {new Date(entry.nextReview).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            .
          </p>
        )}
      </div>
    </aside>
  )
}
