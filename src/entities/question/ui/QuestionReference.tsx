import type { Question } from '@/content/types'
import { StripList } from '@/shared/ui'
import { Markdown } from '@/shared/markdown'

export function QuestionReference({ question }: { question: Question }) {
  return (
    <div className="study-reference">
      <h4>Эталонный ответ</h4>
      <Markdown value={question.answer} />
      {question.expanded && (
        <>
          <h4>Подробное объяснение</h4>
          <Markdown value={question.expanded} />
        </>
      )}
      {question.example && (
        <>
          <h4>Практический пример</h4>
          <Markdown value={question.example} />
        </>
      )}
      {question.keywords && <StripList title="Что важно упомянуть" items={question.keywords} />}
      <StripList title="Критерии проверки" items={question.criteria} />
      <StripList title="Уточняющие вопросы" items={question.followups} />
      <StripList title="Типичные ошибки" items={question.mistakes} />
    </div>
  )
}
