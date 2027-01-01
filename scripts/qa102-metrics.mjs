// После npm run build. Запускает только локальную раздачу dist.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const size = file => statSync(file).size
const all = dir => readdirSync(dir,{recursive:true}).map(file=>join(dir,file)).filter(file=>statSync(file).isFile())
const dist=all('dist')
const bundles=all('src/content/generated/lessons').filter(f=>f.endsWith('.json'))
const sizes=bundles.map(size).sort((a,b)=>a-b)
const sum=values=>values.reduce((a,b)=>a+b,0)
const testMarkers=['qa102-synthetic-sql','QA102 SQL fixture','qa102-task-','qa102-question-','qa102-topic','Заметка QA102']
const leaks=dist.filter(file=>{
  const bytes=readFileSync(file)
  return testMarkers.some(marker=>bytes.includes(marker))
})
const server=await preview({preview:{host:'127.0.0.1',port:4189,strictPort:true,open:false}})
try{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({locale:'ru-RU',viewport:{width:1440,height:1000}})
    const cdp=await page.context().newCDPSession(page)
    const requests=new Map()
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    cdp.on('Network.requestWillBeSent',({requestId,request})=>{
      if(request.url.startsWith('http')) requests.set(requestId,{path:new URL(request.url).pathname})
    })
    cdp.on('Network.loadingFinished',({requestId,encodedDataLength})=>{
      const row=requests.get(requestId)
      if(row)row.bytes=encodedDataLength
    })
    await page.goto('http://127.0.0.1:4189/',{waitUntil:'networkidle'})
    await page.getByText('Общий прогресс',{exact:true}).first().waitFor()
    const home=[...requests.values()]
    const assets=dist.filter(f=>f.endsWith('.js'))
    // Определяем файлы уроков по структуре сериализованного пакета в сборке.
    const lessonChunks=assets.filter(file=>{
      const code=readFileSync(file,'utf8')
      return /lesson\s*[:,}]/.test(code)&&code.includes('lessonId')&&code.includes('topicId')&&code.includes('questions')&&code.includes('tasks')
    })
    const hits=home.filter(row=>lessonChunks.some(f=>f.replaceAll('\\','/').endsWith(row.path)))
    const paths=home.map(r=>r.path)
    await page.goto('http://127.0.0.1:4189/lessons/f02',{waitUntil:'networkidle'})
    const extra=[...requests.values()].filter(r=>!paths.includes(r.path)&&/\/f02-.*\.js$/.test(r.path))
    console.log(JSON.stringify({browser:browser.version(),distFiles:dist.length,distBytes:sum(dist.map(size)),
      summaryBytes:size('src/content/catalog-summary.json'),bundleCount:sizes.length,
      bundleBytes:sum(sizes),min:sizes[0],median:(sizes[Math.floor((sizes.length-1)/2)]+sizes[Math.floor(sizes.length/2)])/2,max:sizes.at(-1),
      requests:home.length,transfer:sum(home.map(r=>r.bytes??0)),home,lessonChunkCandidates:lessonChunks.length,hits,extra,leaks},null,2))
    if(leaks.length||!extra.length||home.some(r=>r.bytes===undefined))process.exitCode=1
  }finally{await browser.close()}
}finally{server.httpServer.close()}
