import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Shell } from './ui/Shell'
import { Dashboard } from './pages/Dashboard'
import { Program } from './pages/Program'
import { Reviews, Favorites, Notes } from './pages/Personal'
import { Statistics } from './pages/Statistics'
import { Settings } from './pages/Settings'
import './style.css'

const study = () => import('./study')
const ModulePage = lazy(() => study().then((m) => ({ default: m.ModulePage })))
const LessonPage = lazy(() => study().then((m) => ({ default: m.LessonPage })))
const PracticePage = lazy(() => study().then((m) => ({ default: m.PracticePage })))
const QuestionsPage = lazy(() => study().then((m) => ({ default: m.QuestionsPage })))
const ExamPage = lazy(() => import('./study/Exam').then((m) => ({ default: m.ExamPage })))
const DesignExam = lazy(() => import('./study/DesignExam').then((m) => ({ default: m.DesignExam })))
const DesignReference = lazy(() => import('./study/DesignReference').then((m) => ({ default: m.DesignReference })))
const DesignWorkshop = lazy(() => import('./study/DesignWorkshop').then((m) => ({ default: m.DesignWorkshop })))
const Workshop = lazy(() => import('./study/Resources').then((m) => ({ default: m.Workshop })))
const Reference = lazy(() => import('./study/Resources').then((m) => ({ default: m.Reference })))
const QAWorkspacePage = lazy(() => study().then((m) => ({ default: m.QAWorkspacePage })))
const DocumentationExam = lazy(() => study().then((m) => ({ default: m.DocumentationExam })))
const ArchitectureLab = lazy(() => study().then((m) => ({ default: m.ArchitectureLab })))
const ArchitectureWorkshop = lazy(() => study().then((m) => ({ default: m.ArchitectureWorkshop })))
const ArchitectureDesigner = lazy(() => study().then((m) => ({ default: m.ArchitectureDesigner })))
const ArchitectureInterview = lazy(() => study().then((m) => ({ default: () => <m.Interview moduleId="m04" /> })))
const ArchitectureExam = lazy(() => study().then((m) => ({ default: m.ArchitectureExam })))
const NetworkLab = lazy(() => study().then((m) => ({ default: m.NetworkLab })))
const ApiLab = lazy(() => import('./study/ApiWorkbench').then((m) => ({ default: m.ApiWorkbench })))
const ApiExam = lazy(() => study().then((m) => ({ default: m.ApiExam })))
const ApiOverview = lazy(() => study().then((m) => ({ default: m.ApiOverview })))
const OpenapiLab = lazy(() => study().then((m) => ({ default: m.OpenapiLab })))
const PostmanLab = lazy(() => study().then((m) => ({ default: m.PostmanLab })))
const PostmanReference = lazy(() => study().then((m) => ({ default: m.PostmanReference })))
const PostmanOverview = lazy(() => study().then((m) => ({ default: m.PostmanOverview })))
const PostmanExam = lazy(() => study().then((m) => ({ default: m.PostmanExam })))
const PostmanInterview = lazy(() => study().then((m) => ({ default: () => <m.Interview moduleId="m08" /> })))
const OpenapiExam = lazy(() => study().then((m) => ({ default: m.OpenapiExam })))
const OpenapiInterview = lazy(() => study().then((m) => ({ default: () => <m.Interview moduleId="m07" /> })))
const ApiInterview = lazy(() => study().then((m) => ({ default: () => <m.Interview moduleId="m06" /> })))
const NetworkToolsPage = lazy(() => study().then((m) => ({ default: m.NetworkToolsPage })))
const NetworkExam = lazy(() => study().then((m) => ({ default: m.NetworkExam })))
const NetworkInterview = lazy(() => study().then((m) => ({ default: () => <m.Interview moduleId="m05" /> })))
function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense
        fallback={
          <p className="loading" role="status">
            Загрузка материалов…
          </p>
        }
      >
        <Routes>
          <Route element={<Shell />}>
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
            <Route path="modules/m04/interview" element={<ArchitectureInterview />} />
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
            <Route path="modules/m08/interview" element={<PostmanInterview />} />
            <Route path="modules/m07/exam" element={<OpenapiExam />} />
            <Route path="modules/m07/interview" element={<OpenapiInterview />} />
            <Route path="modules/m06/interview" element={<ApiInterview />} />
            <Route path="modules/m05/tools" element={<NetworkToolsPage />} />
            <Route path="modules/m05/exam" element={<NetworkExam />} />
            <Route path="modules/m05/interview" element={<NetworkInterview />} />
            <Route path="modules/m02/reference" element={<DesignReference />} />
            <Route path="modules/m02/workshop" element={<DesignWorkshop />} />
            <Route path="modules/m01/workshop" element={<Workshop />} />
            <Route path="modules/m01/reference" element={<Reference />} />
            <Route path="modules/:id" element={<ModulePage />} />
            <Route path="lessons/:id" element={<LessonPage />} />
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
      </Suspense>
    </BrowserRouter>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
