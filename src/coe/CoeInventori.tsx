import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Loader2, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/format'
import {
  cariPertindihan, kosongItem, mesejRalat, semuaBorang, semuaPeralatan, type BorangRow, type Peralatan,
} from './data'
import { Medan } from './CoeBorang'

const kosong = { id: '', no_siri: '', keterangan: '', pengeluar: '', keadaan: 'Baik', catatan: '' }

export default function CoeInventori() {
  const [alat, setAlat] = useState<Peralatan[] | null>(null)
  const [borang, setBorang] = useState<BorangRow[]>([])
  const [edit, setEdit] = useState<typeof kosong | null>(null)
  const [ralat, setRalat] = useState<string | null>(null)

  const muat = useCallback(() => {
    Promise.all([semuaPeralatan(), semuaBorang()])
      .then(([a, b]) => { setAlat(a); setBorang(b) })
      .catch((e) => setRalat(mesejRalat(e)))
  }, [])
  useEffect(muat, [muat])

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setRalat(null)
    const { id, ...medan } = edit!
    const isi = { ...medan, no_siri: medan.no_siri.trim() }
    const { error } = id
      ? await supabase.from('coe_peralatan').update(isi).eq('id', id)
      : await supabase.from('coe_peralatan').insert(isi)
    if (error) return setRalat(error.code === '23505' ? 'No. siri ini sudah ada dalam inventori.' : error.message)
    setEdit(null)
    muat()
  }

  async function padam(a: Peralatan) {
    if (!confirm(`Padam ${a.no_siri} daripada inventori?`)) return
    const { error } = await supabase.from('coe_peralatan').delete().eq('id', a.id)
    if (error) return alert(error.message)
    muat()
  }

  const medan = (nama: 'no_siri' | 'keterangan' | 'pengeluar' | 'catatan', label: string, wajib = false) => (
    <Medan label={label} wajib={wajib}>
      <input className="coe-input" required={wajib} value={edit![nama]} onChange={(e) => setEdit({ ...edit!, [nama]: e.target.value })} />
    </Medan>
  )

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="coe-tajuk text-3xl">Inventori Peralatan</h1>
        <button className="coe-btn-gold" onClick={() => { setRalat(null); setEdit(kosong) }}><Plus size={18} /> Tambah Peralatan</button>
      </header>

      {ralat && <p role="alert" className="coe-ralat">{ralat}</p>}

      {edit && (
        <form onSubmit={simpan} className="coe-card space-y-4 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-white">{edit.id ? 'Kemas Kini Peralatan' : 'Tambah Peralatan'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {medan('no_siri', 'No. Siri Pendaftaran', true)}
            {medan('keterangan', 'Keterangan Aset', true)}
            {medan('pengeluar', 'Nama Pengeluar')}
            <Medan label="Keadaan">
              <select className="coe-input" value={edit.keadaan} onChange={(e) => setEdit({ ...edit, keadaan: e.target.value })}>
                <option>Baik</option><option>Rosak</option><option>Dilupuskan</option>
              </select>
            </Medan>
            {medan('catatan', 'Catatan')}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="coe-btn" onClick={() => setEdit(null)}>Batal</button>
            <button className="coe-btn-gold"><Save size={18} /> Simpan</button>
          </div>
        </form>
      )}

      <div className="coe-card">
        {!alat ? (
          !ralat && <div className="flex justify-center p-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : alat.length === 0 ? (
          <p className="p-12 text-center text-sm text-slate-300">Belum ada peralatan. Klik "Tambah Peralatan" untuk mula.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {alat.map((a) => {
              const hari = todayISO()
              const dipinjam = cariPertindihan({ ...kosongItem(), no_siri: a.no_siri, tarikh_dipinjam: hari, tarikh_jangka: hari }, borang)
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 hover:bg-white/[0.04]">
                  <div className="min-w-0 flex-[1_1_16rem]">
                    <p className="font-semibold text-white">{a.no_siri}</p>
                    <p className="text-sm text-slate-300">{[a.keterangan, a.pengeluar, a.catatan].filter(Boolean).join(' · ')}</p>
                  </div>
                  <p className={`w-56 text-sm font-semibold ${a.keadaan !== 'Baik' ? 'text-red-300' : dipinjam ? 'text-amber-300' : 'text-emerald-300'}`}>
                    {a.keadaan !== 'Baik' ? a.keadaan : dipinjam ? `Dipinjam / dimohon: ${dipinjam.nama_pemohon}` : 'Tersedia'}
                  </p>
                  <div className="flex gap-1">
                    <button className="coe-ikon" title="Kemas kini" aria-label={`Kemas kini ${a.no_siri}`} onClick={() => {
                      setRalat(null)
                      setEdit({ id: a.id, no_siri: a.no_siri, keterangan: a.keterangan, pengeluar: a.pengeluar ?? '', keadaan: a.keadaan, catatan: a.catatan ?? '' })
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}><Pencil size={18} /></button>
                    <button className="coe-ikon hover:text-red-300" title="Padam" aria-label={`Padam ${a.no_siri}`} onClick={() => padam(a)}><Trash2 size={18} /></button>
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
