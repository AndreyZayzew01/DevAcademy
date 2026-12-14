import { ChevronDown, History } from 'lucide-react'
import type { ReactNode } from 'react'
import './actions.css'

export function HistorySection({ title, count, children }: {
  title: string
  count: number
  children: ReactNode
}) {
  return (
    <details className="history-section">
      <summary>
        <History size={16} aria-hidden="true" />
        {title} ({count})
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}
