import { Link, NavLink, Outlet } from 'react-router-dom'
import { ClipboardList, FilePlus2, House, LogOut, Package } from 'lucide-react'
import { supabase } from '../lib/supabase'

const pautan = [
  { to: '/coe', label: 'Utama', icon: House, end: true },
  { to: '/coe/borang', label: 'Senarai Pinjaman', icon: ClipboardList, end: true },
  { to: '/coe/borang/baharu', label: 'Borang Baharu', icon: FilePlus2, end: true },
  { to: '/coe/inventori', label: 'Inventori', icon: Package, end: true },
]

export default function CoeLayout() {
  return (
    <div className="coe-bg min-h-screen print:min-h-0">
      <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#050d24]/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5 sm:px-6">
          <Link to="/coe" className="hidden shrink-0 text-sm font-bold text-white md:block">
            Pinjaman Peralatan <span className="text-amber-400">CoE</span>
          </Link>
          <nav className="flex flex-1 items-center justify-between gap-1 sm:justify-start md:justify-end">
            {pautan.map((p) => (
              <NavLink key={p.to} to={p.to} end={p.end} title={p.label} aria-label={p.label}
                className={({ isActive }) => `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  isActive ? 'bg-amber-400/15 text-amber-300' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
                <p.icon size={18} /> <span className="hidden sm:inline">{p.label}</span>
              </NavLink>
            ))}
            <button onClick={() => supabase.auth.signOut()} title="Log keluar" aria-label="Log keluar"
              className="rounded-xl px-3 py-2 text-slate-300 hover:bg-white/10 hover:text-white">
              <LogOut size={18} />
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  )
}
