import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkAnswer,
  createProgressStore,
  dueDay,
  exportData,
  lessonPercent,
  totalPercent,
  type Flag,
  type ProgressRepository,
} from './index'

const flags: Flag[] = ['theory', 'examples', 'quiz', 'practice', 'explain']

function repository(): ProgressRepository {
  let value: string | null = null
  return {
    read: () => value,
    write: (next) => {
      value = next
    },
    subscribe: () => () => {},
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 5, 23, 45))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Освоение материала', () => {
  it('сохраняет историю решений и переносит её через резервную копию', () => {
    const get = createProgressStore(repository()).getState
    get().saveTask('td-task', ['первый ответ'], 'incorrect')
    get().saveTask('td-task', ['второй ответ'], 'correct')
    expect(get().data.tasks['td-task'].attempts?.map((attempt) => attempt.answer)).toEqual([['второй ответ'], ['первый ответ']])
    const restored = createProgressStore(repository()).getState
    restored().importData(exportData(get().data))
    expect(restored().data.tasks['td-task'].attempts).toHaveLength(2)
  })
  it('фиксирует использование подсказки в истории', () => {
    const get = createProgressStore(repository()).getState
    get().recordHint('td-task')
    expect(get().data.history[0]).toMatchObject({ id: 'td-task', kind: 'hint-opened' })
  })
  it('учитывает независимые обратимые отметки только для уроков программы', () => {
    const get = createProgressStore(repository()).getState
    get().rateLesson('a', 5)
    get().saveTask('task-a', ['один'], 'correct')
    expect(lessonPercent(get().data, 'a')).toBe(0)
    flags.forEach((flag) => get().setFlag('a', flag, true))
    get().setFlag('a', 'examples', false)
    get().setFlag('archived', 'theory', true)
    expect(lessonPercent(get().data, 'a')).toBe(80)
    expect(lessonPercent(get().data, 'b')).toBe(0)
    expect(totalPercent(get().data, ['a', 'b'])).toBe(40)
    expect(totalPercent(get().data, [])).toBe(0)
  })

  it('хранит реальные переходы отметок и каждую объективную попытку', () => {
    const get = createProgressStore(repository()).getState
    get().openLesson('a')
    get().setFlag('a', 'theory', true)
    get().setFlag('a', 'theory', true)
    get().setFlag('a', 'theory', false)
    get().saveTask('t', ['b'], 'incorrect')
    get().saveTask('t', ['b'], 'incorrect')
    get().saveTask('t', ['a'], 'correct')
    expect(get().data.history.map(({ kind }) => kind)).toEqual([
      'task-correct',
      'task-incorrect',
      'task-incorrect',
      'flag-theory-off',
      'flag-theory-on',
      'lesson-opened',
    ])
    expect(get().data.tasks.t.result).toBe('correct')
    expect(get().data.lastLesson).toBe('a')
  })
})

describe('Объективная проверка ответов', () => {
  it('сравнивает полный набор вариантов независимо от порядка', () => {
    const solution = ['b', 'a']
    expect(checkAnswer(solution, ['a', 'b'])).toBe(true)
    expect(solution).toEqual(['b', 'a'])
    expect(checkAnswer(solution, ['b'])).toBe(false)
    expect(checkAnswer(solution, ['b', 'c'])).toBe(false)
    expect(checkAnswer(solution, ['b', 'b'])).toBe(false)
    expect(checkAnswer(['a', 'a'], ['a', 'b'])).toBe(false)
    expect(checkAnswer(['a'], [])).toBe(false)
    expect(checkAnswer([], [])).toBe(false)
  })
})

describe('Интервальное повторение', () => {
  it.each([
    [1, 1],
    [2, 3],
    [3, 7],
    [4, 14],
    [5, 30],
  ])('для уровня %i планирует повторение через %i календарных дней', (level, days) => {
    const get = createProgressStore(repository()).getState
    get().rateLesson('a', level)
    const lesson = get().data.lessons.a
    expect(lesson.lastReview).toBe(new Date().toISOString())
    const due = new Date()
    due.setDate(due.getDate() + days)
    expect(lesson.nextReview).toBe(due.toISOString())
  })

  it('пересчитывает интервал от повторной оценки и снимает расписание для уровня ноль', () => {
    const get = createProgressStore(repository()).getState
    get().rateLesson('a', 5)
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59))
    get().rateLesson('a', 1)
    expect(dueDay(get().data.lessons.a.nextReview!)).toBe('2027-01-01')
    get().rateLesson('a', 0)
    expect(get().data.lessons.a.nextReview).toBeNull()
    expect(get().data.lessons.a.rating).toBe(0)
  })
})

describe('Резервная копия и хранилище', () => {
  it('сохраняет прежний ответ из старого профиля при записи новой версии', () => {
    const target = repository()
    const store = createProgressStore(target)
    const old = { ...store.getState().data, questions: { q: { answer: 'Прежний ответ', level: 2 } } }
    store.getState().importData(JSON.stringify(old))
    store.getState().saveQuestion('q', 'Новый ответ', 4)
    store.getState().saveQuestion('q', 'Новый ответ', 4)
    expect(createProgressStore(target).getState().data.questions.q).toMatchObject({
      answer: 'Новый ответ',
      level: 4,
      previousAnswers: [{ answer: 'Прежний ответ', level: 2, at: null }],
    })
  })

  it('переносит все данные и сохраняет результаты самостоятельной тренировки', () => {
    const from = createProgressStore(repository()).getState
    from().openLesson('a')
    from().saveNote('a', 'Сравнить контракты')
    from().rateLesson('a', 3)
    from().toggleFavorite('q')
    from().toggleFavorite('remove')
    from().toggleFavorite('remove')
    from().saveTask('t', ['моё решение'], 'saved')
    from().saveTask('t', ['моё решение'], 'self-checked')
    from().saveQuestion('q', 'контракт', 2)
    from().saveInterview([{ id: 'q', answer: 'Обновлённый ответ', level: 4 }])
    from().setTheme('dark')
    const target = repository()
    const current = createProgressStore(target).getState
    current().importData(exportData(from().data))
    expect(current().data).toEqual(from().data)
    expect(current().data.questions.q).toMatchObject({
      answer: 'Обновлённый ответ',
      level: 4,
      previousAnswers: [{ answer: 'контракт', level: 2 }],
    })
    expect(current().data.favorites).toEqual(['q'])
    expect(createProgressStore(target).getState().data).toEqual(from().data)
    current().reset()
    expect(current().data).toEqual(createProgressStore(repository()).getState().data)
    expect(createProgressStore(target).getState().data).toEqual(current().data)
  })

  it('отклоняет повреждённый JSON, чужую версию и неправильные вложенные данные без потери прогресса', () => {
    const get = createProgressStore(repository()).getState
    get().saveNote('a', 'Не терять')
    const previous = get().data
    const invalid = [
      '{',
      'null',
      '{}',
      JSON.stringify({ ...previous, version: 999 }),
      JSON.stringify({ ...previous, favorites: 'a' }),
      JSON.stringify({ ...previous, tasks: { a: { answer: [false], result: 'correct' } } }),
      JSON.stringify({ ...previous, lessons: { a: { ...previous.lessons.a, nextReview: 'вчера' } } }),
      JSON.stringify({ ...previous, questions: { a: { answer: '', level: 7 } } }),
      JSON.stringify({ ...previous, interviews: [{ at: '2026-12-05', entries: [] }] }),
      JSON.stringify({ ...previous, questions: { ['__proto__']: { answer: '', level: 0 } } }),
    ]
    for (const raw of invalid) {
      expect(() => get().importData(raw)).toThrow()
      expect(get().data).toBe(previous)
    }
  })

  it('повторяет несохранённую запись после восстановления хранилища', () => {
    const backend = repository()
    const get = createProgressStore(backend).getState
    vi.spyOn(backend, 'write').mockImplementationOnce(() => {
      throw Error('QuotaExceededError')
    })
    get().saveNote('a', 'Восстановить')
    expect(get().error).toBeTruthy()
    expect(get().data.lessons.a.note).toBe('Восстановить')
    get().toggleFavorite('b')
    expect(get().error).toBeNull()
    expect(createProgressStore(backend).getState().data).toEqual(get().data)
  })

  it('сохраняет внешний прогресс при последовательных изменениях из двух вкладок', () => {
    const backend = repository()
    const first = createProgressStore(backend).getState
    const second = createProgressStore(backend).getState
    first().saveNote('a', 'Вкладка один')
    second().saveNote('b', 'Вкладка два')
    first().saveQuestion('q', 'Дополнение', 2)
    expect(first().data.lessons.b.note).toBe('Вкладка два')
    expect(createProgressStore(backend).getState().data.lessons.a.note).toBe('Вкладка один')
  })

  it('переносит исправление хранилища и сброс из соседней вкладки', () => {
    const backend = repository()
    let refresh = () => {}
    backend.subscribe = (listener) => {
      refresh = listener
      return () => {}
    }
    backend.write('broken')
    const one = createProgressStore(backend).getState
    expect(one().error).toBeTruthy()
    const fresh = createProgressStore(repository()).getState
    fresh().setTheme('dark')
    backend.write(exportData(fresh().data))
    refresh()
    expect(one().data.theme).toBe('dark')
    expect(one().error).toBeNull()
  })

  it('после получения блокировки объединяет изменения параллельных вкладок', () => {
    const backend = repository()
    const writes: Array<() => void> = []
    backend.withWriteLock = (write) => {
      writes.push(write)
      return Promise.resolve()
    }
    const first = createProgressStore(backend).getState
    const second = createProgressStore(backend).getState
    first().saveNote('a', 'Данные первой вкладки')
    second().saveNote('b', 'Данные второй вкладки')
    second().toggleFavorite('q')
    expect(second().data.favorites).toEqual(['q'])
    expect(writes).toHaveLength(2)
    writes.reverse().forEach((write) => write())
    expect(first().data.lessons.b.note).toBe('Данные второй вкладки')
    expect(first().data.favorites).toEqual(['q'])
    expect(createProgressStore(backend).getState().data.lessons.a.note).toBe('Данные первой вкладки')
  })

  it('сохраняет повреждённую копию в браузере до явного сброса или импорта', () => {
    const backend = repository()
    backend.write('broken')
    const get = createProgressStore(backend).getState
    expect(get().error).toBeTruthy()
    get().openLesson('a')
    expect(backend.read()).toBe('broken')
    expect(get().data.lastLesson).toBe('a')
    get().reset()
    expect(get().error).toBeNull()
    expect(createProgressStore(backend).getState().data.lastLesson).toBeNull()
  })
})
