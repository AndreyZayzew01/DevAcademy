import {it,expect} from 'vitest'
import {lessons,tasks,questions} from './index'
it('publishes 25 OpenAPI lessons, 150 varied tasks/questions and a 50 question objective bank',()=>{expect(lessons).toHaveLength(25);expect(tasks).toHaveLength(150);expect(questions).toHaveLength(150);expect(tasks.filter(t=>t.kind==='single')).toHaveLength(50);for(const lesson of lessons){expect(lesson.markdown.length).toBeGreaterThan(3000);expect(lesson.markdown).toContain('```yaml');expect(lesson.markdown).toContain('https://')}expect(new Set(questions.map(q=>q.title)).size).toBe(150)})
