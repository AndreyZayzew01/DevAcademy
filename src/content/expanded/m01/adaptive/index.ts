import { guides as pilot, type GuideStep, type Guide } from '../f02/guides'
import { cases, type Situation } from './cases'
import type { Question } from '../../../types'

const hints: Record<string,string> = {
  'TST-D01':'Определите, что именно проверяли и каким способом.',
  'TST-D02':'Найдите источник, с которым можно сверить результат.',
  'TST-D04':'Отделите наблюдение от предположения.',
  'TST-D06':'Сравните последствия, вероятность и стоимость проверки.',
  'TST-D07':'Разделите проявление проблемы и поиск её причины.',
  'TST-H01':'Уточните, какое условие изменилось между опытами.',
  'TST-P01':'Какие условия остались за пределами проверки?',
  'ERR-D01':'Разделите действие человека, результат его работы и поведение программы.',
  'ERR-D02':'Выделите конкретное нарушенное правило и условие проявления.',
  'VV-D01':'С чем сравнивают результат и как его получают?',
  'VV-D02':'Кто выполняет задачу и как выглядит успех для этого человека?',
}

function individual(item: Situation): GuideStep {
  const [simpler,correct,other] = item.support
  return {
    prompt: 'Верно ли утверждение? ' + item.claim,
    knowledgeIds:[item.knowledge],
    options:item.valid ? ['Верно','Неверно'] : ['Неверно','Верно'],
    why:item.why, hint:hints[item.knowledge], simpler, basic:[correct,other],
  }
}

function compare(item:Situation): GuideStep {
  const match = 'match' in item
  const examples = (match ? item.match : item.select).map(id=>cases[id])
  return {
    ...individual(item),
    knowledgeIds:[...new Set(examples.map(row=>row.knowledge))],
    prompt:match ? 'Сопоставьте каждое утверждение с оценкой.' : 'Выберите все верные утверждения.',
    labels:match ? ['Обосновано','Ошибка'] : undefined,
    rows:examples.map(row=>[row.claim,row.valid,individual(row)]),
    hint:examples.map((row,i)=>String(i+1)+'. '+row.support[0]).join(' '),
    why:examples.map((row,i)=>String(i+1)+'. '+(row.valid?'Верно. ':'Ошибка. ')+row.why).join(' '),
  }
}

export const routes:Record<string,GuideStep[]> = {}
for(const [id,guide] of Object.entries(pilot)) if(guide) routes[id]=guide.steps
for(const [id,item] of Object.entries(cases)) {
  const steps=[individual(item)]
  if(item.then) steps.push(individual(cases[item.then]))
  routes[id]=[...steps,compare(item)]
}

export function guideFor(question:Question):Guide|undefined {
  if(!Object.hasOwn(routes,question.id)) return
  return pilot[question.id] ?? {
    steps:routes[question.id],
    conclusion:question.followups[0] || question.title,
  }
}
