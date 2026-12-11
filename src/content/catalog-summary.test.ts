import {expect,it} from 'vitest'
import {lessons,tasks,questions} from './index'
import * as summary from './catalog-summary'
it('keeps navigation and counters equal to the real catalog without lectures or answer keys',()=>{
 expect(summary.lessons.map(item=>item.id)).toEqual(lessons.map(item=>item.id))
 expect(summary.tasks.map(item=>item.id)).toEqual(tasks.map(item=>item.id))
 expect(summary.questions.map(item=>item.id)).toEqual(questions.map(item=>item.id))
 expect(summary.lessons).toEqual(lessons.map(({id,moduleId,topicId,topic,title,description,minutes})=>({id,moduleId,topicId,topic,title,description,minutes})))
 expect(summary.tasks).toEqual(tasks.map(({id,lessonId,title,kind,level,correct,learning})=>({id,lessonId,title,kind,level,objective:!!correct?.length,...(learning?{learning:{mode:learning.mode,skills:learning.skills,technologies:learning.technologies}}:{})})))
 for(const item of [...summary.lessons,...summary.tasks,...summary.questions])for(const key of ['markdown','solution','correct','answer','hint'])expect(item).not.toHaveProperty(key)
})
