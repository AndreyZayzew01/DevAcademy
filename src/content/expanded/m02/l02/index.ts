import type {LessonLearning} from '../../../learning-types'
export {boundaryTasks} from './tasks'
export {boundaryQuestions} from './questions'
export const boundaryLearning:LessonLearning={
 version:1,scope:'fundamental',objectives:['Определять область, классы, шаг и включённость до выбора данных.','Различать полный CTFL BVA и ограниченную модель соседей порогов.','Строить независимый oracle для response и состояния.','Объяснять ограничения числового покрытия и выбирать дополнительные техники.'],prerequisites:['td02'],skills:['equivalence-partitions','boundary-analysis','independent-oracle','test-data'],
 sources:[{title:'ISTQB CTFL4.0.1 §4.2',url:'https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf',kind:'standard',version:'4.0.1'},{title:'ISTQB BVA clarification',url:'https://istqb.org/wp-content/uploads/2025/10/Boundary-Value-Analysis-white-paper.pdf',kind:'recommendation',version:'2025'}],
 sectionFiles:{lecture:'expanded/m02/l02/lecture.md',advanced:'expanded/m02/l02/advanced.md',examples:'expanded/m02/l02/examples.md',summary:'expanded/m02/l02/summary.md'},
 workedExamples:['Срок хранения','ASCII длина','Деньги','Строгий возраст','Размер файла','Пагинация','Истечение token','Округление корзины'].map((title,i)=>({id:`l02-v2-example-${i+1}`,title,sectionFile:'expanded/m02/l02/examples.md'})),
 checkpointTaskIds:['l02-v2-check-domain','l02-v2-check-grid','l02-v2-check-method','l02-v2-check-side-effects'],review:{status:'reviewed',at:'2026-12-08T04:05:12.000Z',notes:'Предметное review генератора,4 sections,20 заданий и12 вопросов выполнено; замечания pagination/округления исправлены. Педагогическая проверка:8 разных worked cases,5 режимов,4 hints и предметные rubrics всех20 новых задач. Published IDs/expected не менялись, старые результаты не пересчитывались. Ограничения physical domain/grid и текстового кода явно описаны; Node reference3/3 и browser paths проверены.'},
}
