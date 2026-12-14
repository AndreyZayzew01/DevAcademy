import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ArchitectureLab } from '@/pages/architecture-lab'
import { ArchitectureWorkshop } from '@/pages/architecture-workshop'

describe('Architecture Lab: путь HTTP-запроса', () => {
  it('проходит учебный обмен до ответа интерфейса', () => {
    render(<MemoryRouter><ArchitectureLab /></MemoryRouter>)
    const advance = screen.getByRole('button', { name: /начать \/ следующий шаг/i })
    for (let i = 0; i < 6; i += 1) fireEvent.click(advance)
    expect(screen.getByRole('status')).toHaveTextContent('Учебный путь завершён')
    expect(screen.getByText(/Frontend обновляет состояние интерфейса/)).toBeInTheDocument()
  })

  it('локализует выбранный сбой и позволяет сбросить сценарий', () => {
    render(<MemoryRouter><ArchitectureLab /></MemoryRouter>)
    fireEvent.click(screen.getByRole('radio', { name: 'Backend' }))
    const advance = screen.getByRole('button', { name: /начать \/ следующий шаг/i })
    for (let i = 0; i < 3; i += 1) fireEvent.click(advance)
    expect(screen.getByRole('status')).toHaveTextContent('Симуляция остановлена')
    expect(screen.getByRole('alert')).toHaveTextContent('Диагностика учебного сбоя')
    expect(screen.getByText(/Сверьте контракт, серверные логи/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /сбросить/i }))
    expect(screen.getByRole('status')).toHaveTextContent('Готово к запуску')
  })
})

describe('Architecture Lab: модели этапа B', () => {
  it('распределяет запросы только между healthy экземплярами', () => {
    render(<MemoryRouter><ArchitectureWorkshop /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Балансировщик' }))
    fireEvent.click(screen.getByRole('button', { name: 'Отправить учебный запрос' }))
    fireEvent.click(screen.getByRole('button', { name: 'Отправить учебный запрос' }))
    expect(screen.getByText('Запрос назначен Backend A.')).toBeInTheDocument()
    expect(screen.getByText('Запрос назначен Backend B.')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Доступен для трафика' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Отправить учебный запрос' }))
    expect(screen.getByText('Запрос назначен Backend C.')).toBeInTheDocument()
  })

  it('показывает устаревший кэш без инвалидации и разрешает обнаружить его', () => {
    render(<MemoryRouter><ArchitectureWorkshop /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Кэш' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Инвалидация при записи' }))
    fireEvent.click(screen.getByRole('button', { name: 'Прочитать balance' }))
    fireEvent.click(screen.getByRole('button', { name: /изменить базу/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Прочитать balance' }))
    expect(screen.getByText(/Несогласованность:/)).toBeInTheDocument()
    expect(screen.getByText(/Cache Hit: возвращено 1000/)).toBeInTheDocument()
  })

  it('показывает Kafka redelivery, Rabbit routing, replica lag и rollback границы', () => {
    render(<MemoryRouter><ArchitectureWorkshop /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Kafka' }))
    fireEvent.click(screen.getByRole('button', { name: 'Опубликовать событие' }))
    fireEvent.click(screen.getByRole('button', { name: 'Прочитать следующую запись' }))
    fireEvent.click(screen.getByRole('button', { name: 'Перезапустить consumer' }))
    expect(screen.getByText(/может прийти повторно/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'RabbitMQ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Опубликовать' }))
    expect(screen.getByText(/routed to critical, all/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Репликация' }))
    fireEvent.click(screen.getByRole('button', { name: /записать значение 800/i }))
    expect(screen.getByText('Есть replication lag')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ACID' }))
    fireEvent.click(screen.getByRole('button', { name: /списать 200/i }))
    fireEvent.click(screen.getByRole('button', { name: /внедрить ошибку/i }))
    expect(screen.getByText(/счёт отправителя/i)).toBeInTheDocument()
    expect(screen.getByText('1000')).toBeInTheDocument()
  })

  it('моделирует Saga compensation, конкурентное обновление и Circuit Breaker recovery', () => {
    render(<MemoryRouter><ArchitectureWorkshop /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Saga' }))
    fireEvent.click(screen.getByRole('button', { name: 'Выполнить следующий шаг' }))
    fireEvent.click(screen.getByRole('button', { name: 'Выполнить следующий шаг' }))
    fireEvent.click(screen.getByRole('button', { name: 'Выполнить следующий шаг' }))
    expect(screen.getByText(/требуется компенсация/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Сбой компенсации' }))
    expect(screen.getByText(/требуется восстановление/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Race condition' }))
    fireEvent.change(screen.getByLabelText('Механизм'), { target: { value: 'conditional' } })
    for (const id of ['A', 'B', 'A', 'B', 'A', 'B']) fireEvent.click(screen.getByRole('button', { name: `Выполнить следующий шаг ${id}` }))
    expect(screen.getByText(/Финансовый инвариант сохраняется/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Circuit Breaker' }))
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Вызов завершился ошибкой' }))
    fireEvent.click(screen.getByRole('button', { name: 'Продвинуть virtual time' }))
    fireEvent.click(screen.getByRole('button', { name: 'Продвинуть virtual time' }))
    expect(screen.getByText('half-open')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Успешная probe' }))
    expect(screen.getByText('closed')).toBeInTheDocument()
  })

  it('фильтрует синтетические логи и строит trace цепочку', () => {
    render(<MemoryRouter><ArchitectureWorkshop /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Traces' }))
    fireEvent.change(screen.getByLabelText('Trace ID'), { target: { value: 'trace-demo-42' } })
    fireEvent.change(screen.getByLabelText('Уровень'), { target: { value: 'ERROR' } })
    expect(screen.getByText('Account dependency превысила timeout.')).toBeInTheDocument()
    expect(screen.getByText(/account · debitAndCredit/)).toBeInTheDocument()
    expect(screen.getByText(/Trace помогает восстановить наблюдаемый путь/)).toBeInTheDocument()
  })
})
