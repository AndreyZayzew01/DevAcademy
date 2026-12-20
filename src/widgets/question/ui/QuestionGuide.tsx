import { useState, useEffect, useRef } from 'react'
import { Route } from 'lucide-react'
import { Button, Input, Textarea } from '@/shared/ui'
import { cards } from '@/content/knowledge/foundations'
import type { Guide } from '@/content/expanded/m01/f02/guides'
import { initialGuide, useProgress, type GuideState } from '@/domain'

export function QuestionGuide({id,guide,onReturn}:{id:string,guide:Guide,onReturn:()=>void}){
 const state=useProgress(s=>s.data.guides?.[id])??initialGuide
 const save=useProgress(s=>s.saveGuide)
 const target=useRef<HTMLDivElement>(null)
 const [open,setOpen]=useState(false)
 const [hint,setHint]=useState(false)
 const answers=state.answers
 function setAnswers(value:Record<number,boolean>){update({answers:value})}
 const {index,phase,difficulties,review}=state
 const step=guide.steps[index]
 const basic=phase==='basic'
 const row=step?.rows?.[state.branch??-1]
 const support=row?.[2]??step
 const names=cards.filter(c=>difficulties.includes(c.id)).map(c=>c.title)
 useEffect(()=>{
  if(new URLSearchParams(location.search).get('guide')===id){
   setOpen(true)
   const frame=requestAnimationFrame(()=>target.current?.closest('article')?.scrollIntoView({block:'center'}))
   return ()=>cancelAnimationFrame(frame)
  }
 },[id])
 function update(patch:Partial<GuideState>){save(id,{...state,...patch})}
 function move(next:GuideState['phase'],position=index,branch?:number){
  setHint(false)

  const wrong=next==='basic'
  const knowledge=step?.rows?.[branch??-1]?.[2]??step
  update({phase:next,index:position,branch,answers:position===index?answers:{},
   ...(wrong?{review:true,difficulties:[...new Set([...difficulties,...knowledge.knowledgeIds])]}:{})})
 }
 function choice(i:number){
  const options=basic?support.basic:step.options
  return <Button key={phase+index+i} style={{whiteSpace:'normal',height:'auto',minHeight:40,overflowWrap:'anywhere'}}
   onClick={()=>move(i===0?(basic?'ask':'passed'):(basic?'explain':'basic'),index,basic&&i!==0?state.branch:undefined)}>{options[i]}</Button>
 }
 return <>
  <Button aria-expanded={open} onClick={()=>setOpen(!open)}><Route size={16}/>{open?'Свернуть разбор':'Разобрать по шагам'}</Button>
  <div ref={target} hidden={!open} style={{flexBasis:'100%',minWidth:0}}>
  {open && <section className="study-reference" aria-label="Пошаговый разбор">
   <div aria-live="polite">
   {step ? <>
    <strong>Шаг {index+1} из {guide.steps.length}</strong>
    {phase==='passed' ? <>
      <p>Верно. {step.why}</p>
      <Button onClick={()=>move('ask',index+1)}>Дальше</Button>
    </> : phase==='explain' ? <>
      <p>Разберём пример. {support.simpler} {support.basic[0]}.</p>
      <p>{support.why}</p>
      <Button onClick={()=>move('ask')}>Повторить шаг</Button>
    </> : <>
      {basic && <p>Пока неверно. {row && <>Проверьте пункт «{row[0]}». </>}Попробуем вопрос попроще.</p>}
      <p>{basic?support.simpler:step.prompt}</p>
      {step.rows && !basic ? <>
       {step.rows.map(([text],i)=><div key={i} style={{marginBlock:12}}>
        {step.labels ? <fieldset><legend>{text}</legend>
         {step.labels.map((label,j)=><label key={label} style={{display:'inline-block',padding:6}}>
          <Input type="radio" name={id+'-'+i} checked={answers[i]===(j===0)} onChange={()=>setAnswers({...answers,[i]:j===0})}/> {label}
         </label>)}
        </fieldset>:<label><Input type="checkbox" checked={!!answers[i]} onChange={e=>setAnswers({...answers,[i]:e.target.checked})}/> {text}</label>}
       </div>)}
       <Button variant="primary" disabled={!!step.labels&&step.rows.some((_,i)=>answers[i]===undefined)} onClick={()=>{
        const error=step.rows!.findIndex(([,correct],i)=>!!answers[i]!==correct)
        if(error<0)move('passed')
        else move('basic',index,error)
       }}>Проверить</Button>
      </>:<div className="study-actions">{((index+id.length+Number(basic))%2===0?[0,1]:[1,0]).map(choice)}</div>}
      {!basic && (hint?<p>{step.hint}</p>:<Button variant="plain" onClick={()=>setHint(true)}>Нужна подсказка</Button>)}
    </>}
    {cards.filter(c=>(row?support:step).knowledgeIds.includes(c.id)).map(card=>
     <details key={index+card.id}><summary>Вспомнить теорию · {card.title}</summary>
      <p>{card.en} — {card.statement}</p><p>{card.example}</p><p>{card.limit}</p>
     </details>)}
   </> : <>
    <strong>Теперь своими словами</strong>
    <p>{guide.conclusion}</p>
    <Textarea aria-label="Самостоятельный вывод" placeholder="Запишите свой вывод" rows={3} maxLength={4000} value={state.conclusion} onChange={e=>update({conclusion:e.target.value,completed:false})}/>
    <p>Проверьте, что вы назвали факт, объяснили вывод и указали его ограничения. Сверьте основной ответ с эталоном самостоятельно.</p>
    {state.completed && <p>Вывод сохранён. Самопроверка выполнена.</p>}
    <div className="study-actions">
     <Button disabled={!state.conclusion.trim()||state.completed} onClick={()=>update({completed:true,review:false})}>Вывод проверен, снять с повторения</Button>
     <Button variant="primary" onClick={()=>{setOpen(false);onReturn()}}>Вернуться к ответу</Button>
     <Button onClick={()=>{setHint(false);save(id,{...initialGuide,difficulties,review,conclusion:state.conclusion})}}>Пройти заново</Button>
    </div>
   </>}
   </div>
   {names.length>0 && <p>Возникали затруднения · {names.join(', ')}</p>}
   <label style={{display:'block',marginTop:12}}><Input type="checkbox" checked={review} onChange={e=>update({review:e.target.checked})}/> Повторить этот вопрос</label>
  </section>}
  </div>
 </>
}
