import {links} from '@/content/knowledge/links'
import { Button, Input, Select, Textarea } from '@/shared/ui'
import {useState} from 'react'
import {Link} from 'react-router-dom'
import {tasks} from '@/content/catalog-summary'
import {useProgress} from '@/domain'
import {learningAttemptLabel,type LearningAttempt} from '@/domain/learning-progress'
const categories=['Ошибка применения правила','Пропущено исключение','Необоснованный вывод','Пробел в теории','Неверная модель области','Неверный ожидаемый результат','Пропущенное условие','Ошибка в коде','Неверная стратегия','Другое']
function Entry({attempt}:{attempt:LearningAttempt}){
 const note=useProgress(state=>state.data.learningProgress.mistakeNotes[attempt.id]),save=useProgress(state=>state.saveMistakeNote)
 const [category,setCategory]=useState(note?.category??''),[comment,setComment]=useState(note?.comment??''),[saved,setSaved]=useState(false)
 const task=tasks.find(task=>task.id===attempt.taskId)
 return <article className="study-card study-section study-stack"><h3>{task?.title??attempt.taskId}</h3><p>{new Date(attempt.at).toLocaleString('ru-RU')} · {learningAttemptLabel(attempt)}</p><p className="study-plaintext">{attempt.answer.join('\n')}</p><p>{attempt.feedback}</p>
  <label className="study-field">Моя категория ошибки<Select value={category} onChange={event=>{setCategory(event.target.value);setSaved(false)}}><option value="">Не классифицирована</option>{[...new Set([...categories,...(note?.category?[note.category]:[])])].map(value=><option key={value}>{value}</option>)}</Select></label>
  <label className="study-field">Причина и план исправления<Textarea rows={3} maxLength={10000} value={comment} onChange={event=>{setComment(event.target.value);setSaved(false)}}/></label>
  <Button onClick={()=>{save(attempt.id,category,comment);setSaved(true)}}>Сохранить запись журнала</Button>{saved&&<p role="status">Запись сохранена</p>}
  <Link className="study-link" to={`/practice?id=${encodeURIComponent(attempt.taskId)}`}>Повторить задачу</Link><Link className="study-link" to={`/lessons/${encodeURIComponent(attempt.lessonId)}`}>Повторить теорию</Link>{links[attempt.taskId]&&<Link className="study-link" to={'/knowledge?task='+attempt.taskId}>Разобрать правила</Link>}
 </article>
}
export function MistakesJournal(){
 const progress=useProgress(state=>state.data.learningProgress),[all,setAll]=useState(false),[visible,setVisible]=useState(20)
 const attempts=Object.values(progress.attempts).flat().filter(attempt=>all||attempt.result==='incorrect'||!!progress.mistakeNotes[attempt.id]?.category||!!progress.mistakeNotes[attempt.id]?.comment).sort((a,b)=>b.at.localeCompare(a.at))
 return <section className="study-stack"><h2>Журнал ошибок</h2><p>Категорию и причину задаёте вы. Формальный ключ обнаруживает расхождение, но не определяет причину. Старые ответы без подробной истории доступны через фильтр ошибок в практике.</p><label><Input type="checkbox" checked={all} onChange={event=>setAll(event.target.checked)}/> Показать все новые попытки для ручного разбора</label><p>Записей: {attempts.length}</p>{attempts.slice(0,visible).map(attempt=><Entry key={attempt.id} attempt={attempt}/>)}{!attempts.length&&<p>Записей пока нет. Выполните упражнение или включите все попытки, чтобы добавить свой разбор.</p>}{attempts.length>visible&&<Button onClick={()=>setVisible(visible+20)}>Показать ещё 20</Button>}</section>
}
