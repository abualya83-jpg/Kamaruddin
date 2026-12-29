import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Pencil, Printer } from 'lucide-react'
import { kosongBorang, kosongItem, mesejRalat, satuBorang, tarikhBorang, type Borang } from './data'
import './cetak.css'

const BARIS_KOSONG = 6

/** KEW.PA-9 laid out as in the official template; `/coe/borang/kosong/cetak` prints it blank. */
export default function CoeCetak() {
  const { id } = useParams()
  const kosong = !id
  const [b, setB] = useState<Borang | null>(
    kosong ? { ...kosongBorang(), items: Array.from({ length: BARIS_KOSONG }, kosongItem) } : null)
  const [ralat, setRalat] = useState<string | null>(null)

  useEffect(() => {
    if (id) satuBorang(id).then(setB).catch((e) => setRalat(mesejRalat(e)))
  }, [id])

  if (ralat) return <p className="coe-ralat">{ralat}</p>
  if (!b) return <div className="flex justify-center p-12 text-slate-400"><Loader2 className="animate-spin" /></div>

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap justify-between gap-2">
        <Link to="/coe/borang" className="coe-btn"><ArrowLeft size={18} /> Senarai</Link>
        <div className="flex flex-wrap gap-2">
          {!kosong && <Link to={`/coe/borang/${id}`} className="coe-btn"><Pencil size={18} /> Kemas Kini</Link>}
          <button className="coe-btn-gold" onClick={() => window.print()}><Printer size={18} /> Cetak / Simpan PDF</button>
        </div>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <article className="kewpa">
          <div className="kewpa-atas">
            <em>Pekeliling Perbendaharaan Malaysia</em>
            <span>AM 2.4 Lampiran A</span>
          </div>
          <p className="kewpa-kod">KEW.PA-9</p>
          <p className="kewpa-no">No. Permohonan : {b.no_permohonan || '.....................................'}</p>
          <h1>BORANG PERMOHONAN PERGERAKAN/ PINJAMAN ASET ALIH</h1>

          <table className="kewpa-maklumat">
            <colgroup><col style={{ width: '20%' }} /><col style={{ width: '25%' }} /><col style={{ width: '18%' }} /><col /></colgroup>
            <tbody>
              <tr><th>Nama Pemohon :</th><td>{b.nama_pemohon}</td><th>Tujuan :</th><td>{b.tujuan}</td></tr>
              <tr><th>Jawatan :</th><td>{b.jawatan}</td><th>Tempat Digunakan :</th><td>{b.tempat}</td></tr>
              <tr><th>Bahagian :</th><td>{b.bahagian}</td><th>Nama Pengeluar :</th><td>{b.pengeluar}</td></tr>
            </tbody>
          </table>

          <table className="kewpa-aset">
            <colgroup>
              {[5, 17, 17, 10, 10, 10, 11, 10, 10].map((w, n) => <col key={n} style={{ width: `${w}%` }} />)}
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2}>Bil.</th><th rowSpan={2}>No. Siri Pendaftaran</th><th rowSpan={2}>Keterangan Aset</th>
                <th colSpan={2}>Tarikh</th><th rowSpan={2}>Lulus/ Tidak Lulus</th><th colSpan={2}>Tarikh</th><th rowSpan={2}>Catatan</th>
              </tr>
              <tr><th>Dipinjam</th><th>Dijangka Pulang</th><th>Dipulangkan</th><th>Diterima</th></tr>
            </thead>
            <tbody>
              {b.items.map((i, n) => (
                <tr key={n}>
                  <td>{n + 1}</td><td>{i.no_siri.replaceAll('/', '/\u200b')}</td><td>{i.keterangan}</td>
                  <td className="kecil">{tarikhBorang(i.tarikh_dipinjam)}</td><td className="kecil">{tarikhBorang(i.tarikh_jangka)}</td>
                  <td className="kecil">{i.kelulusan}</td>
                  <td className="kecil">{tarikhBorang(i.tarikh_dipulangkan)}</td><td className="kecil">{tarikhBorang(i.tarikh_diterima)}</td>
                  <td className="kecil">{i.catatan}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="kewpa-sah">
            <tbody>
              <tr>
                <Tandatangan pihak="Peminjam" nama={b.nama_pemohon} jawatan={b.jawatan} tarikh={b.tarikh_permohonan} />
                <Tandatangan pihak="Pelulus" nama={b.pelulus_nama} jawatan={b.pelulus_jawatan} tarikh={b.pelulus_tarikh} />
              </tr>
              <tr>
                <Tandatangan pihak="Pemulang" nama={b.pemulang_nama} jawatan={b.pemulang_jawatan} tarikh={b.pemulang_tarikh} />
                <Tandatangan pihak="Penerima" nama={b.penerima_nama} jawatan={b.penerima_jawatan} tarikh={b.penerima_tarikh} />
              </tr>
            </tbody>
          </table>
        </article>
      </div>
    </div>
  )
}

function Tandatangan({ pihak, nama, jawatan, tarikh }: { pihak: string; nama: string; jawatan: string; tarikh: string }) {
  const titik = '...............................................'
  return (
    <td>
      <p className="ruang">........................................................</p>
      <p>(Tandatangan {pihak})</p>
      <dl>
        <dt>Nama</dt><dd>: {nama || titik}</dd>
        <dt>Jawatan</dt><dd>: {jawatan || titik}</dd>
        <dt>Tarikh</dt><dd>: {tarikhBorang(tarikh) || titik}</dd>
      </dl>
    </td>
  )
}
