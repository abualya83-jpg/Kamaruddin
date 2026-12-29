import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCheck, Loader2, PackagePlus, Plus, Printer, Save, Trash2, Undo2 } from 'lucide-react'
import { todayISO } from '../lib/format'
import {
  cariPertindihan, kosongBorang, kosongItem, mesejRalat, normalSiri, satuBorang, semuaBorang, semuaPeralatan,
  simpanBorang, statusBorang, type Borang, type BorangRow, type Item, type Kelulusan, type Peralatan,
} from './data'
import { LencanaStatus } from './CoeSenarai'

const borangBaharu = (): Borang => ({
  ...kosongBorang(),
  tarikh_permohonan: todayISO(),
  pelulus_nama: 'Kamaruddin bin Mohd Rapi',
  pelulus_jawatan: 'Penolong Pegawai',
})

type MedanTeks = Exclude<keyof Borang, 'items'>

export default function CoeBorang() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [b, setB] = useState<Borang | null>(id ? null : borangBaharu)
  const [lain, setLain] = useState<BorangRow[]>([])
  const [inventori, setInventori] = useState<Peralatan[]>([])
  const [tempoh, setTempoh] = useState({ mula: todayISO(), jangka: '' })
  const [pilih, setPilih] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [ralat, setRalat] = useState<string | null>(null)
  const [disimpan, setDisimpan] = useState(false)

  useEffect(() => {
    if (id) {
      satuBorang(id).then((row) => {
        setB(row)
        const i = row.items[0]
        if (i) setTempoh({ mula: i.tarikh_dipinjam, jangka: i.tarikh_jangka })
      }).catch((e) => setRalat(mesejRalat(e)))
    }
    Promise.all([semuaBorang(), semuaPeralatan()]).then(([rows, alat]) => {
      setLain(rows.filter((r) => r.id !== id))
      setInventori(alat)
    }).catch((e) => setRalat(mesejRalat(e)))
  }, [id])

  if (!b) {
    return ralat ? <p className="coe-ralat">{ralat}</p>
      : <div className="flex justify-center p-12 text-slate-400"><Loader2 className="animate-spin" /></div>
  }

  const ubah = (perubahan: Partial<Borang>) => {
    setDisimpan(false)
    setB((s) => ({ ...s!, ...perubahan }))
  }
  const ubahItem = (n: number, perubahan: Partial<Item>) =>
    ubah({ items: b.items.map((i, x) => (x === n ? { ...i, ...perubahan } : i)) })
  const itemBaharu = (): Item => ({ ...kosongItem(), tarikh_dipinjam: tempoh.mula, tarikh_jangka: tempoh.jangka })

  function ubahTempoh(medan: 'mula' | 'jangka', nilai: string) {
    setTempoh((t) => ({ ...t, [medan]: nilai }))
    // Returned rows keep their recorded loan period.
    ubah({
      items: b!.items.map((i) => i.tarikh_dipulangkan ? i
        : { ...i, [medan === 'mula' ? 'tarikh_dipinjam' : 'tarikh_jangka']: nilai }),
    })
  }

  function togolAlat(a: Peralatan) {
    const ada = b!.items.some((i) => normalSiri(i.no_siri) === normalSiri(a.no_siri))
    ubah(ada
      ? { items: b!.items.filter((i) => normalSiri(i.no_siri) !== normalSiri(a.no_siri)) }
      : {
          items: [...b!.items, { ...itemBaharu(), no_siri: a.no_siri, keterangan: a.keterangan }],
          pengeluar: b!.pengeluar || a.pengeluar || '',
        })
  }

  const luluskanSemua = () => ubah({
    items: b.items.map((i) => ({ ...i, kelulusan: i.kelulusan || 'Diluluskan' })),
    pelulus_tarikh: b.pelulus_tarikh || todayISO(),
  })

  const pulangkanSemua = () => ubah({
    items: b.items.map((i) => i.kelulusan !== 'Diluluskan' ? i : {
      ...i,
      tarikh_dipulangkan: i.tarikh_dipulangkan || todayISO(),
      tarikh_diterima: i.tarikh_diterima || todayISO(),
    }),
    pemulang_nama: b.pemulang_nama || b.nama_pemohon,
    pemulang_jawatan: b.pemulang_jawatan || b.jawatan,
    pemulang_tarikh: b.pemulang_tarikh || todayISO(),
    penerima_nama: b.penerima_nama || b.pelulus_nama,
    penerima_jawatan: b.penerima_jawatan || b.pelulus_jawatan,
    penerima_tarikh: b.penerima_tarikh || todayISO(),
  })

  function semak(rows: BorangRow[]): string | null {
    if (b!.items.length === 0) return 'Sila tambah sekurang-kurangnya satu peralatan.'
    const dilihat = new Set<string>()
    for (const [n, i] of b!.items.entries()) {
      const siri = normalSiri(i.no_siri)
      if (dilihat.has(siri)) return `Peralatan ${n + 1}: ${i.no_siri} disenaraikan dua kali.`
      dilihat.add(siri)
      if (i.tarikh_jangka < i.tarikh_dipinjam) return `Peralatan ${n + 1}: tarikh dijangka pulang lebih awal daripada tarikh dipinjam.`
      if (i.tarikh_dipulangkan && i.tarikh_dipulangkan < i.tarikh_dipinjam) return `Peralatan ${n + 1}: tarikh dipulangkan lebih awal daripada tarikh dipinjam.`
      const tindih = cariPertindihan(i, rows)
      if (tindih) return `Peralatan ${n + 1}: ${i.no_siri} telah dipinjam atau dimohon oleh ${tindih.nama_pemohon} (${tindih.no_permohonan}) dalam tempoh ini.`
    }
    return null
  }

  async function hantar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const cetak = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'cetak'
    setMenyimpan(true)
    setRalat(null)
    try {
      const terkini = (await semuaBorang()).filter((r) => r.id !== id)
      setLain(terkini)
      const masalah = semak(terkini)
      if (masalah) return setRalat(masalah)
      const idBaharu = await simpanBorang(b!, id)
      if (cetak) navigate(`/coe/borang/${idBaharu}/cetak`)
      else if (id) {
        setB(await satuBorang(id))
        setDisimpan(true)
      } else navigate('/coe/borang')
    } catch (err) {
      setRalat(mesejRalat(err))
    } finally {
      setMenyimpan(false)
    }
  }

  const teks = (medan: MedanTeks, label: string, opsyen: { wajib?: boolean; tarikh?: boolean; contoh?: string } = {}) => (
    <Medan label={label} wajib={opsyen.wajib}>
      <input className="coe-input" type={opsyen.tarikh ? 'date' : 'text'} required={opsyen.wajib} placeholder={opsyen.contoh}
        value={b[medan]} onChange={(e) => ubah({ [medan]: e.target.value })} />
    </Medan>
  )

  const pihak = (awalan: 'pelulus' | 'pemulang' | 'penerima', tajuk: string) => (
    <fieldset className="space-y-3 rounded-2xl border border-white/10 p-4">
      <legend className="px-1 text-sm font-bold text-amber-300">{tajuk}</legend>
      {teks(`${awalan}_nama`, 'Nama')}
      {teks(`${awalan}_jawatan`, 'Jawatan')}
      {teks(`${awalan}_tarikh`, 'Tarikh', { tarikh: true })}
    </fieldset>
  )

  return (
    <form onSubmit={hantar} className="space-y-5">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="coe-tajuk text-3xl">{id ? 'Kemas Kini Borang' : 'Borang Baharu'}</h1>
        {id && <LencanaStatus status={statusBorang(b)} />}
        <p className="w-full text-sm text-slate-300">KEW.PA-9 · Borang Permohonan Pergerakan / Pinjaman Aset Alih</p>
      </header>

      <Bahagian tajuk="Maklumat Permohonan">
        <div className="grid gap-4 sm:grid-cols-2">
          {teks('no_permohonan', 'No. Permohonan', { contoh: 'Dijana automatik jika kosong' })}
          {teks('tarikh_permohonan', 'Tarikh Permohonan', { wajib: true, tarikh: true })}
          {teks('nama_pemohon', 'Nama Pemohon', { wajib: true })}
          {teks('tujuan', 'Tujuan', { wajib: true })}
          {teks('jawatan', 'Jawatan')}
          {teks('tempat', 'Tempat Digunakan')}
          {teks('bahagian', 'Bahagian', { contoh: 'cth. Sekolah' })}
          {teks('pengeluar', 'Nama Pengeluar', { contoh: 'cth. ACER' })}
        </div>
      </Bahagian>

      <Bahagian tajuk="Peralatan Dipinjam">
        <div className="grid gap-4 sm:grid-cols-2">
          <Medan label="Tarikh Dipinjam (semua)" wajib>
            <input type="date" className="coe-input" value={tempoh.mula} onChange={(e) => ubahTempoh('mula', e.target.value)} />
          </Medan>
          <Medan label="Tarikh Dijangka Pulang (semua)" wajib>
            <input type="date" className="coe-input" value={tempoh.jangka} min={tempoh.mula}
              onChange={(e) => ubahTempoh('jangka', e.target.value)} />
          </Medan>
        </div>

        <div className="my-4 flex flex-wrap gap-2">
          <button type="button" className="coe-btn" aria-expanded={pilih} onClick={() => setPilih(!pilih)}>
            <PackagePlus size={18} /> Pilih dari Inventori
          </button>
          <button type="button" className="coe-btn" onClick={() => ubah({ items: [...b.items, itemBaharu()] })}>
            <Plus size={18} /> Isi Sendiri
          </button>
          {b.items.some((i) => !i.kelulusan) && (
            <button type="button" className="coe-btn" onClick={luluskanSemua}><CheckCheck size={18} /> Luluskan Semua</button>
          )}
          {b.items.some((i) => i.kelulusan === 'Diluluskan' && !i.tarikh_dipulangkan) && (
            <button type="button" className="coe-btn" onClick={pulangkanSemua}><Undo2 size={18} /> Pulangkan Semua</button>
          )}
        </div>

        {pilih && (
          <div className="mb-4 max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-2">
            {inventori.length === 0 && <p className="p-4 text-sm text-slate-300">Inventori masih kosong. Tambah peralatan di halaman Inventori.</p>}
            {inventori.filter((a) => a.keadaan === 'Baik').map((a) => {
              const dipilih = b.items.some((i) => normalSiri(i.no_siri) === normalSiri(a.no_siri))
              const tindih = dipilih ? undefined : cariPertindihan({ ...itemBaharu(), no_siri: a.no_siri }, lain)
              return (
                <label key={a.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${tindih ? 'opacity-60' : 'cursor-pointer hover:bg-white/5'}`}>
                  <input type="checkbox" className="size-4 accent-amber-400" checked={dipilih} disabled={!!tindih} onChange={() => togolAlat(a)} />
                  <span className="flex-1">
                    <span className="font-semibold text-white">{a.no_siri}</span>
                    <span className="block text-slate-300">{a.keterangan}</span>
                  </span>
                  <span className={tindih ? 'text-red-300' : 'text-emerald-300'}>
                    {tindih ? `Dipinjam: ${tindih.nama_pemohon}` : dipilih ? 'Dipilih' : 'Tersedia'}
                  </span>
                </label>
              )
            })}
          </div>
        )}

        {b.items.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-sm text-slate-300">Belum ada peralatan dipilih.</p>
        )}

        <ol className="space-y-3">
          {b.items.map((i, n) => (
            <li key={n} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold text-amber-300">Peralatan {n + 1}</span>
                <button type="button" className="coe-ikon hover:text-red-300" title="Buang" aria-label={`Buang peralatan ${n + 1}`}
                  onClick={() => ubah({ items: b.items.filter((_, x) => x !== n) })}><Trash2 size={18} /></button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Medan label="No. Siri Pendaftaran" wajib luas>
                  <input className="coe-input" required pattern=".*\S.*" value={i.no_siri} onChange={(e) => ubahItem(n, { no_siri: e.target.value })} />
                </Medan>
                <Medan label="Keterangan Aset" wajib luas>
                  <input className="coe-input" required value={i.keterangan} onChange={(e) => ubahItem(n, { keterangan: e.target.value })} />
                </Medan>
                <Medan label="Dipinjam" wajib>
                  <input type="date" className="coe-input" required value={i.tarikh_dipinjam} onChange={(e) => ubahItem(n, { tarikh_dipinjam: e.target.value })} />
                </Medan>
                <Medan label="Dijangka Pulang" wajib>
                  <input type="date" className="coe-input" required value={i.tarikh_jangka} onChange={(e) => ubahItem(n, { tarikh_jangka: e.target.value })} />
                </Medan>
                <Medan label="Lulus / Tidak Lulus" luas>
                  <select className="coe-input" value={i.kelulusan} onChange={(e) => ubahItem(n, { kelulusan: e.target.value as Kelulusan })}>
                    <option value="">Belum diputuskan</option>
                    <option>Diluluskan</option>
                    <option>Tidak Diluluskan</option>
                  </select>
                </Medan>
                <Medan label="Dipulangkan">
                  <input type="date" className="coe-input" value={i.tarikh_dipulangkan} onChange={(e) => ubahItem(n, { tarikh_dipulangkan: e.target.value })} />
                </Medan>
                <Medan label="Diterima">
                  <input type="date" className="coe-input" value={i.tarikh_diterima} onChange={(e) => ubahItem(n, { tarikh_diterima: e.target.value })} />
                </Medan>
                <Medan label="Catatan" luas>
                  <input className="coe-input" value={i.catatan} onChange={(e) => ubahItem(n, { catatan: e.target.value })} />
                </Medan>
              </div>
            </li>
          ))}
        </ol>
      </Bahagian>

      <Bahagian tajuk="Pengesahan">
        <p className="mb-4 text-sm text-slate-300">
          Maklumat peminjam diambil daripada pemohon. Tandatangan dibuat pada borang yang dicetak.
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          {pihak('pelulus', 'Pelulus')}
          {pihak('pemulang', 'Pemulang')}
          {pihak('penerima', 'Penerima')}
        </div>
      </Bahagian>

      <div className="sticky bottom-0 z-20 -mx-4 space-y-3 border-t border-white/10 bg-[#050d24]/95 px-4 py-3 sm:mx-0 sm:rounded-t-2xl">
        {ralat && <p role="alert" className="coe-ralat">{ralat}</p>}
        {disimpan && <p role="status" className="text-sm font-semibold text-emerald-300">Borang telah disimpan.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button value="cetak" className="coe-btn" disabled={menyimpan}><Printer size={18} /> Simpan &amp; Cetak</button>
          <button value="simpan" className="coe-btn-gold" disabled={menyimpan}>
            {menyimpan ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Simpan
          </button>
        </div>
      </div>
    </form>
  )
}

function Bahagian({ tajuk, children }: { tajuk: string; children: ReactNode }) {
  return (
    <section className="coe-card p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-bold text-white">{tajuk}</h2>
      {children}
    </section>
  )
}

export function Medan({ label, wajib, luas, children }: { label: string; wajib?: boolean; luas?: boolean; children: ReactNode }) {
  return (
    <label className={`block ${luas ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1 block text-sm font-medium text-slate-300">
        {label}{wajib && <span className="text-amber-400"> *</span>}
      </span>
      {children}
    </label>
  )
}
