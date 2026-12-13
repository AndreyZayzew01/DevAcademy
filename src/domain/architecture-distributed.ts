export interface KafkaMessage { id: string; payload: string; partition: number; offset: number }
export interface KafkaModel { messages: KafkaMessage[]; committedOffset: number; cursor: number; delivery: KafkaMessage | null; events: string[] }
export function createKafkaModel(): KafkaModel { return { messages: [], committedOffset: 0, cursor: 0, delivery: null, events: [] } }
export function produceKafka(state: KafkaModel, payload: string): KafkaModel {
  const offset = state.messages.reduce((next, item) => Math.max(next, item.offset + 1), 0)
  const message = { id: `event-${offset + 1}`, payload, partition: 0, offset }
  return { ...state, messages: [...state.messages, message], events: [...state.events, `Producer записал ${message.id} в partition 0, offset ${offset}.`] }
}
export function deliverKafka(state: KafkaModel): KafkaModel {
  if (state.delivery) return { ...state, events: [...state.events, `Повторно получен неподтверждённый ${state.delivery.id}.`] }
  const message = state.messages.find((item) => item.offset >= state.cursor)
  if (!message) return { ...state, events: [...state.events, 'Новых записей после текущего offset нет.'] }
  const gap = message.offset > state.cursor ? `В учебном окне записи с позиции ${state.cursor} до ${message.offset - 1} недоступны. ` : ''
  return { ...state, cursor: message.offset + 1, delivery: message, events: [...state.events, `${gap}Consumer получил ${message.id}; commit offset пока ${state.committedOffset}.`] }
}
export function acknowledgeKafka(state: KafkaModel): KafkaModel {
  if (!state.delivery) return state
  return { ...state, committedOffset: state.delivery.offset + 1, delivery: null, events: [...state.events, `Consumer committed offset ${state.delivery.offset + 1}.`] }
}
export function restartKafkaConsumer(state: KafkaModel): KafkaModel {
  return { ...state, cursor: state.committedOffset, delivery: null, events: [...state.events, `Consumer перезапущен с committed offset ${state.committedOffset}; неподтверждённая запись может прийти повторно.`] }
}

export interface RabbitModel { queues: Record<string, string[]>; pending: { queue: string; message: string } | null; bindings: Record<string, string[]>; published: number; events: string[] }
export function createRabbitModel(): RabbitModel { return { queues: { critical: [], all: [] }, pending: null, bindings: { 'payment.failed': ['critical'], 'payment.*': ['all'] }, published: 0, events: [] } }
export function publishRabbit(state: RabbitModel, routingKey: string): RabbitModel {
  const matching = new Set(Object.entries(state.bindings).filter(([pattern]) => pattern === routingKey || (pattern.endsWith('.*') && routingKey.startsWith(pattern.slice(0, -1)))).flatMap(([, queues]) => queues))
  const message = `message-${state.published + 1}:${routingKey}`
  return { ...state, queues: Object.fromEntries(Object.entries(state.queues).map(([queue, messages]) => [queue, matching.has(queue) ? [...messages, message] : messages])), published: state.published + 1, events: [...state.events, matching.size ? `${message} routed to ${[...matching].join(', ')}.` : `${message} was not routed to a bound queue.`] }
}
export function deliverRabbit(state: RabbitModel): RabbitModel {
  if (state.pending) return { ...state, events: [...state.events, 'Есть неподтверждённая delivery; сначала подтвердите или повторите её.'] }
  const queue = Object.keys(state.queues).find((key) => state.queues[key].length > 0)
  if (!queue) return { ...state, events: [...state.events, 'Очереди пусты.'] }
  const [message, ...rest] = state.queues[queue]
  return { ...state, queues: { ...state.queues, [queue]: rest }, pending: { queue, message }, events: [...state.events, `Consumer получил ${message} из ${queue}; ожидается acknowledgement.`] }
}
export function acknowledgeRabbit(state: RabbitModel, success: boolean): RabbitModel {
  if (!state.pending) return state
  const { message, queue } = state.pending
  return { ...state, pending: null, queues: success ? state.queues : { ...state.queues, [queue]: [message, ...state.queues[queue]] }, events: [...state.events, success ? `Ack: ${message} из ${queue} подтверждён.` : `Nack/requeue: ${message} из ${queue} доставлен повторно.`] }
}

export interface ReplicationModel { primary: number; replica: number; events: string[] }
export function createReplicationModel(): ReplicationModel { return { primary: 1000, replica: 1000, events: [] } }
export function writePrimary(state: ReplicationModel, value: number): ReplicationModel { return { ...state, primary: value, events: [...state.events, `Primary записал ${value}; replica пока ${state.replica}.`] } }
export function replicateData(state: ReplicationModel): ReplicationModel { return { ...state, replica: state.primary, events: [...state.events, `Replica применила значение ${state.primary}.`] } }

export interface TransactionModel { sender: number; recipient: number; original: { sender: number; recipient: number }; status: 'ready' | 'debited' | 'credited' | 'committed' | 'rolled-back'; events: string[] }
export function createTransactionModel(): TransactionModel { return { sender: 1000, recipient: 400, original: { sender: 1000, recipient: 400 }, status: 'ready', events: [] } }
export function transactionStep(state: TransactionModel, action: 'debit' | 'credit' | 'commit' | 'rollback' | 'fail'): TransactionModel {
  if (['committed', 'rolled-back'].includes(state.status)) return state
  if (action === 'rollback' || action === 'fail') return { ...state, sender: state.original.sender, recipient: state.original.recipient, status: 'rolled-back', events: [...state.events, action === 'fail' ? 'Сбой до фиксации: локальные изменения отменены.' : 'Rollback: локальные изменения отменены.'] }
  if (action === 'debit') {
    if (state.status !== 'ready') return { ...state, events: [...state.events, 'Debit недопустим в текущем состоянии транзакции.'] }
    if (state.sender < 200) return { ...state, events: [...state.events, 'Недостаточно средств: списание не выполнено.'] }
    return { ...state, sender: state.sender - 200, status: 'debited', events: [...state.events, 'Внутри транзакции списано 200; commit ещё не выполнен.'] }
  }
  if (action === 'credit') {
    if (state.status !== 'debited') return { ...state, events: [...state.events, 'Credit возможен после успешного Debit.'] }
    return { ...state, recipient: state.recipient + 200, status: 'credited', events: [...state.events, 'Внутри транзакции зачислено 200; commit ещё не выполнен.'] }
  }
  if (state.status !== 'credited' || state.sender + state.recipient !== state.original.sender + state.original.recipient) return { ...state, events: [...state.events, 'Commit отклонён: не выполнены шаги или финансовый инвариант.'] }
  return { ...state, status: 'committed', events: [...state.events, 'Commit: локальные изменения зафиксированы.'] }
}

export type SagaState = { step: number; status: 'ready' | 'running' | 'compensating' | 'completed' | 'rolled-back' | 'compensation-failed'; completed: string[]; compensated: string[]; failAt: string | null; events: string[] }
export const sagaSteps = ['Создать заказ', 'Зарезервировать товар', 'Списать оплату', 'Подтвердить заказ']
export function createSagaState(failAt: string | null = null): SagaState { return { step: 0, status: 'ready', completed: [], compensated: [], failAt, events: [] } }
export function advanceSaga(state: SagaState): SagaState {
  if (!['ready', 'running'].includes(state.status)) return state
  const action = sagaSteps[state.step]
  if (!action) return { ...state, status: 'completed', events: [...state.events, 'Saga завершена.'] }
  if (state.failAt === action) return { ...state, status: 'compensating', events: [...state.events, `Сбой на шаге «${action}»; требуется компенсация завершённых шагов.`] }
  const step = state.step + 1
  return { ...state, step, status: step === sagaSteps.length ? 'completed' : 'running', completed: [...state.completed, action], events: [...state.events, `Локальная транзакция завершена: ${action}.`] }
}
export function compensateSaga(state: SagaState, fail = false): SagaState {
  if (!['compensating', 'compensation-failed'].includes(state.status) || !state.completed.length) return state.status === 'compensating' ? { ...state, status: 'rolled-back', events: [...state.events, 'Компенсация не требуется; процесс завершён отказом.'] } : state
  const action = state.completed.at(-1)!
  if (fail) return { ...state, status: 'compensation-failed', events: [...state.events, `Компенсация «${action}» завершилась ошибкой; требуется восстановление.`] }
  const completed = state.completed.slice(0, -1)
  const compensated = [...state.compensated, action]
  return { ...state, completed, compensated, status: completed.length ? 'compensating' : 'rolled-back', events: [...state.events, `Компенсирован шаг «${action}».`] }
}

export interface RaceOperation { id: 'A' | 'B'; phase: 'ready' | 'read' | 'checked' | 'done' | 'rejected'; readBalance: number | null }
export interface RaceModel { mode: 'unsafe' | 'conditional'; balance: number; recordedOutgoing: number; operations: RaceOperation[]; events: string[] }
export function createRaceModel(mode: RaceModel['mode'] = 'unsafe'): RaceModel { return { mode, balance: 1000, recordedOutgoing: 0, operations: [{ id: 'A', phase: 'ready', readBalance: null }, { id: 'B', phase: 'ready', readBalance: null }], events: [] } }
export function advanceRace(state: RaceModel, id: RaceOperation['id']): RaceModel {
  const operation = state.operations.find((item) => item.id === id)!
  if (operation.phase === 'done' || operation.phase === 'rejected') return state
  let next: RaceOperation
  let balance = state.balance
  let recordedOutgoing = state.recordedOutgoing
  let event: string
  if (operation.phase === 'ready') {
    next = { ...operation, phase: 'read', readBalance: state.balance }; event = `${id}: прочитан баланс ${state.balance}.`
  } else if (operation.phase === 'read') {
    const accepted = (operation.readBalance ?? 0) >= 800
    next = { ...operation, phase: accepted ? 'checked' : 'rejected' }; event = `${id}: проверка ${accepted ? 'пройдена' : 'отклонена'} по прочитанному балансу.`
  } else if (state.mode === 'conditional' && state.balance < 800) {
    next = { ...operation, phase: 'rejected' }; event = `${id}: условное списание отклонено; текущий баланс ${state.balance}.`
  } else {
    balance = state.mode === 'unsafe' ? (operation.readBalance ?? 0) - 800 : state.balance - 800
    recordedOutgoing += 800
    next = { ...operation, phase: 'done' }; event = `${id}: списание принято; новый баланс ${balance}.`
  }
  return { ...state, balance, recordedOutgoing, operations: state.operations.map((item) => item.id === id ? next : item), events: [...state.events, event] }
}

export interface CircuitModel { status: 'closed' | 'open' | 'half-open'; failures: number; threshold: number; resetAfter: number; time: number; openedAt: number | null; events: string[] }
export function createCircuitModel(): CircuitModel { return { status: 'closed', failures: 0, threshold: 3, resetAfter: 2, time: 0, openedAt: null, events: [] } }
export function callCircuit(state: CircuitModel, success: boolean): CircuitModel {
  if (state.status === 'open') return { ...state, events: [...state.events, 'Circuit Open: вызов быстро отклонён, зависимость не вызвана.'] }
  if (state.status === 'half-open') return success
    ? { ...state, status: 'closed', failures: 0, openedAt: null, events: [...state.events, 'Half-open probe успешен; Circuit Closed.'] }
    : { ...state, status: 'open', openedAt: state.time, events: [...state.events, 'Half-open probe завершился ошибкой; Circuit снова Open.'] }
  if (success) return { ...state, failures: 0, events: [...state.events, 'Вызов успешен; Circuit Closed.'] }
  const failures = state.failures + 1
  return failures >= state.threshold
    ? { ...state, status: 'open', failures, openedAt: state.time, events: [...state.events, `Достигнут порог ${state.threshold}; Circuit Open.`] }
    : { ...state, failures, events: [...state.events, `Ошибка ${failures}/${state.threshold}; Circuit остаётся Closed.`] }
}
export function tickCircuit(state: CircuitModel): CircuitModel {
  const time = state.time + 1
  const ready = state.status === 'open' && state.openedAt !== null && time - state.openedAt >= state.resetAfter
  return { ...state, time, status: ready ? 'half-open' : state.status, events: ready ? [...state.events, 'Время восстановления прошло; разрешена ограниченная Half-open probe.'] : [...state.events, `Virtual time: ${time}.`] }
}
