import { Button, Select } from '@/shared/ui'
import { useState } from 'react'
import { maxima, sumPoints, type Points } from '@/domain/assessment'
import { useProgress } from '@/domain'
const labels = ['Точность понятий', 'Полнота', 'Практическое применение', 'Аргументация', 'Ясность']
export function Rubric({
  criteria,
  onSave,
  saved,
}: {
  criteria: string[]
  onSave: (p: Points) => void
  saved?: Points
}) {
  const [local, setLocal] = useState<(number | null)[]>([null, null, null, null, null])
  const current = saved ?? local,
    complete = current.every((p) => p !== null)
  return (
    <fieldset className="rubric">
      <legend>Самооценка по критериям · до 10 баллов</legend>
      <p>
        Выберите баллы за каждый признак в собственном ответе. Ноль означает, что признак отсутствует.
      </p>
      {labels.map((label, i) => (
        <label key={label}>
          <span>
            <strong>{label}</strong>
            <small>
              {criteria[i] ??
                (i === 3
                  ? 'Объяснена причинная связь между решением и риском.'
                  : i === 4
                    ? 'Вывод сформулирован так, что коллега сможет повторить рассуждение.'
                    : 'Условие применено к описанному примеру.')}
            </small>
          </span>
          <Select
            aria-label={label}
            disabled={!!saved}
            value={current[i] ?? ''}
            onChange={(e) => setLocal(local.map((v, j) => (i === j ? Number(e.target.value) : v)))}
          >
            <option value="" disabled>
              —
            </option>
            {Array.from({ length: maxima[i] + 1 }, (_, n) => (
              <option key={n}>{n}</option>
            ))}
          </Select>
          <small>/ {maxima[i]}</small>
        </label>
      ))}
      {saved ? (
        <strong>Ваша оценка · {sumPoints(saved)} / 10</strong>
      ) : (
        <Button
          type="button"
          disabled={!complete}
          onClick={() => {
            if (complete) onSave(local as Points)
          }}
        >
          Сохранить самооценку{complete ? ' · ' + sumPoints(local as Points) + ' / 10' : ''}
        </Button>
      )}
    </fieldset>
  )
}
export function AnswerScore({
  id,
  answer,
  criteria,
  onScored,
}: {
  id: string
  answer: string
  criteria: string[]
  onScored?: () => void
}) {
  const { data, saveScore } = useProgress()
  const attempts = data.scores[id] ?? []
  return (
    <>
      <Rubric
        key={answer}
        criteria={criteria}
        onSave={(p) => {
          saveScore(id, answer, p)
          onScored?.()
        }}
        saved={attempts.find((s) => s.answer === answer)?.points}
      />
      {attempts.length > 0 && (
        <details className="study-hint">
          <summary>История самооценок ({attempts.length})</summary>
          {attempts.map((s, i) => (
            <p key={s.at + i}>
              {new Date(s.at).toLocaleDateString('ru-RU')} · {sumPoints(s.points)} / 10 — {s.answer}
            </p>
          ))}
        </details>
      )}
    </>
  )
}
