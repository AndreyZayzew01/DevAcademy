import {test,expect,type Page} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {profile} from './qa102-profile'

const key='devacademy.progress'
const a='f02-t4', b='net02-v2-read'
const add=(p:Page)=>p.getByRole('button',{name:'Добавить шаг',exact:true})
const step=(p:Page,n:number)=>p.getByRole('group',{name:'Шаг '+n,exact:true})
const fact=(p:Page,n:number)=>step(p,n).getByLabel('Факт из условия',{exact:true})
const stored=(p:Page)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)
const chain=async(p:Page,id=a)=>(await stored(p)).learningProgress.knowledge.chains[id] as {id:string,fact:string,why:string}[]
async function open(p:Page,id=a){
  await p.goto('/practice?id='+id)
  await expect(add(p)).toHaveCount(1)
}
async function check(p:Page,values:string[],id=a){
  await expect(add(p)).toHaveCount(1)
  await expect(p.getByRole('heading',{name:'Цепочка рассуждений',exact:true})).toHaveCount(1)
  await expect(p.getByLabel('Факт из условия',{exact:true})).toHaveCount(values.length)
  for(const [i,value] of values.entries())await expect(fact(p,i+1)).toHaveValue(value)
  await expect.poll(async()=> (await chain(p,id)).map(s=>s.fact)).toEqual(values)
  const steps=await chain(p,id)
  expect(new Set(steps.map(s=>s.id)).size).toBe(values.length)
  return steps
}

test('три шага, правка, перемещение, удаление и сохранение после перезагрузки',async({page})=>{
  const warnings:string[]=[]
  page.on('console',msg=>{if(/same key|unique.*key/i.test(msg.text()))warnings.push(msg.text())})
  await open(page)
  const values=['А','Б','В']
  for(const [i,value] of values.entries()){
    await add(page).click()
    await fact(page,i+1).fill(value)
    await check(page,values.slice(0,i+1))
  }
  const [first,middle,last]=await chain(page)
  await fact(page,2).fill('Б2')
  await step(page,2).getByLabel('Почему применимо').fill('Причина')
  expect(await check(page,['А','Б2','В'])).toEqual([first,{...middle,fact:'Б2',why:'Причина'},last])
  await step(page,2).getByRole('button',{name:'Выше',exact:true}).click()
  await check(page,['Б2','А','В'])
  await step(page,1).getByRole('button',{name:'Ниже',exact:true}).click()
  await step(page,2).getByRole('button',{name:'Удалить шаг',exact:true}).click()
  expect(await check(page,['А','В'])).toEqual([first,last])
  await add(page).click()
  const rows=await check(page,['А','В',''])
  expect(rows[2].id).not.toBe(middle.id)
  expect(rows[2].why).toBe('')
  await page.reload()
  expect(await check(page,['А','В',''])).toEqual(rows)
  expect(warnings).toEqual([])
})

test('две задачи сохраняют независимые шаги при переходах',async({page})=>{
  await open(page)
  await add(page).click()
  await fact(page,1).fill('Первая')
  await check(page,['Первая'])
  await open(page,b)
  await add(page).click()
  await fact(page,1).fill('Сеть')
  const network=await check(page,['Сеть'],b)
  await open(page)
  await check(page,['Первая'])
  await fact(page,1).fill('Исправлено')
  await check(page,['Исправлено'])
  await open(page,b)
  expect(await check(page,['Сеть'],b)).toEqual(network)
})

test('быстрый ввод и три добавления без ожидания записи между кликами',async({page})=>{
  await open(page)
  await add(page).click()
  await fact(page,1).fill('Быстрый ввод')
  await add(page).evaluate(button=>{
    for(let i=0;i<3;i++)(button as HTMLButtonElement).click()
  })
  const rows=await check(page,['Быстрый ввод','','',''])
  await page.reload()
  expect(await check(page,['Быстрый ввод','','',''])).toEqual(rows)
})

test('V9 с цепочкой: обновление, экспорт и восстановление в другом контексте',async({page,browser,baseURL})=>{
  const data=profile()
  const old={id:'saved-id',rule:'MET-F01',fact:'Прежний факт',why:'Основание',next:'Шаг',result:'Вывод',question:'Вопрос'}
  data.learningProgress.knowledge.chains[a]=[old]
  await page.addInitScript(({key,data})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(data))
  },{key,data})
  await open(page)
  expect(await check(page,[old.fact])).toEqual([old])
  await fact(page,1).fill('Новый факт')
  await add(page).click()
  const rows=await check(page,['Новый факт',''])
  expect(rows[0]).toEqual({...old,fact:'Новый факт'})
  await page.goto('/settings')
  const download=page.waitForEvent('download')
  await page.getByText('Экспортировать JSON',{exact:true}).click()
  const file=readFileSync(await (await download).path())
  const exported=JSON.parse(file.toString())
  expect(exported.learningProgress.knowledge.chains[a]).toEqual(rows)
  expect(exported.tasks).toEqual(data.tasks)
  expect(exported.guides).toEqual(data.guides)
  const context=await browser.newContext({baseURL})
  try{
    const p=await context.newPage()
    await p.goto('/settings')
    await p.locator('input[type=file]').setInputFiles({name:'v9.json',mimeType:'application/json',buffer:file})
    await p.getByRole('button',{name:'Заменить данные'}).click()
    await expect.poll(()=>stored(p)).toEqual(exported)
    await open(p)
    expect(await check(p,['Новый факт',''])).toEqual(rows)
  }finally{await context.close()}
})

test('T07 — две вкладки с общей очередью записи не теряют поля и новый шаг',async({page,context})=>{
  await open(page)
  await add(page).click()
  await fact(page,1).fill('До')
  await check(page,['До'])
  const other=await context.newPage()
  await open(other)
  await check(other,['До'])
  // Удерживаем штатную блокировку, чтобы обе вкладки начали с одного снимка.
  await page.evaluate(k=>new Promise<void>(ready=>{
    void navigator.locks.request(k,()=>new Promise<void>(release=>{
      window.addEventListener('qa1021-release',()=>release(),{once:true})
      ready()
    }))
  }),key)
  try{
    await fact(page,1).fill('Из первой')
    await step(other,1).getByLabel('Почему применимо').fill('Из второй')
    await add(other).click()
  }finally{
    await page.evaluate(()=>window.dispatchEvent(new Event('qa1021-release')))
  }
  for(const tab of [page,other]){
    await check(tab,['Из первой',''])
    await expect(step(tab,1).getByLabel('Почему применимо')).toHaveValue('Из второй')
    expect((await chain(tab))[0].why).toBe('Из второй')
  }
})
