import { Button, Select } from '@/shared/ui'
import { useState } from 'react'
import { maxima, sumPoints, type Points } from '@/domain/assessment'
import { useProgress } from '@/domain'
const labels = ['Точность понятий', 'Полнота', 'Практическое применение', 'Аргументация', 'Ясность']
export function Rubric({
  balanced,
  scale,
  criteria,
  onSave,
  saved,
}: {
  balanced?: boolean
  scale?: 5 | 10
  criteria: string[]
  onSave: (p: Points) => void
  saved?: Points
}) {
  const [local, setLocal] = useState<(number | null)[]>([null, null, null, null, null])
  const current = saved ?? local,
    complete = current.every((p) => p !== null)
  return (
    <fieldset className="rubric">
      <legend>Самооценка по критериям · до {scale ?? 10} баллов</legend>
      {scale === 5 && <p>За каждый выполненный критерий поставьте 1 балл.</p>}
      {balanced && <p>По каждому критерию поставь 0, если пропустил его или ответ неверен, 1 за частичное выполнение и 2 за полное.</p>}
      {scale === 10 && !balanced && <p>1 — частичный ответ, 2 — полный. Для первого критерия 2 означает полный ответ без обоснования, 3 — с обоснованием. Для последнего достаточно 1 балла за выполнение. Итоговые ориентиры — 0–3 повторите тему, 4–5 устраните пробелы, 6–7 уточните детали, 8–9 уверенный ответ, 10 полное обоснование.</p>}
      <p>
        Выберите баллы за каждый признак в собственном ответе. Ноль означает, что признак отсутствует.
      </p>
      {labels.map((label, i) => (
        <label key={label}>
          <span>
            <strong>{scale ? 'Критерий ' + (i + 1) : label}</strong>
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
            aria-label={scale ? criteria[i] : label}
            disabled={!!saved}
            value={current[i] ?? ''}
            onChange={(e) => setLocal(local.map((v, j) => (i === j ? Number(e.target.value) : v)))}
          >
            <option value="" disabled>
              —
            </option>
            {Array.from({ length: balanced ? 3 : scale === 5 ? 2 : maxima[i] + 1 }, (_, n) => (
              <option key={n}>{n}</option>
            ))}
          </Select>
          <small>/ {balanced ? 2 : scale === 5 ? 1 : maxima[i]}</small>
        </label>
      ))}
      {saved ? (
        <strong>Ваша оценка · {sumPoints(saved)} / {scale ?? 10}</strong>
      ) : (
        <Button
          type="button"
          disabled={!complete}
          onClick={() => {
            if (complete) onSave(local as Points)
          }}
        >
          Сохранить самооценку{complete ? ' · ' + sumPoints(local as Points) + ' / ' + (scale ?? 10) : ''}
        </Button>
      )}
    </fieldset>
  )
}
export function AnswerScore({
  balanced,
  scale,
  id,
  answer,
  criteria,
  onScored,
}: {
  balanced?: boolean
  scale?: 5 | 10
  id: string
  answer: string
  criteria: string[]
  onScored?: () => void
}) {
  const { data, saveScore } = useProgress()
  const attempts = data.scores[id] ?? []
  const saved = attempts.find(s => s.answer === answer)
  return (
    <>
      <Rubric
        balanced={saved ? saved.balanced : balanced}
        scale={scale}
        key={answer}
        criteria={criteria}
        onSave={(p) => {
          saveScore(id, answer, p, balanced || undefined)
          onScored?.()
        }}
        saved={saved?.points}
      />
      {attempts.length > 0 && (
        <details className="study-hint">
          <summary>История самооценок ({attempts.length})</summary>
          {attempts.map((s, i) => (
            <p key={s.at + i}>
              {new Date(s.at).toLocaleDateString('ru-RU')} · {sumPoints(s.points)} / {scale ?? 10} — {s.answer}
            </p>
          ))}
        </details>
      )}
    </>
  )
}
