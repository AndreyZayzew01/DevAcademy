import {expect, it} from 'vitest'
import {tasks} from '../../../index'
import {taskLearningSchema} from '../../../learning-schema'

const lesson = tasks.filter(task => task.lessonId === 'f06')
const main = lesson.filter(task => task.practice)

it('публикует четыре блока SDLC отдельно от контрольной и старых ответов', () => {
  expect(main.map(task => task.practice?.number)).toEqual(Array.from({length:15}, (_,i) => i+1))
  expect(main.map(task => task.level)).toEqual([
    ...Array(4).fill('Junior'), ...Array(5).fill('Junior+'), ...Array(5).fill('Middle'), 'Middle+'
  ])
  expect(main[9].id).toBe('f06-t3')
  expect(lesson.filter(task => task.id === 'f06-t3')).toHaveLength(1)
  expect(lesson.find(task => task.id === 'f06-v2-models')?.practice).toBeUndefined()
  expect(main.filter(task => task.practice?.followUp)).toEqual([main[11]])
  for (const task of main) {
    taskLearningSchema.parse(task.learning)
    expect(new Set(task.learning?.hints).size).toBe(4)
    if (!task.correct) expect(task.criteria).toHaveLength(5)
  }
})

it('ключи соответствуют вариантам и порядку строк', () => {
  expect(main[0].correct).toEqual(['Анализ требований','Проектирование','Разработка','Тестирование','Выпуск','Сопровождение'])
  expect(main[1].correct?.map(option => option[0])).toEqual([...'ABDE'])
  expect(main[2].correct).toEqual([...'BFDEAC'])
  expect(main[3].correct).toEqual(['Sprint Planning','Daily Scrum','Sprint Review','Sprint Retrospective'])
  for (const task of main.slice(0,4)) {
    task.correct!.forEach((key,i) => expect(task.options ?? task.fields?.[i].choices).toContain(key))
    if (task.fields) expect(task.fields.map(field => field.choices?.[0])).not.toEqual(task.correct)
  }
})
