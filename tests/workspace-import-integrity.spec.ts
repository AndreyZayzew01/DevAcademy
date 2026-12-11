import {test,expect} from '@playwright/test'

test('rejected duplicate project import leaves the current workspace unchanged before the next save',async({page})=>{
 await page.goto('/modules/m03/workspace')
 await page.getByLabel('Название проекта').fill('Исходный проект')
 await page.getByRole('button',{name:'Создать проект',exact:true}).click()
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')??'{}').qaWorkspace?.projects.length)).toBe(1)
 const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).qaWorkspace)
 const rejected=page.waitForEvent('dialog')
 await page.getByLabel('Импорт JSON проекта').setInputFiles({name:'duplicate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(original))})
 const dialog=await rejected
 expect(dialog.message()).toContain('Повторяется ID')
 await dialog.accept()
 await page.getByRole('button',{name:'Новый проект',exact:true}).click()
 await page.getByLabel('Название проекта').fill('Второй проект после отказа')
 await page.getByRole('button',{name:'Создать проект',exact:true}).click()
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).qaWorkspace.projects.length)).toBe(original.projects.length+1)
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')!).qaWorkspace)
 expect(saved.projects).toHaveLength(original.projects.length+1)
 expect(saved.projects.filter((row:{id:string})=>row.id===original.projects[0].id)).toHaveLength(1)
 await page.reload()
 await expect(page.getByRole('heading',{name:'QA Workspace',exact:true})).toBeVisible()
})
