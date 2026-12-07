import { useProgress } from '../domain'

const resultName = { correct: 'Сверено', incorrect: 'Есть расхождения', saved: 'Сохранено', 'self-checked': 'Самопроверка завершена' }

export function AttemptHistory({ id }: { id: string }) {
  const entry = useProgress((state) => state.data.tasks[id])
  const attempts = entry?.attempts ?? []
  if (!attempts.length) return <p className="study-small">История попыток появится после первой проверки или сохранения.</p>
  return <details className="study-hint"><summary>История попыток ({attempts.length})</summary><ol>{attempts.map((attempt, index) => <li key={`${attempt.at ?? 'unknown'}-${index}`}><strong>{resultName[attempt.result]}</strong>{attempt.at && ` · ${new Date(attempt.at).toLocaleString('ru-RU')}`}<pre className="study-plaintext">{attempt.answer.join('\n')}</pre></li>)}</ol></details>
}
