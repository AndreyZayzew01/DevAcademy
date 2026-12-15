import type { ComponentProps } from 'react'
import './controls.css'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'toggle' | 'icon' | 'plain'
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  const base = variant === 'plain' ? 'ui-plain' : 'ui-button ui-' + variant
  return <button className={base + (className ? ' ' + className : '')} {...props} />
}

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={('ui-input ' + className).trim()} {...props} />
}

export function Textarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea className={('ui-textarea ' + className).trim()} {...props} />
}

export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return <select className={('ui-select ' + className).trim()} {...props} />
}
