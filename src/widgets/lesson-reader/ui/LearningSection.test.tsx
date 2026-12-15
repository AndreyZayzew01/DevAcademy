import {render,screen} from '@testing-library/react'
import {it,expect} from 'vitest'
import {LearningSection} from './LearningSection'
it('loads the selected real Markdown section and handles an unsupported file explicitly',async()=>{const view=render(<LearningSection file="expanded/m02/l02/examples.md"/>);expect(await screen.findByRole('heading',{name:/Пример 8\./})).toBeTruthy();view.unmount();render(<LearningSection file="outside.md"/>);expect(await screen.findByRole('alert')).toHaveTextContent('не найден')})
