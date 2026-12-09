import { Bookmark, ChevronRight, SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useProgress } from '../domain'
import { taskKindLabels } from '../content/task-kinds'

export const ratingText = [
  'Не изучал',
  'Пока трудно объяснить тему',
  'Знаю основные определения',
  'Могу объяснить суть, нужна практика',
  'Самостоятельно решаю задачи',
  'Могу объяснить на собеседовании',
]

export function RatingSelect({
  value,
  onChange,
  label,
}: {
  value: number | ''
  onChange: (value: number) => void
  label: string
}) {
  return (
    <label className="study-field">
      {label}
      <select className="study-rating-select" value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {value === '' && (
          <option value="" disabled>
            Выберите оценку
          </option>
        )}
        {ratingText.map((description, score) => (
          <option key={description} value={score}>
            {score} — {description}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Favorite({ id, name }: { id: string; name: string }) {
  const active = useProgress((state) => state.data.favorites.includes(id))
  const toggle = useProgress((state) => state.toggleFavorite)
  const label = (active ? 'Убрать из избранного' : 'Добавить в избранное') + ' — ' + name
  return (
    <button
      type="button"
      className="study-icon-button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={() => toggle(id)}
    >
      <Bookmark size={18} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="study-crumbs" aria-label="Путь к материалу">
      {items.map(({ label, href }, index) => (
        <span key={label}>
          {index > 0 && <ChevronRight size={13} aria-hidden="true" />}
          {href ? <Link to={href}>{label}</Link> : label}
        </span>
      ))}
    </nav>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="study-empty">
      <SearchX size={26} strokeWidth={1.6} aria-hidden="true" />
      <h3>{title}</h3>
      {children}
    </section>
  )
}

export function ProgressBar({
  label,
  done,
  total,
  percentage = false,
}: {
  label: string
  done: number
  total: number
  percentage?: boolean
}) {
  return (
    <div className="study-progress">
      <div>
        <span>{label}</span>
        <strong>{percentage ? done + '%' : done + ' из ' + total}</strong>
      </div>
      <progress aria-label={label} value={done} max={total || 1} />
    </div>
  )
}

export function StripList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className="study-strip">
      <h4>{title}</h4>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function taskLabel(kind: string) {
  return taskKindLabels[kind] ?? 'Практическое задание'
}

export function isCodeTask(kind: string) {
  return ['code', 'debug', 'api-test', 'unit-test', 'playwright', 'sql'].includes(kind)
}

export const resultNames = {
  correct: 'Решено верно',
  incorrect: 'Нужна доработка',
  saved: 'Решение сохранено',
  'self-checked': 'Самопроверка пройдена',
}
