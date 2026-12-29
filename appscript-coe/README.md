# Sistem Peminjaman Peralatan CoE (Google Apps Script)

Borang KEW.PA-9: simpan, kemas kini, padam dan cetak. Data disimpan dalam Google Sheets.

## Pemasangan

1. Buka Google Sheets baharu → **Extensions → Apps Script**.
2. Padam isi `Code.gs`, kemudian tampal kandungan `Code.gs` dari folder ini.
3. Klik **+ → HTML**, namakan `Index` (tanpa `.html`), kemudian tampal kandungan `Index.html`.
4. Tetapkan `KATA_LALUAN` di bahagian atas `Code.gs`, kemudian simpan.
5. Pilih fungsi `persediaan` → **Run** → benarkan akses. Helaian `Pinjaman` dan `Peralatan` akan dicipta.
6. **Deploy → New deployment → Web app**. *Execute as*: **Me**. *Who has access*: pilih mengikut keperluan. Buka URL yang diberi.

Selepas mengubah kod: **Deploy → Manage deployments → Edit → New version**.

## Push dengan clasp (dari komputer sendiri)

Perlukan Node.js 20+ dan Apps Script API dihidupkan di https://script.google.com/home/usersettings

```bash
npm install -g @google/clasp
clasp login
cd appscript-coe
clasp create --type sheets --title "Pinjaman Peralatan CoE"   # kali pertama sahaja
clasp push -f
clasp open-script
```

Repo ini awam: tetapkan `KATA_LALUAN` pada salinan komputer sahaja, jangan commit.

## Naik taraf daripada versi terdahulu

Gantikan isi `Code.gs` dan `Index.html` (tetapkan semula `KATA_LALUAN`), kemudian deploy **New version**.
Lajur `gambar_kecil` dan helaian `Gambar` ditambah secara automatik; data sedia ada kekal.

## Perkara penting

- Jika `KATA_LALUAN` kosong, sesiapa yang mempunyai akses kepada URL boleh melihat, mengubah dan memadam data.
- Jangan ubah nama lajur, atau isi lajur `id` dan `data_item`, dalam Google Sheets.
- Nama pelulus lalai ditetapkan pada `PELULUS` dalam `Index.html`.
