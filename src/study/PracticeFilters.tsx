import {lessons,tasks} from '../content'
import {taskLabel} from './shared'
export const practiceModes:Record<string,string>={guided:'С сопровождением',independent:'Самостоятельная',advanced:'Продвинутая','live-coding':'Live Coding',cumulative:'Накопительная',checkpoint:'Контрольная'}
const skillLabels:Record<string,string>={
 'testing-evidence':'Доказательства тестирования','quality-process-product':'Качество процесса и продукта','defect-failure-causality':'Причины дефектов и отказов','verification-validation':'Верификация и валидация','testing-principles-decisions':'Применение принципов тестирования','sdlc-feedback-decisions':'Решения в жизненном цикле разработки','test-process-evidence':'Результаты процесса тестирования','requirements-oracle':'Требования и ожидаемый результат','test-boundary':'Границы уровней тестирования','quality-objective':'Цели проверки качества','change-related-testing':'Проверки изменений','test-design-basis':'Основания тест-дизайна','exploratory-evidence':'Исследовательские проверки','defect-evidence-workflow':'Жизненный цикл дефекта','triage-impact-urgency':'Ущерб и срочность дефекта','risk-evidence-control':'Управление рисками проверок','automation-signal-economics':'Польза и стоимость автоматизации','release-evidence-metrics':'Доказательства готовности релиза',
 'api-idempotency':'Идемпотентность API',
 'state-oracle':'Проверка конечного состояния',
 'schema-arrays':'Ограничения массивов','schema-authoring':'Создание схем','schema-boundaries':'Границы значений схемы','schema-business-oracle':'Схема и бизнес-результат','schema-compatibility':'Совместимость схем','schema-composition':'Композиция схем','schema-dependencies':'Зависимости полей','schema-enum':'Допустимые значения','schema-evaluation':'Оценка свойств объекта','schema-pattern':'Шаблоны строк','schema-presence':'Наличие полей','schema-references':'Ссылки схем','schema-scope':'Границы проверки схемой','schema-testing':'Тестирование схем','schema-types':'Типы данных схемы','schema-validator-config':'Настройки валидатора',
 'postman-variable-resolution':'Разрешение переменных Postman','runtime-evidence':'Доказательства выполнения',
 'broker-recovery':'Восстановление обработки сообщений',
 'broker-design':'Проектирование проверок брокеров',
 'origin-comparison':'Сравнение источников','cors-preflight':'Предварительное разрешение CORS','cors-credentials':'Учётные данные в CORS','cors-response':'Доступность ответа браузеру','network-uncertainty':'Неопределённый сетевой исход','http-errors':'Обработка HTTP-ошибок','response-exposure':'Доступ к заголовкам ответа','cookie-policy':'Политика cookies','evidence-scope':'Границы доказательства','cors-cache':'Кэширование разрешений CORS','origin-allowlist':'Разрешённые источники','csrf-model':'Модель CSRF','cors-matrix':'Матрица проверок CORS','browser-cors-tests':'Браузерные проверки CORS','idempotency':'Идемпотентность',
 'equivalence-partitions':'Классы эквивалентности','boundary-inclusivity':'Включённость границ','input-domain':'Область входных данных','boundary-coverage':'Покрытие границ','input-types':'Типы входных данных','boundary-validation':'Проверка граничных значений','test-data':'Тестовые данные','financial-invariants':'Финансовые инварианты','state-observation':'Наблюдение состояния','requirements-analysis':'Анализ требований','units':'Единицы измерения','pagination':'Пагинация','test-oracle':'Ожидаемый результат и оракул','edge-cases':'Крайние случаи','unicode-boundaries':'Границы строк Unicode','state-boundaries':'Границы состояний','concurrency':'Конкурентное выполнение','security-validation':'Проверка ограничений доступа','mutation-thinking':'Поиск ошибок через мутации','coverage-limits':'Ограничения покрытия','validator-code':'Код проверки входа','test-code':'Код автотестов','independent-oracle':'Независимый оракул','defect-report':'Описание дефекта',
}
export function PracticeFilters({params,change}:{params:URLSearchParams;change:(key:string,value:string)=>void}){
 const skills=[...new Set(tasks.flatMap(task=>task.learning?.skills??[]))].sort()
 const technologies=[...new Set(tasks.flatMap(task=>task.learning?.technologies??[]))].sort()
 const select=(key:string,label:string,options:[string,string][]) => <label className="study-field" key={key}>{label}<select value={params.get(key)??''} onChange={event=>change(key,event.target.value)}><option value="">Все</option>{options.map(([value,title])=><option key={value} value={value}>{title}</option>)}</select></label>
 return <div className="study-filter-grid">
  {select('topic','Тема',lessons.filter(lesson=>tasks.some(task=>task.lessonId===lesson.id)&&(!params.get('module')||lesson.moduleId===params.get('module'))).map(lesson=>[lesson.id,lesson.title]))}
  {select('mode','Режим практики',Object.entries(practiceModes))}
  {select('format','Формат задания',[...new Set(tasks.map(task=>task.kind))].map(kind=>[kind,taskLabel(kind)]))}
  {select('skill','Навык',skills.map(skill=>[skill,skillLabels[skill]??skill]))}
  {select('technology','Технология',technologies.map(tech=>[tech,tech]))}
  {select('help','Использование помощи',[['used','С подсказками'],['reference','Эталон просмотрен'],['none','Без помощи, по новой истории'],['unknown','Происхождение неизвестно']])}
  {select('errors','Ошибки',[['yes','Есть ошибки или записи в журнале']])}
  {select('sort','Порядок',[['recent','Последние попытки сначала']])}
  <label className="study-field">Попытка начиная с даты (UTC)<input type="date" value={params.get('after')??''} onChange={event=>change('after',event.target.value)}/></label>
 </div>
}
