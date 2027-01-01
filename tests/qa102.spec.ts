import { test, expect, type Page } from '@playwright/test'
import {readFileSync} from 'node:fs'
import {profile} from './qa102-profile'
import * as ext from './qa102-extension'

test.describe.configure({timeout:120000})
const key='devacademy.progress'
async function seed(page:Page,raw=JSON.stringify(profile())){
  await page.addInitScript(({key,raw})=>{
    if(localStorage.getItem(key)===null) localStorage.setItem(key,raw)
  },{key,raw})
}
const stored=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key)
async function backup(page:Page){
  const download=page.waitForEvent('download')
  await page.getByText('Экспортировать JSON',{exact:true}).click()
  return JSON.parse(readFileSync(await (await download).path(),'utf8'))
}
async function restore(page:Page,raw:string){
  await page.locator('input[type=file]').setInputFiles({name:'qa102.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await page.getByRole('button',{name:'Заменить данные'}).click()
}

test('T06 — повреждённые данные и восстановление через настройки',async({page})=>{
  await seed(page,'{')
  await page.goto('/settings')
  await expect(page.getByText(/Не удалось прочитать локальные данные/)).toBeVisible()
  await expect(page.evaluate(k=>localStorage.getItem(k),key)).resolves.toBe('{')
  await restore(page,JSON.stringify(profile()))
  await expect.poll(()=>stored(page)).toEqual(profile())
  await restore(page,'{')
  await expect(page.getByText(/Не удалось прочитать JSON/)).toBeVisible()
  await expect(stored(page)).resolves.toEqual(profile())
  await page.reload()
  await expect(page.getByText('Экспортировать JSON')).toBeVisible()
  expect(await backup(page)).toEqual(profile())
})

for(const failure of ['quota','access']){
  test('T06 — ошибка браузера '+failure,async({page})=>{
    await page.addInitScript(({failure,key,raw})=>{
      localStorage.setItem(key,raw)
      const original=Storage.prototype.getItem, set=Storage.prototype.setItem
      if(failure==='quota') Storage.prototype.setItem=function(k,v){
        if(k===key) throw new DOMException('quota','QuotaExceededError')
        return set.call(this,k,v)
      }
      if(failure==='access') Storage.prototype.getItem=function(k){
        if(k===key) throw new DOMException('access','SecurityError')
        return original.call(this,k)
      }
    },{failure,key,raw:JSON.stringify(profile())})
    await page.goto('/lessons/f08?tab=notes')
    await expect(page.getByText(failure==='quota'?/Не удалось сохранить изменения в браузере/:/Не удалось прочитать локальные данные/)).toBeVisible()
    const state=await page.context().storageState()
    expect(state.origins.flatMap(o=>o.localStorage).find(x=>x.name===key)?.value).toBe(JSON.stringify(profile()))
  })
}

test('T10 — экспорт, повторный импорт, заметка, избранное, черновик, архив и повторное открытие',async({page,browser,baseURL})=>{
  await seed(page)
  await page.goto('/settings')
  const data=await backup(page)
  expect(data).toEqual(profile())
  const context=await browser.newContext({baseURL})
  try{
    const p=await context.newPage()
    await p.goto('/settings')
    for(let i=0;i<2;i++){
      await restore(p,JSON.stringify(data))
      await expect.poll(()=>stored(p)).toEqual(data)
    }
    await p.reload()
    expect(await backup(p)).toEqual(data)
    await p.goto('/lessons/f08?tab=practice')
    const cards=p.locator('article.study-work:visible')
    const choice=cards.nth(1)
    for(const i of [1,3,5]) await choice.getByRole('checkbox').nth(i).check()
    await choice.getByText('Проверить ответ').click()
    await expect.poll(async()=>Object.values((await stored(p)).tasks).length).toBe(3)
    const changed=await stored(p)
    expect(changed.tasks).toMatchObject(data.tasks)
    expect(Object.values(changed.tasks)).toContainEqual(expect.objectContaining({result:'correct'}))
    for(const k of ['questions','favorites','theme','interviews','scores','exams','guides','qaWorkspace','architectureLab','networkingLab','apiWorkspace','openapiWorkspace','postmanWorkspace'])
      expect(changed[k],k).toEqual(data[k])
    await p.goto('/settings')
    expect(await backup(p)).toEqual(changed)
    await p.goto('/lessons/f08?tab=notes')
    await p.getByLabel('Ваш конспект').fill('Заметка QA102')
    await p.getByText('Сохранить заметку',{exact:true}).click()
    await p.getByRole('button',{name:/^Добавить в избранное/}).first().click()
    await p.goto('/lessons/f08')
    await p.getByText('Сохранить место чтения',{exact:true}).first().click()
    await expect.poll(async()=> (await stored(p)).learningProgress.reading.f08?.section).toBe('theory')
    await p.goto('/lessons/f08?tab=practice')
    await cards.nth(14).getByRole('textbox').fill('Черновик QA102')
    await expect.poll(async()=>JSON.stringify((await stored(p)).learningProgress.active)).toContain('Черновик QA102')
    await p.reload()
    await expect(cards.nth(14).getByRole('textbox')).toHaveValue('Черновик QA102')
    await cards.nth(14).getByText('Сохранить решение').click()
    await expect.poll(async()=>JSON.stringify((await stored(p)).tasks)).toContain('Черновик QA102')
    await p.reload()
    await expect(cards.nth(14).getByRole('textbox')).toHaveValue('Черновик QA102')
    await p.getByText(/Прежние задания и сохранённые решения/).click()
    await expect(p.locator('details article').filter({hasText:'Спецификация интернет-магазина'}).getByRole('textbox')).toHaveValue('Прежняя спецификация')
    await p.goto('/lessons/f02?tab=questions')
    const q=p.locator('article').filter({hasText:'Как отличить задачу QA'}).last()
    await q.locator('textarea').first().fill('Ответ QA102')
    await q.getByText('Сохранить ответ',{exact:true}).click()
    await expect.poll(async()=>JSON.stringify((await stored(p)).questions)).toContain('Ответ QA102')
    await p.goto('/review')
    await expect(p.getByRole('link',{name:/Почему тестирование входит/})).toBeVisible()
    const before=await stored(p)
    await p.close()
    const next=await context.newPage()
    await next.goto('/settings')
    expect(await backup(next)).toEqual(before)
    expect(before.lessons.f08.note).toBe('Заметка QA102')
    expect(before.favorites).toContain('f08')
    expect(before.learningProgress.reading.f08.section).toBe('theory')
    expect(before.guides).toEqual(data.guides)
  }finally{await context.close()}
})

test('T17 — подмена только данных Vite: 80% → 53%, модуль и пакет',async({page})=>{
  await seed(page)
  const source=JSON.parse(readFileSync('src/content/catalog-summary.json','utf8'))
  const ids=['f02','f08']
  let expanded=false
  await page.route(/\/src\/content\/catalog-summary\.ts(\?.*)?$/,async route=>{
    const response=await route.fetch()
    await route.fulfill({response,contentType:'application/javascript',body:(await response.text())+
      '\n;lessons.splice(0,lessons.length,...lessons.filter(l=>'+JSON.stringify(ids)+'.includes(l.id)));'+
      (expanded?'lessons.push('+JSON.stringify(ext.lesson)+');tasks.push(...'+JSON.stringify(ext.tasks)+');questions.push(...'+JSON.stringify(ext.questions)+');':'')})
  })
  await page.route(/\/src\/content\/lesson-bundles\.ts(\?.*)?$/,async route=>{
    const response=await route.fetch()
    const js=await response.text()
    // Дополняем только карту файлов. Проверки реального загрузчика остаются включёнными.
    const patched=js+'\n;files["./generated/lessons/'+ext.lessonId+'.json"]=async()=>('+JSON.stringify(ext.bundle)+');'
    await route.fulfill({response,body:patched})
  })
  const pct=page.locator('.metric').filter({hasText:'Общий прогресс'}).locator('.metric-number')
  await page.goto('/')
  await expect(pct).toHaveText('80%')
  expect(await stored(page)).toEqual(profile())
  expanded=true
  await page.reload()
  await expect(pct).toHaveText('53%')
  expect(await stored(page)).toEqual(profile())
  await page.goto('/modules/m09')
  await expect(page.getByText(ext.lesson.title,{exact:true}).first()).toBeVisible()
  await page.goto('/lessons/'+ext.lessonId+'?tab=practice')
  await expect(page.locator('article.study-work:visible')).toHaveCount(2)
  await expect.poll(async()=> (await stored(page)).lessons[ext.lessonId]?.flags).toEqual({theory:false,examples:false,quiz:false,practice:false,explain:false})
  const after=await stored(page)
  expect(after).toMatchObject({...profile(),lastLesson:ext.lessonId,history:after.history})
  expect(after.history.slice(1)).toEqual(profile().history)
  expect(source.lessons.some((l:{id:string})=>l.id===ext.lessonId)).toBe(false)
})
