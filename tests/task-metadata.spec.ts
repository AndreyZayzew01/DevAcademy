import {test,expect} from '@playwright/test'
test('practice shows its learning mode and readable skill without creating an attempt',async({page})=>{
 await page.goto('/practice?id=f01-v2-question')
 await expect(page.getByText('Режим: С сопровождением',{exact:true})).toBeVisible()
 await expect(page.getByText('Проверяемые навыки: Доказательства тестирования',{exact:true})).toBeVisible()
 const attempts=await page.evaluate(()=>JSON.parse(localStorage.getItem('devacademy.progress')??'{}').learningProgress?.attempts?.['f01-v2-question'])
 expect(attempts).toBeUndefined()
})
