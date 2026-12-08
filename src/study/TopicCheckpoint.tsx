import type {Lesson,Task} from '../content'
import type {ExamItem} from '../domain/assessment'
import {NetworkExam} from './NetworkExam'
export function TopicCheckpoint({lesson,tasks}:{lesson:Lesson;tasks:Task[]}){
 const ids=lesson.learning?.checkpointTaskIds??[],pool=ids.map(id=>tasks.find(task=>task.id===id))
 if(!ids.length||pool.some(task=>!task))return <p role="alert">Контрольная работа не определена либо содержит неверную ссылку на задание.</p>
 const bank:ExamItem[]=pool.map(task=>({id:`checkpoint-${task!.id}`,lessonId:lesson.id,part:task!.kind==='single'?'theory':'practice',prompt:task!.prompt,options:task!.options??[],key:task!.correct?.[0]??null,reference:task!.solution,criteria:task!.criteria,followups:[],answer:'',points:null,correct:null}))
 return <NetworkExam moduleId={`checkpoint:${lesson.id}`} examTitle={`Контрольная: ${lesson.title}`} examBank={bank} hideReferenceUntilSubmit description="Проверка понимания и применения темы. Объективные ответы сверяются с ключом; открытые — по предметной рубрике самооценки. Эталоны скрыты до сдачи, ответы и история попыток сохраняются. Код здесь не выполняется."/>
}
