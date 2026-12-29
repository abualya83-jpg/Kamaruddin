import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleCheckBig, ClipboardList, FilePlus2, Hand, Hourglass, LayoutDashboard, Laptop, Package, Printer, TriangleAlert,
} from 'lucide-react'
import { mesejRalat, semuaBorang, statusBorang, type Status } from './data'

export default function CoeUtama() {
  const [kiraan, setKiraan] = useState<Partial<Record<Status, number>> | null>(null)
  const [ralat, setRalat] = useState<string | null>(null)

  useEffect(() => {
    semuaBorang().then((rows) => {
      const k: Partial<Record<Status, number>> = {}
      for (const r of rows) k[statusBorang(r)] = (k[statusBorang(r)] ?? 0) + 1
      setKiraan(k)
    }).catch((e) => setRalat(mesejRalat(e)))
  }, [])

  const kira = (s: Status) => (kiraan ? kiraan[s] ?? 0 : undefined)
  const ikutStatus = (s: Status) => `/coe/borang?status=${encodeURIComponent(s)}`

  const jubin = [
    { label: 'Borang Baharu', icon: FilePlus2, to: '/coe/borang/baharu' },
    { label: 'Senarai Pinjaman', icon: ClipboardList, to: '/coe/borang' },
    { label: 'Inventori', icon: Package, to: '/coe/inventori' },
    { label: 'Menunggu Kelulusan', icon: Hourglass, to: ikutStatus('Menunggu Kelulusan'), n: kira('Menunggu Kelulusan') },
    { label: 'Sedang Dipinjam', icon: Laptop, to: ikutStatus('Sedang Dipinjam'), n: kira('Sedang Dipinjam') },
    { label: 'Lewat Pulang', icon: TriangleAlert, to: ikutStatus('Lewat'), n: kira('Lewat') },
    { label: 'Dipulangkan', icon: CircleCheckBig, to: ikutStatus('Dipulangkan'), n: kira('Dipulangkan') },
    { label: 'Cetak Borang Kosong', icon: Printer, to: '/coe/borang/kosong/cetak' },
    { label: 'Sistem USTP', icon: LayoutDashboard, to: '/' },
  ]

  return (
    <section className="coe-hero grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:p-14">
      <div>
        <div className="mb-5 inline-block rounded-2xl border border-amber-400/60 bg-white px-3 py-2 shadow-lg shadow-amber-500/20">
          <img src="/lonjakan-bestari.png" alt="Lonjakan Bestari" width={139} height={90} />
        </div>
        <p className="mb-5 flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-slate-300">
          <Hand size={16} className="text-amber-400" /> SELAMAT DATANG KE
        </p>
        <h1 className="coe-tajuk text-4xl leading-[1.08] sm:text-5xl xl:text-[3.4rem]">
          SISTEM PEMINJAMAN PERALATAN CoE
        </h1>
        <p className="mt-4 font-[Arial,sans-serif] text-lg font-bold tracking-wide text-white">PEJABAT PENDIDIKAN DAERAH KUNAK</p>
        <p className="mt-2 max-w-lg text-slate-300">
          Permohonan, kelulusan dan pemulangan peralatan CoE menggunakan borang KEW.PA-9.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/coe/borang/baharu" className="coe-btn-gold"><FilePlus2 size={18} /> Mohon Pinjaman</Link>
          <Link to="/coe/borang" className="coe-btn"><ClipboardList size={18} /> Senarai Pinjaman</Link>
        </div>
        {ralat && <p className="coe-ralat mt-5">Ralat memuatkan data: {ralat}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {jubin.map((j) => (
          <Link key={j.label} to={j.to}
            className="relative flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.08] p-1.5 text-center text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:bg-white/[0.14] hover:text-white sm:rounded-3xl sm:text-sm">
            <j.icon size={28} className="text-amber-400" />
            {j.label}
            {!!j.n && (
              <span className="absolute right-2 top-2 min-w-6 rounded-full bg-amber-400 px-1.5 py-0.5 text-xs font-bold tabular-nums text-slate-900">
                {j.n}
              </span>
            )}
          </Link>
        ))}
      </div>
    </section>
  )
}
