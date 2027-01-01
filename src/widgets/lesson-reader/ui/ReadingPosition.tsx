import { Button } from '@/shared/ui'
import { Copy } from 'lucide-react'
import {useEffect, useState} from 'react'
import {Link} from 'react-router-dom'
import {useProgress} from '@/domain'
const names:Record<string,string>={theory:'Лекция',advanced:'Углублённая теория',examples:'Разобранные примеры',summary:'Конспект'}
export function ReadingPosition({lessonId,section,lecture}:{lessonId:string;section:string;lecture?:string}){
 const [message, setMessage] = useState('')
 async function copyLecture() {
   if (!lecture) return
   try {
     await navigator.clipboard.writeText(lecture)
     setMessage('Материал лекции скопирован')
   } catch {
     setMessage('Не удалось скопировать лекцию. Проверьте разрешение на доступ к буферу обмена.')
   }
 }
 useEffect(() => {
   if (!message) return
   const timer = window.setTimeout(() => setMessage(''), 4000)
   return () => window.clearTimeout(timer)
 }, [message])
 const position=useProgress(state=>state.data.learningProgress.reading[lessonId]),save=useProgress(state=>state.saveReadingPosition)
 useEffect(()=>{
  let timer:number|undefined
  const scroll=()=>{window.clearTimeout(timer);const top=window.scrollY;if(top>0)timer=window.setTimeout(()=>save(lessonId,section,top),500)}
  window.addEventListener('scroll',scroll,{passive:true})
  return()=>{window.clearTimeout(timer);window.removeEventListener('scroll',scroll)}
 },[lessonId,section,save])
 return <div className="study-reading-position"><p>Место чтения сохраняется после остановки прокрутки. Прохождение урока отмечается отдельно.</p><div className="study-actions"><Button onClick={()=>save(lessonId,section,window.scrollY)}>Сохранить место чтения</Button>{position&&(position.section===section?<Button onClick={()=>window.scrollTo({top:position.scrollTop,behavior:'instant'})}>Продолжить с сохранённого места</Button>:<Link className="study-link" to={`/lessons/${encodeURIComponent(lessonId)}?tab=${encodeURIComponent(position.section)}`}>Открыть сохранённый раздел: {names[position.section]??position.section}</Link>)}
   {lecture && <Button type="button" onClick={copyLecture}>
     <Copy size={16} aria-hidden="true" /> Скопировать материал лекции
   </Button>}
 </div>
 {message && <p role="status">{message}</p>}
 {position&&<small>Сохранено: {names[position.section]??position.section} · {new Date(position.updatedAt).toLocaleString('ru-RU')}</small>}</div>
}
