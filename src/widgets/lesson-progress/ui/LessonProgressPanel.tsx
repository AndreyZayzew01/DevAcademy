import { StudyGuide } from './StudyGuide'
import { useState } from 'react'
import { BookmarkCheck, ChevronDown } from 'lucide-react'
import { lessonPercent, useProgress, type Flag } from '@/domain'
import { Button, Input, RatingSelect } from '@/shared/ui'
import './progress.css'

const flags: [Flag, string][] = [
  ['theory', 'Теория изучена'],
  ['examples', 'Примеры разобраны'],
  ['quiz', 'Проверочные вопросы пройдены'],
  ['practice', 'Практические задания выполнены'],
  ['explain', 'Могу объяснить материал'],
]
export function LessonProgressPanel({ id }: { id: string }) {
  const [guideOpen, setGuideOpen] = useState(false)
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
      <Button variant="plain"
        type="button"
        className="lesson-progress-toggle"
        aria-expanded={expanded}
        aria-controls="lesson-progress-content"
        onClick={() => {
          setGuideOpen(false)
          setExpanded(!expanded)
        }}
      >
        <BookmarkCheck size={18} aria-hidden="true" />
        Мой прогресс
        <strong>{percent}%</strong>
        <ChevronDown size={18} aria-hidden="true" />
      </Button>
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
              <Input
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
        <Button onClick={() => scheduleReview(id)}>
          Отметить для повторения
        </Button>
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
      <StudyGuide open={guideOpen} toggle={() => {
        setExpanded(false)
        setGuideOpen(!guideOpen)
      }} />
    </aside>
  )
}
