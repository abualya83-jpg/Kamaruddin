import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/format'

export type Kelulusan = '' | 'Diluluskan' | 'Tidak Diluluskan'

/** One row of the KEW.PA-9 asset table. Empty dates are stored as ''. */
export type Item = {
  no_siri: string
  keterangan: string
  tarikh_dipinjam: string
  tarikh_jangka: string
  kelulusan: Kelulusan
  tarikh_dipulangkan: string
  tarikh_diterima: string
  catatan: string
}

export type Borang = {
  no_permohonan: string
  nama_pemohon: string
  jawatan: string
  bahagian: string
  tujuan: string
  tempat: string
  pengeluar: string
  tarikh_permohonan: string
  pelulus_nama: string
  pelulus_jawatan: string
  pelulus_tarikh: string
  pemulang_nama: string
  pemulang_jawatan: string
  pemulang_tarikh: string
  penerima_nama: string
  penerima_jawatan: string
  penerima_tarikh: string
  items: Item[]
}
export type BorangRow = Borang & { id: string }

export type Peralatan = {
  id: string
  no_siri: string
  keterangan: string
  pengeluar: string | null
  keadaan: string
  catatan: string | null
}

export const STATUS = ['Menunggu Kelulusan', 'Sedang Dipinjam', 'Lewat', 'Dipulangkan', 'Tidak Diluluskan'] as const
export type Status = (typeof STATUS)[number]

export const kosongItem = (): Item => ({
  no_siri: '', keterangan: '', tarikh_dipinjam: '', tarikh_jangka: '',
  kelulusan: '', tarikh_dipulangkan: '', tarikh_diterima: '', catatan: '',
})

export const kosongBorang = (): Borang => ({
  no_permohonan: '', nama_pemohon: '', jawatan: '', bahagian: '', tujuan: '', tempat: '', pengeluar: '',
  tarikh_permohonan: '',
  pelulus_nama: '', pelulus_jawatan: '', pelulus_tarikh: '',
  pemulang_nama: '', pemulang_jawatan: '', pemulang_tarikh: '',
  penerima_nama: '', penerima_jawatan: '', penerima_tarikh: '',
  items: [],
})

/** Not rejected and not yet returned, so the asset is still reserved or out. */
const terbuka = (i: Item) => i.kelulusan !== 'Tidak Diluluskan' && !i.tarikh_dipulangkan

export function statusBorang(b: Borang): Status {
  const aktif = b.items.filter((i) => i.kelulusan !== 'Tidak Diluluskan')
  if (b.items.length > 0 && aktif.length === 0) return 'Tidak Diluluskan'
  if (aktif.length > 0 && aktif.every((i) => i.tarikh_dipulangkan)) return 'Dipulangkan'
  const keluar = aktif.filter((i) => i.kelulusan === 'Diluluskan' && !i.tarikh_dipulangkan)
  if (keluar.some((i) => i.tarikh_jangka && i.tarikh_jangka < todayISO())) return 'Lewat'
  if (aktif.some((i) => !i.kelulusan)) return 'Menunggu Kelulusan'
  return 'Sedang Dipinjam'
}

export const normalSiri = (s: string) => s.replace(/\s+/g, '').toUpperCase()

/** Overdue items count as out until today at least. */
const tamat = (i: Item) => (!i.tarikh_jangka ? '9999-12-31' : i.tarikh_jangka < todayISO() ? todayISO() : i.tarikh_jangka)

/** The other form that already holds this asset during the same period, if any. */
export function cariPertindihan(item: Item, lain: BorangRow[]): BorangRow | undefined {
  const siri = normalSiri(item.no_siri)
  if (!siri || !terbuka(item)) return undefined
  return lain.find((b) => b.items.some((o) =>
    terbuka(o) && normalSiri(o.no_siri) === siri &&
    o.tarikh_dipinjam <= tamat(item) && item.tarikh_dipinjam <= tamat(o)))
}

const TARIKH = ['pelulus_tarikh', 'pemulang_tarikh', 'penerima_tarikh'] as const

function dariDb(row: Record<string, unknown>): BorangRow {
  const teks = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v ?? '']))
  return { ...kosongBorang(), ...teks } as BorangRow
}

export async function semuaBorang(): Promise<BorangRow[]> {
  const { data, error } = await supabase.from('coe_pinjaman').select('*')
    .order('created_at', { ascending: false }).limit(1000)
  if (error) throw error
  return data.map(dariDb)
}

export async function satuBorang(id: string): Promise<BorangRow> {
  const { data, error } = await supabase.from('coe_pinjaman').select('*').eq('id', id).single()
  if (error) throw error
  return dariDb(data)
}

export async function simpanBorang(borang: Borang, id?: string): Promise<string> {
  const isi: Record<string, unknown> = {}
  for (const k of Object.keys(kosongBorang()) as (keyof Borang)[]) isi[k] = borang[k]
  for (const k of TARIKH) isi[k] = borang[k] || null

  const q = id
    ? supabase.from('coe_pinjaman').update(isi).eq('id', id)
    : supabase.from('coe_pinjaman').insert(isi)
  const { data, error } = await q.select('id').single()
  if (error) {
    throw new Error(error.code === '23505' ? 'No. Permohonan ini telah digunakan dalam borang lain.' : error.message)
  }
  return data.id
}

export async function padamBorang(id: string) {
  const { error } = await supabase.from('coe_pinjaman').delete().eq('id', id)
  if (error) throw error
}

export async function semuaPeralatan(): Promise<Peralatan[]> {
  const { data, error } = await supabase.from('coe_peralatan').select('*').limit(1000)
  if (error) throw error
  return (data as Peralatan[]).sort((a, b) => a.no_siri.localeCompare(b.no_siri, 'ms', { numeric: true }))
}

export const mesejRalat = (e: unknown) =>
  e && typeof e === 'object' && 'message' in e ? String(e.message) : 'Ralat tidak dijangka.'

/** dd/mm/yyyy, as written on the official form. */
export const tarikhBorang = (v: string) => (v ? v.split('-').reverse().join('/') : '')
