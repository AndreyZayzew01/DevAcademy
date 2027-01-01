import { lazy, type ComponentType } from 'react'
import { Link, Route, Routes } from 'react-router-dom'

import { Shell } from '@/widgets/shell'
import { Dashboard } from '@/pages/dashboard'
import { Program } from '@/pages/program'
import { Reviews, Favorites, Notes } from '@/pages/personal'
import { Statistics } from '@/pages/statistics'
import { Settings } from '@/pages/settings'

function lazyStudy<Key extends string, Module extends Record<Key, ComponentType>>(
  load: () => Promise<Module>,
  name: Key,
) {
  return lazy(async () => {
    const [page] = await Promise.all([load(), import('../styles/study.css')])
    return { default: page[name] }
  })
}

const ModulePage = lazyStudy(() => import('@/pages/module'), 'ModulePage')
const KnowledgeBase = lazyStudy(() => import('@/features/knowledge'), 'KnowledgeBase')
const LessonPage = lazyStudy(() => import('@/pages/lesson'), 'LessonPage')
const PracticePage = lazyStudy(() => import('@/pages/library'), 'PracticePage')
const QuestionsPage = lazyStudy(() => import('@/pages/library'), 'QuestionsPage')
const ExamPage = lazyStudy(() => import('@/pages/foundations-exam'), 'ExamPage')
const DesignExam = lazyStudy(() => import('@/pages/design-exam'), 'DesignExam')
const DesignReference = lazyStudy(() => import('@/pages/design-reference'), 'DesignReference')
const DesignWorkshop = lazyStudy(() => import('@/pages/design-workshop'), 'DesignWorkshop')
const Workshop = lazyStudy(() => import('@/pages/foundations-resources'), 'Workshop')
const Reference = lazyStudy(() => import('@/pages/foundations-resources'), 'Reference')
const QAWorkspacePage = lazyStudy(() => import('@/pages/qa-workspace'), 'QAWorkspacePage')
const DocumentationExam = lazyStudy(() => import('@/pages/documentation-exam'), 'DocumentationExam')
const ArchitectureLab = lazyStudy(() => import('@/pages/architecture-lab'), 'ArchitectureLab')
const ArchitectureWorkshop = lazyStudy(() => import('@/pages/architecture-workshop'), 'ArchitectureWorkshop')
const ArchitectureDesigner = lazyStudy(() => import('@/pages/architecture-designer'), 'ArchitectureDesigner')
const ArchitectureExam = lazyStudy(() => import('@/pages/architecture-exam'), 'ArchitectureExam')
const NetworkLab = lazyStudy(() => import('@/pages/network-lab'), 'NetworkLab')
const ApiLab = lazyStudy(() => import('@/pages/api-lab'), 'ApiWorkbench')
const ApiExam = lazyStudy(() => import('@/pages/api-exam'), 'ApiExam')
const ApiOverview = lazyStudy(() => import('@/pages/api-overview'), 'ApiOverview')
const OpenapiLab = lazyStudy(() => import('@/pages/openapi-lab'), 'OpenapiLab')
const PostmanLab = lazyStudy(() => import('@/pages/postman-lab'), 'PostmanLab')
const PostmanReference = lazyStudy(() => import('@/pages/postman-reference'), 'PostmanReference')
const PostmanOverview = lazyStudy(() => import('@/pages/postman-overview'), 'PostmanOverview')
const PostmanExam = lazyStudy(() => import('@/pages/postman-exam'), 'PostmanExam')
const OpenapiExam = lazyStudy(() => import('@/pages/openapi-exam'), 'OpenapiExam')
const NetworkToolsPage = lazyStudy(() => import('@/pages/network-tools-page'), 'NetworkToolsPage')
const NetworkExam = lazyStudy(() => import('@/widgets/exam'), 'NetworkExam')
const Interview = lazyStudy(() => import('@/widgets/interview'), 'Interview')

const SqlPlayground = lazy(() => import('@/features/sql'))

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="playground/sql" element={<SqlPlayground />} />
        <Route index element={<Dashboard />} />
        <Route path="roadmap" element={<Program key="roadmap" roadmap />} />
        <Route path="modules" element={<Program key="catalog" />} />
        <Route path="modules/m01/exam" element={<ExamPage />} />
        <Route path="modules/m02/exam" element={<DesignExam />} />
        <Route path="modules/m03/workspace" element={<QAWorkspacePage />} />
        <Route path="modules/m03/exam" element={<DocumentationExam />} />
        <Route path="modules/m04/lab" element={<ArchitectureLab />} />
        <Route path="modules/m04/simulators" element={<ArchitectureWorkshop />} />
        <Route path="modules/m04/architecture" element={<ArchitectureDesigner />} />
        <Route path="modules/m04/interview" element={<Interview moduleId="m04" />} />
        <Route path="modules/m04/exam" element={<ArchitectureExam />} />
        <Route path="modules/m05/network-lab" element={<NetworkLab />} />
        <Route path="modules/m06/api-lab" element={<ApiLab />} />
        <Route path="modules/m06/exam" element={<ApiExam />} />
        <Route path="modules/m06/project" element={<ApiOverview />} />
        <Route path="modules/m07/openapi-lab" element={<OpenapiLab />} />
        <Route path="modules/m08/postman-lab" element={<PostmanLab />} />
        <Route path="modules/m08/reference" element={<PostmanReference />} />
        <Route path="modules/m08/project" element={<PostmanOverview />} />
        <Route path="modules/m08/exam" element={<PostmanExam />} />
        <Route path="modules/m08/interview" element={<Interview moduleId="m08" />} />
        <Route path="modules/m07/exam" element={<OpenapiExam />} />
        <Route path="modules/m07/interview" element={<Interview moduleId="m07" />} />
        <Route path="modules/m06/interview" element={<Interview moduleId="m06" />} />
        <Route path="modules/m05/tools" element={<NetworkToolsPage />} />
        <Route path="modules/m05/exam" element={<NetworkExam />} />
        <Route path="modules/m05/interview" element={<Interview moduleId="m05" />} />
        <Route path="modules/m02/reference" element={<DesignReference />} />
        <Route path="modules/m02/workshop" element={<DesignWorkshop />} />
        <Route path="modules/m01/workshop" element={<Workshop />} />
        <Route path="modules/m01/reference" element={<Reference />} />
        <Route path="modules/:id" element={<ModulePage />} />
        <Route path="lessons/:id" element={<LessonPage />} />
        <Route path="knowledge" element={<KnowledgeBase />} />
        <Route path="practice" element={<PracticePage />} />
        <Route path="questions" element={<QuestionsPage />} />
        <Route path="review" element={<Reviews />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="notes" element={<Notes />} />
        <Route path="statistics" element={<Statistics />} />
        <Route path="settings" element={<Settings />} />
        <Route
          path="*"
          element={
            <section className="panel">
              <h1>Страница не найдена</h1>
              <Link className="text-link" to="/">
                Вернуться на главную
              </Link>
            </section>
          }
        />
      </Route>
    </Routes>
  )
}
