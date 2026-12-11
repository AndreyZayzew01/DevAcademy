import {useEffect,useState} from 'react'
import type {Task,Question} from '../content/types'
import {loadLessonBundle} from '../content/lesson-bundles'
import {LoadingSkeleton} from '../ui/LoadingSkeleton'
import {TaskWork} from './TaskWork'
import {QuestionWork} from './QuestionWork'

export function LibraryWork({id,lessonId,mode}:{id:string;lessonId:string;mode:'practice'|'questions'}){
 const key=mode+':'+id
 const [state,setState]=useState<{key:string;item?:Task|Question;error?:boolean}>({key:''})
 useEffect(()=>{
  let active=true
  void loadLessonBundle(lessonId).then(bundle=>{
   const item=(mode==='practice'?bundle.tasks:bundle.questions).find(entry=>entry.id===id)
   if(active)setState(item?{key,item}:{key,error:true})
  }).catch(()=>{if(active)setState({key,error:true})})
  return()=>{active=false}
 },[id,lessonId,mode,key])
 if(state.key!==key)return <LoadingSkeleton section/>
 if(state.error||!state.item)return <section><p role="alert">Не удалось загрузить материал. Обновите страницу и попробуйте снова.</p><button className="study-button" onClick={()=>window.location.reload()}>Обновить страницу</button></section>
 return 'prompt' in state.item?<TaskWork key={key} task={state.item}/>:<QuestionWork key={key} question={state.item}/>
}
