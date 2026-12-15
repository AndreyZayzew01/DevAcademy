import { Activity as ActivityIcon, CalendarDays } from 'lucide-react'
import { useProgress } from '@/domain'
import { dayKey, shiftDay, dateText, activityLabel, identity } from '@/entities/course'
import { Empty, PanelTitle } from '@/shared/ui'

export function ActivityGrid() {
  const history = useProgress((s) => s.data.history)
  const today = new Date(),
    monday = shiftDay(today, -((today.getDay() + 6) % 7))
  const weeks = 14,
    first = shiftDay(monday, -7 * (weeks - 1))
  const values = new Map<string, number>()
  history.forEach((e) => {
    const day = dayKey(new Date(e.at))
    values.set(day, (values.get(day) ?? 0) + 1)
  })
  const activeDays = [...values].filter(([day]) => day >= dayKey(first) && day <= dayKey(today)).length
  const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']
  return (
    <section className="panel heat-panel">
      <PanelTitle title="Активность" />
      <p className="panel-sub">За последние {weeks} недель</p>
      <div className="heat-chart" role="img" aria-label={'Учебных дней за период: ' + activeDays}>
        <div className="heat-labels">
          <span>Пн</span>
          <span>Ср</span>
          <span>Пт</span>
          <span>Вс</span>
        </div>
        {Array.from({ length: weeks }, (_, w) => {
          const start = shiftDay(first, w * 7),
            showMonth = !w || start.getMonth() !== shiftDay(start, -7).getMonth()
          return (
            <div className="heat-week" key={w}>
              <span className="heat-month">{showMonth ? monthNames[start.getMonth()] : ''}</span>
              {Array.from({ length: 7 }, (_, d) => {
                const day = shiftDay(start, d),
                  n = values.get(dayKey(day)) ?? 0
                return (
                  <i
                    key={d}
                    title={dateText(day) + ', событий: ' + n}
                    className={
                      dayKey(day) > dayKey(today)
                        ? 'future'
                        : n > 5
                          ? 'many'
                          : n > 2
                            ? 'mid'
                            : n
                              ? 'one'
                              : ''
                    }
                  />
                )
              })}
            </div>
          )
        })}
      </div>
      <div className="heat-legend">
        <span>Меньше</span>
        <i />
        <i className="one" />
        <i className="mid" />
        <i className="many" />
        <span>Больше</span>
      </div>
      <div className="activity-total">
        <span>
          <CalendarDays size={16} />
          Учебных дней
        </span>
        <strong>{activeDays}</strong>
      </div>
    </section>
  )
}
export function ActivityList({ limit = 12 }: { limit?: number }) {
  const history = useProgress((s) => s.data.history)
  return (
    <section className="panel">
      <PanelTitle title="История активности" />
      {history.length ? (
        <ul className="activity-list">
          {history.slice(0, limit).map((e, i) => (
            <li key={e.at + i}>
              <ActivityIcon size={16} />
              <div>
                <strong>{activityLabel(e.kind)}</strong>
                <small>{identity(e.id)}</small>
              </div>
              <time dateTime={e.at}>
                {dateText(e.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={ActivityIcon} title="История пока пуста">
          Откройте первый урок, и здесь появится ваша учебная активность.
        </Empty>
      )}
    </section>
  )
}
