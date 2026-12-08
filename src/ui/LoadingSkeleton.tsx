export function LoadingSkeleton({ section = false }: { section?: boolean }) {
  return (
    <div className="loading-skeleton" role="status">
      <span className="sr-only">
        {section ? 'Загружается выбранный учебный раздел…' : 'Загрузка материалов…'}
      </span>
      <div className="loading-skeleton__layout" aria-hidden="true">
        {!section && (
          <div className="loading-skeleton__header">
            <span className="loading-skeleton__line loading-skeleton__line--short" />
            <span className="loading-skeleton__line loading-skeleton__line--title" />
          </div>
        )}
        <div className="loading-skeleton__card">
          <span className="loading-skeleton__line loading-skeleton__line--title" />
          <span className="loading-skeleton__line" />
          <span className="loading-skeleton__line" />
          <span className="loading-skeleton__line loading-skeleton__line--medium" />
          <span className="loading-skeleton__line loading-skeleton__line--short" />
        </div>
      </div>
    </div>
  )
}
