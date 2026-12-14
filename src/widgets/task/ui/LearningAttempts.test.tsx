import {afterEach,beforeEach,expect,it} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {TaskWork} from './TaskWork'
import {boundaryTasks} from '@/content/expanded/m02/l02'
import {useProgress} from '@/domain'
beforeEach(()=>useProgress.getState().reset())
afterEach(cleanup)
it('restores a draft and records four-tier help separately from the formal result',()=>{
 const task=boundaryTasks.find(task=>task.kind==='single')!
 const view=render(<TaskWork task={task}/> )
 fireEvent.click(screen.getByLabelText(task.correct![0]))
 view.unmount()
 render(<TaskWork task={task}/> )
 expect((screen.getByLabelText(task.correct![0]) as HTMLInputElement).checked).toBe(true)
 fireEvent.click(screen.getByRole('button',{name:'Подсказка 3'}))
 fireEvent.click(screen.getByRole('button',{name:'Проверить ответ'}))
 expect(useProgress.getState().data.learningProgress.attempts[task.id][0]).toMatchObject({source:'objective',assistance:'major-help'})
 fireEvent.click(screen.getByRole('button',{name:'Сверить с эталоном'}))
 const restart=screen.getByRole('button',{name:'Новая попытка'})
 fireEvent.click(restart)
 fireEvent.keyDown(restart,{key:'Escape'})
 expect(restart).toHaveAttribute('aria-expanded','false')
 fireEvent.click(restart)
 fireEvent.click(screen.getByRole('button',{name:'Новая попытка без подсказок'}))
 cleanup()
 render(<TaskWork task={task}/> )
 expect(screen.queryByRole('button',{name:'Сверить с эталоном'})).toBeNull()
 expect(screen.getByRole('button',{name:'Подсказка 1'})).toBeDisabled()
 expect(screen.queryByText('Эталонное решение')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'Проверить ответ'}))
 expect(useProgress.getState().data.learningProgress.attempts[task.id][0]).toMatchObject({noHints:true,referencePreviouslyViewed:true})
 expect(screen.getAllByText(/эталон изучался ранее/).length).toBeGreaterThan(0)
})
it('resets only the current code draft after confirmation and preserves submitted evidence',()=>{
 const task=boundaryTasks.find(task=>task.kind==='code')!
 render(<TaskWork task={task}/> )
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'const answer = 42'}})
 fireEvent.click(screen.getByRole('button',{name:'Сохранить решение'}))
 const before=structuredClone(useProgress.getState().data.learningProgress.attempts[task.id])
 fireEvent.click(screen.getByRole('button',{name:'Сбросить черновик'}))
 expect(screen.getByRole('textbox')).toHaveValue('const answer = 42')
 fireEvent.click(screen.getByRole('button',{name:'Подтвердить сброс черновика'}))
 expect(screen.getByRole('textbox')).toHaveValue('')
 expect(useProgress.getState().data.learningProgress.attempts[task.id]).toEqual(before)
 expect(useProgress.getState().data.tasks[task.id].answer).toEqual(['const answer = 42'])
})
