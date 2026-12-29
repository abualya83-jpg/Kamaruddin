import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from './lib/auth'
import { isConfigured } from './lib/supabase'
import { moduleByKey } from './modules'
import Layout from './components/Layout'
import CrudPage from './components/CrudPage'
import Login from './pages/Login'
import SetupNotice from './pages/SetupNotice'
import Dashboard from './pages/Dashboard'
import TakwimPage from './pages/TakwimPage'
import OprPage from './pages/OprPage'
import OprPrint from './pages/OprPrint'
import CoeLayout from './coe/CoeLayout'
import CoeUtama from './coe/CoeUtama'
import CoeSenarai from './coe/CoeSenarai'
import CoeBorang from './coe/CoeBorang'
import CoeCetak from './coe/CoeCetak'
import CoeInventori from './coe/CoeInventori'

const plainModules = ['guru', 'bilik', 'aset', 'arkib', 'pergerakan'].map((k) => moduleByKey[k])

export default function App() {
  const { session, loading } = useAuth()
  const { pathname } = useLocation()

  if (!isConfigured) return <SetupNotice />
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400"><Loader2 className="animate-spin" /></div>
  }
  if (!session) return <Login coe={/^\/coe(\/|$)/.test(pathname)} />

  return (
    <Routes>
      <Route path="/coe" element={<CoeLayout />}>
        <Route index element={<CoeUtama />} />
        <Route path="borang" element={<CoeSenarai />} />
        <Route path="borang/baharu" element={<CoeBorang key="baharu" />} />
        <Route path="borang/kosong/cetak" element={<CoeCetak key="kosong" />} />
        <Route path="borang/:id" element={<CoeBorang key="edit" />} />
        <Route path="borang/:id/cetak" element={<CoeCetak key="cetak" />} />
        <Route path="inventori" element={<CoeInventori />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path={moduleByKey.takwim.path} element={<TakwimPage />} />
        <Route path={moduleByKey.opr.path} element={<OprPage />} />
        <Route path={`${moduleByKey.opr.path}/:id/cetak`} element={<OprPrint />} />
        {plainModules.map((m) => (
          <Route key={m.key} path={m.path} element={<CrudPage key={m.key} config={m} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
