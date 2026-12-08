import {createServer} from 'vite'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {auditContent} from '../src/content/audit.ts'
const baseline=process.argv.includes('--baseline'),target=`docs/content-audit-${baseline?'baseline':'current'}`
if(baseline&&existsSync(target+'.json'))throw new Error('Baseline уже существует: он не заменяется повторным запуском. Используйте current audit.')
const server=await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'error'})
try{
 const catalog=await server.ssrLoadModule('/src/content/index.ts'),{resolveLessonForAudit}=await server.ssrLoadModule('/src/content/load-material.ts'),resolved=await Promise.all(catalog.lessons.map(resolveLessonForAudit)),report=auditContent({...catalog,lessons:resolved})
 mkdirSync('docs',{recursive:true})
 writeFileSync(target+'.json',JSON.stringify({at:new Date().toISOString(),scope:'published catalog; structural metrics only',...report},null,2))
 const cell=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ')
 const rows=report.lessons.map(row=>`| ${row.id} | ${row.moduleId} | ${cell(row.title)} | ${row.proseWords} | ${row.exampleSections} | ${row.taskCount} | ${row.questionCount} | ${row.codeWritingTasks} | ${row.sourceCount} |`)
 const summary=Object.entries(report.summary).filter(([,value])=>typeof value!=='object').map(([key,value])=>`- ${key}: ${value}`).join('\n')
 writeFileSync(target+'.md',`# Content Audit — ${baseline?'исходное состояние':'текущее состояние'}\n\n${summary}\n\nСлова, заголовки примеров и количество задач — структурные наблюдения, не оценка качества. Аудитор не выполняет предметное review (technicalReview=not-performed-by-auditor); declaredReviewStatus/At отдельно показывают зафиксированную ручную проверку, а не автоматическую оценку; самостоятельный режим не выводится автоматически из сложности или открытого формата. Не распознанный заголовок не доказывает отсутствие примеров. Все issues, distributions и IDs находятся в соседнем JSON.\n\n| ID | Модуль | Тема | Слов prose | Разделов примеров | Задач | Вопросов | Код-практика | Источников |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.join('\n')}\n\n## Объективные ошибки\n\n${report.issues.filter(issue=>issue.severity==='error').map(issue=>`- ${issue.id}: ${issue.code} — ${issue.message}`).join('\n')||'Не обнаружены в реализованных структурных проверках.'}\n`)
 console.log(JSON.stringify({target,summary:report.summary},null,2))
 if(report.summary.errors)process.exitCode=1
}finally{await server.close()}
