import {it,expect} from 'vitest'
import {emptyLearningProgress,beginLearningAttempt,recordLearningHelp,recordLearningDraft,submitLearningAttempt} from './learning-progress'
import {emptyData,initialLesson} from './model'
import {decodeData} from './storage'
import {createProgressStore} from './store'
const at='2026-12-07T12:00:00.000Z'
it('persists learning provenance and legacy answers together through the repository adapter',()=>{
 let raw:string|null=null
 const store=createProgressStore({read:()=>raw,write:value=>{raw=value},subscribe:()=>()=>{}})
 store.getState().beginLearningTask('task',true)
 store.getState().saveLearningDraft('task',['draft'])
 expect(store.getState().data.tasks.task).toBeUndefined()
 store.getState().saveLearningTask('task','l02',['A'],'correct','Формальный ключ',4)
 const restored=createProgressStore({read:()=>raw,write:value=>{raw=value},subscribe:()=>()=>{}})
 expect(restored.getState().data.tasks.task.answer).toEqual(['A'])
 expect(restored.getState().data.learningProgress.attempts.task[0]).toMatchObject({noHints:true,source:'objective',assistance:'none',confidence:4})
 restored.getState().beginLearningTask('task',false)
 restored.getState().recordLearningHelp('task','solution')
 restored.getState().saveLearningTask('task','l02',['разбор'],'self-checked','Самооценка')
 expect(restored.getState().data.tasks.task.attempts).toHaveLength(2)
 expect(restored.getState().data.learningProgress.attempts.task[0].assistance).toBe('reference-studied')
 const attempt=restored.getState().data.learningProgress.attempts.task[0]
 restored.getState().saveMistakeNote(attempt.id,'Неверная модель области','Не учёл пустую строку')
 expect(decodeData(raw!).learningProgress.mistakeNotes[attempt.id].comment).toBe('Не учёл пустую строку')
 const history=structuredClone(restored.getState().data.history)
 restored.getState().saveReadingPosition('l02','advanced',720)
 expect(decodeData(raw!).learningProgress.reading.l02).toMatchObject({section:'advanced',scrollTop:720})
 expect(restored.getState().data.history).toEqual(history)
 expect(restored.getState().data.lessons.l02?.flags.theory).not.toBe(true)
})
it('captures help per attempt and never upgrades a viewed reference into independent work',()=>{
 let state=beginLearningAttempt(emptyLearningProgress(),'task',at,false)
 state=recordLearningHelp(state,'task',1,at)
 state=submitLearningAttempt(state,{taskId:'task',lessonId:'l02',answer:['A'],result:'correct',at,feedback:'Совпало с формальным ключом'})
 expect(state.attempts.task[0]).toMatchObject({assistance:'minor-help',source:'objective',result:'correct'})
 const before=structuredClone(state.attempts.task[0]);state=beginLearningAttempt(state,'task',at,false)
 state=recordLearningHelp(state,'task','solution',at)
 state=submitLearningAttempt(state,{taskId:'task',lessonId:'l02',answer:['Разбор'],result:'self-checked',at,feedback:'Самооценка по рубрике'})
 expect(state.attempts.task[0]).toMatchObject({assistance:'reference-studied',source:'self-assessment'})
 expect(state.attempts.task[1]).toEqual(before)
 state=beginLearningAttempt(state,'task',at,false)
 state=submitLearningAttempt(state,{taskId:'task',lessonId:'l02',answer:['A'],result:'correct',at,feedback:'Ключ'})
 expect(state.attempts.task[0].referencePreviouslyViewed).toBe(true)
})
it('no-hints mode rejects help and draft saving is not an executed or solved attempt',()=>{
 const state=beginLearningAttempt(emptyLearningProgress(),'task',at,true),draft=recordLearningDraft(state,'task',['my code'],at)
 expect(draft.active.task.answer).toEqual(['my code']);expect(draft.attempts.task).toBeUndefined()
 expect(()=>recordLearningHelp(draft,'task',2,at)).toThrow('без подсказок')
 expect(state.active.task.answer).toEqual([])
})
it('retains visible assistance across resubmissions until an explicit new attempt begins',()=>{
 let state=recordLearningHelp(emptyLearningProgress(),'task',3,at)
 state=submitLearningAttempt(state,{taskId:'task',lessonId:'l02',answer:['wrong'],result:'incorrect',at,feedback:'Нет'})
 state=recordLearningDraft(state,'task',['right'],at)
 state=submitLearningAttempt(state,{taskId:'task',lessonId:'l02',answer:['right'],result:'correct',at,feedback:'Да'})
 expect(state.attempts.task[0].assistance).toBe('major-help')
 expect(state.attempts.task[0].sessionId).toBe(state.attempts.task[1].sessionId)
})
it('keeps optimistic attempt IDs stable when the write lock replays pending changes',async()=>{
 let raw:string|null=null,release:()=>void=()=>{}
 const repository={read:()=>raw,write:(value:string)=>{raw=value},subscribe:()=>()=>{},withWriteLock:async(write:()=>void)=>{await new Promise<void>(resolve=>{release=resolve});write()}}
 const store=createProgressStore(repository)
 store.getState().beginLearningTask('task',false)
 store.getState().recordLearningHelp('task',1)
 store.getState().saveLearningTask('task','l02',['A'],'incorrect','Неверный ответ')
 const before=structuredClone(store.getState().data.learningProgress.attempts.task[0])
 store.getState().saveMistakeNote(before.id,'Пробел в теории','Повторить')
 release();await new Promise(resolve=>setTimeout(resolve,0))
 expect(store.getState().error).toBeNull()
 expect(decodeData(raw!).learningProgress.attempts.task[0]).toEqual(before)
 expect(decodeData(raw!).learningProgress.mistakeNotes[before.id].comment).toBe('Повторить')
})
it('migrates V8 without losing notes/workspaces or inventing independent provenance for old answers',()=>{
 const data=emptyData(),legacy={...data,version:8} as Record<string,unknown>;delete legacy.learningProgress
 const lessons={l02:{...initialLesson(at),note:'Сохранить мой конспект'}}
 const migrated=decodeData(JSON.stringify({...legacy,lessons,tasks:{old:{answer:['мой ответ'],result:'correct'}},favorites:['l02']}))
 expect(migrated.version).toBe(9);expect(migrated.lessons.l02.note).toBe('Сохранить мой конспект');expect(migrated.tasks.old.answer).toEqual(['мой ответ']);expect(migrated.favorites).toEqual(['l02'])
 expect(migrated.learningProgress.attempts).toEqual({});expect(migrated.postmanWorkspace).toEqual(data.postmanWorkspace)
 expect(decodeData(JSON.stringify(migrated))).toEqual(migrated)
})
