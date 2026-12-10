import {makeLearning} from '../td12/authoring'
export {td13Tasks} from './tasks'
export {td13Questions} from './questions'
export const td13Learning=makeLearning('td13','negative-effects-recovery',["td01","td05"],["Проектировать отказы при неверном вводе и исключительных условиях.","Проверять побочные эффекты, временные состояния и восстановление."],["Корректный ввод и потеря ответа","Отказ без частичного эффекта","Временный резерв","Права и отсутствие утечки","Черновик после обрыва"],["check-positive","check-unknown","check-state"],'§4.1, §4.2.4')
