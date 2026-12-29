import { useState, type FormEvent } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Login({ coe }: { coe?: boolean }) {
  const input = coe ? 'coe-input' : 'input'
  const label = `mb-1 block text-sm font-medium ${coe ? 'text-slate-300' : 'text-slate-700'}`
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message === 'Invalid login credentials' ? 'E-mel atau kata laluan salah.' : error.message)
    setLoading(false)
  }

  return (
    <div className={`flex min-h-screen items-center justify-center p-4 ${coe ? 'coe-bg' : 'bg-gradient-to-br from-teal-900 to-teal-700'}`}>
      <div className={`w-full max-w-sm p-7 ${coe ? 'coe-hero' : 'card'}`}>
        <div className="mb-6 text-center">
          <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${coe ? 'bg-amber-400 text-slate-900' : 'bg-teal-700 text-white'}`}>
            <BookOpen size={24} />
          </div>
          <h1 className={`text-lg font-semibold ${coe ? 'text-white' : 'text-slate-900'}`}>
            {coe ? 'Sistem Peminjaman Peralatan CoE' : 'Sistem USTP PPD Kunak'}
          </h1>
          <p className={`text-sm ${coe ? 'text-slate-300' : 'text-slate-600'}`}>
            {coe ? 'Pejabat Pendidikan Daerah Kunak' : 'Unit Sumber dan Teknologi Pendidikan'}
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className={label}>E-mel</span>
            <input type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </label>
          <label className="block">
            <span className={label}>Kata Laluan</span>
            <input type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button className={`w-full ${coe ? 'coe-btn-gold' : 'btn-primary'}`} disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />} Log Masuk
          </button>
        </form>
        <p className={`mt-5 text-center text-xs ${coe ? 'text-slate-300' : 'text-slate-500'}`}>
          Akaun pengguna didaftarkan oleh pentadbir sistem.
        </p>
      </div>
    </div>
  )
}
