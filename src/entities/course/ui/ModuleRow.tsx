import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProgress } from '@/domain'
import { moduleIcon, moduleTone, moduleLessons, modulePercent, noun } from '../lib/catalog'
import type { CourseModule } from '@/content'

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
