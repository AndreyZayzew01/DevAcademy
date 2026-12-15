import { Textarea } from './Controls'
import type { ComponentProps } from 'react'

type AnswerFieldProps = ComponentProps<'textarea'> & { label?: string }

export function AnswerField({ label = 'Ваш ответ', rows = 6, ...props }: AnswerFieldProps) {
  return (
    <label className="study-field">
      {label}
      <Textarea rows={rows} {...props} />
    </label>
  )
}
