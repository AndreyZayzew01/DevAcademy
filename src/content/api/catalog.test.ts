import {resolveLessonForAudit} from '../load-material'
import {it,expect} from 'vitest'
import {lessons,tasks,questions,topics} from './index'
it('publishes 30 linked API topics with substantive theory and varied practice',async()=>{expect(lessons).toHaveLength(30);expect(topics).toHaveLength(30);expect(tasks).toHaveLength(180);expect(questions).toHaveLength(180);for(const lesson of await Promise.all(lessons.map(resolveLessonForAudit))){expect(lesson.markdown.length).toBeGreaterThan(3000);expect(new Set(tasks.filter(task=>task.lessonId===lesson.id).map(task=>task.kind)).size).toBeGreaterThan(4);expect(lesson.markdown).toContain('https://')}expect(new Set(questions.map(q=>q.title)).size).toBe(180)})
