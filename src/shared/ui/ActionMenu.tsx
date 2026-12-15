import { Button } from './Controls'
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import './actions.css'

type Action = { label: string; run: () => void }

export function ActionMenu({ label, icon: Icon, actions }: {
  label: string
  icon: LucideIcon
  actions: Action[]
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return (
    <div
      ref={root}
      className="action-menu"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
        if (open && event.key === 'Escape') close()
      }}
    >
      <Button type="button" ref={trigger} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(!open)}>
        <Icon size={16} aria-hidden="true" />{label}<ChevronDown size={15} aria-hidden="true" />
      </Button>
      <div id={id} hidden={!open} className="action-menu-options">
        {actions.map(action => (
          <Button variant="plain" type="button" key={action.label} onClick={() => {
            close()
            action.run()
          }}>{action.label}</Button>
        ))}
      </div>
    </div>
  )
}
