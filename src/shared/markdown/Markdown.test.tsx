import {render,screen,fireEvent} from '@testing-library/react'
import {expect,it} from 'vitest'
import {Markdown} from './Markdown'
it('searches the contents without hiding lecture text or treating fenced code as headings',()=>{
 render(<Markdown contents value={'## Запрос\nТекст лекции\n```text\n## Ложный заголовок\n```\n## **HTTP** ответ\nДругой текст'}/> )
 fireEvent.click(screen.getByText('Оглавление урока'))
 expect(screen.queryByRole('link',{name:'Ложный заголовок'})).toBeNull()
 fireEvent.change(screen.getByLabelText('Поиск раздела в оглавлении'),{target:{value:'HTTP ответ'}})
 expect(screen.getByRole('link',{name:'HTTP ответ'})).toBeTruthy()
 expect(screen.queryByRole('link',{name:'Запрос'})).toBeNull()
 expect(screen.getByText('Текст лекции')).toBeTruthy()
})

it('opens a hidden answer on search and preserves regular quotes',()=>{
 render(<Markdown contents value={'> Цитата\n\n> Показать ответ\n>\n> Скрытый разбор'}/> )
 const answer=screen.getByText('Показать ответ').closest('details')!
 expect(answer.open).toBe(false)
 expect(screen.getByText('Цитата').closest('blockquote')).toBeTruthy()
 fireEvent.change(screen.getByLabelText('Поиск по тексту раздела'),{target:{value:'Скрытый разбор'}})
 fireEvent.click(screen.getByText('Найти в материале'))
 expect(answer.open).toBe(true)
})
