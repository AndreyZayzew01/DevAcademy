import { describe, expect, it } from 'vitest'
import { acknowledgeRabbit, acknowledgeKafka, advanceRace, advanceSaga, callCircuit, compensateSaga, createCircuitModel, createKafkaModel, createRabbitModel, createRaceModel, createReplicationModel, createSagaState, createTransactionModel, deliverKafka, deliverRabbit, produceKafka, publishRabbit, replicateData, restartKafkaConsumer, tickCircuit, transactionStep, writePrimary } from './architecture-distributed'

describe('учебные модели брокеров и распределённых данных', () => {
  it('Kafka consumer возобновляет чтение с committed offset после restart', () => {
    let state = produceKafka(createKafkaModel(), 'TransferCompleted')
    state = deliverKafka(state)
    expect(state.delivery?.offset).toBe(0)
    state = restartKafkaConsumer(state)
    state = deliverKafka(state)
    expect(state.delivery?.id).toBe('event-1')
    state = acknowledgeKafka(state)
    expect(state.committedOffset).toBe(1)
    expect(deliverKafka(restartKafkaConsumer(state)).events.at(-1)).toContain('Новых записей')
  })

  it('RabbitMQ-модель маршрутизирует в каждую подходящую очередь и requeue-ит без ack', () => {
    let state = publishRabbit(createRabbitModel(), 'payment.failed')
    expect(state.queues.critical).toHaveLength(1)
    expect(state.queues.all).toHaveLength(1)
    state = deliverRabbit(state)
    const delivered = state.pending?.message
    state = acknowledgeRabbit(state, false)
    expect(state.queues.critical[0]).toBe(delivered)
    expect(state.events.at(-1)).toContain('повторно')
  })

  it('replica показывает расхождение до применения новой версии', () => {
    let state = writePrimary(createReplicationModel(), 800)
    expect(state.replica).toBe(1000)
    state = replicateData(state)
    expect(state.replica).toBe(800)
  })

  it('transaction не коммитит неполный перевод, rollback восстанавливает состояние', () => {
    let state = transactionStep(createTransactionModel(), 'debit')
    expect(transactionStep(state, 'commit').status).toBe('debited')
    state = transactionStep(state, 'fail')
    expect(state.status).toBe('rolled-back')
    expect(state.sender).toBe(1000)
    expect(state.recipient).toBe(400)
  })

  it('commit фиксирует только полный перевод с сохранением суммы', () => {
    let state = transactionStep(createTransactionModel(), 'debit')
    state = transactionStep(state, 'credit')
    state = transactionStep(state, 'commit')
    expect(state.status).toBe('committed')
    expect(state.sender + state.recipient).toBe(1400)
  })

  it('Saga откатывает завершённые шаги в обратном порядке и показывает ошибку compensation', () => {
    let state = createSagaState('Списать оплату')
    state = advanceSaga(state)
    state = advanceSaga(state)
    state = advanceSaga(state)
    expect(state.status).toBe('compensating')
    state = compensateSaga(state, true)
    expect(state.status).toBe('compensation-failed')
    state = compensateSaga(state)
    state = compensateSaga(state)
    expect(state.status).toBe('rolled-back')
    expect(state.compensated).toEqual(['Зарезервировать товар', 'Создать заказ'])
  })

  it('conditional update предотвращает lost update в заданном расписании двух списаний', () => {
    let unsafe = createRaceModel('unsafe')
    unsafe = advanceRace(advanceRace(advanceRace(advanceRace(unsafe, 'A'), 'B'), 'A'), 'B')
    unsafe = advanceRace(advanceRace(unsafe, 'A'), 'B')
    expect(unsafe.recordedOutgoing).toBe(1600)
    expect(unsafe.balance + unsafe.recordedOutgoing).not.toBe(1000)
    let safe = createRaceModel('conditional')
    safe = advanceRace(advanceRace(advanceRace(advanceRace(safe, 'A'), 'B'), 'A'), 'B')
    safe = advanceRace(advanceRace(safe, 'A'), 'B')
    expect(safe.recordedOutgoing).toBe(800)
    expect(safe.balance + safe.recordedOutgoing).toBe(1000)
  })

  it('после провала пробы отсчитывает новую паузу, локальные отказы её не продлевают', () => {
    let state = createCircuitModel()
    for (const success of [false, false, true, false]) state = callCircuit(state, success)
    expect(state).toMatchObject({ status: 'closed', failures: 1 })
    state = callCircuit(callCircuit(state, false), false)
    expect(state).toMatchObject({ status: 'open', openedAt: 0 })
    state = callCircuit(tickCircuit(state), true)
    expect(state).toMatchObject({ status: 'open', openedAt: 0, time: 1 })
    state = tickCircuit(state)
    expect(state.status).toBe('half-open')
    state = callCircuit(state, false)
    expect(state).toMatchObject({ status: 'open', openedAt: 2 })
    state = tickCircuit(state)
    expect(state.status).toBe('open')
    state = tickCircuit(state)
    expect(state.status).toBe('half-open')
    expect(callCircuit(state, true)).toMatchObject({ status: 'closed', failures: 0, openedAt: null })
  })
  it('Circuit Breaker открывается по порогу, допускает probe и закрывается по успеху', () => {
    let state = createCircuitModel()
    state = callCircuit(callCircuit(callCircuit(state, false), false), false)
    expect(state.status).toBe('open')
    state = tickCircuit(tickCircuit(state))
    expect(state.status).toBe('half-open')
    state = callCircuit(state, true)
    expect(state.status).toBe('closed')
    expect(state.failures).toBe(0)
  })
})

it('continues Kafka offsets and delivers retained records when the workshop trims history',()=>{
  let state=createKafkaModel()
  for(let i=0;i<102;i++){
    state=produceKafka(state,String(i))
    state.messages=state.messages.slice(-100)
  }
  expect(new Set(state.messages.map(item=>item.id)).size).toBe(100)
  expect(state.messages.at(-1)?.offset).toBe(101)
  const first=deliverKafka(restartKafkaConsumer(state))
  expect(first.delivery?.offset).toBe(2)
  expect(first.committedOffset).toBe(0)
  expect(first.events.join(' ')).toContain('недоступны')
  expect(deliverKafka(acknowledgeKafka(first)).delivery?.offset).toBe(3)
})

it('проверяет все 20 порядков двух списаний из урока arch20', () => {
  const schedules: ('A' | 'B')[][] = []
  function enumerate(prefix: ('A' | 'B')[], a: number, b: number) {
    if (!a && !b) schedules.push(prefix)
    if (a) enumerate([...prefix, 'A'], a - 1, b)
    if (b) enumerate([...prefix, 'B'], a, b - 1)
  }
  enumerate([], 3, 3)
  expect(new Set(schedules.map(order => order.join(''))).size).toBe(20)
  const conflicts: string[] = []
  for (const order of schedules) {
    const safe = order.reduce(advanceRace, createRaceModel('conditional'))
    const unsafe = order.reduce(advanceRace, createRaceModel('unsafe'))
    expect(safe.operations.map(op => op.phase).sort()).toEqual(['done', 'rejected'])
    expect(safe.balance).toBe(200)
    expect(safe.recordedOutgoing).toBe(800)
    expect(unsafe.balance).toBe(200)
    if (unsafe.balance + unsafe.recordedOutgoing !== 1000) {
      expect(unsafe.recordedOutgoing).toBe(1600)
      conflicts.push(order.join(''))
    }
  }
  expect(conflicts).toHaveLength(18)
  expect(conflicts).toContain('ABABAB')
  expect(conflicts).not.toContain('AAABBB')
  expect(conflicts).not.toContain('BBBAAA')
})

it('arch24 воспроизводит оба снимка учебного перевода и полный откат', () => {
  const debited = transactionStep(createTransactionModel(), 'debit')
  expect(debited).toMatchObject({sender:800, recipient:400, status:'debited'})
  expect(transactionStep(debited,'fail')).toMatchObject({sender:1000, recipient:400, status:'rolled-back'})
  const credited = transactionStep(debited,'credit')
  expect(transactionStep(credited,'commit')).toMatchObject({sender:800, recipient:600, status:'committed'})
})
