import type {Lesson} from './types'
const files=import.meta.glob('./**/*.md',{query:'?raw',import:'default'}) as Record<string,()=>Promise<string>>
export async function loadLearningSection(key:string):Promise<string>{const load=files['./'+key];if(!load)throw new Error(`Учебный раздел не найден: ${key}`);return load()}
export async function resolveLessonForAudit(lesson:Lesson):Promise<Lesson>{if(!lesson.learning)return lesson.markdownFile?{...lesson,markdown:await loadLearningSection(lesson.markdownFile)}:lesson;const sections=await Promise.all(Object.values(lesson.learning.sectionFiles).map(key=>loadLearningSection(key)));return {...lesson,markdown:sections.join('\n\n')}}
