export const kinds = {
  definition:'Определение',principle:'Принцип',rule:'Правило',property:'Свойство',
  classification:'Классификация',algorithm:'Алгоритм',formula:'Формула',constraint:'Ограничение',
  exception:'Исключение',heuristic:'Эвристика',practice:'Рекомендация',contract:'Учебный договор',
} as const
export type Knowledge = {
  id:string; type:keyof typeof kinds; title:string; en:string; statement:string
  lesson:string; context:string; example:string; limit:string; steps?:string[]
  authority:'Понятие'|'Методика курса'|'Математическое свойство'|'Условие задачи'|'Стандарт'|'Реализация'
  requires:string[]; related:string[]; source?:string; technology?:string
  level:'Junior'|'Middle'
}
export function matches(card:Knowledge,query:string){
  const normalize=(s:string)=>s.trim().toLowerCase().replaceAll('ё','е')
  return normalize([card.id,card.title,card.en,card.statement].join(' ')).includes(normalize(query))
}
export function checkKnowledge(cards:Knowledge[],lessons:string[],links:Record<string,string[]>,taskLessons:Record<string,string>){
  const errors:string[]=[],index=new Map(cards.map(c=>[c.id,c]))
  const idsSeen=new Set<string>(),done=new Set<string>(),active=new Set<string>()
  function visit(id:string){
    if(active.has(id)){errors.push('cycle '+id);return}
    if(done.has(id))return
    const card=index.get(id)
    if(!card){errors.push('missing '+id);return}
    active.add(id)
    for(const next of card.requires){
      visit(next)
      if(lessons.indexOf(index.get(next)?.lesson??'')>lessons.indexOf(card.lesson))errors.push('order '+id)
    }
    active.delete(id);done.add(id)
  }
  for(const c of cards){
    if(idsSeen.has(c.id))errors.push('duplicate '+c.id)
    idsSeen.add(c.id)
    if(!Object.hasOwn(kinds,c.type)||!lessons.includes(c.lesson)||![c.id,c.title,c.en,c.statement,c.context,c.limit,c.example].every(s=>s?.trim()))errors.push('invalid '+c.id)
    if(['Стандарт','Реализация'].includes(c.authority)&&!c.source?.startsWith('https://'))errors.push('source '+c.id)
    if(c.type==='algorithm'&&(!c.steps?.length||c.steps.some(s=>!s.trim())))errors.push('steps '+c.id)
    for(const next of c.related)if(!index.has(next)||next===c.id)errors.push('related '+c.id)
    visit(c.id)
  }
  for(const [task,ids] of Object.entries(links)){
    const pos=lessons.indexOf(taskLessons[task])
    if(pos<0||!ids.length)errors.push('task '+task)
    for(const id of ids){
      const c=index.get(id)
      if(!c)errors.push('missing '+task+' '+id)
      else if(lessons.indexOf(c.lesson)>pos)errors.push('future '+task+' '+id)
    }
  }
  return errors
}
