import { Select } from '@/shared/ui'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import handbook from '@/content/test-design/reference.md?raw'
import { Markdown } from '@/shared/markdown'

const choices = [
  { id: 'numbers', label: 'Числовые ограничения', recommendations: [
    { lesson: 'td02', name: 'Классы эквивалентности', reason: 'Выделите области с разными ожидаемыми результатами и представителей.' },
    { lesson: 'l02', name: 'Граничные значения', reason: 'Проверьте соседние значения вокруг переходов с учётом точности.' },
  ] },
  { id: 'rules', label: 'Сложные бизнес-правила', recommendations: [
    { lesson: 'td08', name: 'Причинно-следственный граф', reason: 'Выразите условия и результаты, уточните зависимости.' },
    { lesson: 'td04', name: 'Таблица решений', reason: 'Сопоставьте допустимые сочетания условий и ожидаемые действия.' },
  ] },
  { id: 'states', label: 'Состояния объекта', recommendations: [
    { lesson: 'td05', name: 'Переходы состояний', reason: 'Опишите события, разрешённые и запрещённые переходы и побочные эффекты.' },
  ] },
  { id: 'combinations', label: 'Много комбинаций', recommendations: [
    { lesson: 'td06', name: 'Pairwise', reason: 'Покройте достижимые пары значений с учётом ограничений.' },
    { lesson: 'td07', name: 't-way и дополнительные риски', reason: 'Добавьте критичные тройки или выберите более глубокое покрытие.' },
  ] },
  { id: 'scenario', label: 'Пользовательский сценарий', recommendations: [
    { lesson: 'td09', name: 'Use Case Testing', reason: 'Разберите основной, альтернативные и исключительные потоки и постусловия.' },
    { lesson: 'td10', name: 'Error Guessing', reason: 'Проверьте правдоподобные сбои и повторные действия по опыту команды.' },
  ] },
  { id: 'code', label: 'Исходный код', recommendations: [
    { lesson: 'td12', name: 'White-box', reason: 'Исследуйте непройденные инструкции, ветви и условия реализации.' },
    { lesson: 'td01', name: 'Оракул из требований', reason: 'Сверьте результат с независимым ожиданием и найдите отсутствующие требования.' },
  ] },
  { id: 'unknown', label: 'Неизвестные требования', recommendations: [
    { lesson: 'td11', name: 'Исследовательская сессия', reason: 'Сформулируйте хартию, изучите поведение и запишите наблюдения.' },
    { lesson: 'td01', name: 'Уточнение оракула', reason: 'Согласуйте спорные результаты с владельцем продукта.' },
  ] },
]

export function DesignReference() {
  const [selected, setSelected] = useState(choices[0].id)
  const choice = choices.find((item) => item.id === selected)!
  return <div className="study study-stack"><Link to="/modules/m02" className="study-link">← Техники тест-дизайна</Link>
    <header className="study-page-head"><h1>Справочник тест-дизайна</h1><p>Термины, сравнение техник и подготовка к собеседованию.</p></header>
    <section className="study-card study-section"><h2>Какую технику выбрать?</h2><p>Выберите характер задачи, чтобы увидеть подходящие направления. Рекомендации зависят от контекста и могут сочетаться.</p>
      <label className="study-field">Характер задачи<Select value={selected} onChange={(event) => setSelected(event.target.value)}>{choices.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</Select></label>
      <div aria-live="polite">{choice.recommendations.map((recommendation) => <div className="study-strip" key={recommendation.lesson}><h3><Link className="study-link" to={'/lessons/' + recommendation.lesson}>{recommendation.name}</Link></h3><p>{recommendation.reason}</p></div>)}</div>
    </section>
    <article className="study-card study-reading"><Markdown value={handbook} contents /></article>
  </div>
}
