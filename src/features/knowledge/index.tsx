import {useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {lessons,tasks} from '@/content/catalog-summary'
import {cards} from '@/content/knowledge/foundations'
import {links,reasoningIds} from '@/content/knowledge/links'
import {kinds,matches,type Knowledge} from '@/content/knowledge/model'
import {emptyKnowledge,type KnowledgeState} from '@/domain/learning-progress'
import {useProgress} from '@/domain'
import {Button,Input,Textarea,Select} from '@/shared/ui'
import './knowledge.css'

const flags={bookmark:'В избранном',review:'На повторение',studied:'Изучено'}
function useKnowledge(){
 return useProgress(s=>s.data.learningProgress.knowledge??emptyKnowledge)
}
function Card({card,inline=false}:{card:Knowledge;inline?:boolean}){
 const state=useKnowledge(),update=useProgress(s=>s.updateKnowledge)
 const {id}=card
 return <details className="knowledge-item">
  <summary><small>{kinds[card.type]} · {id}</small><br/><strong>{card.title}</strong> · {card.en}</summary>
  <div className="study-stack">
   <small>{card.authority} · {card.level}</small>
   <p>{card.statement}</p>
   <p><strong>Когда применять. </strong>{card.context}</p>
   {card.steps&&<ol>{card.steps.map(step=><li key={step}>{step}</li>)}</ol>}
   <p><strong>Пример. </strong>{card.example}</p>
   <p><strong>Граница применения. </strong>{card.limit}</p>
   {card.source&&<a className="study-link" href={card.source} target="_blank" rel="noreferrer">Первоисточник · {new URL(card.source).hostname}</a>}
   <div className="knowledge-actions">{(Object.keys(flags) as (keyof typeof flags)[]).map(key=>
    <Button key={key} type="button" aria-pressed={state[key].includes(id)} onClick={()=>update(prev=>({...prev,[key]:prev[key].includes(id)?prev[key].filter(x=>x!==id):[...prev[key],id]}))}>
     {state[key].includes(id)?'✓ ':''}{flags[key]}
    </Button>)}</div>
   {!inline&&<>
    <Link className="study-link" to={'/lessons/'+card.lesson}>Урок · {lessons.find(l=>l.id===card.lesson)?.title}</Link>
    {card.requires.length>0&&<div>Сначала изучите {card.requires.map(x=><Link className="study-link" key={x} to={'/knowledge?card='+x}>{x} </Link>)}</div>}
    {card.related.map(x=><Link className="study-link" key={x} to={'/knowledge?card='+x}>Связь · {cards.find(c=>c.id===x)?.title}</Link>)}
    {tasks.filter(t=>links[t.id]?.includes(id)).map(t=><Link className="study-link" key={t.id} to={'/practice?id='+t.id}>{t.title}</Link>)}
   </>}
  </div>
 </details>
}

export function KnowledgeBase(){
 const [params,set]=useSearchParams(),state=useKnowledge()
 const attempts=useProgress(s=>s.data.learningProgress.attempts)
 const get=(key:string)=>params.get(key)??''
 function change(key:string,value:string){
  const next=new URLSearchParams(params)
  next.delete('card')
  if(key==='module')next.delete('lesson')
  if(value)next.set(key,value)
  else next.delete(key)
  set(next,{replace:true})
 }
 const filter=get('filter')
 const list=cards.filter(c=>(!get('card')||get('card')===c.id)&&matches(c,get('q'))&&
  (!get('task')||Object.hasOwn(links,get('task'))&&links[get('task')].includes(c.id))&&
  (!get('module')||lessons.some(l=>l.id===c.lesson&&l.moduleId===get('module')))&&
  (!get('lesson')||get('lesson')===c.lesson)&&(!get('type')||get('type')===c.type)&&(!get('level')||get('level')===c.level)&&
  (!filter||(filter==='errors'?Object.entries(links).some(([task,ids])=>ids.includes(c.id)&&attempts[task]?.[0]?.result==='incorrect'):
   Object.hasOwn(flags,filter)&&state[filter as keyof typeof flags].includes(c.id))))
 function select(key:string,label:string,items:Record<string,string>){
  return <Select aria-label={label} value={get(key)} onChange={e=>change(key,e.target.value)}>
   <option value="">{label}</option>{Object.entries(items).map(([id,title])=><option key={id} value={id}>{title}</option>)}
  </Select>
 }
 return <section className="study-card study-section study-stack">
  <h1>Справочник знаний</h1><p>Основы тестирования ПО и компьютерные сети</p>
  <Input aria-label="Поиск знаний" placeholder="Название, термин или код правила" value={get('q')} onChange={e=>change('q',e.target.value)}/>
  <div className="knowledge-filters">
   {select('module','Все модули',{m01:'Основы тестирования ПО',m05:'Сети и HTTP'})}
   {select('lesson','Все темы',Object.fromEntries(lessons.filter(l=>(!get('module')||get('module')===l.moduleId)&&cards.some(c=>c.lesson===l.id)).map(l=>[l.id,l.title])))}
   {select('type','Все типы',kinds)}
   {select('level','Все уровни',{Junior:'Junior',Middle:'Middle'})}
   {select('filter','Все карточки',{...flags,errors:'Ошибки в последней попытке'})}
  </div>
  <div className="knowledge-actions"><span role="status">Найдено {list.length}</span><Button onClick={()=>set({})}>Сбросить фильтры</Button></div>
  {list.map(card=><Card key={card.id} card={card}/>)}
 </section>
}
export function LessonKnowledge({id}:{id:string}){
 const list=cards.filter(c=>c.lesson===id)
 return list.length?<details className="study-card study-section knowledge-item">
  <summary>Определения, правила и алгоритмы · {list.length}</summary>
  {list.map(card=><Card key={card.id} card={card}/>)}
 </details>:null
}
type Steps=KnowledgeState['chains'][string]
const fields={fact:'Факт из условия',why:'Почему применимо',result:'Промежуточный вывод',next:'Следующий шаг',question:'Допущение, вопрос или недостающие данные'}
function Chain({id,list,append,assist}:{assist:()=>void;id:string;list:Knowledge[];append:(value:string)=>void}){
 const steps=useKnowledge().chains[id]??[],update=useProgress(s=>s.updateKnowledge)
 // Хранилище повторно применяет операцию после получения блокировки записи.
 function changeSteps(change:(current:Steps)=>Steps){
  update(prev=>({...prev,chains:{...prev.chains,[id]:change(prev.chains[id]??[])}}))
 }
 function add(){
  const step={id:crypto.randomUUID(),rule:'',fact:'',why:'',result:'',next:'',question:''}
  changeSteps(current=>[...current,step])
 }
 function move(stepId:string,offset:-1|1){
  changeSteps(current=>{
   const index=current.findIndex(step=>step.id===stepId)
   const target=index+offset
   if(index<0||target<0||target>=current.length)return current
   const next=current.slice()
   next.splice(target,0,...next.splice(index,1))
   return next
  })
 }
 return <section className="study-stack">
  <h4>Цепочка рассуждений</h4>
  <p>Личный черновик сохраняется между попытками. Выбрать основание с подсказкой, проверьте условия и сформулируйте вывод. Итоговый ответ можно написать отдельно.</p>
  {steps.map((step,i)=>{
   const edit=(key:string,value:string)=>changeSteps(current=>current.map(s=>s.id===step.id?{...s,[key]:value}:s))
   return <fieldset style={{minWidth:0}} key={step.id} className="study-stack"><legend>Шаг {i+1}</legend>
    <Select aria-label="Основание" value={step.rule} onChange={e=>{if(e.target.value)assist();edit('rule',e.target.value)}}>
     <option value="">Выберите основание</option>{list.map(c=><option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
    </Select>
    {(Object.keys(fields) as (keyof typeof fields)[]).map(k=><label key={k}>{fields[k]}<Textarea aria-label={fields[k]} maxLength={10000} value={step[k]} onChange={e=>edit(k,e.target.value)}/></label>)}
    <div className="knowledge-actions">
     <Button disabled={!i} onClick={()=>move(step.id,-1)}>Выше</Button>
     <Button disabled={i===steps.length-1} onClick={()=>move(step.id,1)}>Ниже</Button>
     <Button onClick={()=>changeSteps(current=>current.filter(s=>s.id!==step.id))}>Удалить шаг</Button>
    </div>
   </fieldset>
  })}
  <div className="knowledge-actions">
   <Button onClick={add}>Добавить шаг</Button>
   {steps.length>0&&<Button onClick={()=>append(steps.map((s,i)=>[String(i+1)+'.',s.fact,s.rule,s.why,s.result,s.next,s.question].filter(Boolean).join(' ')).join('\n'))}>Дополнить ответ</Button>}
  </div>
 </section>
}
function Assistant({list,guided}:{list:Knowledge[];guided:boolean}){
 const state=useKnowledge()
 const [q,search]=useState(''),[type,kind]=useState(''),[topic,lesson]=useState(''),[scope,show]=useState(guided?'linked':'all')
 const [moduleId,setModule]=useState('')
 const filtered=(scope==='linked'?list:cards).filter(c=>(!moduleId||lessons.some(l=>l.id===c.lesson&&l.moduleId===moduleId))&&matches(c,q)&&(!type||type===c.type)&&(!topic||c.lesson===topic)&&(scope!=='saved'||state.bookmark.includes(c.id)))
 return <div className="study-stack">
  <Input aria-label="Найти в справочнике" placeholder="Термин или код" value={q} onChange={e=>search(e.target.value)}/>
  <div className="knowledge-filters">
   <Select aria-label="Подборка" value={scope} onChange={e=>show(e.target.value)}>
    <option value="all">Все карточки</option><option value="linked">По задаче</option><option value="saved">Избранное</option>
   </Select>
   <Select aria-label="Тип знания" value={type} onChange={e=>kind(e.target.value)}>
    <option value="">Все типы</option>{Object.entries(kinds).map(([key,title])=><option key={key} value={key}>{title}</option>)}
   </Select>
   <Select aria-label="Модуль справочника" value={moduleId} onChange={e=>{setModule(e.target.value);lesson('')}}>
    <option value="">Все модули</option><option value="m01">Основы тестирования ПО</option><option value="m05">Сети и HTTP</option>
   </Select>
   <Select aria-label="Урок справочника" value={topic} onChange={e=>lesson(e.target.value)}>
    <option value="">Все темы</option>
    {lessons.filter(l=>(!moduleId||moduleId===l.moduleId)&&cards.some(c=>c.lesson===l.id)).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
   </Select>
  </div>
  {topic&&<Link target="_blank" rel="noopener" className="study-link" to={'/lessons/'+topic}>Читать урок в новой вкладке</Link>}
  <div className="knowledge-results">{filtered.length?filtered.map(card=><Card key={card.id} card={card} inline/>):'Карточек по этим условиям нет'}</div>
 </div>
}
export function TaskKnowledge({id,assist,append,guided}:{guided:boolean;id:string;assist:()=>void;append:(value:string)=>void}){
 const [open,setOpen]=useState(guided)
 const list=cards.filter(c=>links[id]?.includes(c.id))
 return <div className="study-stack">
  <Button aria-expanded={open} onClick={()=>{if(!open)assist();setOpen(!open)}}>Справочник по задаче · считается подсказкой</Button>
  {open&&<Assistant list={list} guided={guided}/>}
  {reasoningIds.includes(id)&&<Chain id={id} list={cards} append={append} assist={assist}/>}
 </div>
}
