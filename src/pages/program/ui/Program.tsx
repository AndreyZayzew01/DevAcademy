import { useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Layers3,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { modules, tasks } from '@/content/catalog-summary'
import { useProgress } from '@/domain'
import { Button, Input, Bar, Empty, PageTitle } from '@/shared/ui'
import { moduleIcon, moduleLessons, modulePercent, moduleTone, noun } from '@/entities/course'

export function Program({ roadmap = false }: { roadmap?: boolean }) {
  const data = useProgress((s) => s.data),
    [filter, setFilter] = useState('all'),
    [query, setQuery] = useState('')
  const filtered = modules.filter(
    (m) =>
      (filter === 'all' || (filter === 'ready') === !!moduleLessons(m.id).length) &&
      m.title.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')),
  )
  return (
    <>
      <PageTitle
        title={roadmap ? 'Карта обучения' : 'Учебные модули'}
        description={
          roadmap
            ? 'Маршрут QA / AQA Engineer. Модули можно проходить в любом порядке.'
            : 'Материалы по тестированию и автоматизации в программе QA / AQA Engineer.'
        }
      />
      <div className="catalog-tools">
        <div className="segments" aria-label="Доступность">
          {[
            ['all', 'Все модули'],
            ['ready', 'Доступны'],
            ['planned', 'В разработке'],
          ].map(([id, label]) => (
            <Button variant="plain" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </Button>
          ))}
        </div>
        <label className="search-input">
          <Search size={17} />
          <Input
            type="search"
            placeholder="Найти модуль"
            aria-label="Найти модуль"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {filtered.length === 0 ? (
        <Empty icon={SlidersHorizontal} title="Модули не найдены">
          Измените запрос или фильтр доступности.
        </Empty>
      ) : (
        <div className={roadmap ? 'roadmap-list' : 'course-grid'}>
          {filtered.map((m) => {
            const ls = moduleLessons(m.id),
              count = tasks.filter((t) => ls.some((l) => l.id === t.lessonId)).length,
              pct = modulePercent(data, m.id),
              Icon = moduleIcon(m.number)
            return (
              <article key={m.id} className={roadmap ? 'roadmap-step' : 'course-card'}>
                {roadmap && (
                  <div className={'step-node ' + (ls.length ? 'available' : '')}>
                    {pct === 100 ? <Check size={16} /> : String(m.number).padStart(2, '0')}
                  </div>
                )}
                <div className="course-inner">
                  <div className="course-head">
                    <span className={'icon-tile ' + moduleTone(m.number)}>
                      <Icon size={21} />
                    </span>
                    <span className={'status-tag ' + (ls.length ? 'available' : '')}>
                      {ls.length ? 'Доступен' : 'В разработке'}
                    </span>
                  </div>
                  <small className="metadata">
                    Модуль {String(m.number).padStart(2, '0')} · {m.level}
                  </small>
                  <h2>
                    <Link to={'/modules/' + m.id}>{m.title}</Link>
                  </h2>
                  <p>{m.description}</p>
                  <div className="course-meta">
                    {ls.length ? (
                      <>
                        <span>
                          <BookOpen size={15} />
                          {ls.length} {noun(ls.length, ['урок', 'урока', 'уроков'])}
                        </span>
                        <span>
                          <Code2 size={15} />
                          {count} {noun(count, ['задание', 'задания', 'заданий'])}
                        </span>
                      </>
                    ) : (
                      <span>
                        <Layers3 size={15} />
                        Материалы готовятся
                      </span>
                    )}
                  </div>
                  {ls.length > 0 && (
                    <div className="course-progress">
                      <Bar value={pct} />
                      <span>{pct}%</span>
                    </div>
                  )}
                  <Link className="text-link" to={'/modules/' + m.id}>
                    Открыть модуль{roadmap ? <ChevronRight size={15} /> : <ArrowUpRight size={16} />}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
