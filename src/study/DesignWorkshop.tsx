import './study.css'
import { Link, useSearchParams } from 'react-router-dom'
import { designWorkshops } from '../content/test-design/workshops'
import { TaskWork } from './TaskWork'

const links = [
  { title: 'Классы эквивалентности', description: 'Разделите целочисленную область и проверьте покрытие.', to: '/lessons/td02?tab=practice' },
  { title: 'Граничные значения', description: 'Проверьте двухточечный или трёхточечный набор.', to: '/lessons/l02?tab=practice' },
  { title: 'Таблица решений', description: 'Составьте правила и сравните их с моделью промокода.', to: '/lessons/td04?tab=practice' },
  { title: 'Переходы состояний', description: 'Пройдите события учебного перевода и проверьте переходы.', to: '/lessons/td05?tab=practice' },
  { title: 'Pairwise', description: 'Постройте набор конфигураций с ограничениями.', to: '/lessons/td06?tab=practice' },
  { title: 'Покрытие кода', description: 'Исследуйте ветви заранее заданного примера.', to: '/lessons/td12?tab=practice' },
]
export function DesignWorkshop() {
  const [params, setParams] = useSearchParams()
  const chosen = designWorkshops.find((item) => item.id === params.get('id'))
  return <div className="study study-stack"><Link to="/modules/m02" className="study-link">← Техники тест-дизайна</Link>
    <header className="study-page-head"><h1>{chosen?.title ?? 'Тренажёры тест-дизайна'}</h1><p>{chosen ? 'Сохраните решение, затем сравните его с эталоном и оцените по критериям.' : 'Практические инструменты и комплексные разборы по материалам курса.'}</p></header>
    {chosen ? <><button className="study-button" onClick={() => setParams({})}>Все тренажёры</button><TaskWork key={chosen.id} task={chosen}/></> : <div className="review-grid">
      {links.map((item) => <article className="study-card study-section" key={item.to}><h2>{item.title}</h2><p>{item.description}</p><Link className="study-button study-primary" to={item.to}>Открыть тренажёр</Link></article>)}
      {designWorkshops.map((item) => <article className="study-card study-section" key={item.id}><h2>{item.title}</h2><p>{item.id.includes('design-transfer') ? 'Составьте план проверки по спецификации перевода.' : 'Найдите пропуски и ошибки в готовом наборе проверок.'}</p><button className="study-button study-primary" onClick={() => setParams({ id: item.id })}>Открыть тренажёр</button></article>)}
    </div>}
  </div>
}
