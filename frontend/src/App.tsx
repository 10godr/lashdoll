import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { PublicPage } from './components/PublicPage'
import { CardPage } from './pages/CardPage'
import { Join } from './pages/Join'
import { Pay } from './pages/Pay'

// El panel solo lo descarga Karla: las clientas cargan menos código.
const Admin = lazy(() => import('./pages/admin/Admin'))

function NotFound() {
  const { t } = useTranslation()
  return (
    <PublicPage>
      <div className="my-auto flex flex-col items-center gap-5 text-center">
        <h1 className="text-2xl font-semibold">{t('notFound')}</h1>
        <Link to="/" className="btn btn-primary">
          {t('home')}
        </Link>
      </div>
    </PublicPage>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense>
        <Routes>
          <Route path="/" element={<Join />} />
          <Route path="/c/:id" element={<CardPage />} />
          <Route path="/pagar" element={<Pay />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
