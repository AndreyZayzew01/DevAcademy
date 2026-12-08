import {useEffect,useState} from 'react'
import {loadLearningSection} from '../content/load-material'
import {Markdown} from './Markdown'
export function LearningSection({file}:{file:string}){
 const [state,setState]=useState<{text:string;error:string}>({text:'',error:''})
 useEffect(()=>{let active=true;setState({text:'',error:''});void loadLearningSection(file).then(text=>{if(active)setState({text,error:''})}).catch(error=>{if(active)setState({text:'',error:String(error)})});return()=>{active=false}},[file])
 if(state.error)return <p role="alert">{state.error}</p>
 if(!state.text)return <p role="status">Загружается выбранный учебный раздел…</p>
 return <article className="study-card study-reading"><Markdown value={state.text} contents/></article>
}
