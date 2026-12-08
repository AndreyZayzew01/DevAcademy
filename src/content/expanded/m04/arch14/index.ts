import type {LessonLearning} from '../../../learning-types'
import {brokerRecoveryTasks} from './recovery'
import {brokerDesignTasks} from './design'
export {brokerQuestions} from './questions'
export const brokerTasks=[...brokerRecoveryTasks,...brokerDesignTasks]
export const brokerLearning:LessonLearning={
 version:1,scope:'fundamental',objectives:['Разделять журнал, очередь и бизнес-эффект.','Объяснять routing, replay, order, ack/commit.','Проектировать controlled crash и recovery oracle.','Указывать границы модели, клиента и внешних транзакций.'],prerequisites:['arch07'],skills:['broker-recovery','broker-design'],
 sources:[{title:'KafkaConsumer',url:'https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html',kind:'implementation',version:'4.1'},{title:'Kafka design',url:'https://kafka.apache.org/41/design/design/',kind:'implementation',version:'4.1'},{title:'RabbitMQ confirms',url:'https://www.rabbitmq.com/docs/confirms',kind:'implementation',version:'4.4, AMQP0-9-1'},{title:'RabbitMQ exchanges',url:'https://www.rabbitmq.com/docs/exchanges',kind:'implementation',version:'4.4'}],
 sectionFiles:{lecture:'expanded/m04/arch14/lecture.md',advanced:'expanded/m04/arch14/advanced.md',examples:'expanded/m04/arch14/examples.md',summary:'expanded/m04/arch14/summary.md'},
 workedExamples:['Offset frontier','Unroutable confirm','SQL/ack crash','Groups/retention','Ordering эффекта','Outbox relay','Poison message','Lag diagnosis'].map((title,index)=>({id:`arch14-v2-example-${index+1}`,title,sectionFile:'expanded/m04/arch14/examples.md'})),
 checkpointTaskIds:['arch14-v2-check-groups','arch14-v2-check-frontier','arch14-v2-check-effect'],review:{status:'reviewed',at:'2026-12-08T14:12:42.000Z',notes:'Независимое предметное review новых материалов/12 задач/12 вопросов не выявило конкретных дефектов; первый recovery блок проверен ранее. Педагогическая проверка:4 раздела,8 разных разборов,25 задач/17 вопросов с прежними материалами,6 режимов, явные условия/рубрики/альтернативы. UI3/3 проверил mobile/dark, сохранение старого профиля, checkpoint/reload и выбранную ветвь интервью. Ограничение: реальный Kafka/RabbitMQ cluster не запускался; Node helper не подменяет client integration.'},
}
