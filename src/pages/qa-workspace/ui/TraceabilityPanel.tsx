import { Button, Select } from '@/shared/ui'
import {useMemo,useState} from 'react'
import type {QaWorkspace} from '@/domain/qa-workspace'
import {latestTraceabilityRunId,traceabilityMatrix,traceabilityCsv,type CoverageFilter,type TraceabilityResult} from '@/domain/qa-traceability'

const resultNames:Record<TraceabilityResult['status'],string>={passed:'Успешно (Passed)',failed:'Ошибка (Failed)',blocked:'Заблокировано (Blocked)',skipped:'Пропущено (Skipped)','not-run':'Не выполнялся (Not Run)'}
const runNames={draft:'Черновик',running:'В работе',completed:'Завершён'}

export function TraceabilityPanel({workspace,projectId,onExportCsv,onSelfCheck}:{workspace:QaWorkspace;projectId:string;onExportCsv:(text:string)=>void;onSelfCheck:()=>void}){
 const [sourceId,setSourceId]=useState(()=>latestTraceabilityRunId(workspace,projectId)??'')
 const [coverage,setCoverage]=useState<CoverageFilter>('all'),[changedId,setChangedId]=useState('')
 const runs=workspace.runs.filter(run=>run.projectId===projectId)
 const validSource=!sourceId||runs.some(run=>run.id===sourceId)
 const matrix=useMemo(()=>traceabilityMatrix(workspace,projectId,{runId:validSource?sourceId:null,coverage}),[workspace,projectId,sourceId,validSource,coverage])
 const requirements=workspace.requirements.filter(row=>row.projectId===projectId)
 const impacted=workspace.cases.filter(row=>row.projectId===projectId&&row.requirementIds.includes(changedId))
 const suites=workspace.suites.filter(row=>row.projectId===projectId&&row.caseIds.some(id=>impacted.some(test=>test.id===id)))
 return <section className="study-card study-section study-stack">
  <h2>Матрица трассировки требований</h2>
  <p>Текущие связи показывают план проверок. Снимки выбранного прогона сохраняют его историю; применимость прежнего результата к изменённому требованию проверяется отдельно. Статусы отражают вручную записанные результаты учебного прогона.</p>
  <div className="study-filter-grid">
   <label className="study-field">Связи с тест-кейсами<Select value={coverage} onChange={event=>setCoverage(event.target.value as CoverageFilter)}><option value="all">Все требования</option><option value="linked">Со связанными кейсами</option><option value="gap">Без связанных кейсов</option></Select></label>
   <label className="study-field">Прогон для результатов<Select value={sourceId} onChange={event=>setSourceId(event.target.value)}><option value="">Только план покрытия</option>{!validSource&&<option value={sourceId}>Источник недоступен</option>}{runs.map(run=><option key={run.id} value={run.id}>{run.title} · {run.build||'без сборки'} · {run.environment||'без среды'} · {run.id}{run.archived?' · Архив':''}</option>)}</Select></label>
  </div>
  {!validSource&&<p role="alert">Выбранный прогон больше недоступен. Выберите источник результатов.</p>}
  {matrix.source?<p className="study-plaintext">Источник: {matrix.source.runId} · сборка {matrix.source.build||'не указана'} · среда {matrix.source.environment||'не указана'} · {runNames[matrix.source.status]}{matrix.source.archived?' · Архив':''}</p>:<p>Источник результатов не выбран. Отображается текущее плановое покрытие.</p>}
  <p>Показано требований: {matrix.rows.length} из {requirements.length}.</p>
  <div className="qa-table-wrap" role="region" aria-label="Прокрутка матрицы трассировки" tabIndex={0}><table aria-label="Матрица трассировки"><thead><tr><th>Требование</th><th>Текущие связи</th><th>Снимки выбранного прогона</th><th>Дефекты по требованию</th></tr></thead><tbody>{matrix.rows.map(row=><tr key={row.requirementId}>
   <td><strong>{row.requirementTitle}</strong><div>{row.requirementId}</div></td>
   <td>{row.plannedCases.length?row.plannedCases.map(test=><div key={test.id}>{test.id} · {test.title}</div>):'Нет связанных кейсов'}</td>
   <td>{!matrix.source?'Источник не выбран':row.results.length?row.results.map((result,index)=><div key={result.caseId+':'+index}><strong>{resultNames[result.status]}</strong><div>{result.caseId} · {result.caseTitle}</div>{result.at&&<time dateTime={result.at} title={result.at}>{new Date(result.at).toLocaleString('ru-RU')}</time>}</div>):'Нет связанного снимка'}</td>
   <td>{row.defects.length?row.defects.map(defect=><div key={defect.id}>{defect.id} · {defect.title}</div>):'—'}</td>
  </tr>)}</tbody></table></div>
  {!matrix.rows.length&&<p role="status">В выбранном фильтре нет требований.</p>}
  <div className="qa-actions"><Button disabled={!validSource||!matrix.rows.length} onClick={()=>onExportCsv(traceabilityCsv(matrix))}>Экспортировать матрицу в CSV</Button></div>
  <p className="study-muted">CSV: UTF-8, разделитель — запятая. Для формулоподобных значений добавляется текстовый апостроф; исходные строки сохраняет JSON-экспорт проекта в «Обзоре».</p>
  <h3>Кейсы без связи с текущими требованиями проекта</h3>
  {matrix.orphanCases.length?matrix.orphanCases.map(test=><p key={test.id}>{test.id} · {test.title} · нет связи</p>):<p>Кейсов без связей нет.</p>}
  <label className="qa-field">Impact analysis · изменённое требование<Select aria-label="Изменённое требование" value={changedId} onChange={event=>setChangedId(event.target.value)}><option value="">Выбрать требование</option>{requirements.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</Select></label>
  {changedId&&<p>По текущим связям затрагиваются кейсы: {impacted.map(test=>test.title).join(', ')||'нет связанных кейсов'} · наборы: {suites.map(suite=>suite.title).join(', ')||'нет связанных наборов'}. Скрытые зависимости требуют отдельного анализа.</p>}
  <Button onClick={onSelfCheck}>Самооценка матрицы</Button>
 </section>
}
