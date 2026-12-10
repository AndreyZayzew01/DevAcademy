import {makeLearning} from '../td12/authoring'
export {td12Tasks} from './tasks'
export {td12Questions} from './questions'
export const td12Learning=makeLearning('td12','control-flow-coverage',["td01","td02"],["Различать инструкции, исходы решений, условия и пути.","Рассчитывать покрытие по явно заданному графу и ограничивать вывод."],["Инструкции и ложный исход","Все ветви, не все сочетания","Короткое замыкание","Цикл и конечный набор","Пропущенное требование"],["check-claim","check-unreachable","check-oracle"],'§4.3')
