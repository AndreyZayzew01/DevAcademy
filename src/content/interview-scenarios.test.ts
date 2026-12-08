import {expect,it} from 'vitest'
import {questions,lessons} from './index'
import {interviewScenarios} from './interview-scenarios'
it('prepared routes reference existing questions in their module and always reach a finite review',()=>{
 for(const scenario of interviewScenarios){
  const walk=(id:string,visited:Set<string>)=>{
   expect(visited.has(id),`Цикл ${id}`).toBe(false)
   const question=questions.find(question=>question.id===id)
   expect(question,`Отсутствует ${id}`).toBeDefined()
   expect(lessons.find(lesson=>lesson.id===question!.lessonId)?.moduleId).toBe(scenario.moduleId)
   const choices=scenario.steps[id]
   expect(choices?.length,`Нет завершающего перехода ${id}`).toBeGreaterThan(0)
   for(const choice of choices)if(choice.nextId)walk(choice.nextId,new Set([...visited,id]))
  }
  walk(scenario.rootQuestionId,new Set())
 }
})
