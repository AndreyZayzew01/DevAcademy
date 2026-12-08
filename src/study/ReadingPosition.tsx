import {useEffect} from 'react'
import {Link} from 'react-router-dom'
import {useProgress} from '../domain'
const names:Record<string,string>={theory:'Лекция',advanced:'Углублённая теория',examples:'Разобранные примеры',summary:'Конспект'}
export function ReadingPosition({lessonId,section}:{lessonId:string;section:string}){
 const position=useProgress(state=>state.data.learningProgress.reading[lessonId]),save=useProgress(state=>state.saveReadingPosition)
 useEffect(()=>{
  let timer:number|undefined
  const scroll=()=>{window.clearTimeout(timer);const top=window.scrollY;if(top>0)timer=window.setTimeout(()=>save(lessonId,section,top),500)}
  window.addEventListener('scroll',scroll,{passive:true})
  return()=>{window.clearTimeout(timer);window.removeEventListener('scroll',scroll)}
 },[lessonId,section,save])
 return <div className="study-reading-position"><p>Место чтения сохраняется после остановки прокрутки. Прохождение урока отмечается отдельно.</p><div className="study-actions"><button className="study-button" onClick={()=>save(lessonId,section,window.scrollY)}>Сохранить место чтения</button>{position&&(position.section===section?<button className="study-button" onClick={()=>window.scrollTo({top:position.scrollTop,behavior:'instant'})}>Продолжить с сохранённого места</button>:<Link className="study-link" to={`/lessons/${encodeURIComponent(lessonId)}?tab=${encodeURIComponent(position.section)}`}>Открыть сохранённый раздел: {names[position.section]??position.section}</Link>)}</div>{position&&<small>Сохранено: {names[position.section]??position.section} · {new Date(position.updatedAt).toLocaleString('ru-RU')}</small>}</div>
}
