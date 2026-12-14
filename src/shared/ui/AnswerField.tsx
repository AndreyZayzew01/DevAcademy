import type { ComponentProps } from 'react'

type AnswerFieldProps = ComponentProps<'textarea'> & { label?: string }

export function AnswerField({ label = 'Ваш ответ', rows = 6, ...props }: AnswerFieldProps) {
  return (
    <label className="study-field">
      {label}
      <textarea rows={rows} {...props} />
    </label>
  )
}
