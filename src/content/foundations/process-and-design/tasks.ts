import { processTasks } from './tasks-process'
import { levelsTasks } from './tasks-levels'
import { changeTasks } from './tasks-changes'
import type { Task } from '../../types'

export const tasks: Task[] = [...processTasks, ...levelsTasks, ...changeTasks]
