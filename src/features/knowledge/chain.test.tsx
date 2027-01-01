import {fireEvent, render, screen, within} from '@testing-library/react'
import {beforeEach, expect, it} from 'vitest'
import {useProgress} from '@/domain'
import {storageKey, decodeData} from '@/domain/storage'
import {TaskKnowledge} from './index'

const task='f02-t4'
const step=(id:string)=>({id, fact:id, why:'', rule:'', result:'', next:'', question:''})
const group=(n:number)=>within(screen.getByRole('group',{name:'Шаг '+n}))

beforeEach(()=>{
  useProgress.getState().updateKnowledge(prev=>({...prev,chains:{[task]:[step('A'),step('B')]}}))
  render(<TaskKnowledge id={task} guided={false} assist={()=>{}} append={()=>{}}/>)
})

// Другая вкладка уже записала изменения, но событие storage ещё не доставлено.
function incoming(ids:string[]){
  const data=decodeData(localStorage.getItem(storageKey)!)
  data.learningProgress.knowledge!.chains[task]=ids.map(id=>({...step(id),why:'из другой вкладки'}))
  localStorage.setItem(storageKey,JSON.stringify(data))
}
function read(){
  return decodeData(localStorage.getItem(storageKey)!).learningProgress.knowledge!.chains[task]
}

it('редактирует только выбранное поле, сохраняя одновременную вставку и обоснование',()=>{
  incoming(['C','A','B'])
  fireEvent.change(group(2).getByLabelText('Факт из условия'),{target:{value:'правка'}})
  expect(read()).toEqual(['C','A','B'].map(id=>({...step(id),why:'из другой вкладки',fact:id==='B'?'правка':id})))
  expect(group(3).getByLabelText('Факт из условия')).toHaveValue('правка')
})

it('перемещает и удаляет шаг по ID даже после сдвига индексов',()=>{
  incoming(['C','A','B'])
  fireEvent.click(group(2).getByText('Выше'))
  expect(read().map(s=>s.id)).toEqual(['C','B','A'])
  incoming(['D','C','B','A'])
  fireEvent.click(group(2).getByText('Удалить шаг'))
  expect(read().map(s=>s.id)).toEqual(['D','C','A'])
})

it('запоздалая правка не восстанавливает удалённый шаг',()=>{
  incoming(['A'])
  fireEvent.change(group(2).getByLabelText('Факт из условия'),{target:{value:'правка'}})
  expect(read().map(s=>s.id)).toEqual(['A'])
  expect(screen.getAllByRole('group')).toHaveLength(1)
})
