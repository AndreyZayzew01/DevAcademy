import type { ReactNode } from 'react'
import { ArrowRight, BookOpen, ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProgress } from '../domain'
import { moduleIcon, moduleTone, moduleLessons, modulePercent, noun } from './catalog'
import type { CourseModule } from '../content'

export function PageTitle({
  title,
  description,
  aside,
}: {
  title: string
  description: string
  aside?: ReactNode
}) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {aside}
    </header>
  )
}
export function Metric({
  icon: Icon,
  tone,
  label,
  children,
  foot,
}: {
  icon: LucideIcon
  tone: string
  label: string
  children: ReactNode
  foot: ReactNode
}) {
  return (
    <article className="metric">
      <div className="metric-label">
        <span className={'icon-tile small ' + tone}>
          <Icon size={17} />
        </span>
        <span>{label}</span>
      </div>
      <div className="metric-number">{children}</div>
      <div className="metric-foot">{foot}</div>
    </article>
  )
}
export function PanelTitle({ title, link, to }: { title: string; link?: string; to?: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      {to && (
        <Link className="text-link" to={to}>
          {link}
          <ArrowRight size={15} />
        </Link>
      )}
    </div>
  )
}
export function Empty({
  icon: Icon = BookOpen,
  title,
  children,
}: {
  icon?: LucideIcon
  title: string
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <Icon aria-hidden="true" size={25} />
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
    </div>
  )
}
export function Bar({ value }: { value: number }) {
  return (
    <div
      className="progress-line"
      role="progressbar"
      aria-label="Прогресс"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i style={{ width: value + '%' }} />
    </div>
  )
}
export function ModuleRow({ module: m }: { module: CourseModule }) {
  const data = useProgress((s) => s.data)
  const Icon = moduleIcon(m.number),
    count = moduleLessons(m.id).length,
    percent = modulePercent(data, m.id)
  return (
    <Link className="module-row" to={'/modules/' + m.id}>
      <span className={'icon-tile ' + moduleTone(m.number)}>
        <Icon size={21} />
      </span>
      <div className="row-name">
        <small>
          Модуль {String(m.number).padStart(2, '0')}
          <i>·</i>
          {count ? count + ' ' + noun(count, ['урок', 'урока', 'уроков']) : 'В разработке'}
        </small>
        <strong>{m.title}</strong>
      </div>
      {count > 0 && <span className="row-percent">{percent}%</span>}
      <ChevronRight className="row-arrow" size={16} />
    </Link>
  )
}
