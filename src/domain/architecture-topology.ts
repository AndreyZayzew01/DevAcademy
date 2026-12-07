export type DeploymentStyle = 'monolith' | 'services'
export type TopologyFailure = 'none' | 'catalog' | 'transfer' | 'notification'
export type TopologyRoute = 'catalog-read' | 'transfer-create'
export const topologyComponents = ['catalog','transfer','notification'] as const
const routeDependencies:Record<TopologyRoute,readonly string[]>={'catalog-read':['catalog'],'transfer-create':['transfer']}
export function evaluateTopology(style:DeploymentStyle,failure:TopologyFailure,route:TopologyRoute){
  const affected=style==='monolith'?failure!=='none':routeDependencies[route].includes(failure)
  return {status:affected?'failed' as const:'completed' as const,routeDependencies:routeDependencies[route],reason:affected?style==='monolith'?'Компонент отказал внутри общего процесса; учебная модель считает весь процесс недоступным.':'Отказал сервис, необходимый выбранному маршруту.':'Выбранный маршрут достиг смоделированного обработчика.',events:[`Стиль развёртывания: ${style==='monolith'?'один процесс':'независимые сервисы'}.`,`Маршрут: ${route}.`,failure==='none'?'Инъекция отказа не включена.':`Отказ injected в ${failure}.`,affected?'Запрос не получил успешный ответ.':'Запрос завершён в модели.']}
}
