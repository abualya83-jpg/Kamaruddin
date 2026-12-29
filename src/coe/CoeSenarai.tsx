import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FilePlus2, Loader2, Pencil, Printer, Search, Trash2 } from 'lucide-react'
import {
  mesejRalat, padamBorang, semuaBorang, STATUS, statusBorang, tarikhBorang, type BorangRow, type Status,
} from './data'

const WARNA: Record<Status, string> = {
  'Menunggu Kelulusan': 'bg-sky-400/15 text-sky-200 ring-sky-400/40',
  'Sedang Dipinjam': 'bg-amber-400/15 text-amber-200 ring-amber-400/40',
  Lewat: 'bg-red-400/20 text-red-200 ring-red-400/50',
  Dipulangkan: 'bg-emerald-400/15 text-emerald-200 ring-emerald-400/40',
  'Tidak Diluluskan': 'bg-white/10 text-slate-300 ring-white/20',
}

export function LencanaStatus({ status }: { status: Status }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${WARNA[status]}`}>
      {status}
    </span>
  )
}

export default function CoeSenarai() {
  const [rows, setRows] = useState<BorangRow[] | null>(null)
  const [ralat, setRalat] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''

  const muat = useCallback(() => {
    semuaBorang().then(setRows).catch((e) => setRalat(mesejRalat(e)))
  }, [])
  useEffect(muat, [muat])

  async function padam(b: BorangRow) {
    if (!confirm(`Padam borang ${b.no_permohonan} (${b.nama_pemohon})? Tindakan ini tidak boleh dibatalkan.`)) return
    try {
      await padamBorang(b.id)
      muat()
    } catch (e) {
      alert(mesejRalat(e))
    }
  }

  const q = cari.trim().toLowerCase()
  const dipapar = (rows ?? []).filter((b) =>
    (!status || statusBorang(b) === status) &&
    (!q || [b.no_permohonan, b.nama_pemohon, b.tujuan, b.tempat, ...b.items.flatMap((i) => [i.no_siri, i.keterangan])]
      .some((t) => t.toLowerCase().includes(q))))

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="coe-tajuk text-3xl">Senarai Pinjaman</h1>
        <Link to="/coe/borang/baharu" className="coe-btn-gold"><FilePlus2 size={18} /> Borang Baharu</Link>
      </header>

      <div className="coe-card">
        <div className="flex flex-wrap gap-3 border-b border-white/10 p-4">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="coe-input pl-9" placeholder="Cari nama, no. permohonan, no. siri…" aria-label="Cari"
              value={cari} onChange={(e) => setCari(e.target.value)} />
          </div>
          <select className="coe-input w-auto" aria-label="Tapis status" value={status}
            onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {}, { replace: true })}>
            <option value="">Semua status</option>
            {STATUS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {ralat ? (
          <p className="coe-ralat m-4">Ralat memuatkan data: {ralat}</p>
        ) : !rows ? (
          <div className="flex justify-center p-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : dipapar.length === 0 ? (
          <p className="p-12 text-center text-sm text-slate-300">
            {rows.length === 0 ? 'Belum ada borang. Klik "Borang Baharu" untuk mula.' : 'Tiada borang yang sepadan.'}
          </p>
        ) : (
          <ul className="divide-y divide-white/10">
            {dipapar.map((b) => {
              const pulang = b.items.filter((i) => i.tarikh_dipulangkan).length
              const jangka = b.items.map((i) => i.tarikh_jangka).filter(Boolean).sort()[0]
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 hover:bg-white/[0.04]">
                  <div className="min-w-0 flex-[1_1_16rem]">
                    <p className="text-xs font-semibold text-amber-300">{b.no_permohonan}</p>
                    <Link to={`/coe/borang/${b.id}`} className="font-semibold text-white hover:underline">{b.nama_pemohon}</Link>
                    <p className="text-sm text-slate-300">{b.tujuan}{b.tempat && ` · ${b.tempat}`}</p>
                  </div>
                  <div className="w-44 text-sm text-slate-300">
                    <p>{b.items.length} peralatan{pulang > 0 && `, ${pulang} dipulangkan`}</p>
                    <p>Pulang: {tarikhBorang(jangka ?? '') || '—'}</p>
                  </div>
                  <div className="w-40"><LencanaStatus status={statusBorang(b)} /></div>
                  <div className="flex gap-1">
                    <Link to={`/coe/borang/${b.id}/cetak`} className="coe-ikon" title="Cetak" aria-label="Cetak"><Printer size={18} /></Link>
                    <Link to={`/coe/borang/${b.id}`} className="coe-ikon" title="Kemas kini" aria-label="Kemas kini"><Pencil size={18} /></Link>
                    <button onClick={() => padam(b)} className="coe-ikon hover:text-red-300" title="Padam" aria-label="Padam"><Trash2 size={18} /></button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
