import {resolveLessonForAudit} from '../load-material'
import {it,expect} from 'vitest'
import {lessons,tasks,questions} from './index'
it('publishes 30 Postman topics, substantive examples, 180 tasks and 180 interview questions',async()=>{expect(lessons).toHaveLength(30);expect(tasks).toHaveLength(180);expect(questions).toHaveLength(180);expect(tasks.filter(t=>t.kind==='single')).toHaveLength(60);for(const lesson of await Promise.all(lessons.map(resolveLessonForAudit))){expect(lesson.markdown.length).toBeGreaterThan(3500);expect(lesson.markdown).toContain('```javascript');expect(lesson.markdown).toContain('learning.postman.com');expect(new Set(tasks.filter(t=>t.lessonId===lesson.id).map(t=>t.kind)).size).toBeGreaterThanOrEqual(4)}})
