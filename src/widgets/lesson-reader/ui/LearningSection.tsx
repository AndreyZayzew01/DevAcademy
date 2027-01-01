import {useEffect,useState} from 'react'
import {loadLearningSection} from '@/content/load-material'
import {Markdown} from '@/shared/markdown'
import {ReadingPosition} from './ReadingPosition'
import { LoadingSkeleton } from '@/shared/ui'
export function LearningSection({file,lessonId,section}:{file:string|string[];lessonId?:string;section?:string}){
 const [state,setState]=useState<{text:string;error:string}>({text:'',error:''})
 useEffect(()=>{let active=true;setState({text:'',error:''});void loadLearningSection(file).then(text=>{if(active)setState({text,error:''})}).catch(error=>{if(active)setState({text:'',error:String(error)})});return()=>{active=false}},[file])
 if(state.error)return <p role="alert">{state.error}</p>
 if(!state.text)return <LoadingSkeleton section />
 return <article className="study-card study-reading">{lessonId&&section&&<ReadingPosition key={`${lessonId}:${section}`} lessonId={lessonId} section={section} lecture={section === "theory" ? state.text : undefined}/>}<Markdown value={state.text} contents/></article>
}
