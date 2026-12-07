import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ArchitectureDesigner } from './ArchitectureDesigner'
import { useProgress } from '../domain'

describe('Architecture Designer',()=>{
  it('creates and persists an architecture with typed directed flow and test boundaries',()=>{
    useProgress.getState().reset()
    render(<MemoryRouter><ArchitectureDesigner/></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Добавить компонент'),{target:{value:'frontend'}})
    fireEvent.click(screen.getByRole('button',{name:'Добавить блок'}))
    fireEvent.change(screen.getByLabelText('Добавить компонент'),{target:{value:'database'}})
    fireEvent.click(screen.getByRole('button',{name:'Добавить блок'}))
    const nodes=screen.getAllByRole('button',{name:/перемещаемый компонент/i})
    expect(nodes).toHaveLength(2)
    const ids=useProgress.getState().data.architectureLab.diagrams
    expect(ids).toHaveLength(0)
    // The two selector options use the accessible component names.
    const from=screen.getByLabelText('Источник компонента'),to=screen.getByLabelText('Компонент назначения')
    fireEvent.change(from,{target:{value:within(from).getByRole('option',{name:'Frontend'}).getAttribute('value')}})
    fireEvent.change(to,{target:{value:within(to).getByRole('option',{name:'База данных'}).getAttribute('value')}})
    fireEvent.click(screen.getByRole('button',{name:/добавить поток/i}))
    expect(screen.getByText(/Контракты потоков/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:/сохранить/i}))
    expect(screen.getByRole('status')).toHaveTextContent('Схема сохранена')
    expect(useProgress.getState().data.architectureLab.diagrams).toHaveLength(1)
    expect(useProgress.getState().data.architectureLab.diagrams[0].edges).toHaveLength(1)
  })
})
