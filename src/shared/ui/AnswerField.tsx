import { useId, type ComponentProps } from 'react'
import { Textarea } from './Controls'
import { Dictation } from './Dictation'

type AnswerFieldProps = Omit<ComponentProps<'textarea'>, 'onChange' | 'value'> & {
  label?: string
  dictation?: boolean
  value: string
  onValueChange: (value: string) => void
}

export function AnswerField({ label = 'Ваш ответ', rows = 6, dictation = true, onValueChange, ...props }: AnswerFieldProps) {
  const generatedId = useId()
  const id = props.id ?? generatedId
  return (
    <div className="study-field">
      <div className="answer-heading">
        <label htmlFor={id}>{label}</label>
        {dictation && !props.readOnly && !props.disabled && (
          <Dictation fieldId={id} value={props.value} change={onValueChange} limit={props.maxLength} />
        )}
      </div>
      <Textarea {...props} id={id} rows={rows} onChange={event => onValueChange(event.target.value)} />
    </div>
  )
}
