import {cleanPostmanEvidence} from './postman-evidence'
import type {QaWorkspace} from './qa-workspace'
import type {PostmanReport} from './postman'
/** External evidence stays a report, never a simulated QA run or an automatic pass. */
export function attachPostmanReport(workspace:QaWorkspace,projectId:string,report:PostmanReport,createDefect=false):QaWorkspace{
 if(!workspace.projects.some(project=>project.id===projectId))throw new Error('Выберите существующий QA-проект')
 const at=new Date().toISOString(),id=crypto.randomUUID(),failed=report.requests.failed+report.assertions.failed+report.failures.length>0
 const summary=cleanPostmanEvidence({source:report.source,collection:report.collection,reportId:report.id,at:report.at,requests:report.requests,assertions:report.assertions,failures:report.failures}).slice(0,4000)
 const reports=[...workspace.reports,{id,projectId,title:`Postman: ${report.collection}`.slice(0,240),updatedAt:at,createdAt:at,runId:null,summary,residualRisks:'Импорт не подтверждает подлинность файла и полноту покрытия. Request/Response и воспроизведение добавляются после редактирования secrets.',recommendation:failed?'not-ready' as const:'ready-with-risks' as const}]
 if(!createDefect)return {...workspace,reports}
 if(!failed)throw new Error('В отчёте нет ошибок для черновика дефекта')
 return {...workspace,reports,defects:[...workspace.defects,{id:crypto.randomUUID(),projectId,title:`Разобрать: ${report.collection}`.slice(0,240),updatedAt:at,caseId:null,runId:null,requirementIds:[],relatedDefectIds:[],severity:'major',priority:'P2',status:'new',archived:false,assignee:'',steps:['Импортировать ту же Collection и dataset.','Повторить на изолированной сессии, приложить очищенные Request/Response.'],expected:'Assertions соответствуют согласованному контракту и бизнес-инвариантам.',actual:summary,environment:'См. источник отчёта; версия окружения требует уточнения',appVersion:'',reproFrequency:'Не подтверждена',attachments:[{id:crypto.randomUUID(),kind:'log',title:'Очищенная сводка Postman',reference:`postman-report:${report.id}`,description:summary,redacted:true}],comments:[],history:[{at,from:null,to:'new',reason:'Черновик из отчёта; требуется triage'}]}]}
}
