import { expect, it } from 'vitest'
import { tasks } from './catalog-summary'
import { publishedTaskDescriptions } from './task-description'

it('опубликованные описания привязаны к существующим задачам', () => {
  const ids = new Set(tasks.map(task => task.id))
  expect(Object.keys(publishedTaskDescriptions).filter(id => !ids.has(id))).toEqual([])
})
