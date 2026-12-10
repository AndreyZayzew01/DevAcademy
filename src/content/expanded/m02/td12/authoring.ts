import type {Task, Question} from '../../../types'
import type {LessonLearning, PracticeMode} from '../../../learning-types'
export const ctfl='https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf'
export interface Exercise {
 key: string; title: string; mode: PracticeMode; kind: string; input: string; ask: string; output: string;
 answer: string; why: string; hints:[string, string, string, string]; criteria:[string, string, string, string, string];
 alternative: string; when: string; options?: string[]; correct?: string[];
}
export interface Interview {key: string; title: string; basic: string; middle: string; advanced: string; example: string; followup: string}
export function makeTasks(id: string, skill: string, prerequisites: string[], rows: Exercise[]): Task[]{
 return rows.map(r=>({
  id:`${id}-v2-${r.key}`, lessonId: id, title: r.title, kind: r.kind,
  level: r.mode==='guided'?'Junior': r.mode==='independent'?'Junior+':'Middle+',
  prompt:`${r.ask}\n\n Условия: ${r.input}\n\n Формат ответа: ${r.output}\n\n Сценарий синтетический. Открытый ответ оценивается самостоятельно по рубрике; код ученика в редакторе не исполняется.`,
  expected: r.output, hint: r.hints[0], solution:`${r.answer}\n\nПочему: ${r.why}\n\nАльтернатива: ${r.alternative} Условие выбора: ${r.when}\n\nОснова терминов: [ISTQB CTFL 4.0.1](${ctfl}). ${id==='td15'?'API примеров: [Jest](https://jestjs.io/docs/api), [асинхронность Jest](https://jestjs.io/docs/asynchronous), [Playwright](https://playwright.dev/docs/test-parameterize).':''} Числа и политики задаются условием конкретного примера.`,
  criteria: r.criteria, mistakes:[`Пропустить проверку: ${r.criteria[0]}`,'Выдать ограниченную модель или текстовый ответ за полное исполнение системы.'],
  ...(r.correct?{options: r.options, correct: r.correct}:{}),
  learning:{version:1, mode: r.mode, skills:[skill], technologies:[...(/Jest/.test(r.input)?['Jest']:[]),...(/Playwright/.test(r.input)?['Playwright']:[]),...(/REST API/.test(r.input)?['HTTP']:[]),...(r.kind==='code'&&r.input.includes('JSON')?['JSON']:['unit-test','debug','code-analysis'].includes(r.kind)?['JavaScript']:[])], prerequisites,
   input: r.input, preconditions:[r.input], constraints:['Числа, политики и модель покрытия заданы условием, а не универсальным стандартом.','Не выполнять неизвестный код и не менять реальные пользовательские данные.'],
   output: r.output, hints: r.hints, solutionSteps:[r.answer,`Ограничить вывод: ${r.why}`], rationale: r.why,
   alternatives:[{approach: r.alternative, when: r.when}], scenarios:[{input: r.input, expected: r.answer}], relatedLessonIds:[id,...prerequisites]},
 }))
}
export function makeQuestions(id: string, skill: string, rows: Interview[]): Question[]{
 return rows.map(r=>({id:`${id}-v2-question-${r.key}`, lessonId: id, title: r.title, level:'Middle', answer: r.basic,
  expanded:`${r.middle}\n\nУглубление: ${r.advanced}\n\n[ISTQB CTFL 4.0.1](${ctfl}). ${id==='td15'?'[Jest API](https://jestjs.io/docs/api), [Jest async](https://jestjs.io/docs/asynchronous), [Playwright](https://playwright.dev/docs/test-parameterize).':''}`, example: r.example, keywords:[skill], followups:[r.followup],
  mistakes:['Смешивать критерий покрытия, правильность ожидания и происхождение результата.'],
  criteria:[r.basic, r.middle, r.advanced], rubric:[`0–2: понятие: ${r.basic}`,`0–2: механизм: ${r.middle}`,`0–2: пример: ${r.example}`,`0–2: границы: ${r.advanced}`,`0–2: обоснование следующего шага: ${r.followup}`],
  learning:{version:1, skills:[skill], basic: r.basic, middle: r.middle, advanced: r.advanced, relatedLessonIds:[id]},
 }))
}
export function makeLearning(id: string, skill: string, prerequisites: string[], objectives: string[], titles: string[], checkpoint: string[], section: string): LessonLearning{
 return {version:1, scope:'standard', objectives, prerequisites, skills:[skill],
  sources:[{title:`ISTQB CTFL ${section}`, url: ctfl, kind:'standard', version:'4.0.1'},
   ...(id==='td15'?[{title:'Jest test.each', url:'https://jestjs.io/docs/api#testeachtablename-fn-timeout', kind:'implementation' as const},{title:'Playwright parameterization', url:'https://playwright.dev/docs/test-parameterize', kind:'implementation' as const},{title:'Playwright assertions', url:'https://playwright.dev/docs/test-assertions', kind:'implementation' as const}]:[])],
  sectionFiles:{lecture:`expanded/m02/${id}/lecture.md`, advanced:`expanded/m02/${id}/advanced.md`, examples:`expanded/m02/${id}/examples.md`, summary:`expanded/m02/${id}/summary.md`},
  workedExamples: titles.map((title, i)=>({id:`${id}-v2-example-${i+1}`, title, sectionFile:`expanded/m02/${id}/examples.md`})),
  checkpointTaskIds: checkpoint.map(key=>`${id}-v2-${key}`), review:{status:'pending', notes:'Авторское расширение последних четырёх тем m02. Исходный материал и legacy IDs сохранены. Новые открытые решения — самооценка. Node-эталон измеряет только явно размеченную учебную модель; запуск Jest/Playwright и пользовательского кода не заявлен. Предметное и UI review после интеграции.'},
 }
}
