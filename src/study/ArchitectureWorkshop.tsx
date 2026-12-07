import { useState } from 'react'
import { ArrowDownToLine, Save } from 'lucide-react'
import { Link } from 'react-router-dom'
import { calculateLatency, createCacheModel, createLoadBalancerModel, readCacheModel, routeLoadBalancedRequest, tickCacheTtl, updateCacheDatabase, type CacheModel, type LoadBalancerModel } from '../domain/architecture'
import { acknowledgeKafka, acknowledgeRabbit, advanceRace, advanceSaga, callCircuit, compensateSaga, createCircuitModel, createKafkaModel, createRabbitModel, createRaceModel, createReplicationModel, createSagaState, createTransactionModel, deliverKafka, deliverRabbit, produceKafka, publishRabbit, replicateData, restartKafkaConsumer, tickCircuit, transactionStep, writePrimary, type CircuitModel, type KafkaModel, type RaceModel, type RabbitModel, type ReplicationModel, type SagaState, type TransactionModel } from '../domain/architecture-distributed'
import { demoLogs, demoSpans, filterSyntheticLogs, traceSpans, type LogLevel } from '../domain/architecture-observability'
import { evaluateTopology, topologyComponents, type DeploymentStyle, type TopologyFailure, type TopologyRoute } from '../domain/architecture-topology'
import { useProgress } from '../domain'
import type { Dispatch, SetStateAction } from 'react'

type SimTab = 'latency' | 'balancer' | 'cache' | 'kafka' | 'rabbit' | 'consistency' | 'transaction' | 'saga' | 'race' | 'circuit' | 'traces' | 'topology'
const eventLimit=100
function boundedModel<T extends object>(model:T):T{
  const next={...model} as Record<string,unknown>
  for(const key of ['events','history','messages']) if(Array.isArray(next[key]))next[key]=(next[key] as unknown[]).slice(-eventLimit)
  if(next.queues&&typeof next.queues==='object')next.queues=Object.fromEntries(Object.entries(next.queues as Record<string,unknown[]>).map(([key,value])=>[key,value.slice(-eventLimit)]))
  return next as T
}
function boundedSetter<T extends object>(setter:Dispatch<SetStateAction<T>>){return (next:T)=>setter(boundedModel(next))}

export function ArchitectureWorkshop() {
  const lab=useProgress(state=>state.data.architectureLab),saveLab=useProgress(state=>state.saveArchitectureLab)
  const [tab, setTab] = useState<SimTab>('latency')
  const [latencyMode, setLatencyMode] = useState<'sequential' | 'parallel'>('sequential')
  const [balancer, setBalancer] = useState<LoadBalancerModel>(createLoadBalancerModel)
  const [cache, setCache] = useState<CacheModel>(createCacheModel)
  const [kafka, setKafka] = useState<KafkaModel>(createKafkaModel)
  const [rabbit, setRabbit] = useState<RabbitModel>(createRabbitModel)
  const [replication, setReplication] = useState<ReplicationModel>(createReplicationModel)
  const [transaction, setTransaction] = useState<TransactionModel>(createTransactionModel)
  const [saga, setSaga] = useState<SagaState>(() => createSagaState('Списать оплату'))
  const [race, setRace] = useState<RaceModel>(createRaceModel)
  const [circuit, setCircuit] = useState<CircuitModel>(createCircuitModel)
  const [topologyStyle, setTopologyStyle] = useState<DeploymentStyle>('monolith')
  const [topologyFailure, setTopologyFailure] = useState<TopologyFailure>('none')
  const [topologyRoute, setTopologyRoute] = useState<TopologyRoute>('transfer-create')
  const [topologyResult, setTopologyResult] = useState<ReturnType<typeof evaluateTopology> | null>(null)
  const latency = calculateLatency([35, 80, 115], [[35], [80, 115]])
  const snapshots:Record<SimTab,unknown>={latency:{latencyMode,result:latency[latencyMode==='sequential'?'sequentialMs':'parallelMs']},balancer,cache,kafka,rabbit,consistency:replication,transaction,saga,race,circuit,traces:{dataset:'synthetic-demo-set-v1'},topology:{style:topologyStyle,failure:topologyFailure,route:topologyRoute,result:topologyResult}}
  const snapshot = JSON.stringify(snapshots[tab],(_key,value)=>Array.isArray(value)&&value.length>50?value.slice(-50):value)
  const lastEvent = 'events' in (snapshots[tab] as object)?(snapshots[tab] as {events?:string[]}).events?.at(-1):'history' in (snapshots[tab] as object)?(snapshots[tab] as {history?:string[]}).history?.at(-1):null
  const outcome = tab==='topology'&&topologyResult?topologyResult.status:lastEvent??'Снимок настроек симуляции'
  const cannotSave=lab.experiments.length>=100||snapshot.length>12000
  function saveExperiment(){if(cannotSave)return;try{saveLab({...lab,experiments:[...lab.experiments,{id:crypto.randomUUID(),simulator:tab,scenario:`simulator:${tab}`,result:outcome.slice(0,240),snapshot,at:new Date().toISOString()}]},`experiment-${tab}`,'architecture-experiment-saved');setExperimentNotice('Снимок и история текущей модели сохранены в профиле.')}catch(error){setExperimentNotice(error instanceof Error?error.message:'Не удалось сохранить эксперимент.')}}
  const [experimentNotice,setExperimentNotice]=useState('')
  return <div className="study study-stack">
    <Link to="/modules/m04" className="study-link">← Архитектура программных систем</Link>
    <header className="study-page-head"><span className="study-kicker">Этап B · локальные модели</span><h1>Инфраструктурные тренажёры</h1><p>Управляйте параметрами учебных моделей задержки, балансировки и кэша. Значения детерминированы, все изменения происходят только на этой странице.</p></header>
    <nav className="arch-sim-tabs" aria-label="Выбор тренажёра">
      {([['latency', 'Задержка'], ['balancer', 'Балансировщик'], ['cache', 'Кэш'], ['kafka', 'Kafka'], ['rabbit', 'RabbitMQ'], ['consistency', 'Репликация'], ['transaction', 'ACID'], ['saga', 'Saga'], ['race', 'Race condition'], ['circuit', 'Circuit Breaker'], ['traces', 'Traces'], ['topology','Монолит и сервисы']] as const).map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>)}
    </nav>
    <section className="study-card study-section arch-experiment-save"><div><strong>Сохранённые эксперименты: {lab.experiments.length} / 100</strong><p className="study-small">Снимок включает настройки, результат и последние 50 записей событий текущей локальной модели.</p></div><button className="study-button study-primary" disabled={cannotSave} onClick={saveExperiment}><Save size={15}/>Сохранить эксперимент</button>{experimentNotice&&<p role="status">{experimentNotice}</p>}{snapshot.length>12000&&<p role="alert">Снимок превышает установленный лимит. Сбросьте длинную историю модели и сохраните снова.</p>}{lab.experiments.length>=100&&<p role="alert">Достигнут предел 100 снимков. Экспортируйте профиль перед дальнейшей работой.</p>}</section>
    {lab.experiments.length>0&&<section className="study-card study-section"><h2>История сохранённых экспериментов</h2><ol className="arch-event-list">{[...lab.experiments].reverse().slice(0,10).map(item=><li key={item.id}><strong>{item.simulator}</strong> · {item.result} · {new Date(item.at).toLocaleString('ru-RU')}</li>)}</ol><p className="study-small">Показываются последние десять записей; полная история остаётся в экспортируемом профиле.</p></section>}
    {tab === 'latency' && <section className="study-card study-section">
      <h2>Суммарная задержка</h2>
      <p>Условная модель: Gateway — 35 мс, сервис A — 80 мс, сервис B — 115 мс. Учитываются только указанные длительности; сеть и накладные расходы исключены.</p>
      <label className="qa-field">Порядок вызовов<select value={latencyMode} onChange={(event) => setLatencyMode(event.target.value as typeof latencyMode)}><option value="sequential">Последовательно: Gateway → A → B</option><option value="parallel">A и B параллельно после Gateway</option></select></label>
      <div className="arch-latency-flow">{(latencyMode === 'sequential' ? [['Gateway', 35], ['Сервис A', 80], ['Сервис B', 115]] : [['Gateway', 35], ['Параллель A/B', 115]]).map(([label, value]) => <article key={label}><strong>{label}</strong><span>{value} мс</span></article>)}</div>
      <p role="status"><strong>Итого по модели: {latencyMode === 'sequential' ? latency.sequentialMs : latency.parallelMs} мс.</strong> {latencyMode === 'parallel' && 'Группа параллельных операций занимает max(80, 115) мс.'}</p>
      <p className="study-small">Это арифметика заданной модели, не прогноз реальной latency. В реальной системе нужны измерения распределений и зависимости.</p>
    </section>}
    {tab === 'balancer' && <BalancerModel model={balancer} update={boundedSetter(setBalancer)} />}
    {tab === 'cache' && <CacheModelPanel model={cache} update={boundedSetter(setCache)} />}
    {tab === 'kafka' && <KafkaModelPanel model={kafka} update={boundedSetter(setKafka)} />}
    {tab === 'rabbit' && <RabbitModelPanel model={rabbit} update={boundedSetter(setRabbit)} />}
    {tab === 'consistency' && <ReplicationModelPanel model={replication} update={boundedSetter(setReplication)} />}
    {tab === 'transaction' && <TransactionModelPanel model={transaction} update={boundedSetter(setTransaction)} />}
    {tab === 'saga' && <SagaModelPanel model={saga} update={boundedSetter(setSaga)} />}
    {tab === 'race' && <RaceModelPanel model={race} update={boundedSetter(setRace)} />}
    {tab === 'circuit' && <CircuitModelPanel model={circuit} update={boundedSetter(setCircuit)} />}
    {tab === 'traces' && <TraceViewerPanel />}
    {tab === 'topology' && <section className="study-card study-section"><h2>Один процесс и отдельные сервисы</h2><p>Сценарная модель: Catalog, Transfer и Notification. «Монолит» здесь означает один процесс, и модель задаёт его отказ как общий. Реальные модульные монолиты могут изолировать ошибки иначе; сервисы тоже могут быть связаны общими зависимостями.</p>
      <div className="arch-trace-filters"><label className="qa-field">Топология<select value={topologyStyle} onChange={event=>{setTopologyStyle(event.target.value as DeploymentStyle);setTopologyResult(null)}}><option value="monolith">Один процесс (монолит)</option><option value="services">Независимые сервисы</option></select></label><label className="qa-field">Маршрут<select value={topologyRoute} onChange={event=>{setTopologyRoute(event.target.value as TopologyRoute);setTopologyResult(null)}}><option value="catalog-read">Чтение каталога</option><option value="transfer-create">Создание перевода</option></select></label><label className="qa-field">Точка отказа<select value={topologyFailure} onChange={event=>{setTopologyFailure(event.target.value as TopologyFailure);setTopologyResult(null)}}><option value="none">Нет отказа</option>{topologyComponents.map(component=><option key={component} value={component}>{component}</option>)}</select></label></div>
      <button className="study-button study-primary" onClick={()=>setTopologyResult(evaluateTopology(topologyStyle,topologyFailure,topologyRoute))}>Выполнить запрос</button>{topologyResult&&<><p role="status">{topologyResult.status==='completed'?'Запрос прошёл':'Запрос завершился отказом'}: {topologyResult.reason}</p><EventList events={topologyResult.events}/></>}<p className="study-small">Это упрощённое сравнение сценария распространения отказа, а не универсальный прогноз надёжности. Независимые deploy units не устраняют общие БД, сети и ошибки контрактов.</p></section>}
  </div>
}

function KafkaModelPanel({ model, update }: { model: KafkaModel; update: (model: KafkaModel) => void }) {
  return <section className="study-card study-section"><h2>Kafka · Topic, Partition и Offset</h2><p>Учебная модель содержит одну partition и одну Consumer Group. Kafka не запущена. Commit позиции не фиксирует внешний эффект в БД.</p>
    <div className="arch-cache-state"><article><strong>Topic</strong><span>transfers</span><small>{model.messages.length} записей в partition 0</small></article><article><strong>Consumer Group</strong><span>history-service</span><small>Committed offset: {model.committedOffset} · cursor: {model.cursor}</small></article><article><strong>Delivery</strong><span>{model.delivery?.id ?? 'нет'}</span><small>{model.delivery ? `offset ${model.delivery.offset}` : 'ожидает чтения'}</small></article></div>
    <div className="arch-work-actions"><button className="study-button study-primary" onClick={() => update(produceKafka(model, 'TransferCompleted'))}>Опубликовать событие</button><button className="study-button" onClick={() => update(deliverKafka(model))}>Прочитать следующую запись</button><button className="study-button" disabled={!model.delivery} onClick={() => update(acknowledgeKafka(model))}>Обработать и commit offset</button><button className="study-button" onClick={() => update(restartKafkaConsumer(model))}>Перезапустить consumer</button><button className="study-button" onClick={() => update(createKafkaModel())}>Сбросить</button></div>
    <h3>Журнал topic</h3>{model.messages.length ? <ol className="arch-event-list">{model.messages.map((message) => <li key={message.id}>{message.id} · partition {message.partition} · offset {message.offset} · {message.payload}</li>)}</ol> : <p className="study-muted">Topic пока пуст.</p>}<h3>История</h3><EventList events={model.events} />
  </section>
}

function RabbitModelPanel({ model, update }: { model: RabbitModel; update: (model: RabbitModel) => void }) {
  const [routingKey, setRoutingKey] = useState('payment.failed')
  return <section className="study-card study-section"><h2>RabbitMQ · Exchange и Queue</h2><p>Учебная модель прямого совпадения ключа (direct) с дополнительной wildcard binding для очередей. Реальный брокер не используется.</p>
    <label className="qa-field">Routing key<select value={routingKey} onChange={(event) => setRoutingKey(event.target.value)}><option>payment.failed</option><option>payment.created</option><option>order.created</option></select></label>
    <div className="arch-cache-state">{Object.entries(model.queues).map(([queue, messages]) => <article key={queue}><strong>Queue · {queue}</strong><span>{messages.length} в очереди</span><small>{messages.join(', ') || 'пусто'}</small></article>)}<article><strong>Unacked delivery</strong><span>{model.pending?.message ?? 'нет'}</span><small>{model.pending ? `Queue: ${model.pending.queue}` : 'нет активной доставки'}</small></article></div>
    <div className="arch-work-actions"><button className="study-button study-primary" onClick={() => update(publishRabbit(model, routingKey))}>Опубликовать</button><button className="study-button" onClick={() => update(deliverRabbit(model))}>Получить сообщение</button><button className="study-button" disabled={!model.pending} onClick={() => update(acknowledgeRabbit(model, true))}>Ack после обработки</button><button className="study-button" disabled={!model.pending} onClick={() => update(acknowledgeRabbit(model, false))}>Сбой до ack · requeue</button><button className="study-button" onClick={() => update(createRabbitModel())}>Сбросить</button></div>
    <h3>История маршрутизации</h3><EventList events={model.events} />
  </section>
}

function ReplicationModelPanel({ model, update }: { model: ReplicationModel; update: (model: ReplicationModel) => void }) {
  return <section className="study-card study-section"><h2>Eventual Consistency · репликация</h2><p>Изменение сначала фиксируется на Primary; replica обновляется только отдельным действием. Модель не задаёт автоматическое время репликации.</p>
    <div className="arch-cache-state"><article><strong>Primary</strong><span>{model.primary}</span></article><article><strong>Read Replica</strong><span>{model.replica}</span><small>{model.primary === model.replica ? 'Состояния совпали' : 'Есть replication lag'}</small></article></div>
    <div className="arch-work-actions"><button className="study-button study-primary" onClick={() => update(writePrimary(model, model.primary === 1000 ? 800 : 1000))}>Записать значение {model.primary === 1000 ? 800 : 1000}</button><button className="study-button" onClick={() => update(replicateData(model))}>Применить репликацию</button><button className="study-button" onClick={() => update(createReplicationModel())}>Сбросить</button></div><EventList events={model.events} />
  </section>
}

function TransactionModelPanel({ model, update }: { model: TransactionModel; update: (model: TransactionModel) => void }) {
  const total = model.sender + model.recipient
  return <section className="study-card study-section"><h2>ACID Transaction · локальная граница</h2><p>Учебная модель двух счетов в одной локальной транзакции. Ошибка до Commit откатывает рабочие значения; это не модель распределённого платежа.</p>
    <div className="arch-cache-state"><article><strong>Счёт отправителя</strong><span>{model.sender}</span></article><article><strong>Счёт получателя</strong><span>{model.recipient}</span></article><article><strong>Сумма / статус</strong><span>{total} · {model.status}</span><small>Ожидаемый итог суммы: 1 400</small></article></div>
    <div className="arch-work-actions"><button className="study-button" disabled={model.status !== 'ready'} onClick={() => update(transactionStep(model, 'debit'))}>1 · Списать 200</button><button className="study-button" disabled={model.status !== 'debited'} onClick={() => update(transactionStep(model, 'credit'))}>2 · Зачислить 200</button><button className="study-button study-primary" disabled={model.status !== 'credited'} onClick={() => update(transactionStep(model, 'commit'))}>3 · Commit</button><button className="study-button" disabled={model.status === 'committed' || model.status === 'rolled-back'} onClick={() => update(transactionStep(model, 'fail'))}>Внедрить ошибку / Rollback</button><button className="study-button" onClick={() => update(createTransactionModel())}>Сбросить</button></div>
    <p role="status">Инвариант учебного сценария: sender + recipient = {total}; {total === 1400 ? 'сумма сохранена.' : 'проверьте незавершённую транзакцию.'}</p><EventList events={model.events} />
  </section>
}

function EventList({ events }: { events: string[] }) {
  return events.length ? <ol className="arch-event-list">{events.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol> : <p className="study-muted">Действия появятся здесь.</p>
}

function SagaModelPanel({ model, update }: { model: SagaState; update: (model: SagaState) => void }) {
  const [failAt, setFailAt] = useState('Списать оплату')
  return <section className="study-card study-section"><h2>Saga · локальные транзакции и компенсации</h2><p>Учебный процесс заказа. Каждая операция локальная; компенсация — новое действие, а не автоматический rollback других систем.</p>
    <label className="qa-field">Внедрить сбой на шаге<select value={failAt} onChange={(event) => { setFailAt(event.target.value); update(createSagaState(event.target.value)) }}><option>Создать заказ</option><option>Зарезервировать товар</option><option>Списать оплату</option><option>Подтвердить заказ</option></select></label>
    <div className="arch-cache-state"><article><strong>Завершено локально</strong><span>{model.completed.length}</span><small>{model.completed.join(' → ') || 'пока нет шагов'}</small></article><article><strong>Компенсировано</strong><span>{model.compensated.length}</span><small>{model.compensated.join(' → ') || 'пока нет'}</small></article><article><strong>Состояние Saga</strong><span>{model.status}</span><small>Следующий шаг: {model.status === 'compensating' || model.status === 'compensation-failed' ? 'компенсация' : model.status === 'completed' || model.status === 'rolled-back' ? 'нет' : model.step + 1}</small></article></div>
    <div className="arch-work-actions"><button className="study-button study-primary" disabled={!['ready', 'running'].includes(model.status)} onClick={() => update(advanceSaga(model))}>Выполнить следующий шаг</button><button className="study-button" disabled={!['compensating', 'compensation-failed'].includes(model.status)} onClick={() => update(compensateSaga(model))}>Компенсировать</button><button className="study-button" disabled={!['compensating', 'compensation-failed'].includes(model.status)} onClick={() => update(compensateSaga(model, true))}>Сбой компенсации</button><button className="study-button" onClick={() => update(createSagaState(failAt))}>Сбросить</button></div><EventList events={model.events} />
  </section>
}

function RaceModelPanel({ model, update }: { model: RaceModel; update: (model: RaceModel) => void }) {
  const invariant = model.balance + model.recordedOutgoing === 1000
  return <section className="study-card study-section"><h2>Race Condition · два конкурентных списания</h2><p>Синтетическое расписание: баланс 1 000; запросы A и B по 800. Unsafe модель записывает результат на основе прочитанного значения; conditional update перепроверяет текущий баланс атомарно.</p>
    <label className="qa-field">Механизм<select value={model.mode} onChange={(event) => update(createRaceModel(event.target.value as RaceModel['mode']))}><option value="unsafe">Без защиты (lost update)</option><option value="conditional">Условное атомарное списание</option></select></label>
    <div className="arch-cache-state"><article><strong>Текущий баланс</strong><span>{model.balance}</span></article><article><strong>Зарегистрировано списаний</strong><span>{model.recordedOutgoing}</span></article><article><strong>Бизнес-инвариант</strong><span>{invariant ? 'Соблюдён' : 'Нарушен'}</span><small>balance + списания = 1 000</small></article></div>
    <div className="arch-instance-grid">{model.operations.map((operation) => <article className="arch-instance" key={operation.id}><strong>Операция {operation.id}</strong><span>{operation.phase}</span><small>Прочитано: {operation.readBalance ?? 'нет'}</small><button className="study-button" disabled={['done', 'rejected'].includes(operation.phase)} onClick={() => update(advanceRace(model, operation.id))}>Выполнить следующий шаг {operation.id}</button></article>)}</div>
    <p role="status">{invariant ? 'Финансовый инвариант сохраняется в этой модели.' : 'Обнаружено потерянное обновление: число принятых списаний не совпадает с изменением баланса.'}</p><button className="study-button" onClick={() => update(createRaceModel(model.mode))}>Сбросить расписание</button><EventList events={model.events} />
  </section>
}

function CircuitModelPanel({ model, update }: { model: CircuitModel; update: (model: CircuitModel) => void }) {
  return <section className="study-card study-section"><h2>Circuit Breaker · контролируемые переходы</h2><p>Виртуальное время и фиксированный порог. Ошибки вводятся вручную, внешние сервисы не вызываются.</p>
    <div className="arch-cache-state"><article><strong>Состояние</strong><span>{model.status}</span></article><article><strong>Ошибки</strong><span>{model.failures}/{model.threshold}</span></article><article><strong>Virtual time</strong><span>{model.time}</span><small>Open с шага {model.openedAt ?? '—'} · восстановление {model.resetAfter}</small></article></div>
    <label className="qa-field">Порог ошибок: {model.threshold}<input type="range" min={1} max={5} value={model.threshold} disabled={model.status !== 'closed' || model.failures > 0} onChange={(event) => update({ ...model, threshold: Number(event.target.value) })} /></label><label className="qa-field">Шагов до Half-open: {model.resetAfter}<input type="range" min={1} max={5} value={model.resetAfter} onChange={(event) => update({ ...model, resetAfter: Number(event.target.value) })} /></label>
    <div className="arch-work-actions"><button className="study-button" disabled={model.status === 'open'} onClick={() => update(callCircuit(model, false))}>Вызов завершился ошибкой</button><button className="study-button study-primary" disabled={model.status === 'open'} onClick={() => update(callCircuit(model, true))}>{model.status === 'half-open' ? 'Успешная probe' : 'Успешный вызов'}</button><button className="study-button" disabled={model.status !== 'open'} onClick={() => update(tickCircuit(model))}>Продвинуть virtual time</button><button className="study-button" onClick={() => update(createCircuitModel())}>Сбросить</button></div><EventList events={model.events} />
  </section>
}

function TraceViewerPanel() {
  const [traceId, setTraceId] = useState('')
  const [service, setService] = useState('all')
  const [level, setLevel] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const filtered = filterSyntheticLogs(demoLogs, { traceId, service, level, from, to })
  const selectedTrace = traceId || filtered[0]?.traceId || ''
  const spans = traceSpans(demoSpans, selectedTrace)
  return <section className="study-card study-section"><h2>Синтетические логи и distributed trace</h2><p>Данные придуманы для обучения и загружаются локально. Поиск не обращается к реальному backend и не содержит пользовательских логов.</p>
    <div className="arch-trace-filters"><label className="qa-field">Trace ID<input value={traceId} onChange={(event) => setTraceId(event.target.value)} placeholder="Например trace-demo-42" /></label><label className="qa-field">Service<select value={service} onChange={(event) => setService(event.target.value)}><option value="all">Все сервисы</option>{[...new Set(demoLogs.map((row) => row.service))].map((item) => <option key={item}>{item}</option>)}</select></label><label className="qa-field">Уровень<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="all">Все уровни</option>{(['INFO', 'WARN', 'ERROR'] as LogLevel[]).map((item) => <option key={item}>{item}</option>)}</select></label><label className="qa-field">Время с<input type="time" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label className="qa-field">Время до<input type="time" value={to} onChange={(event) => setTo(event.target.value)} /></label></div>
    <p role="status">Найдено событий: {filtered.length}. Trace для схемы: {selectedTrace || 'нет совпадений'}.</p>
    <div className="qa-table-wrap"><table><thead><tr><th>Время</th><th>Уровень</th><th>Service</th><th>Trace ID</th><th>Событие</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.timestamp.slice(11, 19)}</td><td>{row.level}</td><td>{row.service}</td><td>{row.traceId}</td><td>{row.message}</td></tr>)}</tbody></table></div>
    <h3>Цепочка Span</h3>{spans.length ? <ol className="arch-trace-spans">{spans.map((span) => <li key={span.id}><span>{span.service} · {span.operation}</span><strong>{span.durationMs} мс · {span.status === 'error' ? 'Ошибка' : 'Успешно'}</strong></li>)}</ol> : <p className="study-muted">Для выбранной трассы нет span в учебном наборе.</p>}
    {spans.length > 0 && <p className="qa-notice">Trace помогает восстановить наблюдаемый путь, но не доказывает commit. Конечное бизнес-состояние проверьте отдельно.</p>}
  </section>
}

function BalancerModel({ model, update }: { model: LoadBalancerModel; update: (model: LoadBalancerModel) => void }) {
  const allDown = model.nodes.every((node) => !node.healthy)
  return <section className="study-card study-section">
    <h2>Балансировщик нагрузки</h2>
    <p>Создайте запросы и отключайте экземпляры. Выбор «Наименьшее число назначений» — упрощённая учебная эвристика, не симуляция активных соединений алгоритма Least Connections.</p>
    <label className="qa-field">Алгоритм<select value={model.algorithm} onChange={(event) => update({ ...model, algorithm: event.target.value as LoadBalancerModel['algorithm'] })}><option value="round-robin">Round Robin</option><option value="least-requests">Наименьшее число назначений (учебная эвристика)</option></select></label>
    <div className="arch-instance-grid">{model.nodes.map((node) => <article className="arch-instance" key={node.id}><strong>Backend {node.id}</strong><span>{node.healthy ? 'Здоров' : 'Отключён'}</span><small>Назначено запросов: {node.requests}</small><label><input type="checkbox" checked={node.healthy} onChange={(event) => update({ ...model, nodes: model.nodes.map((item) => item.id === node.id ? { ...item, healthy: event.target.checked } : item) })} /> Доступен для трафика</label></article>)}</div>
    <div className="arch-lab-controls"><p role="status">{allDown ? 'Нет доступных Backend. Новый запрос завершится ошибкой модели.' : `Доступно узлов: ${model.nodes.filter((node) => node.healthy).length} из ${model.nodes.length}.`}</p><div><button className="study-button study-primary" onClick={() => update(routeLoadBalancedRequest(model))}>Отправить учебный запрос</button><button className="study-button" onClick={() => update(createLoadBalancerModel())}>Сбросить</button></div></div>
    <h3>История распределения</h3>{model.history.length ? <ol className="arch-event-list">{model.history.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol> : <p className="study-muted">Запросы ещё не отправлялись.</p>}
  </section>
}

function CacheModelPanel({ model, update }: { model: CacheModel; update: (model: CacheModel) => void }) {
  const [ttl, setTtl] = useState(model.ttl)
  return <section className="study-card study-section">
    <h2>Redis и Cache-aside</h2>
    <p>Синтетические данные: база содержит баланс 1 000 условных единиц. При отключённом Redis учебная модель читает напрямую из базы. Это не production Redis и не банковские данные.</p>
    <div className="arch-cache-state"><article><strong>База</strong><span>{model.databaseValue}</span></article><article><strong>Кэш</strong><span>{model.cacheValue ?? 'пусто'}</span><small>{model.cacheValue === null ? 'Cache Miss при чтении' : `TTL: ${model.remainingTtl}/${model.ttl} шагов`}</small></article><article><strong>Redis</strong><span>{model.redisAvailable ? 'Доступен' : 'Отключён'}</span></article></div>
    <label className="qa-field">TTL: {ttl} условных шагов<input type="range" min={1} max={8} value={ttl} onChange={(event) => { const value = Number(event.target.value); setTtl(value); update({ ...model, ttl: value }) }} /></label>
    <div className="arch-fault-options"><label><input type="checkbox" checked={model.redisAvailable} onChange={(event) => update({ ...model, redisAvailable: event.target.checked })} /> Redis доступен</label><label><input type="checkbox" checked={model.invalidationEnabled} onChange={(event) => update({ ...model, invalidationEnabled: event.target.checked })} /> Инвалидация при записи</label></div>
    <div className="arch-work-actions"><button className="study-button study-primary" onClick={() => update(readCacheModel(model))}>Прочитать balance</button><button className="study-button" onClick={() => update(updateCacheDatabase(model, model.databaseValue === 1000 ? 800 : 1000))}>Изменить базу ({model.databaseValue === 1000 ? '800' : '1000'})</button><button className="study-button" onClick={() => update(tickCacheTtl(model))}>Прошёл TTL-шаг</button><button className="study-button" onClick={() => update({ ...model, cacheValue: null, remainingTtl: 0, history: [...model.history, 'Кэш очищен вручную.'] })}>Очистить кэш</button><button className="study-button" onClick={() => { setTtl(3); update(createCacheModel()) }}>Сбросить</button></div>
    <div className="arch-lab-controls"><p role="status">{model.redisAvailable ? 'Redis участвует в чтении.' : 'Redis отключён: модель читает напрямую из базы.'}</p></div>
    {model.cacheValue !== null && model.cacheValue !== model.databaseValue && <p className="qa-notice" role="status">Несогласованность: в кэше {model.cacheValue}, в базе {model.databaseValue}. Проверьте TTL или инвалидацию.</p>}
    <h3>История модели</h3>{model.history.length ? <ol className="arch-event-list">{model.history.map((event, index) => <li key={`${index}-${event}`}>{event}</li>)}</ol> : <p className="study-muted">Действия появятся здесь.</p>}
  </section>
}
